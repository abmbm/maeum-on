// 화면 상단 헤더: [뒤로/닫기]  제목  [오른쪽 버튼]
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fontSize } from "../constants/theme";

type Props = {
  title?: string;
  left?: "back" | "close" | "none";
  onLeftPress?: () => void;
  right?: ReactNode;
  align?: "center" | "left";
};

export function Header({ title, left = "back", onLeftPress, right, align = "center" }: Props) {
  const handleLeft = onLeftPress ?? (() => router.back());

  return (
    <View style={styles.row}>
      <View style={styles.side}>
        {left !== "none" && (
          <Pressable onPress={handleLeft} hitSlop={12} accessibilityLabel={left === "back" ? "뒤로 가기" : "닫기"}>
            <Ionicons name={left === "back" ? "chevron-back" : "close"} size={24} color={colors.text} />
          </Pressable>
        )}
      </View>
      <Text style={[styles.title, align === "left" && styles.titleLeft]} numberOfLines={1}>
        {title}
      </Text>
      <View style={[styles.side, styles.sideRight]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: 52, flexDirection: "row", alignItems: "center", paddingHorizontal: 16 },
  side: { width: 40, justifyContent: "center" },
  sideRight: { alignItems: "flex-end" },
  title: { flex: 1, textAlign: "center", fontSize: fontSize.h2, fontWeight: "700", color: colors.text },
  titleLeft: { textAlign: "left" },
});
