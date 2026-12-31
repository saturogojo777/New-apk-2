import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import ScreenHeader from '../components/ScreenHeader';
import {
  deleteSavedFile,
  describeItem,
  formatItemSize,
  formatSavedAt,
  loadSavedFiles,
  shareSavedFile,
} from '../lib/savedFiles';
import { colors, radius, shadow, spacing, type } from '../theme';

export default function SavedFilesScreen({ onBack }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const next = await loadSavedFiles();
    setItems(next);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function handleShare(item) {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const outcome = await shareSavedFile(item.appPath);
      if (!outcome.ok) {
        setFeedback(
          outcome.reason === 'unavailable'
            ? 'Sharing is not available on this device.'
            : 'Could not open the share sheet.'
        );
      }
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete(item) {
    if (busy) return;
    Alert.alert(
      item.exists ? 'Delete this file?' : 'Remove this entry?',
      item.exists
        ? 'The file is deleted from the app folder and from your gallery.'
        : 'The file is already missing. Only the list entry is removed.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: item.exists ? 'Delete' : 'Remove',
          style: 'destructive',
          onPress: () => handleDelete(item),
        },
      ]
    );
  }

  async function handleDelete(item) {
    setBusy(true);
    setFeedback(null);
    try {
      const outcome = await deleteSavedFile(item);
      await refresh();
      setSelected(null);
      if (item.galleryAssetId && !outcome.galleryDeleted && !outcome.galleryAlreadyGone) {
        setFeedback('Removed from the list, but the gallery copy could not be deleted.');
      } else {
        setFeedback(item.exists ? 'File deleted.' : 'Entry removed.');
      }
    } catch {
      setFeedback('Could not delete this file.');
    } finally {
      setBusy(false);
    }
  }

  if (selected) {
    const backToList = () => {
      setSelected(null);
      setFeedback(null);
    };

    return (
      <View style={styles.screen}>
        {/* The back control lives in the fixed header, not in the scrolling content,
            so it can no longer scroll out of view or be clipped at the top. */}
        <ScreenHeader
          title={selected.exists ? describeItem(selected) : 'File missing'}
          backLabel="Back to list"
          onBack={backToList}
        />
        <ScrollView contentContainerStyle={styles.content}>
          {selected.exists ? (
            <Image
              source={{ uri: selected.appPath }}
              style={[
                styles.fullImage,
                selected.width && selected.height
                  ? { aspectRatio: selected.width / selected.height }
                  : null,
              ]}
              resizeMode="contain"
              accessibilityLabel={describeItem(selected)}
            />
          ) : (
            <View style={styles.missingBox}>
              <Text style={styles.missingTitle}>File missing</Text>
              <Text style={styles.missingText}>
                This file is no longer in the app folder. Only the list entry is left.
              </Text>
            </View>
          )}

          <View style={styles.detailCard}>
            <Text style={styles.detailLine}>{describeItem(selected)}</Text>
            <Text style={styles.detailLine}>{`Size: ${formatItemSize(selected.sizeBytes)}`}</Text>
            <Text style={styles.detailLine}>{`Saved: ${formatSavedAt(selected.savedAt)}`}</Text>
            <Text style={styles.detailFile}>{selected.fileName}</Text>
          </View>

          <View style={styles.actionRow}>
            {selected.exists ? (
              <Pressable
                onPress={() => handleShare(selected)}
                disabled={busy}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.secondaryButton,
                  pressed && styles.buttonPressed,
                  busy && styles.buttonDisabled,
                ]}
              >
                <Text style={styles.secondaryButtonLabel}>Share</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => confirmDelete(selected)}
              disabled={busy}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.dangerButton,
                pressed && styles.buttonPressed,
                busy && styles.buttonDisabled,
              ]}
            >
              <Text style={styles.dangerButtonLabel}>
                {selected.exists ? 'Delete' : 'Remove from list'}
              </Text>
            </Pressable>
          </View>

          {busy ? <ActivityIndicator color={colors.primary} style={styles.spinner} /> : null}

          {feedback ? (
            <View style={styles.feedbackCard}>
              <Text style={styles.feedbackText}>{feedback}</Text>
            </View>
          ) : null}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Saved Files" onBack={onBack} />
      {feedback ? (
        <View style={[styles.feedbackCard, styles.feedbackBanner]}>
          <Text style={styles.feedbackText}>{feedback}</Text>
        </View>
      ) : null}
      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.spinner} />
      ) : items.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No saved files yet.</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => {
                setFeedback(null);
                setSelected(item);
              }}
              accessibilityRole="button"
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            >
              {item.exists ? (
                <Image
                  source={{ uri: item.appPath }}
                  style={styles.thumbnail}
                  resizeMode="contain"
                  accessibilityLabel={describeItem(item)}
                />
              ) : (
                <View style={[styles.thumbnail, styles.thumbnailMissing]}>
                  <Text style={styles.thumbnailMissingText}>Missing</Text>
                </View>
              )}
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>{describeItem(item)}</Text>
                <Text style={styles.rowMeta}>
                  {`${formatItemSize(item.sizeBytes)} - ${formatSavedAt(item.savedAt)}`}
                </Text>
                {!item.exists ? <Text style={styles.rowMissing}>File missing</Text> : null}
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          )}
        />
      )}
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
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.sm + 4,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  emptyText: {
    fontSize: type.body,
    color: colors.textMuted,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 84,
    padding: spacing.sm + 4,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  rowPressed: {
    backgroundColor: colors.primaryPressed,
  },
  thumbnail: {
    width: 64,
    height: 64,
    borderRadius: radius.tile,
    backgroundColor: colors.surfaceMuted,
  },
  thumbnailMissing: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumbnailMissingText: {
    fontSize: type.small,
    color: colors.textMuted,
    textAlign: 'center',
  },
  rowText: {
    flex: 1,
    marginLeft: spacing.sm + 4,
    marginRight: spacing.sm,
  },
  rowTitle: {
    fontSize: type.cardTitle - 2,
    fontWeight: '600',
    color: colors.text,
  },
  rowMeta: {
    marginTop: 3,
    fontSize: type.meta,
    color: colors.textMuted,
  },
  rowMissing: {
    marginTop: 2,
    fontSize: type.meta,
    fontWeight: '600',
    color: colors.warning,
  },
  chevron: {
    fontSize: 26,
    lineHeight: 28,
    color: colors.textMuted,
    paddingHorizontal: spacing.xs,
  },
  fullImage: {
    width: '100%',
    marginTop: spacing.md,
    borderRadius: 16,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  missingBox: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: '#F2D9A8',
    backgroundColor: colors.warningSoft,
  },
  missingTitle: {
    fontSize: type.body,
    fontWeight: '700',
    color: colors.warning,
  },
  missingText: {
    marginTop: spacing.xs,
    fontSize: type.meta,
    lineHeight: 19,
    color: colors.warning,
  },
  detailCard: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    gap: spacing.xs,
    ...shadow.card,
  },
  detailLine: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
  },
  detailFile: {
    marginTop: spacing.xs,
    fontSize: type.small,
    color: colors.textMuted,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm + 4,
    marginTop: spacing.md,
  },
  secondaryButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
    paddingVertical: spacing.sm + 6,
    borderRadius: radius.control,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  secondaryButtonLabel: {
    fontSize: type.body,
    fontWeight: '700',
    color: colors.primary,
  },
  dangerButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
    paddingVertical: spacing.sm + 6,
    borderRadius: radius.control,
    borderWidth: 1.5,
    borderColor: colors.error,
    backgroundColor: colors.errorSoft,
  },
  dangerButtonLabel: {
    fontSize: type.body,
    fontWeight: '700',
    color: colors.error,
  },
  buttonPressed: {
    opacity: 0.8,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  spinner: {
    marginTop: spacing.lg,
  },
  feedbackCard: {
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  feedbackBanner: {
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    marginBottom: 0,
  },
  feedbackText: {
    fontSize: type.meta,
    lineHeight: 19,
    color: colors.text,
  },
});
