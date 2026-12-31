// Design tokens — concept A ("clean light"): white cards on a cool grey-white
// background with one blue accent. Values match design-concepts/home-a.png.
export const colors = {
  background: '#F4F7FC',
  surface: '#FFFFFF',
  surfaceMuted: '#F7F9FD',
  border: '#E4EAF2',
  divider: '#EDF1F7',
  text: '#14202E',
  textMuted: '#5A6B7B',
  primary: '#1B5FE0',
  primarySoft: '#E6EFFD',
  primaryPressed: '#D5E4FC',
  success: '#14603F',
  successSoft: '#E5F5EC',
  warning: '#8A5300',
  warningSoft: '#FFF4E0',
  error: '#A3231B',
  errorSoft: '#FCEAE8',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radius = {
  card: 18,
  control: 14,
  tile: 14,
  pill: 999,
};

// Soft card shadow used by every raised surface (Android reads `elevation`).
export const shadow = {
  card: {
    shadowColor: '#0B2A5B',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  button: {
    shadowColor: '#1B5FE0',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
};

// Typography scale, kept in one place so all four screens stay consistent.
export const type = {
  screenTitle: 28,
  sectionTitle: 16,
  cardTitle: 18,
  body: 15,
  meta: 13,
  small: 12,
};
