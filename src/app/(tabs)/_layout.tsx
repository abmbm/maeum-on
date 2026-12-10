// 하단 탭 바: 홈 / 기록 / 지도 / 마이
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import type { ColorValue } from "react-native";
import { colors } from "../../constants/theme";

type IconName = keyof typeof Ionicons.glyphMap;

function tabIcon(active: IconName, inactive: IconName) {
  return ({ color, focused }: { color: ColorValue; focused: boolean }) => (
    <Ionicons name={focused ? active : inactive} size={22} color={color as string} />
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.tabActive,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarStyle: { borderTopColor: colors.border, backgroundColor: colors.bg }, // 아래 탭 줄도 화면 배경색과 같게
      }}
    >
      <Tabs.Screen name="home" options={{ title: "홈", tabBarIcon: tabIcon("home", "home-outline") }} />
      <Tabs.Screen
        name="records"
        options={{ title: "기록", tabBarIcon: tabIcon("document-text", "document-text-outline") }}
      />
      <Tabs.Screen name="map" options={{ title: "지도", tabBarIcon: tabIcon("map", "map-outline") }} />
      <Tabs.Screen name="my" options={{ title: "마이", tabBarIcon: tabIcon("person", "person-outline") }} />
    </Tabs>
  );
}
