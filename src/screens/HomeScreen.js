import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '../theme';

const CARDS = [
  {
    key: 'photo',
    title: 'Photo Editor',
    subtitle: 'Crop, resize and compress a photo.',
  },
  {
    key: 'signature',
    title: 'Signature Editor',
    subtitle: 'White background, resize and compress.',
  },
  {
    key: 'saved',
    title: 'Saved Files',
    subtitle: 'Files this app has saved.',
  },
];

export default function HomeScreen({ onOpen }) {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>Photo Size Fixer Pakistan</Text>
      <Text style={styles.subtitle}>
        Resize photos and signatures for Pak-ID, CNIC, passport and job forms. Works offline.
      </Text>

      <View style={styles.cards}>
        {CARDS.map((card) => (
          <Pressable
            key={card.key}
            onPress={() => onOpen(card.key)}
            accessibilityRole="button"
            accessibilityLabel={card.title}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
          >
            <View style={styles.cardText}>
              <Text style={styles.cardTitle}>{card.title}</Text>
              <Text style={styles.cardSubtitle}>{card.subtitle}</Text>
            </View>
            <Text style={styles.chevron}>{'>'}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.md,
    paddingTop: spacing.lg,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    marginTop: spacing.sm,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textMuted,
  },
  cards: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    minHeight: 76,
  },
  cardPressed: {
    backgroundColor: colors.primarySoft,
  },
  cardText: {
    flexShrink: 1,
    paddingRight: spacing.md,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  },
  cardSubtitle: {
    marginTop: spacing.xs,
    fontSize: 14,
    color: colors.textMuted,
  },
  chevron: {
    fontSize: 22,
    color: colors.textMuted,
  },
});
