import { StyleSheet, View } from 'react-native';

import ScreenHeader from '../components/ScreenHeader';
import { colors } from '../theme';

export default function SavedFilesScreen({ onBack }) {
  return (
    <View style={styles.screen}>
      <ScreenHeader title="Saved Files" onBack={onBack} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
