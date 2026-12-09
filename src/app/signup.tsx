// [3] 회원가입 화면 (와이어프레임에 없어서 로그인 화면 스타일로 만들었어요)
// 12/10 수정
// - 위 여백 늘림 (뒤로가기 아래 제목이 너무 붙어 있었음)
// - 비밀번호·비밀번호 확인 칸에 👁 보기/숨기기 (TextField가 알아서 붙여 줘요)
// - 안내 문구: 팝업(Alert) 대신 문제가 있는 입력칸 바로 아래 빨간 글씨
//   (닉네임 없음/10자 초과, 이메일 형식, 비밀번호 6자 미만, 비밀번호 확인 불일치, 이미 가입된 이메일)
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { AppButton, Header, Screen, TextField } from "../components";
import { colors, fontSize } from "../constants/theme";
import { signUp, toKoreanError } from "../services/auth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // 아이디@주소.끝 모양인지
const NICKNAME_MAX = 10; // 마이페이지 닉네임 수정과 같은 길이 제한
const PASSWORD_MIN = 6; // Firebase 최소 길이

type Field = "nickname" | "email" | "password" | "passwordCheck" | "form";
type Errors = Partial<Record<Field, string>>;

export default function SignupScreen() {
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordCheck, setPasswordCheck] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);

  // 칸에 다시 입력하면 그 칸의 문구는 지워요
  const clear = (field: Field) => {
    if (errors[field] || errors.form) setErrors({ ...errors, [field]: undefined, form: undefined });
  };

  // 화면에서 먼저 검사 → 문제 있는 칸마다 문구
  const validate = (): Errors => {
    const next: Errors = {};
    const name = nickname.trim();
    if (!name) next.nickname = "닉네임을 입력해 주세요.";
    else if (name.length > NICKNAME_MAX)
      next.nickname = `닉네임은 ${NICKNAME_MAX}자까지 쓸 수 있어요.`;

    if (!email.trim()) next.email = "이메일을 입력해 주세요.";
    else if (!EMAIL_RE.test(email.trim()))
      next.email = "이메일 형식이 올바르지 않아요. (예: name@email.com)";

    if (!password) next.password = "비밀번호를 입력해 주세요.";
    else if (password.length < PASSWORD_MIN)
      next.password = `비밀번호가 너무 짧아요. ${PASSWORD_MIN}자 이상 입력해 주세요.`;

    if (!passwordCheck) next.passwordCheck = "비밀번호를 한 번 더 입력해 주세요.";
    else if (password !== passwordCheck) next.passwordCheck = "비밀번호가 서로 달라요.";
    return next;
  };

  const handleNext = async () => {
    if (loading) return;
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    try {
      // 계정 생성 + users/{uid}에 닉네임·가입일 저장 (가입하면 자동으로 로그인 상태)
      await signUp(email.trim(), password, nickname.trim());
      // replace: 동의 화면에서 뒤로가기 했을 때 회원가입 화면으로 돌아오지 않게
      router.replace("/consent");
    } catch (e) {
      const code = (e as { code?: string })?.code ?? "";
      const message = toKoreanError(e);
      // Firebase가 알려준 문제도 해당 칸 아래에 보여줘요
      if (code === "auth/email-already-in-use" || code === "auth/invalid-email")
        setErrors({ email: message });
      else if (code === "auth/weak-password") setErrors({ password: message });
      else setErrors({ form: message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <Header />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 8 }}>
          <Text style={styles.title}>마음온과 함께 시작해요</Text>
          <Text style={styles.sub}>기록을 안전하게 보관할 계정을 만들어 주세요.</Text>
        </View>
        <View style={styles.form}>
          <TextField
            label="닉네임"
            placeholder={`앱에서 불릴 이름 (${NICKNAME_MAX}자까지)`}
            value={nickname}
            onChangeText={(t) => {
              setNickname(t);
              clear("nickname");
            }}
            maxLength={NICKNAME_MAX + 5} // 넘치면 문구로 알려 주려고 조금 여유
            error={errors.nickname}
          />
          <TextField
            label="이메일"
            placeholder="example@email.com"
            value={email}
            onChangeText={(t) => {
              setEmail(t);
              clear("email");
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            error={errors.email}
          />
          <TextField
            label="비밀번호"
            placeholder={`${PASSWORD_MIN}자 이상 입력하세요`}
            value={password}
            onChangeText={(t) => {
              setPassword(t);
              clear("password");
            }}
            secureTextEntry
            autoComplete="new-password"
            error={errors.password}
          />
          <TextField
            label="비밀번호 확인"
            placeholder="비밀번호를 한 번 더 입력하세요"
            value={passwordCheck}
            onChangeText={(t) => {
              setPasswordCheck(t);
              clear("passwordCheck");
            }}
            secureTextEntry
            autoComplete="new-password"
            error={errors.passwordCheck}
          />
        </View>
        {/* 그 밖의 실패 문구 (인터넷 문제 등) */}
        {!!errors.form && <Text style={styles.formError}>{errors.form}</Text>}
        <AppButton
          label={loading ? "가입 중..." : "다음"}
          onPress={handleNext}
          disabled={loading}
          style={{ marginTop: "auto" }}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // 12/10: 위 여백 8 → 24
  container: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 20 },
  title: { fontSize: fontSize.title, fontWeight: "800", color: colors.text },
  sub: { fontSize: fontSize.body, color: colors.textSub },
  form: { marginTop: 32, marginBottom: 32, gap: 16 },
  formError: {
    fontSize: fontSize.small,
    color: colors.danger,
    textAlign: "center",
    marginBottom: 12,
  },
});
