// [14-2] 내가 쓴 후기 (마이페이지 → 앱 설정)
// 후기는 익명이라 작성자 정보는 없고, 내 후기인지(mine)만 알려줘요.
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Header, Screen } from "../../components";
import EmptyState from "../../components/EmptyState";
import { colors, fontSize, radius } from "../../constants/theme";
import { useAppStore } from "../../store/AppStore";
import { formatDot, fromDateKey } from "../../utils/date";

export default function MyReviewsScreen() {
  const { reviews, getPlace } = useAppStore();
  const myReviews = reviews.filter((r) => r.mine); // 이미 최신 날짜 순서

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
            <Text style={styles.count}>총 {myReviews.length}개</Text>
            {myReviews.map((r) => {
              const place = getPlace(r.placeId);
              return (
                <Pressable
                  key={r.id}
                  style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}
                  onPress={() => router.push({ pathname: "/place/[id]", params: { id: r.placeId } })}
                >
                  <View style={styles.head}>
                    <Text style={styles.place} numberOfLines={1}>
                      {place?.name ?? "기관 정보 없음"}
                    </Text>
                    <Text style={styles.date}>{formatDot(fromDateKey(r.date))}</Text>
                  </View>
                  {r.verified && (
                    <View style={styles.verified}>
                      <Text style={styles.verifiedText}>방문 인증</Text>
                    </View>
                  )}
                  {r.comment ? <Text style={styles.comment}>“{r.comment}”</Text> : null}
                  <Text style={styles.tags}>{r.tags.map((t) => `#${t}`).join("  ")}</Text>
                </Pressable>
              );
            })}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingBottom: 24, gap: 10 },
  count: { fontSize: fontSize.small, color: colors.textSub, marginBottom: 2 },
  card: { padding: 16, borderRadius: radius.md, backgroundColor: colors.surface, gap: 8 },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  place: { flex: 1, fontSize: fontSize.body, fontWeight: "700", color: colors.text },
  date: { fontSize: fontSize.tiny + 1, color: colors.textMuted },
  verified: {
    alignSelf: "flex-start",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  verifiedText: { fontSize: 10, color: colors.onPrimary, fontWeight: "700" },
  comment: { fontSize: fontSize.small + 1, lineHeight: 20, color: colors.text },
  tags: { fontSize: fontSize.tiny + 1, color: colors.textMuted },
});
