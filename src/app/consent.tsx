// [4] 민감정보 동의 화면
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AppButton, Screen } from "../components";
import { colors, fontSize, radius } from "../constants/theme";

function CheckRow({ label, checked, onPress }: { label: string; checked: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.checkRow} accessibilityRole="checkbox" accessibilityState={{ checked }}>
      <View style={[styles.checkbox, checked && styles.checkboxOn]}>
        {checked && <Ionicons name="checkmark" size={14} color={colors.onPrimary} />}
      </View>
      <Text style={styles.checkLabel}>{label}</Text>
    </Pressable>
  );
}

export default function ConsentScreen() {
  const [sensitive, setSensitive] = useState(false);
  const [terms, setTerms] = useState(false);

  const handleStart = () => {
    // TODO(백엔드): 동의 여부를 users 문서에 저장
    router.replace("/home");
  };

  return (
    <Screen>
      <View style={styles.container}>
        <View style={styles.top}>
          <View style={styles.iconBox}>
            <Ionicons name="shield-half" size={30} color={colors.textSub} />
          </View>
          <Text style={styles.title}>소중한 기록을 안전하게</Text>
          <Text style={styles.sub}>
            마음온에 기록되는 감정과 상담 정보는{"\n"}
            <Text style={styles.bold}>민감정보</Text>에 해당합니다.
          </Text>
        </View>

        <View style={styles.box}>
          <Text style={styles.boxText}>
            사용자의 기록은 암호화되어 안전하게 보관되며, 서비스 제공 목적 외에는 절대 사용되지 않습니다. 기록을
            시작하시려면 아래 약관에 동의하여 주세요.
          </Text>
          <CheckRow label="민감정보 수집 및 이용 동의 (필수)" checked={sensitive} onPress={() => setSensitive(!sensitive)} />
          <CheckRow label="서비스 이용약관 동의 (필수)" checked={terms} onPress={() => setTerms(!terms)} />
        </View>

        <AppButton label="시작하기" onPress={handleStart} disabled={!sensitive || !terms} style={{ marginTop: "auto" }} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24 },
  top: { alignItems: "center", marginTop: 56, gap: 10 },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  title: { fontSize: fontSize.title, fontWeight: "800", color: colors.text },
  sub: { fontSize: fontSize.body - 1, color: colors.textSub, textAlign: "center", lineHeight: 22 },
  bold: { fontWeight: "800", color: colors.text },
  box: { marginTop: 32, padding: 20, borderRadius: radius.lg, backgroundColor: colors.surface, gap: 16 },
  boxText: { fontSize: fontSize.small, color: colors.textSub, lineHeight: 20 },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: colors.textMuted,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
  },
  checkboxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkLabel: { fontSize: fontSize.small, color: colors.text, flex: 1 },
});
