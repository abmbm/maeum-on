// [2] 로그인 화면
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { AppButton, Screen, TextField } from "../components";
import { colors, fontSize } from "../constants/theme";
import { getMyProfile, logIn, toKoreanError } from "../services/auth";
export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

    const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert("로그인", "이메일과 비밀번호를 입력해 주세요.");
      return;
    }
    if (loading) return;
    setLoading(true);
    try {
      await logIn(email, password);
      // 민감정보 동의를 안 했으면 동의 화면으로, 했으면 홈으로
      const profile = await getMyProfile();
      router.replace(profile?.consent ? "/home" : "/consent");
    } catch (e) {
      Alert.alert("로그인 실패", toKoreanError(e));
    } finally {
      setLoading(false);
    }
  };

  const handleSocial = (name: string) => Alert.alert(`${name} 로그인`, "준비 중인 기능이에요.");

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.top}>
            <Text style={styles.title}>반가워요!</Text>
            <Text style={styles.sub}>당신의 마음을 기록하는 공간, 마음온입니다.</Text>
          </View>

          <View style={styles.form}>
            <TextField
              label="이메일"
              placeholder="example@email.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TextField
              label="비밀번호"
              placeholder="비밀번호를 입력하세요"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
           <AppButton label={loading ? "로그인 중..." : "로그인"} onPress={handleLogin} style={{ marginTop: 8 }} />
            <View style={styles.signupRow}>
              <Text style={styles.signupText}>아직 회원이 아니신가요?</Text>
              <Pressable onPress={() => router.push("/signup")} hitSlop={8}>
                <Text style={styles.signupLink}>회원가입</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.social}>
            <View style={styles.dividerRow}>
              <View style={styles.line} />
              <Text style={styles.dividerText}>간편 로그인</Text>
              <View style={styles.line} />
            </View>
            <View style={styles.socialButtons}>
              <Pressable style={styles.socialBtn} onPress={() => handleSocial("카카오")} accessibilityLabel="카카오 로그인">
                <Ionicons name="chatbubble" size={18} color={colors.text} />
              </Pressable>
              <Pressable style={styles.socialBtn} onPress={() => handleSocial("Google")} accessibilityLabel="구글 로그인">
                <Ionicons name="logo-google" size={18} color={colors.text} />
              </Pressable>
              <Pressable style={styles.socialBtn} onPress={() => handleSocial("Apple")} accessibilityLabel="애플 로그인">
                <Ionicons name="logo-apple" size={20} color={colors.text} />
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, paddingTop: 8 }, // 탭 화면들과 같은 여백
  top: { gap: 8 },
  title: { fontSize: fontSize.title + 2, fontWeight: "800", color: colors.text },
  sub: { fontSize: fontSize.body, color: colors.textSub, lineHeight: 22 },
  form: { marginTop: 40, gap: 16 },
  signupRow: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 4 },
  signupText: { fontSize: fontSize.small, color: colors.textSub },
  signupLink: { fontSize: fontSize.small, fontWeight: "700", color: colors.text, textDecorationLine: "underline" },
  social: { marginTop: "auto", paddingTop: 40, gap: 16 },
  dividerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { fontSize: fontSize.tiny, color: colors.textMuted },
  socialButtons: { flexDirection: "row", justifyContent: "center", gap: 16 },
  socialBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
});
