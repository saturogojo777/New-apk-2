import { useState } from 'react';
import { Platform, StatusBar, StyleSheet, View } from 'react-native';

import HomeScreen from './src/screens/HomeScreen';
import PhotoEditorScreen from './src/screens/PhotoEditorScreen';
import SavedFilesScreen from './src/screens/SavedFilesScreen';
import SignatureEditorScreen from './src/screens/SignatureEditorScreen';
import { colors } from './src/theme';

export default function App() {
  const [screen, setScreen] = useState('home');
  const goHome = () => setScreen('home');

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
      {screen === 'home' && <HomeScreen onOpen={setScreen} />}
      {screen === 'photo' && <PhotoEditorScreen onBack={goHome} />}
      {screen === 'signature' && <SignatureEditorScreen onBack={goHome} />}
      {screen === 'saved' && <SavedFilesScreen onBack={goHome} />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0,
  },
});
