/**
 * Local Expo config plugin (no extra dependency — @expo/config-plugins ships with expo).
 *
 * Applies the release-build settings that cannot be expressed in app.json:
 *  1. turns on resource shrinking for release builds
 *     (Expo already sets `minifyEnabled` from android.enableMinifyInReleaseBuilds=true,
 *      and the release build type is already signed with the debug keystore)
 *  2. appends the ProGuard/R8 keep rules that @shopify/react-native-skia needs but
 *     does not ship itself (its classes are reached from native code through JNI/JSI,
 *     so R8 must not strip or rename them)
 */
const { withDangerousMod, withGradleProperties } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const MARKER = '# --- Skia keep rules (added by plugins/withReleaseBuildConfig.js) ---';

const KEEP_RULES = `
# @shopify/react-native-skia: JNI/JSI access from native code
-keep class com.shopify.reactnative.skia.** { *; }
-keepclassmembers class com.shopify.reactnative.skia.** { *; }
-dontwarn com.shopify.reactnative.skia.**

# React Native bridge / TurboModules reached reflectively
-keepclasseswithmembernames class * {
    native <methods>;
}
-keepclassmembers class * { @com.facebook.proguard.annotations.DoNotStrip *; }
-keepclassmembers class * { @com.facebook.proguard.annotations.DoNotStripAny *; }
-keep @com.facebook.proguard.annotations.DoNotStrip class *
-keep @com.facebook.proguard.annotations.DoNotStripAny class *
-dontwarn com.facebook.proguard.annotations.**
`;

function enableShrinkResources(config) {
  return withGradleProperties(config, (cfg) => {
    const props = cfg.modResults;
    const key = 'android.enableShrinkResourcesInReleaseBuilds';
    const existing = props.find((entry) => entry.type === 'property' && entry.key === key);
    if (existing) {
      existing.value = 'true';
    } else {
      props.push({ type: 'property', key, value: 'true' });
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
        fs.writeFileSync(rulesPath, `${current.trimEnd()}\n${MARKER}\n${KEEP_RULES}`);
      }
      return cfg;
    },
  ]);
}

module.exports = function withReleaseBuildConfig(config) {
  return addProguardRules(enableShrinkResources(config));
};
