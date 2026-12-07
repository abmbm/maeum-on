// [4] 민감정보 동의 화면
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { AppButton, Screen } from "../components";
import { colors, fontSize, radius } from "../constants/theme";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { saveConsent, toKoreanError } from "../services/auth";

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

  const [loading, setLoading] = useState(false);

  const handleStart = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await saveConsent();
      router.replace("/home");
    } catch (e) {
      Alert.alert("저장 실패", toKoreanError(e));
    } finally {
      setLoading(false);
    }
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
         사용자의 기록은 보안 저장소에 보관되며, 본인만 열람할 수 있도록 보호됩니다. 서비스 제공 목적 외에는 사용되지 않습니다. 기록을 시작하시려면 아래 약관에 동의하여 주세요.
          </Text>
          <CheckRow label="민감정보 수집 및 이용 동의 (필수)" checked={sensitive} onPress={() => setSensitive(!sensitive)} />
          <CheckRow label="서비스 이용약관 동의 (필수)" checked={terms} onPress={() => setTerms(!terms)} />
        </View>

       <AppButton
  label={loading ? "저장 중..." : "시작하기"}
  onPress={handleStart}
  disabled={!sensitive || !terms || loading}
  style={{ marginTop: "auto" }}
/>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, paddingTop: 8 }, // 탭 화면들과 같은 여백
  top: { alignItems: "center", gap: 10 },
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
