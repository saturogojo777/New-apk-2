import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import AppIcon from '../components/AppIcon';
import { colors, radius, shadow, spacing, type } from '../theme';

// Card labels follow the approved design (concept A, home-a.png).
const CARDS = [
  {
    key: 'photo',
    icon: 'photo',
    title: 'Photo Resize',
    subtitle: 'Make photo under 300KB, 100KB or 50KB',
  },
  {
    key: 'signature',
    icon: 'signature',
    title: 'Signature',
    subtitle: 'Clean signature background and reduce size',
  },
  {
    key: 'saved',
    icon: 'folder',
    title: 'Saved Files',
    subtitle: 'View your saved photos and signatures',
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
            <AppIcon name={card.icon} size={28} />
            <View style={styles.cardText}>
              <Text style={styles.cardTitle}>{card.title}</Text>
              <Text style={styles.cardSubtitle}>{card.subtitle}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  title: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    marginTop: spacing.sm,
    fontSize: type.body,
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
    padding: spacing.md,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    minHeight: 96,
    ...shadow.card,
  },
  cardPressed: {
    backgroundColor: colors.primaryPressed,
  },
  cardText: {
    flex: 1,
    marginLeft: spacing.md,
    marginRight: spacing.sm,
  },
  cardTitle: {
    fontSize: type.cardTitle,
    fontWeight: '700',
    color: colors.text,
  },
  cardSubtitle: {
    marginTop: 3,
    fontSize: 14,
    lineHeight: 19,
    color: colors.textMuted,
  },
  chevron: {
    fontSize: 26,
    lineHeight: 28,
    color: colors.textMuted,
  },
});
