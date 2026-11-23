// 선택할 수 있는 동그란 태그 버튼
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text } from "react-native";
import type { IconName } from "../constants/emotions";
import { colors, fontSize, radius } from "../constants/theme";

type Props = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  shape?: "pill" | "box"; // pill: 둥근 태그, box: 성향 후기처럼 네모난 선택지
  icon?: IconName; // 글자 앞에 붙는 작은 아이콘 (예: 활동 태그)
};

export function Chip({ label, selected, onPress, shape = "pill", icon }: Props) {
  const color = selected ? colors.onPrimary : colors.textSub;
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.base,
        shape === "box" ? styles.box : styles.pill,
        selected ? styles.selected : styles.unselected,
      ]}
    >
      {icon && <MaterialCommunityIcons name={icon} size={16} color={color} />}
      <Text style={[styles.label, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    borderWidth: 1,
  },
  pill: { paddingHorizontal: 14, height: 34, borderRadius: radius.full },
  box: { flex: 1, height: 40, borderRadius: radius.sm, paddingHorizontal: 6 },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  unselected: { backgroundColor: colors.bg, borderColor: colors.border },
  label: { fontSize: fontSize.small, fontWeight: "600" },
});
