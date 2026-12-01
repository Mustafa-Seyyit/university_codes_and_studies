import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { usePalette } from '../src/ui/theme';

export const unstable_settings = { initialRouteName: '(tabs)' };

export default function RootLayout() {
  const palette = usePalette();
  const scheme = useColorScheme();
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{
        contentStyle: { backgroundColor: palette.background },
        headerStyle: { backgroundColor: palette.background },
        headerTintColor: palette.ink,
        headerTitleStyle: { fontWeight: '700' },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        headerBackButtonMenuEnabled: false,
      }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="yeni-bildirim" options={{ title: 'Yeni bildirim' }} />
        <Stack.Screen name="bildirim/[id]" options={{ title: 'Bildirim detayı' }} />
        <Stack.Screen name="bildirim/duzenle" options={{ title: 'Bildirimi düzenle' }} />
      </Stack>
    </>
  );
}
