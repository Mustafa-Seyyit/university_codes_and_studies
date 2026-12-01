import { Tabs } from 'expo-router';
import { Icon } from '../../src/ui/components';
import { usePalette } from '../../src/ui/theme';

const tabIcon = name => function TabIcon({ color, size }) {
  return <Icon name={name} color={color} size={size} />;
};

export default function TabsLayout() {
  const palette = usePalette();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: palette.accent,
      tabBarInactiveTintColor: palette.muted,
      tabBarStyle: { backgroundColor: palette.surface, borderTopColor: palette.border },
      tabBarLabelStyle: { fontWeight: '700' },
      sceneStyle: { backgroundColor: palette.background },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Özet', tabBarIcon: tabIcon('space-dashboard') }} />
      <Tabs.Screen name="bildirimler" options={{ title: 'Bildirimler', tabBarIcon: tabIcon('format-list-bulleted') }} />
      <Tabs.Screen name="kampus-haritasi" options={{ title: 'Harita', tabBarIcon: tabIcon('map') }} />
      <Tabs.Screen name="istatistik" options={{ title: 'İstatistik', tabBarIcon: tabIcon('bar-chart') }} />
    </Tabs>
  );
}
