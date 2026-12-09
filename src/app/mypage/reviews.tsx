// [14-2] 내가 쓴 후기 (마이페이지 → 나의 활동)
// 후기는 익명이라 작성자 정보는 없고, 내 후기인지(mine)만 알려줘요.
// 같은 기관에 쓴 후기끼리 묶어서 보여줘요 (최근에 후기를 쓴 기관이 위로)
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Header, Screen } from "../../components";
import ActionSheet from "../../components/ActionSheet";
import EmptyState from "../../components/EmptyState";
import { colors, fontSize, radius } from "../../constants/theme";
import type { Review } from "../../data/types";
import { useAppStore } from "../../store/AppStore";
import { formatDot, fromDateKey } from "../../utils/date";
import LongVisitBadge, { isLongVisitReview } from "../../components/LongVisitBadge";

const PREVIEW = 2; // 기관마다 처음에 보여줄 후기 수 (나머지는 "더 보기")

export default function MyReviewsScreen() {
  const { reviews, getPlace, deleteReview } = useAppStore();
  const [expanded, setExpanded] = useState<string[]>([]);
  const [deleteId, setDeleteId] = useState<string | null>(null); // 12/10: 삭제 확인 창에 띄울 후기

  // 내 후기를 최신순으로 → 기관별로 묶기
  const myReviews = reviews.filter((r) => r.mine).sort((a, b) => b.date.localeCompare(a.date));
  const groups: { placeId: string; items: Review[] }[] = [];
  myReviews.forEach((r) => {
    const g = groups.find((x) => x.placeId === r.placeId);
    if (g) g.items.push(r);
    else groups.push({ placeId: r.placeId, items: [r] });
  });

  const toggle = (placeId: string) =>
    setExpanded((prev) =>
      prev.includes(placeId) ? prev.filter((x) => x !== placeId) : [...prev, placeId],
    );

  return (
    <Screen>
      <Header title="내가 쓴 후기" />
      <ScrollView contentContainerStyle={styles.container}>
        {myReviews.length === 0 ? (
          <EmptyState
            icon="chatbubble-ellipses-outline"
            title="아직 쓴 후기가 없어요"
            message={"다녀온 기관의 스타일을 남기면\n나와 맞는 곳을 찾는 다른 분들께 도움이 돼요."}
            actionLabel="기관 찾아보기"
            onAction={() => router.push("/map")}
          />
        ) : (
          <>
            <Text style={styles.count}>
              총 {myReviews.length}개 · {groups.length}곳 · 다른 사람에게는 익명으로 보여요
            </Text>
            {groups.map(({ placeId, items }) => {
              const place = getPlace(placeId);
              const open = expanded.includes(placeId);
              const shown = open ? items : items.slice(0, PREVIEW);
              const hidden = items.length - shown.length;
              return (
                <View key={placeId} style={styles.group}>
                  {/* 기관 제목: 누르면 기관 상세로 */}
                  <Pressable
                    style={({ pressed }) => [styles.groupHead, pressed && { opacity: 0.6 }]}
                    onPress={() =>
                      place && router.push({ pathname: "/place/[id]", params: { id: placeId } })
                    }
                    disabled={!place}
                    accessibilityRole="button"
                    accessibilityLabel={`${place?.name ?? "기관"} 상세 보기`}
                  >
                    <View style={{ flex: 1, gap: 4 }}>
                      {place && (
                        <View style={styles.typeBadge}>
                          <Text style={styles.typeText}>{place.type}</Text>
                        </View>
                      )}
                      <Text style={styles.place} numberOfLines={1}>
                        {place?.name ?? "기관 정보 없음"}
                      </Text>
                    </View>
                    <Text style={styles.groupCount}>후기 {items.length}개</Text>
                    {place && (
                      <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                    )}
                  </Pressable>

                  {/* 이 기관에 쓴 후기들 (최신순) */}
                  {shown.map((r, i) => (
                    <View key={r.id} style={[styles.item, i > 0 && styles.itemDivider]}>
                      <View style={styles.itemHead}>
                        <Text style={styles.date}>{formatDot(fromDateKey(r.date))}</Text>
                        {i === 0 && items.length > 1 && <Text style={styles.latest}>최근</Text>}
                        {r.verified && (
                          <View style={styles.verified}>
                            <Text style={styles.verifiedText}>방문 인증</Text>
                          </View>
                        )}
                        {isLongVisitReview(r) && <LongVisitBadge />}
                        {/* 12/10: 오른쪽 끝 ✏️ 수정 / 🗑 삭제 */}
                        <View style={styles.itemActions}>
                          <Pressable
                            onPress={() =>
                              router.push({ pathname: "/review/new", params: { reviewId: r.id } })
                            }
                            hitSlop={10}
                            accessibilityLabel="이 후기 수정"
                          >
                            <Ionicons name="create-outline" size={17} color={colors.textMuted} />
                          </Pressable>
                          <Pressable
                            onPress={() => setDeleteId(r.id)}
                            hitSlop={10}
                            accessibilityLabel="이 후기 삭제"
                          >
                            <Ionicons name="trash-outline" size={16} color={colors.textMuted} />
                          </Pressable>
                        </View>
                      </View>
                      {r.comment ? <Text style={styles.comment}>“{r.comment}”</Text> : null}
                      <Text style={styles.tags}>{r.tags.map((t) => `#${t}`).join("  ")}</Text>
                    </View>
                  ))}

                  {items.length > PREVIEW && (
                    <Pressable onPress={() => toggle(placeId)} hitSlop={8} style={styles.moreBtn}>
                      <Text style={styles.more}>
                        {open ? "접기" : `이전 후기 ${hidden}개 더 보기`}
                      </Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </>
        )}
      </ScrollView>

      {/* 후기 삭제 확인 */}
      <ActionSheet
        visible={deleteId !== null}
        title="이 후기를 삭제할까요?"
        message="삭제하면 기관의 진료 스타일 통계에서도 빠져요. 되돌릴 수 없어요."
        actions={[
          {
            label: "삭제",
            destructive: true,
            onPress: () => {
              if (deleteId) deleteReview(deleteId);
              setDeleteId(null);
            },
          },
        ]}
        onClose={() => setDeleteId(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingBottom: 24, gap: 12 },
  count: { fontSize: fontSize.small, color: colors.textSub, marginBottom: 2 },
  group: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  groupHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 16,
    backgroundColor: colors.surface,
  },
  typeBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: colors.bg,
  },
  typeText: { fontSize: 10, color: colors.textSub, fontWeight: "600" },
  place: { fontSize: fontSize.body, fontWeight: "800", color: colors.text },
  groupCount: { fontSize: fontSize.tiny + 1, color: colors.textSub },
  item: { paddingHorizontal: 16, paddingVertical: 14, gap: 6 },
  itemDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  itemHead: { flexDirection: "row", alignItems: "center", gap: 6 },
  itemActions: { flexDirection: "row", alignItems: "center", gap: 16, marginLeft: "auto" }, // 줄 오른쪽 끝
  date: { fontSize: fontSize.tiny + 1, color: colors.textMuted },
  latest: { fontSize: fontSize.tiny, fontWeight: "700", color: colors.text },
  verified: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  verifiedText: { fontSize: 10, color: colors.onPrimary, fontWeight: "700" },
  comment: { fontSize: fontSize.small + 1, lineHeight: 20, color: colors.text },
  tags: { fontSize: fontSize.tiny + 1, color: colors.textMuted },
  moreBtn: {
    paddingVertical: 12,
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  more: { fontSize: fontSize.small, color: colors.textSub, fontWeight: "600" },
});
