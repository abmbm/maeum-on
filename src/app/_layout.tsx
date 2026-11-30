// 앱의 가장 바깥 틀. 모든 화면이 이 안에서 열려요.
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import AppLockGate from "../components/AppLockGate";
import { colors } from "../constants/theme";
import { AppStoreProvider } from "../store/AppStore";

export default function RootLayout() {
  return (
    <AppStoreProvider>
      <StatusBar style="dark" />
      {/* 앱 잠금이 켜져 있으면 화면 전체를 가리고 지문·PIN 확인을 받아요 */}
      <AppLockGate>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
          {/* 아래에서 위로 올라오는 작성 화면들 */}
          <Stack.Screen name="diary/new" options={{ presentation: "modal" }} />
          <Stack.Screen name="counseling/new" options={{ presentation: "modal" }} />
          <Stack.Screen name="review/new" options={{ presentation: "modal" }} />
        </Stack>
      </AppLockGate>
    </AppStoreProvider>
  );
}
