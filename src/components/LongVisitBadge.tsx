// [공통] "4회 방문 후기" 배지 + 기준 숫자 (12/10)
// - 후기를 쓸 때 그 기관 상담 기록이 LONG_VISIT(4)번 이상이면 후기에 visits가 저장되고, 이 배지가 붙어요
// - 오래 다녀 본 사람의 후기라 더 믿을 만하다는 표시예요
// - 기준을 바꾸려면 LONG_VISIT 숫자 하나만 고치면 돼요
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { colors } from "../constants/theme";
import type { Review } from "../data/types";

export const LONG_VISIT = 4;

// 이 후기가 오래 다닌 사람의 후기인지
export const isLongVisitReview = (r: Pick<Review, "visits">) => (r.visits ?? 0) >= LONG_VISIT;

export default function LongVisitBadge() {
  return (
    <View style={styles.badge} accessibilityLabel={`${LONG_VISIT}회 이상 방문 후기`}>
      <Ionicons name="ribbon" size={10} color={colors.onBrand} />
      <Text style={styles.text}>{LONG_VISIT}회 방문 후기</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: colors.brand, // 온이 연필 노랑
  },
  text: { fontSize: 10, color: colors.onBrand, fontWeight: "800" },
});
