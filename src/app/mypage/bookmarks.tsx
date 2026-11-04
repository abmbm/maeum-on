// [14-1] 즐겨찾기한 기관 (마이페이지 → 나의 활동)
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Header, Screen } from "../../components";
import EmptyState from "../../components/EmptyState";
import { colors, fontSize, radius } from "../../constants/theme";
import type { Place } from "../../data/types";
import { useAppStore } from "../../store/AppStore";

export default function BookmarksScreen() {
  const { places, bookmarks, getPlace, toggleBookmark } = useAppStore();
  // 최근에 즐겨찾기한 기관이 위로
  const list = [...bookmarks]
    .reverse()
    .map(getPlace)
    .filter((p): p is Place => !!p);
  const loading = bookmarks.length > 0 && places.length === 0; // 기관 목록을 아직 불러오는 중

  return (
    <Screen>
      <Header title="즐겨찾기한 기관" />
      <ScrollView contentContainerStyle={styles.container}>
        {!loading && list.length > 0 && <Text style={styles.count}>총 {list.length}곳</Text>}
        {loading ? (
          <EmptyState title="" loading />
        ) : list.length === 0 ? (
          <EmptyState
            icon="bookmark-outline"
            title="즐겨찾기한 기관이 없어요"
            message={"지도나 기관 상세에서 북마크를 누르면\n여기에서 모아 볼 수 있어요."}
            actionLabel="지도에서 찾아보기"
            onAction={() => router.push("/map")}
          />
        ) : (
          list.map((p) => (
            <Pressable
              key={p.id}
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}
              onPress={() => router.push({ pathname: "/place/[id]", params: { id: p.id } })}
            >
              <View style={styles.cardHead}>
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={styles.metaRow}>
                    <View style={styles.typeBadge}>
                      <Text style={styles.typeText}>{p.type}</Text>
                    </View>
                    <Text style={styles.distance}>{p.distance}</Text>
                    {p.nightWeekend && <Text style={styles.distance}>· 야간·주말</Text>}
                  </View>
                  <Text style={styles.name}>{p.name}</Text>
                  <Text style={styles.address} numberOfLines={1}>
                    {p.address}
                  </Text>
                </View>
                <Pressable
                  onPress={() => toggleBookmark(p.id)}
                  hitSlop={10}
                  accessibilityLabel="즐겨찾기 해제"
                >
                  <Ionicons name="bookmark" size={22} color={colors.text} />
                </Pressable>
              </View>
              {p.topTags.length > 0 && (
                <View style={styles.tagRow}>
                  {p.topTags.map((t) => (
                    <View key={t} style={styles.tag}>
                      <Text style={styles.tagText}>#{t}</Text>
                    </View>
                  ))}
                </View>
              )}
            </Pressable>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingBottom: 24, gap: 12 },
  count: { fontSize: fontSize.small, color: colors.textSub, marginBottom: 2 },
  card: {
    padding: 18,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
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
  name: { fontSize: fontSize.h2, fontWeight: "800", color: colors.text },
  address: { fontSize: fontSize.small, color: colors.textSub },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
  },
  tagText: { fontSize: fontSize.tiny + 1, color: colors.textSub },
});
