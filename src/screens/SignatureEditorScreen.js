import { useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import ScreenHeader from '../components/ScreenHeader';
import { addSavedRecord, buildFileName, copyIntoAppFolder } from '../lib/fileStorage';
import { saveToGallery } from '../lib/gallery';
import { bytesToKb, compressToTarget, targetToBytes } from '../lib/imageCompression';
import {
  SIGNATURE_SIZE,
  discardProcessed,
  processSignature,
} from '../lib/signatureProcessing';
import { colors, radius, shadow, spacing, type } from '../theme';

const TARGETS_KB = [50, 100, 300];

function Choice({ label, selected, disabled, onPress }) {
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
    </Pressable>
  );
}

export default function SignatureEditorScreen({ onBack }) {
  const [before, setBefore] = useState(null);
  const [processed, setProcessed] = useState(null);
  const [targetKb, setTargetKb] = useState(50);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const busy = processing || saving;

  async function handlePick() {
    if (busy) return;
    setError(null);
    setResult(null);

    let pickerResult;
    try {
      pickerResult = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [3, 1],
        quality: 1,
        exif: false,
      });
    } catch (pickError) {
      setError(`Could not open the photo. ${String(pickError?.message ?? pickError)}`);
      return;
    }

    if (pickerResult.canceled || !pickerResult.assets?.length) return;

    const asset = pickerResult.assets[0];
    if (processed) discardProcessed(processed.uri);
    setBefore(asset);
    setProcessed(null);
    setProcessing(true);

    try {
      const output = await processSignature(asset.uri);
      setProcessed(output);
    } catch (processError) {
      setError(
        `Could not make the background white. ${String(processError?.message ?? processError)}`
      );
    } finally {
      setProcessing(false);
    }
  }

  async function handleSave() {
    if (busy || !processed) return;
    setSaving(true);
    setError(null);
    setResult(null);

    try {
      const targetBytes = targetToBytes(targetKb);
      // Same compression loop as the Photo Editor — not reimplemented here.
      const compressed = await compressToTarget(processed.uri, SIGNATURE_SIZE, targetBytes);
      const fileName = buildFileName('signature', `${SIGNATURE_SIZE.width}x${SIGNATURE_SIZE.height}`);
      // copyIntoAppFolder awaits the write (File.copy is async) and returns the real size.
      const { file: appFile, bytes: savedBytes } = await copyIntoAppFolder(
        compressed.uri,
        fileName
      );
      // The gallery asset is created only after the file is complete on disk.
      const gallery = await saveToGallery(appFile.uri);

      await addSavedRecord({
        id: fileName,
        fileName,
        type: 'Signature',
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
        reduced:
          compressed.width !== SIGNATURE_SIZE.width ||
          compressed.height !== SIGNATURE_SIZE.height,
        metTarget: savedBytes <= targetBytes,
        gallery,
      });
    } catch (saveError) {
      setError(`Could not save the signature. ${String(saveError?.message ?? saveError)}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Signature Editor" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.stepTitle}>1. Pick signature</Text>
        <Pressable
          onPress={handlePick}
          disabled={busy}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.pickButton,
            pressed && !busy && styles.pickButtonPressed,
            busy && styles.choiceDisabled,
          ]}
        >
          <Text style={styles.pickButtonLabel}>
            {before ? 'Change signature' : 'Pick from gallery'}
          </Text>
        </Pressable>

        {before ? (
          <View style={styles.previewRow}>
            <View style={styles.previewColumn}>
              <Text style={styles.previewLabel}>Before</Text>
              <Image
                source={{ uri: before.uri }}
                style={styles.preview}
                resizeMode="contain"
                accessibilityLabel="Signature before processing"
              />
            </View>
            <View style={styles.previewColumn}>
              <Text style={styles.previewLabel}>After (white background)</Text>
              {processed ? (
                <Image
                  source={{ uri: processed.uri }}
                  style={styles.preview}
                  resizeMode="contain"
                  accessibilityLabel="Signature after processing"
                />
              ) : (
                <View style={styles.previewPlaceholder}>
                  {processing ? (
                    <ActivityIndicator color={colors.primary} />
                  ) : (
                    <Text style={styles.previewPlaceholderText}>Not processed</Text>
                  )}
                </View>
              )}
            </View>
          </View>
        ) : null}

        <Text style={styles.tip}>
          Tip: Sign on plain white paper with a dark pen for best result.
        </Text>

        <Text style={styles.stepTitle}>2. Target file size</Text>
        <View style={styles.choiceRow}>
          {TARGETS_KB.map((kb) => (
            <Choice
              key={kb}
              label={`${kb}KB`}
              selected={kb === targetKb}
              disabled={busy}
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
          disabled={busy || !processed}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.saveButton,
            (busy || !processed) && styles.saveButtonDisabled,
            pressed && !busy && processed && styles.saveButtonPressed,
          ]}
        >
          {saving ? (
            <ActivityIndicator color={colors.surface} />
          ) : (
            <Text style={styles.saveButtonLabel}>Save</Text>
          )}
        </Pressable>

        {saving ? <Text style={styles.busyText}>Compressing and saving...</Text> : null}

        {result ? (
          <View style={[styles.resultCard, result.metTarget ? styles.resultOk : styles.resultWarn]}>
            <Text
              style={[
                styles.resultTitle,
                result.metTarget ? styles.resultTitleOk : styles.resultTitleWarn,
              ]}
            >
              {result.metTarget
                ? `Saved - ${bytesToKb(result.bytes)}KB (under ${result.targetKb}KB limit)`
                : `Saved - ${bytesToKb(result.bytes)}KB (target ${result.targetKb}KB not reached)`}
            </Text>
            <Text style={styles.resultLine}>
              {result.reduced
                ? `Image size: ${result.width} x ${result.height} px (reduced from 600 x 200 px to fit the target)`
                : `Image size: ${result.width} x ${result.height} px`}
            </Text>
            {!result.metTarget ? (
              <Text style={styles.resultWarning}>
                {`This is above the ${result.targetKb}KB target. It is the smallest file this signature can produce.`}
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
    marginBottom: spacing.sm + 2,
    fontSize: type.sectionTitle,
    fontWeight: '700',
    color: colors.text,
  },
  choiceRow: {
    flexDirection: 'row',
    gap: spacing.sm + 4,
  },
  choice: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
    paddingVertical: spacing.sm + 4,
    borderRadius: radius.control,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  choiceSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  choicePressed: {
    opacity: 0.75,
  },
  choiceDisabled: {
    opacity: 0.5,
  },
  choiceLabel: {
    fontSize: type.body,
    fontWeight: '600',
    color: colors.text,
  },
  choiceLabelSelected: {
    fontWeight: '700',
    color: colors.primary,
  },
  pickButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
    paddingVertical: spacing.sm + 6,
    borderRadius: radius.control,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  pickButtonPressed: {
    backgroundColor: colors.primarySoft,
  },
  pickButtonLabel: {
    fontSize: type.body,
    fontWeight: '700',
    color: colors.primary,
  },
  previewRow: {
    flexDirection: 'row',
    gap: spacing.sm + 4,
    marginTop: spacing.md,
  },
  previewColumn: {
    flex: 1,
  },
  previewLabel: {
    marginBottom: spacing.xs + 2,
    fontSize: type.meta,
    color: colors.textMuted,
  },
  preview: {
    width: '100%',
    aspectRatio: 3,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  previewPlaceholder: {
    width: '100%',
    aspectRatio: 3,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  previewPlaceholderText: {
    fontSize: type.small,
    color: colors.textMuted,
  },
  tip: {
    marginTop: spacing.md,
    fontSize: type.meta,
    lineHeight: 19,
    color: colors.textMuted,
  },
  saveButton: {
    marginTop: spacing.lg,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
    backgroundColor: colors.primary,
    ...shadow.button,
  },
  saveButtonPressed: {
    opacity: 0.9,
  },
  saveButtonDisabled: {
    backgroundColor: '#B9C6D8',
    shadowOpacity: 0,
    elevation: 0,
  },
  saveButtonLabel: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.surface,
  },
  busyText: {
    marginTop: spacing.sm,
    fontSize: type.meta,
    color: colors.textMuted,
    textAlign: 'center',
  },
  resultCard: {
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.card,
    borderWidth: 1,
    ...shadow.card,
  },
  resultOk: {
    backgroundColor: colors.successSoft,
    borderColor: '#BFE3CE',
  },
  resultWarn: {
    backgroundColor: colors.warningSoft,
    borderColor: '#F2D9A8',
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
    fontSize: type.meta,
    lineHeight: 19,
    color: colors.text,
  },
  resultWarning: {
    marginTop: spacing.sm,
    fontSize: type.meta,
    fontWeight: '600',
    color: colors.warning,
  },
  resultFile: {
    marginTop: spacing.sm,
    fontSize: type.small,
    color: colors.textMuted,
  },
  errorCard: {
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: '#F3C9C4',
    backgroundColor: colors.errorSoft,
  },
  errorText: {
    fontSize: type.meta,
    lineHeight: 19,
    color: colors.error,
  },
});
