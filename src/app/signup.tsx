// [3] 회원가입 화면 (와이어프레임에 없어서 로그인 화면 스타일로 만들었어요)
import { router } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppButton, Header, Screen, TextField } from "../components";
import { colors, fontSize } from "../constants/theme";
import { signUp, toKoreanError } from "../services/auth";

export default function SignupScreen() {
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordCheck, setPasswordCheck] = useState("");

   const [loading, setLoading] = useState(false);

  const handleNext = async () => {
    if (!nickname.trim() || !email.trim() || !password) {
      Alert.alert("모든 항목을 입력해 주세요.");
      return;
    }
    if (password.length < 6) {
      Alert.alert("비밀번호가 너무 짧아요.", "6자 이상 입력해 주세요.");
      return;
    }
    if (password !== passwordCheck) {
      Alert.alert("비밀번호가 서로 달라요.", "비밀번호 확인을 다시 입력해 주세요.");
      return;
    }
    if (loading) return;
    setLoading(true);
    try {
      // 계정 생성 + users/{uid}에 닉네임·가입일 저장 (가입하면 자동으로 로그인 상태)
      await signUp(email, password, nickname);
      // replace: 동의 화면에서 뒤로가기 했을 때 회원가입 화면으로 돌아오지 않게
      router.replace("/consent");
    } catch (e) {
      Alert.alert("회원가입 실패", toKoreanError(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <Header />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={{ gap: 8 }}>
            <Text style={styles.title}>마음온과 함께 시작해요</Text>
            <Text style={styles.sub}>기록을 안전하게 보관할 계정을 만들어 주세요.</Text>
          </View>
          <View style={styles.form}>
            <TextField label="닉네임" placeholder="앱에서 불릴 이름" value={nickname} onChangeText={setNickname} />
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
              placeholder="6자 이상 입력하세요"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
            <TextField
              label="비밀번호 확인"
              placeholder="비밀번호를 한 번 더 입력하세요"
              value={passwordCheck}
              onChangeText={setPasswordCheck}
              secureTextEntry
            />
          </View>
          <AppButton label={loading ? "가입 중..." : "다음"} onPress={handleNext} style={{ marginTop: "auto" }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, paddingTop: 8 }, // 탭 화면들과 같은 여백
  title: { fontSize: fontSize.title, fontWeight: "800", color: colors.text },
  sub: { fontSize: fontSize.body, color: colors.textSub },
  form: { marginTop: 32, marginBottom: 32, gap: 16 },
});
