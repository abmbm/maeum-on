// [11] 지도 탐색
// 지금은 회색 플레이스홀더 위에 마커를 띄워요.
// TODO(지도 담당): 카카오맵 키를 받으면 MapArea 부분을 WebView 카카오맵으로 교체
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { AppButton, Chip, Screen } from "../../components";
import { PLACE_TYPES, type PlaceType } from "../../constants/places";
import { colors, fontSize, radius } from "../../constants/theme";
import type { Place } from "../../data/types";
import { useAppStore } from "../../store/AppStore";

const NIGHT = "야간·주말";
const FILTERS = [...PLACE_TYPES, NIGHT];

const MARKER_ICON: Record<PlaceType, keyof typeof Ionicons.glyphMap> = {
  정신건강의학과: "medkit",
  심리상담소: "chatbubbles",
  정신건강복지센터: "home",
};

export default function MapScreen() {
  const { places, bookmarks, toggleBookmark } = useAppStore();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(places[0]?.id ?? null);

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
        <View style={styles.mapPlaceholder}>
          <Text style={styles.mapText}>MAP PLACEHOLDER</Text>
        </View>
        {visible.map((p) => {
          const active = p.id === selectedId;
          return (
            <Pressable
              key={p.id}
              onPress={() => setSelectedId(p.id)}
              style={[
                styles.marker,
                active && styles.markerActive,
                { left: `${p.position.x * 100}%`, top: `${p.position.y * 100}%` },
              ]}
              accessibilityLabel={p.name}
            >
              <Ionicons name={MARKER_ICON[p.type]} size={active ? 18 : 14} color={colors.onPrimary} />
            </Pressable>
          );
        })}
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
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {FILTERS.map((f) => (
            <Chip key={f} label={f} selected={filters.includes(f)} onPress={() => toggleFilter(f)} />
          ))}
        </ScrollView>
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
            <Pressable onPress={() => toggleBookmark(selected.id)} hitSlop={10} accessibilityLabel="즐겨찾기">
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
  mapPlaceholder: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceStrong },
  mapText: { fontSize: fontSize.small, fontWeight: "700", color: colors.textMuted, letterSpacing: 1 },
  marker: {
    position: "absolute",
    width: 32,
    height: 32,
    marginLeft: -16,
    marginTop: -16,
    borderRadius: 16,
    backgroundColor: colors.textSub,
    borderWidth: 2,
    borderColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  markerActive: {
    width: 42,
    height: 42,
    marginLeft: -21,
    marginTop: -21,
    borderRadius: 21,
    backgroundColor: colors.primary,
  },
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
  typeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: colors.surface },
  typeText: { fontSize: fontSize.tiny, color: colors.textSub, fontWeight: "600" },
  distance: { fontSize: fontSize.tiny + 1, color: colors.textMuted },
  cardName: { fontSize: fontSize.h2 + 1, fontWeight: "800", color: colors.text },
  tagRow: { flexDirection: "row", gap: 6 },
  tag: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.full, backgroundColor: colors.surface },
  tagText: { fontSize: fontSize.tiny + 1, color: colors.textSub },
  emptyText: { fontSize: fontSize.small, color: colors.textSub, textAlign: "center" },
});
