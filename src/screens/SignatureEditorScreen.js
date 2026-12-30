import { StyleSheet, View } from 'react-native';

import ScreenHeader from '../components/ScreenHeader';
import { colors } from '../theme';

export default function SignatureEditorScreen({ onBack }) {
  return (
    <View style={styles.screen}>
      <ScreenHeader title="Signature Editor" onBack={onBack} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
