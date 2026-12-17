import { Tabs } from 'expo-router';
import { ColorValue } from 'react-native';
import { Icon, IconName } from '../../components/ui';
import { font, useTheme } from '../../lib/theme';

const tab = (active: IconName, inactive: IconName) => {
  const TabIcon = ({ color, focused }: { color: ColorValue; focused: boolean }) => (
    <Icon name={focused ? active : inactive} size={24} color={color} />
  );
  TabIcon.displayName = `TabIcon-${active}`;
  return TabIcon;
};

export default function TabsLayout() {
  const t = useTheme();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: t.brand,
      tabBarInactiveTintColor: t.inkMuted,
      tabBarStyle: { backgroundColor: t.card, borderTopColor: t.line },
      tabBarLabelStyle: { fontFamily: font.medium, fontSize: 11 },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Mapa', tabBarIcon: tab('map', 'map-outline') }} />
      <Tabs.Screen name="asistente" options={{ title: 'Asistente', tabBarIcon: tab('chatbubble-ellipses', 'chatbubble-ellipses-outline') }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil', tabBarIcon: tab('person-circle', 'person-circle-outline') }} />
    </Tabs>
  );
}
