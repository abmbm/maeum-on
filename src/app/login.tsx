// [2] 로그인 화면
// 12/10 수정
// - 위 여백을 늘리고 맨 위에 온이 로고를 넣었어요 (전에는 글자가 상태표시줄에 너무 붙어 있었음)
// - 간편 로그인(카카오·구글·애플) 버튼 삭제 - 실제로 안 되는 기능이라 시연 때 헷갈림
// - 비밀번호 👁 보기/숨기기 (TextField가 알아서 붙여 줘요)
// - 안내 문구: 팝업(Alert) 대신 해당 입력칸 바로 아래 빨간 글씨
import { router } from "expo-router";
import { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppButton, Screen, TextField } from "../components";
import { colors, fontSize } from "../constants/theme";
import { getMyProfile, logIn, toKoreanError } from "../services/auth";

// 이메일 모양 검사 (아이디@주소.끝). 정확한 확인은 Firebase가 한 번 더 해요
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Errors = { email?: string; password?: string; form?: string };

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (loading) return;
    // 1) 화면에서 먼저 검사 → 문제가 있는 칸 아래에 문구
    const next: Errors = {};
    if (!email.trim()) next.email = "이메일을 입력해 주세요.";
    else if (!EMAIL_RE.test(email.trim()))
      next.email = "이메일 형식이 올바르지 않아요. (예: name@email.com)";
    if (!password) next.password = "비밀번호를 입력해 주세요.";
    setErrors(next);
    if (next.email || next.password) return;

    // 2) Firebase 로그인
    setLoading(true);
    try {
      await logIn(email.trim(), password);
      // 민감정보 동의를 안 했으면 동의 화면으로, 했으면 홈으로
      const profile = await getMyProfile();
      router.replace(profile?.consent ? "/home" : "/consent");
    } catch (e) {
      const code = (e as { code?: string })?.code ?? "";
      // 이메일 형식 문제는 이메일 칸 아래, 나머지는 로그인 버튼 아래에
      if (code === "auth/invalid-email") setErrors({ email: toKoreanError(e) });
      else setErrors({ form: toKoreanError(e) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.top}>
          <Image
            source={require("../../assets/images/maeumon-logo.png")}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="마음온 로고"
          />
          <Text style={styles.title}>반가워요!</Text>
          <Text style={styles.sub}>당신의 마음을 기록하는 공간, 마음온입니다.</Text>
        </View>

        <View style={styles.form}>
          <TextField
            label="이메일"
            placeholder="example@email.com"
            value={email}
            onChangeText={(t) => {
              setEmail(t);
              if (errors.email || errors.form)
                setErrors({ ...errors, email: undefined, form: undefined });
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            error={errors.email}
          />
          <TextField
            label="비밀번호"
            placeholder="비밀번호를 입력하세요"
            value={password}
            onChangeText={(t) => {
              setPassword(t);
              if (errors.password || errors.form)
                setErrors({ ...errors, password: undefined, form: undefined });
            }}
            secureTextEntry
            autoComplete="password"
            error={errors.password}
          />
          {/* 로그인 실패 문구 (이메일·비밀번호가 틀림, 인터넷 문제 등) */}
          {!!errors.form && <Text style={styles.formError}>{errors.form}</Text>}
          <AppButton
            label={loading ? "로그인 중..." : "로그인"}
            onPress={handleLogin}
            disabled={loading}
            style={{ marginTop: 8 }}
          />
          <View style={styles.signupRow}>
            <Text style={styles.signupText}>아직 회원이 아니신가요?</Text>
            <Pressable onPress={() => router.push("/signup")} hitSlop={8}>
              <Text style={styles.signupLink}>회원가입</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // 12/10: 위 여백 8 → 48 (상태표시줄 아래로 충분히 띄우기)
  container: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 48, paddingBottom: 24 },
  top: { gap: 8 },
  logo: { width: 84, height: 84, marginBottom: 12, marginLeft: -6 },
  title: { fontSize: fontSize.title + 2, fontWeight: "800", color: colors.text },
  sub: { fontSize: fontSize.body, color: colors.textSub, lineHeight: 22 },
  form: { marginTop: 40, gap: 16 },
  formError: { fontSize: fontSize.small, color: colors.danger, textAlign: "center" },
  signupRow: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 4 },
  signupText: { fontSize: fontSize.small, color: colors.textSub },
  signupLink: {
    fontSize: fontSize.small,
    fontWeight: "700",
    color: colors.text,
    textDecorationLine: "underline",
  },
});
