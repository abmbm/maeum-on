// [공통] 빈 화면 안내 (기록이 하나도 없을 때)
// 아이콘 + 제목 + 설명 + (선택) 버튼. 목록 화면 어디서든 쓸 수 있어요.
import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fontSize, radius } from "../constants/theme";

type Props = {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message?: string;
  actionLabel?: string; // 버튼 글씨 (없으면 버튼 안 보임)
  onAction?: () => void;
  loading?: boolean; // true면 "불러오는 중" 모양으로 보여요
};

export default function EmptyState({
  icon = "document-text-outline",
  title,
  message,
  actionLabel,
  onAction,
  loading = false,
}: Props) {
  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color={colors.textSub} />
        <Text style={styles.message}>불러오는 중이에요…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={26} color={colors.textSub} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          style={({ pressed }) => [styles.button, pressed && { opacity: 0.6 }]}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", paddingVertical: 36, paddingHorizontal: 20, gap: 8 },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  title: { fontSize: fontSize.body, fontWeight: "700", color: colors.text, textAlign: "center" },
  message: { fontSize: fontSize.small, lineHeight: 20, color: colors.textSub, textAlign: "center" },
  button: {
    marginTop: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  buttonText: { fontSize: fontSize.small, fontWeight: "700", color: colors.text },
});
