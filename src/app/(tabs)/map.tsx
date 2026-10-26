// [11] 지도 탐색
// 카카오맵(WebView) 위에 기관 마커를 띄우고, 마커를 누르면 아래 카드가 바뀌어요.
// 오른쪽 위 버튼을 누르면 내 현재 위치를 표시하고 그쪽으로 지도를 옮겨요.
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { AppButton, Chip, Screen } from "../../components";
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

// 지도 기본 중심: 배화여자대학교 근처 (시연 지역 정해지면 바꾸기)
const MAP_CENTER = { lat: 37.5786, lng: 126.9686 };

// TODO(백엔드): 지금 예시 데이터에는 위도·경도가 없어서, 회색 지도용 position(x, y)을
// 중심 근처 좌표로 임시 변환해요. Firestore places에 진짜 위도·경도가 들어오면
// 이 함수 안에서 p.position 대신 진짜 좌표를 쓰도록 바꾸기.
const toMarker = (p: Place): MapMarker => ({
  id: p.id,
  name: p.name,
  lat: MAP_CENTER.lat + (0.5 - p.position.y) * 0.02,
  lng: MAP_CENTER.lng + (p.position.x - 0.5) * 0.02,
});

export default function MapScreen() {
  const { places, bookmarks, toggleBookmark } = useAppStore();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(places[0]?.id ?? null);
  const [myLocation, setMyLocation] = useState<LatLng | null>(null);
  const [focus, setFocus] = useState<FocusRequest | null>(null);
  const [locating, setLocating] = useState(false);

  // 화면을 열 때, 이미 위치 권한을 허용한 상태면 조용히 내 위치를 표시해요 (권한 창은 안 띄움)
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== "granted") return;
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setMyLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      } catch {
        // 위치를 못 가져와도 지도는 그대로 보여요
      }
    })();
  }, []);

  // 내 위치 버튼: 권한을 묻고, 내 위치로 지도를 옮겨요
  const goToMyLocation = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "위치 권한이 꺼져 있어요",
          "휴대폰 설정에서 Expo Go의 위치 권한을 허용하면 내 주변 기관을 볼 수 있어요.",
        );
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      setMyLocation(here);
      setFocus({ ...here, id: Date.now() });
    } catch {
      Alert.alert("내 위치를 찾지 못했어요", "휴대폰의 위치(GPS)가 켜져 있는지 확인해 주세요.");
    } finally {
      setLocating(false);
    }
  };

  const toggleFilter = (f: string) =>
    setFilters((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]));

  const typeFilters = filters.filter((f) => f !== NIGHT);
  const visible = places.filter((p: Place) => {
    if (typeFilters.length > 0 && !typeFilters.includes(p.type)) return false;
    if (filters.includes(NIGHT) && !p.nightWeekend) return false;
    if (query && !p.name.includes(query) && !p.address.includes(query)) return false;
    return true;
  });
  const selected = visible.find((p) => p.id === selectedId) ?? null;

  return (
    <Screen edges={["top"]} style={{ backgroundColor: colors.surfaceStrong }}>
      {/* 지도 영역 */}
      <View style={StyleSheet.absoluteFill}>
        <KakaoMap
          center={MAP_CENTER}
          markers={visible.map(toMarker)}
          myLocation={myLocation}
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

      {/* 선택한 기관 카드 */}
      {selected ? (
        <View style={styles.card}>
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
              onPress={() => toggleBookmark(selected.id)}
              hitSlop={10}
              accessibilityLabel="즐겨찾기"
            >
              <Ionicons
                name={bookmarks.includes(selected.id) ? "bookmark" : "bookmark-outline"}
                size={22}
                color={colors.text}
              />
            </Pressable>
          </View>
          <View style={styles.tagRow}>
            {selected.topTags.map((t) => (
              <View key={t} style={styles.tag}>
                <Text style={styles.tagText}>#{t}</Text>
              </View>
            ))}
          </View>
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
  locateButton: {
    alignSelf: "flex-end",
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
  emptyText: { fontSize: fontSize.small, color: colors.textSub, textAlign: "center" },
});
