// 라벨이 붙은 입력창
// - 12/10: 비밀번호 칸(secureTextEntry)이면 오른쪽에 👁 버튼이 생겨서 눌러서 보기/숨기기
// - 12/10: error를 넘기면 입력칸 테두리가 빨개지고, 바로 아래에 안내 문구가 나와요 (팝업 대신)
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { colors, fontSize, radius } from "../constants/theme";

type Props = TextInputProps & {
  label?: string;
  height?: number;
  error?: string; // 입력칸 아래 빨간 안내 문구 (없으면 안 보여요)
};

export function TextField({
  label,
  height,
  multiline,
  style,
  secureTextEntry,
  error,
  ...rest
}: Props) {
  // 비밀번호 칸일 때만 쓰는 "가리기" 상태 (처음엔 가려져 있어요)
  const [hidden, setHidden] = useState(true);
  const isPassword = !!secureTextEntry;

  return (
    <View style={styles.wrap}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View>
        <TextInput
          placeholderTextColor={colors.textMuted}
          multiline={multiline}
          textAlignVertical={multiline ? "top" : "center"}
          secureTextEntry={isPassword && hidden}
          style={[
            styles.input,
            multiline && { height: height ?? 120, paddingTop: 14 },
            isPassword && { paddingRight: 52 }, // 👁 버튼 자리 비워 두기
            style,
            !!error && styles.inputError, // 에러면 빨간 테두리 (화면에서 준 style보다 우선)
          ]}
          {...rest}
        />
        {isPassword && (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            style={styles.eye}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={hidden ? "비밀번호 보기" : "비밀번호 숨기기"}
          >
            <Ionicons
              name={hidden ? "eye-off-outline" : "eye-outline"}
              size={20}
              color={colors.textMuted}
            />
          </Pressable>
        )}
      </View>
      {!!error && (
        <View style={styles.errorRow} accessibilityLiveRegion="polite">
          <Ionicons name="alert-circle" size={14} color={colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  label: { fontSize: fontSize.small, fontWeight: "700", color: colors.text },
  input: {
    minHeight: 50,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: "transparent", // 평소엔 안 보이고, 에러일 때만 빨간 테두리
    paddingHorizontal: 16,
    fontSize: fontSize.body,
    color: colors.text,
  },
  inputError: { borderColor: colors.danger },
  eye: {
    position: "absolute",
    right: 4,
    top: 0,
    bottom: 0,
    width: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  errorRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: -2 },
  errorText: { fontSize: fontSize.small - 1, color: colors.danger, flex: 1 },
});
