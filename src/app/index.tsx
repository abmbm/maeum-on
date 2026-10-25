// [1] 스플래시 화면: 1.5초 보여준 뒤 로그인 화면으로 이동
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Screen } from "../components";
import { colors, fontSize, radius } from "../constants/theme";

export default function SplashScreen() {
  useEffect(() => {
    const timer = setTimeout(() => router.replace("/login"), 1500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Screen>
      <View style={styles.center}>
        {/* TODO: 로고 이미지가 나오면 이 아이콘 자리를 교체하세요 */}
        <View style={styles.logo}>
          <Ionicons name="leaf" size={36} color={colors.textSub} />
        </View>
        <Text style={styles.name}>마음온</Text>
        <Text style={styles.slogan}>오늘의 마음에 불을 켜다</Text>
      </View>
      <Text style={styles.footer}>© 2026 MaeumOn. All rights reserved.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 6 },
  logo: {
    width: 80,
    height: 80,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceStrong,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  name: { fontSize: fontSize.display, fontWeight: "800", color: colors.text },
  slogan: { fontSize: fontSize.small, color: colors.textSub },
  footer: { textAlign: "center", fontSize: fontSize.tiny, color: colors.textMuted, marginBottom: 16 },
});
