// [14-5] 개인정보 및 데이터 관리 (마이페이지 → 계정)
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { AppButton, Header, Screen, TextField } from "../../components";
import ActionSheet from "../../components/ActionSheet";
import { colors, fontSize, radius } from "../../constants/theme";
import { useAppStore } from "../../store/AppStore";
import { formatDot, fromDateKey } from "../../utils/date";

// 마음온이 내 데이터를 어떻게 다루는지 (과장 없이 실제 동작 그대로)
const DATA_INFO: { icon: keyof typeof Ionicons.glyphMap; title: string; text: string }[] = [
  {
    icon: "lock-closed-outline",
    title: "감정 일기·상담 기록",
    text: "Firebase 보안 저장소에 보관되고, 본인만 접근할 수 있는 보안 규칙으로 보호돼요.",
  },
  {
    icon: "sparkles-outline",
    title: "AI 정리",
    text: "한 줄 정리와 상담 준비 리포트를 만들 때 기록 내용이 Google Gemini로 보내져 요약돼요. 요약 결과만 내 기록에 저장돼요.",
  },
  {
    icon: "chatbubbles-outline",
    title: "성향 후기",
    text: "다른 사람에게는 작성자 정보 없이 익명으로 보여요.",
  },
  {
    icon: "phone-portrait-outline",
    title: "앱 잠금·기록 알림 설정",
    text: "이 휴대폰에만 저장돼요.",
  },
];

const dot = (key: string) => (key ? formatDot(fromDateKey(key)) : "-");

export default function PrivacyScreen() {
  const { nickname, account, deleteAccount } = useAppStore();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const closePassword = () => {
    if (deleting) return;
    setPasswordOpen(false);
    setPassword("");
    setError("");
  };

  const handleDelete = async () => {
    if (!password) {
      setError("비밀번호를 입력해 주세요.");
      return;
    }
    setDeleting(true);
    setError("");
    try {
      await deleteAccount(password);
      setPasswordOpen(false);
      router.replace("/login");
    } catch (e) {
      setError(e instanceof Error ? e.message : "탈퇴하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Screen>
      <Header title="개인정보 및 데이터 관리" />
      <ScrollView contentContainerStyle={styles.container}>
        {/* 내 계정 */}
        <Text style={styles.section}>내 계정</Text>
        <View style={styles.box}>
          <InfoRow label="이메일" value={account.email || "-"} />
          <InfoRow label="닉네임" value={nickname || "-"} />
          <InfoRow label="가입일" value={dot(account.joinedAt)} />
          <InfoRow label="민감정보 동의일" value={dot(account.consentAt)} last />
        </View>

        {/* 데이터 안내 */}
        <Text style={styles.section}>내 데이터는 이렇게 다뤄요</Text>
        <View style={styles.box}>
          {DATA_INFO.map((d, i) => (
            <View key={d.title} style={[styles.dataRow, i < DATA_INFO.length - 1 && styles.divider]}>
              <Ionicons name={d.icon} size={20} color={colors.textSub} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.dataTitle}>{d.title}</Text>
                <Text style={styles.dataText}>{d.text}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* 회원 탈퇴 */}
        <Pressable style={styles.leave} onPress={() => setConfirmOpen(true)}>
          <Text style={styles.leaveText}>회원 탈퇴</Text>
        </Pressable>
      </ScrollView>

      {/* 1단계: 정말 탈퇴할지 확인 */}
      <ActionSheet
        visible={confirmOpen}
        title="정말 탈퇴할까요?"
        message={
          "감정 일기와 상담 기록이 모두 지워지고 되돌릴 수 없어요.\n작성한 후기는 익명으로 남아요."
        }
        actions={[
          {
            label: "탈퇴하기",
            destructive: true,
            onPress: () => {
              setConfirmOpen(false);
              setPasswordOpen(true);
            },
          },
        ]}
        onClose={() => setConfirmOpen(false)}
      />

      {/* 2단계: 비밀번호로 본인 확인 */}
      <Modal visible={passwordOpen} transparent animationType="fade" onRequestClose={closePassword}>
        <KeyboardAvoidingView
          style={styles.backdrop}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>비밀번호 확인</Text>
            <Text style={styles.dialogText}>본인 확인을 위해 비밀번호를 입력해 주세요.</Text>
            <TextField
              placeholder="비밀번호"
              secureTextEntry
              autoCapitalize="none"
              value={password}
              onChangeText={setPassword}
              editable={!deleting}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            {deleting ? (
              <View style={styles.deleting}>
                <ActivityIndicator color={colors.textSub} />
                <Text style={styles.dialogText}>기록을 지우고 있어요…</Text>
              </View>
            ) : (
              <View style={styles.dialogButtons}>
                <AppButton label="취소" variant="secondary" onPress={closePassword} style={{ flex: 1 }} />
                <AppButton label="탈퇴" onPress={handleDelete} style={{ flex: 1 }} />
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}

function InfoRow({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.infoRow, !last && styles.divider]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },
  section: {
    fontSize: fontSize.small,
    fontWeight: "700",
    color: colors.textSub,
    marginTop: 8,
    marginBottom: 10,
  },
  box: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, marginBottom: 20 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  infoLabel: { fontSize: fontSize.small, color: colors.textSub },
  infoValue: { flexShrink: 1, fontSize: fontSize.body - 1, fontWeight: "600", color: colors.text },
  dataRow: { flexDirection: "row", gap: 12, padding: 16 },
  dataTitle: { fontSize: fontSize.body - 1, fontWeight: "700", color: colors.text },
  dataText: { fontSize: fontSize.small, lineHeight: 19, color: colors.textSub },
  leave: { alignSelf: "center", padding: 12, marginTop: 8 },
  leaveText: {
    fontSize: fontSize.small,
    color: colors.textMuted,
    textDecorationLine: "underline",
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    padding: 24,
  },
  dialog: { backgroundColor: colors.bg, borderRadius: radius.xl, padding: 22, gap: 12 },
  dialogTitle: { fontSize: fontSize.h2, fontWeight: "800", color: colors.text },
  dialogText: { fontSize: fontSize.small, lineHeight: 20, color: colors.textSub },
  error: { fontSize: fontSize.small, color: colors.danger, fontWeight: "600" },
  dialogButtons: { flexDirection: "row", gap: 10, marginTop: 4 },
  deleting: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
});
