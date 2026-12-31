/**
 * Local Expo config plugin (no extra dependency — @expo/config-plugins ships with expo).
 *
 * Applies the release-build settings that cannot be expressed in app.json:
 *  1. turns on resource shrinking for release builds
 *     (Expo already sets `minifyEnabled` from android.enableMinifyInReleaseBuilds=true,
 *      and the release build type is already signed with the debug keystore)
 *  2. forces v1 + v2 APK signature schemes. AGP disables JAR (v1) signing when
 *     minSdk >= 24, and some ColorOS / OPPO installers reject v2-only APKs with
 *     "App not installed as package appears to be invalid".
 *  3. turns on legacy native-lib packaging so the manifest gets
 *     extractNativeLibs=true and the native libs are compressed and extracted at
 *     install time instead of being mmapped from the APK.
 *  4. appends the ProGuard/R8 keep rules that @shopify/react-native-skia needs but
 *     does not ship itself (its classes are reached from native code through JNI/JSI,
 *     so R8 must not strip or rename them)
 */
const {
  withAppBuildGradle,
  withDangerousMod,
  withGradleProperties,
} = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const MARKER = '# --- Skia keep rules (added by plugins/withReleaseBuildConfig.js) ---';

const KEEP_RULES = [
  '',
  '# @shopify/react-native-skia: JNI/JSI access from native code',
  '-keep class com.shopify.reactnative.skia.** { *; }',
  '-keepclassmembers class com.shopify.reactnative.skia.** { *; }',
  '-dontwarn com.shopify.reactnative.skia.**',
  '',
  '# React Native bridge / TurboModules reached reflectively',
  '-keepclasseswithmembernames class * {',
  '    native <methods>;',
  '}',
  '-keepclassmembers class * { @com.facebook.proguard.annotations.DoNotStrip *; }',
  '-keepclassmembers class * { @com.facebook.proguard.annotations.DoNotStripAny *; }',
  '-keep @com.facebook.proguard.annotations.DoNotStrip class *',
  '-keep @com.facebook.proguard.annotations.DoNotStripAny class *',
  '-dontwarn com.facebook.proguard.annotations.**',
  '',
].join('\n');

const SIGNING_SETTINGS = [
  '            // AGP skips JAR (v1) signing when minSdk >= 24; some ColorOS/OPPO',
  '            // installers then reject the APK as invalid, so sign with v1 and v2.',
  '            enableV1Signing = true',
  '            enableV2Signing = true',
  '            enableV3Signing = false',
].join('\n');

function setGradleProperty(config, key, value) {
  return withGradleProperties(config, (cfg) => {
    const props = cfg.modResults;
    const existing = props.find((entry) => entry.type === 'property' && entry.key === key);
    if (existing) {
      existing.value = value;
    } else {
      props.push({ type: 'property', key, value });
    }
    return cfg;
  });
}

function addProguardRules(config) {
  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      const rulesPath = path.join(cfg.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      const current = fs.existsSync(rulesPath) ? fs.readFileSync(rulesPath, 'utf8') : '';
      if (!current.includes(MARKER)) {
        fs.writeFileSync(rulesPath, current.trimEnd() + '\n' + MARKER + '\n' + KEEP_RULES);
      }
      return cfg;
    },
  ]);
}

function forceV1V2Signing(config) {
  return withAppBuildGradle(config, (cfg) => {
    let contents = cfg.modResults.contents;

    if (contents.includes('enableV1Signing')) {
      return cfg;
    }

    const signingBlock = /(signingConfigs\s*\{\s*debug\s*\{)([\s\S]*?)(\n\s*\}\s*\n\s*\})/;
    if (!signingBlock.test(contents)) {
      throw new Error(
        '[withReleaseBuildConfig] could not find the debug signingConfigs block in app/build.gradle'
      );
    }

    contents = contents.replace(signingBlock, function (match, head, body, tail) {
      return head + body + '\n' + SIGNING_SETTINGS + tail;
    });

    cfg.modResults.contents = contents;
    return cfg;
  });
}

module.exports = function withReleaseBuildConfig(config) {
  let next = config;
  next = setGradleProperty(next, 'android.enableShrinkResourcesInReleaseBuilds', 'true');
  next = setGradleProperty(next, 'expo.useLegacyPackaging', 'true');
  next = addProguardRules(next);
  next = forceV1V2Signing(next);
  return next;
};
