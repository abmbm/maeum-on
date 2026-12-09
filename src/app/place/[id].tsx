// [12] 기관 상세
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import * as WebBrowser from "expo-web-browser";
import { Image, Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppButton, Header, Screen } from "../../components";
import LongVisitBadge, { isLongVisitReview } from "../../components/LongVisitBadge";
import Toast, { type ToastMessage } from "../../components/Toast";
import { colors, fontSize, radius } from "../../constants/theme";
import type { Review } from "../../data/types";
import { useAppStore } from "../../store/AppStore";

// 시연용 예시 후기인지 (보민: 후기 데이터에 demo: true)
const isDemo = (r: Review) => Boolean((r as Review & { demo?: boolean }).demo);

export default function PlaceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getPlace, reviews, bookmarks, toggleBookmark } = useAppStore();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastMessage>(null);
  const place = getPlace(id);

  if (!place) {
    return (
      <Screen>
        <Header />
        <Text style={{ textAlign: "center", marginTop: 40, color: colors.textSub }}>
          기관 정보를 찾을 수 없어요.
        </Text>
      </Screen>
    );
  }

  const placeReviews = reviews.filter((r) => r.placeId === place.id);
  const shownReviews = placeReviews.slice(0, 3); // 상세에서는 3개만, 나머지는 "전체보기" 화면에서
  const hasDemo = placeReviews.some(isDemo);
  const bookmarked = bookmarks.includes(place.id);
  // 운영시간이 확인되지 않은 기관은 전화 확인 안내
  const hoursKnown = Boolean(place.hours) && !place.hours.includes("전화");

  const handleBookmark = () => {
    toggleBookmark(place.id);
    setToast({
      text: bookmarked ? "즐겨찾기에서 뺐어요" : "즐겨찾기에 추가했어요",
      id: Date.now(),
    });
  };

  const actions = [
    {
      icon: "call-outline" as const,
      label: "전화하기",
      disabled: !place.phone,
      onPress: () => Linking.openURL(`tel:${place.phone}`),
    },
    {
      icon: "navigate-outline" as const,
      label: "길찾기",
      disabled: false,
      onPress: () =>
        Linking.openURL(`https://map.kakao.com/link/search/${encodeURIComponent(place.name)}`),
    },
    {
      icon: "share-outline" as const,
      label: "공유하기",
      disabled: false,
      onPress: () => Share.share({ message: `${place.name}\n${place.address}\n${place.phone}` }),
    },
  ];

  return (
    <Screen edges={["bottom"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {/* 기관 이미지 자리 (12/10)
            - 병원 사진은 저작권 때문에 앱에 직접 넣지 않고, 온이 그림을 보여줘요
            - 실제 사진은 [카카오맵에서 사진 보기]로 카카오맵 장소 페이지를 열어서 봐요 (공식 링크 방식) */}
        <View style={styles.image}>
          <Image
            source={require("../../../assets/images/maeumon-logo.png")}
            style={styles.imageLogo}
            resizeMode="contain"
            accessibilityLabel="마음온 캐릭터 온이"
          />
          <Pressable
            style={styles.photoBtn}
            onPress={() =>
              WebBrowser.openBrowserAsync(
                `https://map.kakao.com/link/search/${encodeURIComponent(place.name)}`,
              )
            }
            accessibilityRole="link"
            accessibilityLabel="카카오맵에서 병원 사진 보기"
          >
            <Ionicons name="images-outline" size={14} color={colors.text} />
            <Text style={styles.photoBtnText}>카카오맵에서 사진 보기</Text>
          </Pressable>
          <View style={[styles.imageButtons, { top: insets.top + 8 }]}>
            <Pressable
              style={styles.roundBtn}
              onPress={() => router.back()}
              accessibilityLabel="뒤로 가기"
            >
              <Ionicons name="chevron-back" size={20} color={colors.text} />
            </Pressable>
            <Pressable
              style={styles.roundBtn}
              onPress={handleBookmark}
              accessibilityLabel={bookmarked ? "즐겨찾기 해제" : "즐겨찾기"}
            >
              <Ionicons
                name={bookmarked ? "bookmark" : "bookmark-outline"}
                size={18}
                color={colors.text}
              />
            </Pressable>
          </View>
        </View>

        <View style={styles.sheet}>
          <View style={styles.badgeRow}>
            <View style={styles.typeBadge}>
              <Text style={styles.typeText}>{place.type}</Text>
            </View>
            {place.nightWeekend && (
              <View style={styles.typeBadge}>
                <Text style={styles.typeText}>야간·주말 운영</Text>
              </View>
            )}
          </View>
          <Text style={styles.name}>{place.name}</Text>
          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={14} color={colors.textSub} />
            <Text style={styles.infoText}>
              {place.address}
              {place.distance ? `  ·  ${place.distance}` : ""}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="time-outline" size={14} color={colors.textSub} />
            <Text style={[styles.infoText, !hoursKnown && styles.infoMuted]}>
              {hoursKnown ? place.hours : "운영시간은 전화로 확인해 주세요"}
            </Text>
          </View>
          {place.phone ? (
            <View style={styles.infoRow}>
              <Ionicons name="call-outline" size={14} color={colors.textSub} />
              <Text style={styles.infoText}>{place.phone}</Text>
            </View>
          ) : null}

          <View style={styles.actions}>
            {actions.map((a) => (
              <Pressable
                key={a.label}
                style={[styles.actionBtn, a.disabled && { opacity: 0.4 }]}
                onPress={a.onPress}
                disabled={a.disabled}
              >
                <Ionicons name={a.icon} size={20} color={colors.text} />
                <Text style={styles.actionLabel}>{a.label}</Text>
              </Pressable>
            ))}
          </View>

          {/* 진료 스타일 */}
          <Text style={styles.section}>방문자들이 말하는 진료 스타일</Text>
          {place.styleStats.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>아직 진료 스타일 후기가 없어요</Text>
              <Text style={styles.emptyText}>
                다녀온 분들의 후기가 모이면 여기에 비율로 보여드려요.
              </Text>
            </View>
          ) : (
            <>
              <Text style={styles.statNote}>
                후기 {placeReviews.length}개 기준 · 좋고 나쁨이 아니라 나와 맞는지 보는 정보예요
              </Text>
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
            </>
          )}

          {/* 후기 */}
          <View style={styles.reviewHead}>
            <Text style={[styles.section, { marginTop: 0, marginBottom: 0 }]}>
              방문자 한 줄 후기
            </Text>
            {placeReviews.length > 3 && (
              <Pressable
                onPress={() =>
                  router.push({ pathname: "/review/list", params: { placeId: place.id } })
                }
                hitSlop={8}
              >
                <Text style={styles.more}>전체보기 ({placeReviews.length}) ›</Text>
              </Pressable>
            )}
          </View>
          {hasDemo && (
            <Text style={styles.demoNote}>
              ⓘ "시연용 예시" 표시가 있는 후기는 앱 시연을 위해 만든 예시예요. 실제 방문 후기가
              아니에요.
            </Text>
          )}
          {shownReviews.length === 0 ? (
            <Text style={styles.noReview}>
              아직 후기가 없어요. 다녀오셨다면 첫 후기를 남겨 주세요.
            </Text>
          ) : (
            shownReviews.map((r) => (
              <View key={r.id} style={styles.review}>
                <View style={styles.reviewMeta}>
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

      {/* 즐겨찾기 추가·해제 알림 */}
      <Toast message={toast} bottom={insets.bottom + 88} onHide={() => setToast(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  image: {
    height: 200,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  imageLogo: { width: 120, height: 120 },
  photoBtn: {
    position: "absolute",
    right: 16,
    bottom: 28, // 아래 흰 시트가 살짝 덮어서 그 위로
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: 30,
    paddingHorizontal: 12,
    borderRadius: 15,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  photoBtnText: { fontSize: fontSize.tiny + 1, fontWeight: "700", color: colors.text },
  imageButtons: {
    position: "absolute",
    left: 16,
    right: 16,
    flexDirection: "row",
    justifyContent: "space-between",
  },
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
  badgeRow: { flexDirection: "row", gap: 6 },
  typeBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: colors.surface,
  },
  typeText: { fontSize: fontSize.tiny, color: colors.textSub, fontWeight: "600" },
  name: {
    fontSize: fontSize.title,
    fontWeight: "800",
    color: colors.text,
    marginTop: 10,
    marginBottom: 8,
  },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  infoText: { fontSize: fontSize.small, color: colors.textSub, flex: 1 },
  infoMuted: { color: colors.textMuted },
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
  section: {
    fontSize: fontSize.h2,
    fontWeight: "800",
    color: colors.text,
    marginTop: 32,
    marginBottom: 16,
  },
  statNote: {
    fontSize: fontSize.tiny + 1,
    color: colors.textMuted,
    marginTop: -8,
    marginBottom: 14,
  },
  emptyBox: { padding: 16, borderRadius: radius.md, backgroundColor: colors.surface, gap: 4 },
  emptyTitle: { fontSize: fontSize.small, fontWeight: "700", color: colors.textSub },
  emptyText: { fontSize: fontSize.tiny + 1, lineHeight: 18, color: colors.textMuted },
  statItem: { marginBottom: 14, gap: 6 },
  statHead: { flexDirection: "row", justifyContent: "space-between" },
  statLabel: { fontSize: fontSize.small, color: colors.text, fontWeight: "600" },
  statPercent: { fontSize: fontSize.small, color: colors.text, fontWeight: "700" },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.surface, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.primary },
  reviewHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 32,
    marginBottom: 14,
  },
  more: { fontSize: fontSize.small, color: colors.textSub, textDecorationLine: "underline" },
  demoNote: {
    fontSize: fontSize.tiny + 1,
    lineHeight: 18,
    color: colors.textMuted,
    marginTop: -4,
    marginBottom: 12,
  },
  noReview: { fontSize: fontSize.small, color: colors.textSub },
  review: {
    padding: 16,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    marginBottom: 10,
    gap: 8,
  },
  reviewMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  anon: { fontSize: fontSize.small, fontWeight: "700", color: colors.text },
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
  reviewText: { fontSize: fontSize.small + 1, lineHeight: 20, color: colors.text },
  reviewTags: { fontSize: fontSize.tiny + 1, color: colors.textMuted },
  bottom: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
