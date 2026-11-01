// [8] 상담 기록 목록
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Fab, Screen } from "../../components";
import EmptyState from "../../components/EmptyState";
import { colors, fontSize, radius } from "../../constants/theme";
import { useAppStore } from "../../store/AppStore";
import { formatDot, fromDateKey } from "../../utils/date";

type SortKey = "recent" | "oldest";
const SORTS: { key: SortKey; label: string }[] = [
  { key: "recent", label: "최근순" },
  { key: "oldest", label: "오래된순" },
];
// TODO(추후): 기관별로 폴더처럼 묶어 보기 (기관 이름 제목 + 그 아래 기록들)

export default function RecordsScreen() {
  const { counselingRecords, getPlace } = useAppStore();
  const [sortKey, setSortKey] = useState<SortKey>("recent");

  const sorted = [...counselingRecords].sort((a, b) =>
    sortKey === "oldest" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date),
  );

  return (
    <Screen edges={["top"]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>상담 기록</Text>

        {/* 상담 준비 리포트 */}
        <Pressable style={styles.reportCard} onPress={() => router.push("/counseling/report")}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={styles.reportTitle}>상담 준비 리포트</Text>
            <Text style={styles.reportSub}>최근 2주간의 기록을 정리해드릴게요</Text>
          </View>
          <View style={styles.reportArrow}>
            <Ionicons name="chevron-forward" size={18} color={colors.onPrimary} />
          </View>
        </Pressable>

        <View style={styles.listHead}>
          <Text style={styles.listTitle}>모든 기록</Text>
          {sorted.length > 1 && (
            <View style={styles.sortRow}>
              {SORTS.map((o, i) => {
                const on = sortKey === o.key;
                return (
                  <View key={o.key} style={styles.sortItem}>
                    {i > 0 && <Text style={styles.sortDot}>·</Text>}
                    <Pressable
                      onPress={() => setSortKey(o.key)}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                    >
                      <Text style={[styles.listSort, on && styles.listSortOn]}>{o.label}</Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {sorted.length === 0 ? (
          <EmptyState
            icon="chatbubbles-outline"
            title="아직 상담 기록이 없어요"
            message={"상담에서 들은 말이나 느낀 점을 남겨 두면\n다음 상담 준비가 쉬워져요."}
            actionLabel="첫 상담 기록하기"
            onAction={() => router.push("/counseling/new")}
          />
        ) : (
          sorted.map((r) => (
            <Pressable
              key={r.id}
              style={styles.card}
              onPress={() => router.push({ pathname: "/counseling/new", params: { id: r.id } })}
            >
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={styles.cardDate}>{formatDot(fromDateKey(r.date))}</Text>
                <Text style={styles.cardPlace}>
                  {getPlace(r.placeId)?.name ?? "기관 정보 없음"}
                </Text>
                <Text style={styles.cardInsight} numberOfLines={1}>
                  {r.insight ? `“${r.insight}”` : "적어 둔 인사이트가 없어요"}
                </Text>
              </View>
              <View style={styles.cardIcon}>
                <Ionicons name="document-text-outline" size={16} color={colors.textSub} />
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>
      <Fab label="상담 기록 추가" onPress={() => router.push("/counseling/new")} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 100 },
  title: { fontSize: fontSize.title, fontWeight: "800", color: colors.text, marginTop: 12 },
  reportCard: {
    marginTop: 20,
    padding: 20,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
  },
  reportTitle: { fontSize: fontSize.h2, fontWeight: "800", color: colors.onPrimary },
  reportSub: { fontSize: fontSize.small - 1, color: "#BDBDC4" },
  reportArrow: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#3A3A40",
    alignItems: "center",
    justifyContent: "center",
  },
  listHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 28,
    marginBottom: 12,
  },
  listTitle: { fontSize: fontSize.small, color: colors.textSub, fontWeight: "600" },
  sortRow: { flexDirection: "row", alignItems: "center" },
  sortItem: { flexDirection: "row", alignItems: "center" },
  sortDot: { fontSize: fontSize.tiny + 1, color: colors.textMuted, marginHorizontal: 6 },
  listSort: { fontSize: fontSize.tiny + 1, color: colors.textMuted },
  listSortOn: { color: colors.text, fontWeight: "700" },
  card: {
    flexDirection: "row",
    padding: 18,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
    gap: 12,
  },
  cardDate: { fontSize: fontSize.tiny + 1, color: colors.textMuted },
  cardPlace: { fontSize: fontSize.body + 1, fontWeight: "800", color: colors.text },
  cardInsight: { fontSize: fontSize.small, color: colors.textSub },
  cardIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
});
