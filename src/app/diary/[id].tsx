// [7] 일기 상세
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppButton, EmotionIcon, Header, Screen, Stars } from "../../components";
import { getEmotion } from "../../constants/emotions";
import { colors, fontSize, radius } from "../../constants/theme";
import { useAppStore } from "../../store/AppStore";
import { formatKorean, fromDateKey } from "../../utils/date";

export default function DiaryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { diaries, deleteDiary } = useAppStore();
  const diary = diaries.find((d) => d.id === id);

  if (!diary) {
    return (
      <Screen>
        <Header />
        <View style={styles.empty}>
          <Text style={styles.emptyText}>기록을 찾을 수 없어요.</Text>
        </View>
      </Screen>
    );
  }

  const emotion = getEmotion(diary.emotion);

  const goEdit = () => router.push({ pathname: "/diary/new", params: { id: diary.id } });

  const confirmDelete = () =>
    Alert.alert("이 기록을 삭제할까요?", "삭제한 기록은 되돌릴 수 없어요.", [
      { text: "취소", style: "cancel" },
      {
        text: "삭제",
        style: "destructive",
        onPress: () => {
          deleteDiary(diary.id); // TODO(백엔드): Firebase에서 삭제
          router.back();
        },
      },
    ]);

  const openMenu = () =>
    Alert.alert("기록 관리", undefined, [
      { text: "수정", onPress: goEdit },
      { text: "삭제", style: "destructive", onPress: confirmDelete },
      { text: "취소", style: "cancel" },
    ]);

  return (
    <Screen>
      <Header
        title={formatKorean(fromDateKey(diary.date))}
        right={
          <Pressable onPress={openMenu} hitSlop={12} accessibilityLabel="더보기">
            <Ionicons name="ellipsis-vertical" size={20} color={colors.text} />
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={styles.container}>
        {/* 감정 */}
        <View style={styles.hero}>
          <View style={[styles.emotionBox, { backgroundColor: emotion.color }]}>
            <EmotionIcon id={diary.emotion} size={44} color={colors.text} />
          </View>
          <Text style={styles.emotionName}>{emotion.label}</Text>
          <Stars value={diary.intensity} size={16} />
          {diary.tags.length > 0 && (
            <View style={styles.tags}>
              {diary.tags.map((t) => (
                <View key={t} style={styles.tag}>
                  <Text style={styles.tagText}>#{t}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* AI 한 줄 정리 */}
        <View style={styles.aiCard}>
          <View style={styles.aiBadge}>
            <Text style={styles.aiBadgeText}>AI 한 줄 정리</Text>
          </View>
          <Text style={styles.aiText}>
            {diary.aiSummary ? `“${diary.aiSummary}”` : "AI 정리는 곧 제공될 예정이에요."}
          </Text>
        </View>

        {/* 오늘의 기록 */}
        <Text style={styles.sectionLabel}>오늘의 기록</Text>
        <Text style={styles.memo}>{diary.memo || "작성한 메모가 없어요."}</Text>
      </ScrollView>

      <View style={styles.bottom}>
        <AppButton label="삭제" variant="secondary" onPress={confirmDelete} style={{ flex: 1 }} />
        <AppButton label="수정" onPress={goEdit} style={{ flex: 1 }} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingBottom: 24 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyText: { color: colors.textSub },
  hero: { alignItems: "center", gap: 8, marginTop: 16 },
  emotionBox: {
    width: 88,
    height: 88,
    borderRadius: radius.xl,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  emotionName: { fontSize: fontSize.title, fontWeight: "800", color: colors.text },
  tags: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6, marginTop: 6 },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
  },
  tagText: { fontSize: fontSize.tiny + 1, color: colors.textSub },
  aiCard: {
    marginTop: 28,
    padding: 18,
    paddingTop: 22,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  aiBadge: {
    position: "absolute",
    top: -10,
    left: 16,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  aiBadgeText: { fontSize: fontSize.tiny, fontWeight: "700", color: colors.onPrimary },
  aiText: { fontSize: fontSize.body - 1, lineHeight: 22, color: colors.text },
  sectionLabel: {
    fontSize: fontSize.small,
    color: colors.textSub,
    marginTop: 28,
    marginBottom: 10,
  },
  memo: { fontSize: fontSize.body, lineHeight: 24, color: colors.text },
  bottom: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
