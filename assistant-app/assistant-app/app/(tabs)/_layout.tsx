import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts } from '../../src/theme';
import { t } from '../../src/i18n/ar';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const icon = (name: IconName) => ({ color, size }: { color: string; size: number }) =>
  <Ionicons name={name} size={size} color={color} />;

// شريط التبويب في الأسفل ليسهل الوصول إليه بإبهام واحد
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: fonts.bold, color: colors.ink },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12 },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line, height: 64, paddingTop: 6 },
      }}
    >
      <Tabs.Screen name="chat" options={{ title: t.tabs.chat, tabBarIcon: icon('chatbubble-ellipses-outline') }} />
      <Tabs.Screen name="tasks" options={{ title: t.tabs.tasks, tabBarIcon: icon('checkmark-circle-outline') }} />
      <Tabs.Screen name="notes" options={{ title: t.tabs.notes, tabBarIcon: icon('document-text-outline') }} />
      <Tabs.Screen name="settings" options={{ title: t.tabs.settings, tabBarIcon: icon('settings-outline') }} />
    </Tabs>
  );
}
