import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, spacing, type } from '../theme';

/**
 * Fixed screen header (concept A): white bar with a blue "Back" link on the first
 * line and the screen title underneath, separated from the content by a hairline.
 * It never scrolls, so the back control can never be clipped.
 */
export default function ScreenHeader({ title, onBack, backLabel = 'Back' }) {
  return (
    <View style={styles.header}>
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel={backLabel}
        hitSlop={spacing.md}
        style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}
      >
        <Text style={styles.backChevron}>‹</Text>
        <Text style={styles.backLabel}>{backLabel}</Text>
      </Pressable>
      <Text style={styles.title}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    backgroundColor: colors.surface,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    minHeight: 32,
  },
  backButtonPressed: {
    opacity: 0.55,
  },
  backChevron: {
    fontSize: 22,
    lineHeight: 24,
    fontWeight: '600',
    color: colors.primary,
    marginRight: 2,
    marginTop: -2,
  },
  backLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.primary,
  },
  title: {
    marginTop: spacing.xs,
    fontSize: type.screenTitle,
    fontWeight: '700',
    color: colors.text,
  },
});
