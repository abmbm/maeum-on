// [8] 상담 기록 목록
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Fab, Screen } from "../../components";
import ActionSheet from "../../components/ActionSheet";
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
  const { counselingRecords, getPlace, deleteCounseling, reviews } = useAppStore();
  // 내가 이미 후기를 남긴 기관 (그 기관 기록에는 "후기 남기기"를 안 띄워요)
  const reviewedPlaces = new Set(reviews.filter((r) => r.mine).map((r) => r.placeId));
  const [sortKey, setSortKey] = useState<SortKey>("recent");
  // 목록에서 바로 관리: ⋮ 메뉴(수정·삭제) / 길게 누르기(삭제 확인)
  const [sheet, setSheet] = useState<{ type: "menu" | "delete"; id: string } | null>(null);
  // 창이 닫히는 동안에도 내용이 바뀌어 보이지 않게 마지막 상태를 기억해요
  const lastSheet = useRef<{ type: "menu" | "delete"; id: string } | null>(null);
  if (sheet) lastSheet.current = sheet;
  const shown = sheet ?? lastSheet.current;

  const goEdit = (id: string) => {
    setSheet(null);
    router.push({ pathname: "/counseling/new", params: { id } });
  };

  const goReview = (placeId: string) => {
    setSheet(null);
    router.push({ pathname: "/review/new", params: { placeId } });
  };

  const doDelete = (id: string) => {
    setSheet(null);
    deleteCounseling(id);
  };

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
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}
              onPress={() => goEdit(r.id)}
              onLongPress={() => setSheet({ type: "delete", id: r.id })}
              delayLongPress={400}
              accessibilityHint="길게 누르면 삭제할 수 있어요"
            >
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={styles.cardDate}>{formatDot(fromDateKey(r.date))}</Text>
                <Text style={styles.cardPlace}>
                  {getPlace(r.placeId)?.name ?? "기관 정보 없음"}
                </Text>
                <Text style={styles.cardInsight} numberOfLines={1}>
                  {r.insight ? `“${r.insight}”` : "적어 둔 인사이트가 없어요"}
                </Text>
                {/* 이 기관에 아직 내 후기가 없으면 바로 남길 수 있게 */}
                {!reviewedPlaces.has(r.placeId) && getPlace(r.placeId) && (
                  <Pressable
                    onPress={() => goReview(r.placeId)}
                    hitSlop={6}
                    style={({ pressed }) => [styles.reviewChip, pressed && { opacity: 0.6 }]}
                    accessibilityRole="button"
                    accessibilityLabel={`${getPlace(r.placeId)?.name} 후기 남기기`}
                  >
                    <Ionicons name="create-outline" size={13} color={colors.text} />
                    <Text style={styles.reviewChipText}>이 기관 후기 남기기</Text>
                  </Pressable>
                )}
              </View>
              {/* ⋮ 버튼: 수정·삭제 메뉴 */}
              <Pressable
                onPress={() => setSheet({ type: "menu", id: r.id })}
                hitSlop={12}
                style={styles.cardMenu}
                accessibilityLabel="기록 관리"
              >
                <Ionicons name="ellipsis-vertical" size={18} color={colors.textSub} />
              </Pressable>
            </Pressable>
          ))
        )}
      </ScrollView>
      <Fab label="상담 기록 추가" onPress={() => router.push("/counseling/new")} />

      {/* 기록 관리(⋮) / 삭제 확인(길게 누르기) — 옆으로 밀거나 바깥을 누르면 닫혀요 */}
      <ActionSheet
        visible={sheet !== null}
        title={shown?.type === "delete" ? "이 상담 기록을 삭제할까요?" : "기록 관리"}
        message={
          shown?.type === "delete"
            ? "삭제한 기록은 되돌릴 수 없어요. 이 기록으로 남긴 후기는 그대로 남아요."
            : undefined
        }
        actions={
          !shown
            ? []
            : shown.type === "delete"
              ? [{ label: "삭제", destructive: true, onPress: () => doDelete(shown.id) }]
              : [
                  {
                    label: "삭제",
                    destructive: true,
                    onPress: () => setSheet({ type: "delete", id: shown.id }),
                  },
                  {
                    label: "후기 남기기",
                    onPress: () => {
                      const rec = counselingRecords.find((x) => x.id === shown.id);
                      if (rec) goReview(rec.placeId);
                    },
                  },
                  { label: "수정", onPress: () => goEdit(shown.id) },
                ]
        }
        onClose={() => setSheet(null)}
      />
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
  reviewChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  reviewChipText: { fontSize: fontSize.tiny + 1, fontWeight: "700", color: colors.text },
  cardMenu: { paddingHorizontal: 4, paddingVertical: 2, alignSelf: "flex-start" },
});
