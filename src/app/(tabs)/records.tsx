// [8] 상담 기록 목록
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Fab, Screen } from "../../components";
import ActionSheet from "../../components/ActionSheet";
import EmptyState from "../../components/EmptyState";
import { isLongVisitReview, LONG_VISIT } from "../../components/LongVisitBadge";
import { colors, fontSize, radius } from "../../constants/theme";
import { useAppStore } from "../../store/AppStore";
import { formatDot, fromDateKey } from "../../utils/date";

type SortKey = "recent" | "oldest";
const SORTS: { key: SortKey; label: string }[] = [
  { key: "recent", label: "최근순" },
  { key: "oldest", label: "오래된순" },
];
// 12/10: 보기 방식 - 날짜별(카드 하나씩) / 기관별(병원마다 묶어서 접었다 펴기)
type ViewKey = "date" | "place";
// 12/10: 기관별을 앞으로 (처음 열면 기관별로 보여요)
const VIEWS: { key: ViewKey; label: string }[] = [
  { key: "place", label: "기관별" },
  { key: "date", label: "날짜별" },
];

export default function RecordsScreen() {
  const { counselingRecords, getPlace, deleteCounseling, reviews } = useAppStore();
  // 내가 이미 후기를 남긴 기관 (그 기관 기록에는 "후기 남기기"를 안 띄워요)
  const reviewedPlaces = new Set(reviews.filter((r) => r.mine).map((r) => r.placeId));
  // 12/10: 4회 방문 후기까지 남긴 기관 / 기관별 상담 기록 수
  const longReviewedPlaces = new Set(
    reviews.filter((r) => r.mine && isLongVisitReview(r)).map((r) => r.placeId),
  );
  const visitCount = (placeId: string) =>
    counselingRecords.filter((x) => x.placeId === placeId).length;
  // 후기 버튼: 아직 후기 없음 → "이 기관 후기 남기기" / 4번 넘게 다녔는데 4회 방문 후기 없음 → "4회 방문 후기 남기기"
  const reviewLabel = (placeId: string): string | null => {
    if (!reviewedPlaces.has(placeId)) return "이 기관 후기 남기기";
    if (visitCount(placeId) >= LONG_VISIT && !longReviewedPlaces.has(placeId))
      return `${LONG_VISIT}회 방문 후기 남기기`;
    return null;
  };
  const [sortKey, setSortKey] = useState<SortKey>("recent");
  const [viewKey, setViewKey] = useState<ViewKey>("place");
  // 기관별 보기에서 펼친 기관 (처음엔 가장 최근에 간 기관만 펼쳐요)
  const [openPlaces, setOpenPlaces] = useState<Record<string, boolean>>({});
  // 삭제 확인 창에 띄울 기록 id (휴지통 버튼 또는 길게 누르기)
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const goEdit = (id: string) => {
    router.push({ pathname: "/counseling/new", params: { id } });
  };

  const goReview = (placeId: string) => {
    router.push({ pathname: "/review/new", params: { placeId } });
  };

  const doDelete = () => {
    if (deleteId) deleteCounseling(deleteId);
    setDeleteId(null);
  };

  const sorted = [...counselingRecords].sort((a, b) =>
    sortKey === "oldest" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date),
  );

  // 기관별 묶음: 기관마다 기록을 최신순으로, 기관끼리는 가장 최근에 간 곳이 위로
  const groups = Object.values(
    counselingRecords.reduce<Record<string, typeof counselingRecords>>((acc, rec) => {
      (acc[rec.placeId] ??= []).push(rec);
      return acc;
    }, {}),
  )
    .map((list) => [...list].sort((a, b) => b.date.localeCompare(a.date)))
    .sort((a, b) => b[0].date.localeCompare(a[0].date));
  const isOpen = (placeId: string, index: number) => openPlaces[placeId] ?? index === 0;

  // 날짜별 보기에서 "후기 남기기" 버튼은 기관마다 가장 최근 기록 한 곳에만 (같은 버튼이 여러 번 안 나오게)
  const latestIdByPlace = new Set(groups.map((list) => list[0].id));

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
          {/* 왼쪽: 보기 방식 (날짜별 / 기관별) */}
          <View style={styles.viewTabs}>
            {VIEWS.map((v) => {
              const on = viewKey === v.key;
              return (
                <Pressable
                  key={v.key}
                  onPress={() => setViewKey(v.key)}
                  style={[styles.viewTab, on && styles.viewTabOn]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                >
                  <Text style={[styles.viewTabText, on && styles.viewTabTextOn]}>{v.label}</Text>
                </Pressable>
              );
            })}
          </View>
          {/* 오른쪽: 정렬 (날짜별 보기에서만) */}
          {viewKey === "date" && sorted.length > 1 && (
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
        ) : viewKey === "place" ? (
          /* ───── 기관별 보기: 병원마다 한 장, 누르면 그 병원 기록이 펼쳐져요 ───── */
          groups.map((list, gi) => {
            const placeId = list[0].placeId;
            const place = getPlace(placeId);
            const open = isOpen(placeId, gi);
            const label = place ? reviewLabel(placeId) : null;
            return (
              <View key={placeId} style={styles.group}>
                <Pressable
                  onPress={() => setOpenPlaces({ ...openPlaces, [placeId]: !open })}
                  style={styles.groupHead}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: open }}
                >
                  <View style={styles.groupIcon}>
                    <Ionicons name="business-outline" size={18} color={colors.textSub} />
                  </View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={styles.cardPlace} numberOfLines={1}>
                      {place?.name ?? "기관 정보 없음"}
                    </Text>
                    <Text style={styles.groupMeta}>
                      상담 {list.length}회 · 최근 {formatDot(fromDateKey(list[0].date))}
                    </Text>
                  </View>
                  <Ionicons
                    name={open ? "chevron-up" : "chevron-down"}
                    size={20}
                    color={colors.textMuted}
                  />
                </Pressable>

                {open && (
                  <View style={styles.groupBody}>
                    {list.map((r, i) => (
                      <Pressable
                        key={r.id}
                        onPress={() => goEdit(r.id)}
                        onLongPress={() => setDeleteId(r.id)}
                        delayLongPress={400}
                        style={({ pressed }) => [
                          styles.groupRow,
                          i > 0 && styles.groupRowDivider,
                          pressed && { opacity: 0.6 },
                        ]}
                        accessibilityHint="길게 누르면 삭제할 수 있어요"
                      >
                        <Text style={styles.groupDate}>{formatDot(fromDateKey(r.date))}</Text>
                        <Text style={styles.groupInsight} numberOfLines={1}>
                          {r.insight || "적어 둔 인사이트가 없어요"}
                        </Text>
                        <Ionicons name="chevron-forward" size={14} color={colors.textMuted} />
                      </Pressable>
                    ))}
                    {label && (
                      <Pressable
                        onPress={() => goReview(placeId)}
                        hitSlop={6}
                        style={({ pressed }) => [
                          styles.reviewChip,
                          { marginTop: 10 },
                          pressed && { opacity: 0.6 },
                        ]}
                        accessibilityRole="button"
                      >
                        <Ionicons name="create-outline" size={13} color={colors.text} />
                        <Text style={styles.reviewChipText}>{label}</Text>
                      </Pressable>
                    )}
                  </View>
                )}
              </View>
            );
          })
        ) : (
          sorted.map((r) => (
            <Pressable
              key={r.id}
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}
              onPress={() => goEdit(r.id)}
              onLongPress={() => setDeleteId(r.id)}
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
                {/* 이 기관에 아직 내 후기가 없거나, 4번 넘게 다녔는데 4회 방문 후기가 없으면 */}
                {latestIdByPlace.has(r.id) && reviewLabel(r.placeId) && getPlace(r.placeId) && (
                  <Pressable
                    onPress={() => goReview(r.placeId)}
                    hitSlop={6}
                    style={({ pressed }) => [styles.reviewChip, pressed && { opacity: 0.6 }]}
                    accessibilityRole="button"
                    accessibilityLabel={`${getPlace(r.placeId)?.name} ${reviewLabel(r.placeId)}`}
                  >
                    <Ionicons name="create-outline" size={13} color={colors.text} />
                    <Text style={styles.reviewChipText}>{reviewLabel(r.placeId)}</Text>
                  </Pressable>
                )}
              </View>
              {/* 휴지통: 누르면 바로 삭제 확인 */}
              <Pressable
                onPress={() => setDeleteId(r.id)}
                hitSlop={12}
                style={styles.cardMenu}
                accessibilityLabel="이 상담 기록 삭제"
              >
                <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
              </Pressable>
            </Pressable>
          ))
        )}
      </ScrollView>
      <Fab label="상담 기록 추가" onPress={() => router.push("/counseling/new")} />

      {/* 삭제 확인 (휴지통·길게 누르기) — 옆으로 밀거나 바깥을 누르면 닫혀요 */}
      <ActionSheet
        visible={deleteId !== null}
        title="이 상담 기록을 삭제할까요?"
        message="삭제한 기록은 되돌릴 수 없어요. 이 기록으로 남긴 후기는 그대로 남아요."
        actions={[{ label: "삭제", destructive: true, onPress: doDelete }]}
        onClose={() => setDeleteId(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingTop: 8, paddingBottom: 100 }, // 마이페이지와 같은 위 여백
  title: { fontSize: fontSize.title, fontWeight: "800", color: colors.text },
  reportCard: {
    marginTop: 20,
    padding: 20,
    borderRadius: radius.lg,
    backgroundColor: colors.bg,
    borderWidth: 2.5,
    borderColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
  },
  reportTitle: { fontSize: fontSize.h2, fontWeight: "800", color: colors.text },
  reportSub: { fontSize: fontSize.small - 1, color: colors.textSub },
  reportArrow: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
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
  // 보기 방식 탭 (날짜별 / 기관별)
  viewTabs: {
    flexDirection: "row",
    padding: 3,
    borderRadius: 999,
    backgroundColor: colors.surfaceStrong,
  },
  viewTab: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999 },
  viewTabOn: { backgroundColor: colors.bg },
  viewTabText: { fontSize: fontSize.small, color: colors.textSub, fontWeight: "600" },
  viewTabTextOn: { color: colors.text, fontWeight: "800" },
  // 기관별 묶음 카드
  group: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
    overflow: "hidden",
  },
  groupHead: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  groupIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  groupMeta: { fontSize: fontSize.tiny + 1, color: colors.textMuted },
  groupBody: { paddingHorizontal: 16, paddingBottom: 14 },
  groupRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10 },
  groupRowDivider: { borderTopWidth: 1, borderTopColor: colors.border },
  groupDate: { fontSize: fontSize.tiny + 1, color: colors.textMuted, width: 72 },
  groupInsight: { flex: 1, fontSize: fontSize.small, color: colors.textSub },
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
