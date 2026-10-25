// [12] 기관 상세
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppButton, Header, Screen } from "../../components";
import { colors, fontSize, radius } from "../../constants/theme";
import { useAppStore } from "../../store/AppStore";

export default function PlaceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getPlace, reviews, bookmarks, toggleBookmark } = useAppStore();
  const insets = useSafeAreaInsets();
  const [showAll, setShowAll] = useState(false);
  const place = getPlace(id);

  if (!place) {
    return (
      <Screen>
        <Header />
        <Text style={{ textAlign: "center", marginTop: 40, color: colors.textSub }}>기관 정보를 찾을 수 없어요.</Text>
      </Screen>
    );
  }

  const placeReviews = reviews.filter((r) => r.placeId === place.id);
  const shownReviews = showAll ? placeReviews : placeReviews.slice(0, 3);
  const bookmarked = bookmarks.includes(place.id);

  const actions = [
    { icon: "call-outline" as const, label: "전화하기", onPress: () => Linking.openURL(`tel:${place.phone}`) },
    {
      icon: "navigate-outline" as const,
      label: "길찾기",
      onPress: () => Linking.openURL(`https://map.kakao.com/link/search/${encodeURIComponent(place.name)}`),
    },
    {
      icon: "share-outline" as const,
      label: "공유하기",
      onPress: () => Share.share({ message: `${place.name}\n${place.address}\n${place.phone}` }),
    },
  ];

  return (
    <Screen edges={["bottom"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {/* 기관 이미지 자리 */}
        <View style={styles.image}>
          <Text style={styles.imageText}>INSTITUTION IMAGE</Text>
          <View style={[styles.imageButtons, { top: insets.top + 8 }]}>
            <Pressable style={styles.roundBtn} onPress={() => router.back()} accessibilityLabel="뒤로 가기">
              <Ionicons name="chevron-back" size={20} color={colors.text} />
            </Pressable>
            <Pressable style={styles.roundBtn} onPress={() => toggleBookmark(place.id)} accessibilityLabel="즐겨찾기">
              <Ionicons name={bookmarked ? "bookmark" : "bookmark-outline"} size={18} color={colors.text} />
            </Pressable>
          </View>
        </View>

        <View style={styles.sheet}>
          <View style={styles.typeBadge}>
            <Text style={styles.typeText}>{place.type}</Text>
          </View>
          <Text style={styles.name}>{place.name}</Text>
          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={14} color={colors.textSub} />
            <Text style={styles.infoText}>{place.address}</Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="time-outline" size={14} color={colors.textSub} />
            <Text style={styles.infoText}>{place.hours}</Text>
          </View>

          <View style={styles.actions}>
            {actions.map((a) => (
              <Pressable key={a.label} style={styles.actionBtn} onPress={a.onPress}>
                <Ionicons name={a.icon} size={20} color={colors.text} />
                <Text style={styles.actionLabel}>{a.label}</Text>
              </Pressable>
            ))}
          </View>

          {/* 진료 스타일 */}
          <Text style={styles.section}>방문자들이 말하는 진료 스타일</Text>
          {place.styleStats.map((s) => (
            <View key={s.label} style={styles.statItem}>
              <View style={styles.statHead}>
                <Text style={styles.statLabel}>{s.label}</Text>
                <Text style={styles.statPercent}>{s.percent}%</Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${s.percent}%` }]} />
              </View>
            </View>
          ))}

          {/* 후기 */}
          <View style={styles.reviewHead}>
            <Text style={[styles.section, { marginTop: 0, marginBottom: 0 }]}>방문자 한 줄 후기</Text>
            {placeReviews.length > 3 && (
              <Pressable onPress={() => setShowAll(!showAll)} hitSlop={8}>
                <Text style={styles.more}>{showAll ? "접기" : "전체보기"}</Text>
              </Pressable>
            )}
          </View>
          {shownReviews.length === 0 ? (
            <Text style={styles.noReview}>아직 후기가 없어요. 첫 후기를 남겨 주세요.</Text>
          ) : (
            shownReviews.map((r) => (
              <View key={r.id} style={styles.review}>
                <View style={styles.reviewMeta}>
                  <Text style={styles.anon}>익명</Text>
                  {r.verified && (
                    <View style={styles.verified}>
                      <Text style={styles.verifiedText}>방문 인증</Text>
                    </View>
                  )}
                </View>
                {r.comment ? <Text style={styles.reviewText}>“{r.comment}”</Text> : null}
                <Text style={styles.reviewTags}>{r.tags.map((t) => `#${t}`).join("  ")}</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      <View style={styles.bottom}>
        <AppButton
          label="후기 남기기"
          onPress={() => router.push({ pathname: "/review/new", params: { placeId: place.id } })}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  image: { height: 240, backgroundColor: colors.surfaceStrong, alignItems: "center", justifyContent: "center" },
  imageText: { fontSize: fontSize.small, fontWeight: "700", color: colors.textMuted, letterSpacing: 1 },
  imageButtons: { position: "absolute", left: 16, right: 16, flexDirection: "row", justifyContent: "space-between" },
  roundBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  sheet: {
    marginTop: -24,
    borderTopLeftRadius: radius.xl + 4,
    borderTopRightRadius: radius.xl + 4,
    backgroundColor: colors.bg,
    padding: 20,
    paddingTop: 24,
  },
  typeBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: colors.surface,
  },
  typeText: { fontSize: fontSize.tiny, color: colors.textSub, fontWeight: "600" },
  name: { fontSize: fontSize.title, fontWeight: "800", color: colors.text, marginTop: 10, marginBottom: 8 },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  infoText: { fontSize: fontSize.small, color: colors.textSub, flex: 1 },
  actions: { flexDirection: "row", gap: 8, marginTop: 20 },
  actionBtn: {
    flex: 1,
    height: 64,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  actionLabel: { fontSize: fontSize.tiny + 1, color: colors.text },
  section: { fontSize: fontSize.h2, fontWeight: "800", color: colors.text, marginTop: 32, marginBottom: 16 },
  statItem: { marginBottom: 14, gap: 6 },
  statHead: { flexDirection: "row", justifyContent: "space-between" },
  statLabel: { fontSize: fontSize.small, color: colors.text, fontWeight: "600" },
  statPercent: { fontSize: fontSize.small, color: colors.text, fontWeight: "700" },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.surface, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.primary },
  reviewHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 32, marginBottom: 14 },
  more: { fontSize: fontSize.small, color: colors.textSub, textDecorationLine: "underline" },
  noReview: { fontSize: fontSize.small, color: colors.textSub },
  review: { padding: 16, borderRadius: radius.md, backgroundColor: colors.surface, marginBottom: 10, gap: 8 },
  reviewMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  anon: { fontSize: fontSize.small, fontWeight: "700", color: colors.text },
  verified: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, backgroundColor: colors.primary },
  verifiedText: { fontSize: 10, color: colors.onPrimary, fontWeight: "700" },
  reviewText: { fontSize: fontSize.small + 1, lineHeight: 20, color: colors.text },
  reviewTags: { fontSize: fontSize.tiny + 1, color: colors.textMuted },
  bottom: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
});
