import { Redirect, Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFlat } from "@/state/flat";
import { FONT, useColors } from "@/theme";
import { Icon, type IconName } from "@/ui";

const TABS: [name: string, title: string, icon: IconName][] = [
  ["index", "الشقة", "home-outline"],
  ["budget", "الميزانية", "wallet-outline"],
  ["estimate", "المقايسة", "document-text-outline"],
  ["settings", "الإعدادات", "settings-outline"],
];

/** التابات تحت (زي الموقع على الموبايل) */
export default function TabsLayout() {
  const { flat } = useFlat();
  const c = useColors();
  const insets = useSafeAreaInsets();
  if (!flat) return <Redirect href="/start" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.blue,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { backgroundColor: c.card, borderTopColor: c.line, height: 62 + insets.bottom, paddingTop: 6 },
        tabBarLabelStyle: { fontFamily: FONT.medium, fontSize: 12, lineHeight: 18 },
        sceneStyle: { backgroundColor: c.ground },
      }}
    >
      {TABS.map(([name, title, icon]) => (
        <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color }) => <Icon name={icon} color={String(color)} /> }} />
      ))}
    </Tabs>
  );
}
