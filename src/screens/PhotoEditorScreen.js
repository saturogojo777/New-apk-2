import { useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import ScreenHeader from '../components/ScreenHeader';
import { addSavedRecord, buildFileName, copyIntoAppFolder } from '../lib/fileStorage';
import { saveToGallery } from '../lib/gallery';
import {
  bytesToKb,
  compressToTarget,
  cropToPreset,
  removeTempFile,
  targetToBytes,
} from '../lib/imageCompression';
import { DEFAULT_PRESET_KEY, PRESETS, getPreset } from '../lib/presets';
import { colors, radius, spacing } from '../theme';

const TARGETS_KB = [300, 100, 50];

function Choice({ label, detail, selected, disabled, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.choice,
        selected && styles.choiceSelected,
        pressed && !disabled && styles.choicePressed,
        disabled && styles.choiceDisabled,
      ]}
    >
      <Text style={[styles.choiceLabel, selected && styles.choiceLabelSelected]}>{label}</Text>
      {detail ? (
        <Text style={[styles.choiceDetail, selected && styles.choiceDetailSelected]}>{detail}</Text>
      ) : null}
    </Pressable>
  );
}

export default function PhotoEditorScreen({ onBack }) {
  const [presetKey, setPresetKey] = useState(DEFAULT_PRESET_KEY);
  const [picked, setPicked] = useState(null);
  const [targetKb, setTargetKb] = useState(300);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  const preset = getPreset(presetKey);

  function handlePresetChange(nextKey) {
    if (busy || nextKey === presetKey) return;
    const nextPreset = getPreset(nextKey);
    setPresetKey(nextKey);
    setResult(null);
    setError(null);
    // The photo is kept: it is re-cropped to the new size when saving.
    setNotice(
      picked
        ? `Size changed to ${nextPreset.label} (${nextPreset.width} x ${nextPreset.height} px). Your photo is kept - it will be re-cropped to this size, so the edges may be trimmed.`
        : null
    );
  }

  async function handlePick() {
    if (busy) return;
    setError(null);
    setResult(null);
    setNotice(null);
    try {
      const pickerResult = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [preset.width, preset.height],
        quality: 1,
        exif: false,
      });
      if (pickerResult.canceled || !pickerResult.assets?.length) return;
      setPicked(pickerResult.assets[0]);
    } catch (pickError) {
      setError(`Could not open the photo. ${String(pickError?.message ?? pickError)}`);
    }
  }

  async function handleSave() {
    if (busy || !picked) return;
    setBusy(true);
    setError(null);
    setResult(null);

    let cropped = null;
    try {
      const targetBytes = targetToBytes(targetKb);
      // Re-crop to the currently selected preset (no-op when the photo already has
      // that aspect ratio), so a preset change never squashes or discards the photo.
      cropped = await cropToPreset(picked.uri, preset, {
        width: picked.width,
        height: picked.height,
      });
      const compressed = await compressToTarget(cropped.uri, preset, targetBytes);
      const fileName = buildFileName('photo', preset.key);
      // copyIntoAppFolder awaits the write and returns the size read back from disk.
      const { file: appFile, bytes: savedBytes } = await copyIntoAppFolder(
        compressed.uri,
        fileName
      );
      // The gallery asset is created only after the file is complete on disk.
      const gallery = await saveToGallery(appFile.uri);

      await addSavedRecord({
        id: fileName,
        fileName,
        type: 'Photo',
        preset: preset.key,
        presetLabel: preset.label,
        width: compressed.width,
        height: compressed.height,
        sizeBytes: savedBytes,
        targetKb,
        savedAt: new Date().toISOString(),
        appPath: appFile.uri,
        galleryAssetId: gallery.ok ? gallery.assetId : null,
      });

      setResult({
        fileName,
        bytes: savedBytes,
        targetKb,
        width: compressed.width,
        height: compressed.height,
        reduced: compressed.width !== preset.width || compressed.height !== preset.height,
        cropped: cropped.cropped,
        metTarget: savedBytes <= targetBytes,
        gallery,
      });
    } catch (saveError) {
      setError(`Could not save the photo. ${String(saveError?.message ?? saveError)}`);
    } finally {
      removeTempFile(cropped?.temp);
      setBusy(false);
    }
  }

  // Cap the preview so the target-size row and the Save button stay on screen.
  const previewMaxHeight = Math.max(160, Math.min(260, Math.round(windowHeight * 0.3)));
  const previewFullWidth = Math.max(120, windowWidth - spacing.md * 2);
  const presetAspect = preset.width / preset.height;
  let previewHeight = previewFullWidth / presetAspect;
  let previewWidth = previewFullWidth;
  if (previewHeight > previewMaxHeight) {
    previewHeight = previewMaxHeight;
    previewWidth = Math.round(previewHeight * presetAspect);
  }

  const disabled = busy;

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Photo Editor" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.stepTitle}>1. Choose size</Text>
        <View style={styles.choiceRow}>
          {PRESETS.map((option) => (
            <Choice
              key={option.key}
              label={option.label}
              detail={option.detail}
              selected={option.key === presetKey}
              disabled={disabled}
              onPress={() => handlePresetChange(option.key)}
            />
          ))}
        </View>

        <Text style={styles.stepTitle}>2. Pick photo</Text>
        <Pressable
          onPress={handlePick}
          disabled={disabled}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.pickButton,
            pressed && !disabled && styles.pickButtonPressed,
            disabled && styles.choiceDisabled,
          ]}
        >
          <Text style={styles.pickButtonLabel}>{picked ? 'Change photo' : 'Pick from gallery'}</Text>
        </Pressable>

        {picked ? (
          <View style={styles.previewWrap}>
            <Image
              source={{ uri: picked.uri }}
              style={[styles.preview, { width: previewWidth, height: previewHeight }]}
              resizeMode="cover"
              accessibilityLabel="Cropped photo preview"
            />
            <Text style={styles.previewMeta}>
              {preset.label} - {preset.width} x {preset.height} px
            </Text>
          </View>
        ) : null}

        {notice ? <Text style={styles.notice}>{notice}</Text> : null}

        <Text style={styles.tip}>Tip: Use a photo with a plain background.</Text>

        <Text style={styles.stepTitle}>3. Target file size</Text>
        <View style={styles.choiceRow}>
          {TARGETS_KB.map((kb) => (
            <Choice
              key={kb}
              label={`${kb}KB`}
              selected={kb === targetKb}
              disabled={disabled}
              onPress={() => {
                if (busy) return;
                setTargetKb(kb);
                setResult(null);
              }}
            />
          ))}
        </View>

        <Pressable
          onPress={handleSave}
          disabled={disabled || !picked}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.saveButton,
            (disabled || !picked) && styles.saveButtonDisabled,
            pressed && !disabled && picked && styles.saveButtonPressed,
          ]}
        >
          {busy ? (
            <ActivityIndicator color={colors.surface} />
          ) : (
            <Text style={styles.saveButtonLabel}>Save</Text>
          )}
        </Pressable>

        {busy ? <Text style={styles.busyText}>Compressing and saving...</Text> : null}

        {result ? (
          <View style={[styles.resultCard, result.metTarget ? styles.resultOk : styles.resultWarn]}>
            <Text style={[styles.resultTitle, result.metTarget ? styles.resultTitleOk : styles.resultTitleWarn]}>
              {result.metTarget
                ? `Saved - ${bytesToKb(result.bytes)}KB (under ${result.targetKb}KB limit)`
                : `Saved - ${bytesToKb(result.bytes)}KB (target ${result.targetKb}KB not reached)`}
            </Text>
            <Text style={styles.resultLine}>
              {result.reduced
                ? `Image size: ${result.width} x ${result.height} px (reduced from the preset size to fit the target)`
                : `Image size: ${result.width} x ${result.height} px`}
            </Text>
            {!result.metTarget ? (
              <Text style={styles.resultWarning}>
                {`This is above the ${result.targetKb}KB target. It is the smallest file this photo can produce.`}
              </Text>
            ) : null}
            <Text style={styles.resultLine}>
              {result.gallery.ok
                ? 'Gallery copy: Pictures/PhotoSizeFixer'
                : result.gallery.reason === 'permission'
                  ? 'Gallery copy skipped - gallery permission not granted. The file is still saved in the app.'
                  : result.gallery.reason === 'empty'
                    ? 'Gallery copy skipped - the gallery stored an empty file, so it was removed. The file is still saved in the app.'
                    : 'Gallery copy skipped - the gallery could not be written to. The file is still saved in the app.'}
            </Text>
            {result.cropped ? (
              <Text style={styles.resultLine}>
                {`Cropped to the ${preset.label} shape before saving.`}
              </Text>
            ) : null}
            <Text style={styles.resultFile}>{`File: ${result.fileName}`}</Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  stepTitle: {
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  choiceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  choice: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    minWidth: 96,
  },
  choiceSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  choicePressed: {
    opacity: 0.7,
  },
  choiceDisabled: {
    opacity: 0.5,
  },
  choiceLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  choiceLabelSelected: {
    color: colors.primary,
  },
  choiceDetail: {
    marginTop: 2,
    fontSize: 12,
    color: colors.textMuted,
  },
  choiceDetailSelected: {
    color: colors.primary,
  },
  pickButton: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  pickButtonPressed: {
    backgroundColor: colors.primarySoft,
  },
  pickButtonLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.primary,
  },
  previewWrap: {
    marginTop: spacing.md,
    alignItems: 'center',
  },
  preview: {
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  previewMeta: {
    marginTop: spacing.sm,
    fontSize: 13,
    color: colors.textMuted,
  },
  notice: {
    marginTop: spacing.md,
    fontSize: 13,
    color: colors.warning,
  },
  tip: {
    marginTop: spacing.md,
    fontSize: 13,
    color: colors.textMuted,
  },
  saveButton: {
    marginTop: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.card,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  saveButtonPressed: {
    opacity: 0.85,
  },
  saveButtonDisabled: {
    backgroundColor: colors.textMuted,
    opacity: 0.5,
  },
  saveButtonLabel: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.surface,
  },
  busyText: {
    marginTop: spacing.sm,
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
  },
  resultCard: {
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.card,
    borderWidth: 1,
  },
  resultOk: {
    backgroundColor: colors.successSoft,
    borderColor: colors.success,
  },
  resultWarn: {
    backgroundColor: colors.warningSoft,
    borderColor: colors.warning,
  },
  resultTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  resultTitleOk: {
    color: colors.success,
  },
  resultTitleWarn: {
    color: colors.warning,
  },
  resultLine: {
    marginTop: spacing.sm,
    fontSize: 13,
    color: colors.text,
  },
  resultWarning: {
    marginTop: spacing.sm,
    fontSize: 13,
    fontWeight: '600',
    color: colors.warning,
  },
  resultFile: {
    marginTop: spacing.sm,
    fontSize: 12,
    color: colors.textMuted,
  },
  errorCard: {
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.error,
    backgroundColor: colors.errorSoft,
  },
  errorText: {
    fontSize: 13,
    color: colors.error,
  },
});
