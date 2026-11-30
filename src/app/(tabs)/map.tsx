// [11] 지도 탐색
// 카카오맵(WebView) 위에 기관 마커를 띄우고, 마커를 누르면 아래 카드가 바뀌어요.
// 위쪽 왼쪽: AI 추천 / 위쪽 오른쪽: 내 위치
// 추천 화면의 "지도에서 보기" → 추천 기관만 표시 (focusId, ids)
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { AppButton, Chip, Screen } from "../../components";
import ActionSheet from "../../components/ActionSheet";
import Toast, { type ToastMessage } from "../../components/Toast";
import KakaoMap, {
  type FocusRequest,
  type LatLng,
  type MapMarker,
} from "../../components/KakaoMap";
import { PLACE_TYPES } from "../../constants/places";
import { colors, fontSize, radius } from "../../constants/theme";
import type { Place } from "../../data/types";
import { useAppStore } from "../../store/AppStore";

const NIGHT = "야간·주말";
const FILTERS = [...PLACE_TYPES, NIGHT];

// 지도 기본 중심: 시연 지역 송파구 (송파구청 근처)
const MAP_CENTER = { lat: 37.5145, lng: 127.1059 };
// 내 위치에서 이 거리(km) 안에 기관이 하나도 없으면 "시연 지역으로 갈까요?" 안내
const NEARBY_KM = 5;

const toMarker = (p: Place): MapMarker => ({
  id: p.id,
  name: p.name,
  lat: p.lat,
  lng: p.lng,
});

// 두 위치 사이 거리(km)
function distanceKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

type Notice = "permission" | "locateFail" | "farAway" | null;

export default function MapScreen() {
  const { places, bookmarks, toggleBookmark } = useAppStore();
  const { focusId, ids } = useLocalSearchParams<{ focusId?: string; ids?: string }>();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [myLocation, setMyLocation] = useState<LatLng | null>(null);
  const [focus, setFocus] = useState<FocusRequest | null>(null);
  const [locating, setLocating] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [toast, setToast] = useState<ToastMessage>(null);
  const [cardHeight, setCardHeight] = useState(0); // 알림을 카드 바로 위에 띄우려고 재요
  const [recIds, setRecIds] = useState<string[] | null>(null); // AI 추천 기관만 보기

  // 추천 화면에서 "지도에서 보기"로 오면: 추천 기관만 보이게 + 고른 기관으로 이동
  useEffect(() => {
    if (ids) setRecIds(ids.split(",").filter(Boolean));
    if (!focusId) return;
    const p = places.find((x) => x.id === focusId);
    if (!p) return;
    setSelectedId(p.id);
    setFocus({ lat: p.lat, lng: p.lng, id: Date.now() });
  }, [focusId, ids, places]);

  // 즐겨찾기 누르면 바뀐 결과를 잠깐 알려줘요
  const handleBookmark = (id: string) => {
    const adding = !bookmarks.includes(id);
    toggleBookmark(id);
    setToast({
      text: adding ? "즐겨찾기에 추가했어요" : "즐겨찾기에서 뺐어요",
      id: Date.now(),
    });
  };

  // 화면을 열 때, 이미 위치 권한을 허용한 상태면 조용히 내 위치를 표시해요 (권한 창은 안 띄움)
  // 마지막으로 알던 위치를 먼저 바로 찍고, 새 위치가 오면 바꿔요
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== "granted") return;
        const last = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000 });
        if (last) setMyLocation({ lat: last.coords.latitude, lng: last.coords.longitude });
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setMyLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      } catch {
        // 위치를 못 가져와도 지도는 그대로 보여요
      }
    })();
  }, []);

  // 주변에 등록된 기관이 없으면 (예: 송파구 밖) 시연 지역으로 갈지 물어봐요
  const checkNearby = (here: LatLng) => {
    const hasNearby = places.some((p) => distanceKm(here, { lat: p.lat, lng: p.lng }) <= NEARBY_KM);
    if (places.length > 0 && !hasNearby) setNotice("farAway");
  };

  // 내 위치 버튼: 빠른 위치로 먼저 이동 → 정확한 위치가 오면 한 번 더 맞춰요
  const goToMyLocation = async () => {
    setLocating(true);
    const first: { pos: LatLng | null } = { pos: null }; // 처음 보여준 위치
    const show = (here: LatLng) => {
      setMyLocation(here);
      setFocus({ ...here, id: Date.now() });
      if (!first.pos) {
        first.pos = here;
        setLocating(false); // 첫 위치가 보이면 로딩 표시는 끝
        checkNearby(here);
      }
    };
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setNotice("permission");
        return;
      }
      // 1) 바로: 이미 화면에 찍힌 위치나, 휴대폰이 마지막으로 알던 위치
      if (myLocation) show(myLocation);
      else {
        const last = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000 });
        if (last) show({ lat: last.coords.latitude, lng: last.coords.longitude });
      }
      // 2) 조금 뒤: 새로 잡은 정확한 위치 (실내에서는 몇 초 걸릴 수 있어요)
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const fresh = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      // 처음 위치와 거의 같으면(100m 이내) 지도는 다시 안 움직이고 점만 맞춰요
      if (first.pos && distanceKm(first.pos, fresh) < 0.1) setMyLocation(fresh);
      else show(fresh);
    } catch {
      if (!first.pos) setNotice("locateFail");
    } finally {
      setLocating(false);
    }
  };

  const goToDemoArea = () => {
    setNotice(null);
    setFocus({ ...MAP_CENTER, id: Date.now() });
  };

  const toggleFilter = (f: string) =>
    setFilters((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]));

  const clearRec = () => {
    setRecIds(null);
    router.setParams({ focusId: undefined, ids: undefined });
  };

  const typeFilters = filters.filter((f) => f !== NIGHT);
  const visible = places.filter((p: Place) => {
    if (recIds && !recIds.includes(p.id)) return false;
    if (typeFilters.length > 0 && !typeFilters.includes(p.type)) return false;
    if (filters.includes(NIGHT) && !p.nightWeekend) return false;
    if (query && !p.name.includes(query) && !p.address.includes(query)) return false;
    return true;
  });
  // 기관 카드는 마커를 눌렀을 때만 보여줘요. 검색어를 입력했을 때는 찾은 첫 기관을 보여줘요
  // (처음 열 때는 카드 없이 지도만 보여요)
  const selected =
    visible.find((p) => p.id === selectedId) ?? (query.trim() ? (visible[0] ?? null) : null);

  return (
    <Screen edges={["top"]} style={{ backgroundColor: colors.bg }}>
      {/* 지도 영역 */}
      <View style={StyleSheet.absoluteFill}>
        <KakaoMap
          center={MAP_CENTER}
          markers={visible.map(toMarker)}
          myLocation={myLocation}
          fitToMarkers
          focus={focus}
          onMarkerPress={setSelectedId}
        />
      </View>

      {/* 검색 + 필터 */}
      <View style={styles.top}>
        <View style={styles.search}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="지역이나 기관 이름을 검색하세요"
            placeholderTextColor={colors.textMuted}
            value={query}
            onChangeText={setQuery}
          />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {FILTERS.map((f) => (
            <Chip
              key={f}
              label={f}
              selected={filters.includes(f)}
              onPress={() => toggleFilter(f)}
            />
          ))}
        </ScrollView>

        {/* 왼쪽: AI 추천 (+ 추천만 보는 중이면 전체 보기) / 오른쪽: 내 위치 */}
        <View style={styles.toolRow}>
          <View style={styles.toolLeft}>
            <Pressable
              onPress={() => router.push("/recommend")}
              style={({ pressed }) => [styles.aiButton, pressed && { opacity: 0.85 }]}
              accessibilityLabel="나에게 맞는 기관 AI 추천 받기"
            >
              <Ionicons name="sparkles" size={15} color={colors.onPrimary} />
              <Text style={styles.aiButtonText}>
                {recIds ? `AI 추천 ${recIds.length}곳` : "AI 추천"}
              </Text>
            </Pressable>
            {recIds && (
              <Pressable onPress={clearRec} style={styles.allButton} hitSlop={6}>
                <Text style={styles.allButtonText}>전체 보기</Text>
              </Pressable>
            )}
          </View>
          <Pressable
            onPress={goToMyLocation}
            disabled={locating}
            style={styles.locateButton}
            accessibilityLabel="내 위치로 이동"
          >
            {locating ? (
              <ActivityIndicator size="small" color={colors.text} />
            ) : (
              <Ionicons name="locate" size={22} color={colors.text} />
            )}
          </Pressable>
        </View>
      </View>

      {/* 선택한 기관 카드 */}
      {places.length === 0 ? (
        <View style={styles.card}>
          <View style={styles.loadingRow}>
            <ActivityIndicator color={colors.textSub} />
            <Text style={styles.emptyText}>기관 정보를 불러오는 중이에요…</Text>
          </View>
        </View>
      ) : selected ? (
        <View style={styles.card} onLayout={(e) => setCardHeight(e.nativeEvent.layout.height)}>
          <View style={styles.cardHead}>
            <View style={{ flex: 1, gap: 6 }}>
              <View style={styles.metaRow}>
                <View style={styles.typeBadge}>
                  <Text style={styles.typeText}>{selected.type}</Text>
                </View>
                <Text style={styles.distance}>{selected.distance}</Text>
              </View>
              <Text style={styles.cardName}>{selected.name}</Text>
            </View>
            <Pressable
              onPress={() => handleBookmark(selected.id)}
              hitSlop={10}
              accessibilityLabel={bookmarks.includes(selected.id) ? "즐겨찾기 해제" : "즐겨찾기"}
            >
              <Ionicons
                name={bookmarks.includes(selected.id) ? "bookmark" : "bookmark-outline"}
                size={22}
                color={colors.text}
              />
            </Pressable>
          </View>
          {selected.topTags.length > 0 ? (
            <View style={styles.tagRow}>
              {selected.topTags.map((t) => (
                <View key={t} style={styles.tag}>
                  <Text style={styles.tagText}>#{t}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.noTags}>아직 성향 후기가 없어요</Text>
          )}
          <AppButton
            label="상세 정보 보기"
            onPress={() => router.push({ pathname: "/place/[id]", params: { id: selected.id } })}
          />
        </View>
      ) : visible.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.emptyText}>조건에 맞는 기관이 없어요. 필터를 바꿔 보세요.</Text>
        </View>
      ) : null}

      {/* 즐겨찾기 추가·해제 알림 (카드 바로 위에 잠깐 떠요) */}
      <Toast
        message={toast}
        bottom={selected ? 16 + cardHeight + 12 : 24}
        onHide={() => setToast(null)}
      />

      {/* 안내 창 (옆으로 밀거나 바깥을 누르면 닫혀요) */}
      <ActionSheet
        visible={notice === "permission"}
        title="위치 권한이 꺼져 있어요"
        message="휴대폰 설정에서 Expo Go의 위치 권한을 허용하면 내 주변 기관을 볼 수 있어요."
        actions={[]}
        cancelLabel="확인"
        onClose={() => setNotice(null)}
      />
      <ActionSheet
        visible={notice === "locateFail"}
        title="내 위치를 찾지 못했어요"
        message="휴대폰의 위치(GPS)가 켜져 있는지 확인해 주세요."
        actions={[]}
        cancelLabel="확인"
        onClose={() => setNotice(null)}
      />
      <ActionSheet
        visible={notice === "farAway"}
        title="주변에 등록된 기관이 없어요"
        message="지금은 시연 지역(송파구)의 기관만 보여드려요. 송파구로 이동할까요?"
        actions={[{ label: "송파구로 이동", onPress: goToDemoArea }]}
        cancelLabel="여기 있기"
        onClose={() => setNotice(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: 16, paddingTop: 8, gap: 10 },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  searchInput: { flex: 1, fontSize: fontSize.body - 1, color: colors.text },
  filters: { gap: 8, paddingRight: 16 },
  toolRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  toolLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  aiButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: colors.primary,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  aiButtonText: { fontSize: fontSize.small + 1, fontWeight: "800", color: colors.onPrimary },
  allButton: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    justifyContent: "center",
    backgroundColor: colors.bg,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  allButtonText: { fontSize: fontSize.small, fontWeight: "700", color: colors.text },
  locateButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  card: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 16,
    padding: 18,
    borderRadius: radius.xl,
    backgroundColor: colors.bg,
    gap: 12,
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  loadingRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  cardHead: { flexDirection: "row", alignItems: "flex-start" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: colors.surface,
  },
  typeText: { fontSize: fontSize.tiny, color: colors.textSub, fontWeight: "600" },
  distance: { fontSize: fontSize.tiny + 1, color: colors.textMuted },
  cardName: { fontSize: fontSize.h2 + 1, fontWeight: "800", color: colors.text },
  tagRow: { flexDirection: "row", gap: 6 },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
  },
  tagText: { fontSize: fontSize.tiny + 1, color: colors.textSub },
  noTags: { fontSize: fontSize.small, color: colors.textMuted },
  emptyText: { fontSize: fontSize.small, color: colors.textSub, textAlign: "center" },
});
