// [1] 스플래시 화면: 1.5초 보여준 뒤 로그인 상태에 따라 홈/동의/로그인으로 이동
import { router } from "expo-router";
import { useEffect } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Screen } from "../components";
import { colors, fontSize } from "../constants/theme";
import { getMyProfile, watchAuth } from "../services/auth";

export default function SplashScreen() {
    useEffect(() => {
    let cancelled = false; // 화면이 사라진 뒤에는 이동하지 않게

    // 1.5초 기다리기
    const wait = new Promise<void>((resolve) => setTimeout(resolve, 1500));

    // 로그인 상태 한 번만 확인하기 (저장된 로그인 정보를 불러오는 데 시간이 조금 걸림)
    const checkLogin = new Promise<boolean>((resolve) => {
      const stop = watchAuth((user) => {
        stop();
        resolve(user !== null);
      });
    });

    Promise.all([wait, checkLogin]).then(async ([, loggedIn]) => {
      if (cancelled) return;
      if (!loggedIn) {
        router.replace("/login");
        return;
      }
      try {
        // 로그인은 됐는데 동의를 안 했으면 동의 화면으로
        const profile = await getMyProfile();
        if (!cancelled) router.replace(profile?.consent ? "/home" : "/consent");
      } catch {
        if (!cancelled) router.replace("/login");
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Screen>
      <View style={styles.center}>
        {/* 마음온 로고 (구름 캐릭터, 앱 아이콘과 같은 그림) */}
        <Image
          source={require("../../assets/images/maeumon-logo.png")}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="마음온 로고"
        />
        <Text style={styles.name}>마음온</Text>
        <Text style={styles.slogan}>오늘의 마음에 불을 켜다</Text>
      </View>
      <Text style={styles.footer}>© 2026 MaeumOn. All rights reserved.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 6 },
  logo: { width: 150, height: 110, marginBottom: 12 },
  name: { fontSize: fontSize.display, fontWeight: "800", color: colors.text },
  slogan: { fontSize: fontSize.small, color: colors.textSub },
  footer: { textAlign: "center", fontSize: fontSize.tiny, color: colors.textMuted, marginBottom: 16 },
});
