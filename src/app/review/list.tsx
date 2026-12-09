// [13-1] 방문자 후기 전체 보기 (기관 상세 → 전체보기)
// 후기가 많아져도 버벅이지 않게 FlatList(보이는 만큼만 그리는 목록)를 써요.
import { router, useLocalSearchParams } from "expo-router";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { AppButton, Header, Screen } from "../../components";
import EmptyState from "../../components/EmptyState";
import { colors, fontSize, radius } from "../../constants/theme";
import type { Review } from "../../data/types";
import { useAppStore } from "../../store/AppStore";
import { formatDot, fromDateKey } from "../../utils/date";
import LongVisitBadge, { isLongVisitReview } from "../../components/LongVisitBadge";

// 시연용 예시 후기인지 (보민: 후기 데이터에 demo: true)
const isDemo = (r: Review) => Boolean((r as Review & { demo?: boolean }).demo);

export default function PlaceReviewsScreen() {
  const { placeId } = useLocalSearchParams<{ placeId: string }>();
  const { getPlace, reviews } = useAppStore();
  const place = placeId ? getPlace(placeId) : undefined;
  const list = reviews
    .filter((r) => r.placeId === placeId)
    .sort((a, b) => b.date.localeCompare(a.date));
  const hasDemo = list.some(isDemo);

  return (
    <Screen>
      <Header title="방문자 후기" />
      <FlatList
        data={list}
        keyExtractor={(r) => r.id}
        contentContainerStyle={styles.container}
        ListHeaderComponent={
          <View style={styles.head}>
            {place && <Text style={styles.place}>{place.name}</Text>}
            <Text style={styles.count}>후기 {list.length}개 · 최신순</Text>
            {hasDemo && (
              <Text style={styles.demoNote}>
                ⓘ "시연용 예시" 표시가 있는 후기는 앱 시연을 위해 만든 예시예요. 실제 방문 후기가
                아니에요.
              </Text>
            )}
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="chatbubble-ellipses-outline"
            title="아직 후기가 없어요"
            message="다녀오셨다면 첫 후기를 남겨 주세요."
          />
        }
        renderItem={({ item: r }) => (
          <View style={styles.review}>
            <View style={styles.meta}>
              <Text style={styles.anon}>익명</Text>
              {isDemo(r) ? (
                <View style={styles.demoBadge}>
                  <Text style={styles.demoBadgeText}>시연용 예시</Text>
                </View>
              ) : r.verified ? (
                <View style={styles.verified}>
                  <Text style={styles.verifiedText}>방문 인증</Text>
                </View>
              ) : null}
              {isLongVisitReview(r) && <LongVisitBadge />}
              <Text style={styles.date}>{formatDot(fromDateKey(r.date))}</Text>
            </View>
            {r.comment ? <Text style={styles.text}>“{r.comment}”</Text> : null}
            <Text style={styles.tags}>{r.tags.map((t) => `#${t}`).join("  ")}</Text>
          </View>
        )}
      />
      {place && (
        <View style={styles.bottom}>
          <AppButton
            label="후기 남기기"
            onPress={() => router.push({ pathname: "/review/new", params: { placeId: place.id } })}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingBottom: 24, gap: 10 },
  head: { gap: 4, marginBottom: 6 },
  place: { fontSize: fontSize.h2, fontWeight: "800", color: colors.text },
  count: { fontSize: fontSize.small, color: colors.textSub },
  demoNote: { fontSize: fontSize.tiny + 1, lineHeight: 18, color: colors.textMuted, marginTop: 6 },
  review: { padding: 16, borderRadius: radius.md, backgroundColor: colors.surface, gap: 8 },
  meta: { flexDirection: "row", alignItems: "center", gap: 8 },
  anon: { fontSize: fontSize.small, fontWeight: "700", color: colors.text },
  date: { marginLeft: "auto", fontSize: fontSize.tiny + 1, color: colors.textMuted },
  verified: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  verifiedText: { fontSize: 10, color: colors.onPrimary, fontWeight: "700" },
  demoBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.textMuted,
  },
  demoBadgeText: { fontSize: 10, color: colors.textSub, fontWeight: "700" },
  text: { fontSize: fontSize.small + 1, lineHeight: 20, color: colors.text },
  tags: { fontSize: fontSize.tiny + 1, color: colors.textMuted },
  bottom: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
