// [7] 일기 상세
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppButton, EmotionIcon, Header, Screen, Stars } from "../../components";
import ActionSheet from "../../components/ActionSheet";
import IntensityGauge from "../../components/IntensityGauge";
import { getEmotion } from "../../constants/emotions";
import { colors, fontSize, radius } from "../../constants/theme";
import { useAppStore } from "../../store/AppStore";
import { formatKorean, fromDateKey } from "../../utils/date";

export default function DiaryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { diaries, deleteDiary } = useAppStore();
  const diary = diaries.find((d) => d.id === id);
  // 삭제 확인 창 (⋮ 메뉴는 아래 삭제·수정 버튼과 겹쳐서 뺐어요)
  const [deleteOpen, setDeleteOpen] = useState(false);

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

  const goEdit = () => {
    router.push({ pathname: "/diary/new", params: { id: diary.id } });
  };

  const doDelete = () => {
    setDeleteOpen(false);
    deleteDiary(diary.id);
    router.back();
  };

  return (
    <Screen>
      <Header title={formatKorean(fromDateKey(diary.date))} />
      <ScrollView contentContainerStyle={styles.container}>
        {/* 감정 */}
        <View style={styles.hero}>
          <View style={[styles.emotionBox, { backgroundColor: emotion.color }]}>
            <EmotionIcon id={diary.emotion} size={44} color={colors.text} />
          </View>
          <Text style={styles.emotionName}>{emotion.label}</Text>
          {/* 감정 강도: 12/4 별점 → 반원 게이지 (감정 색으로 차올라요)
              별로 되돌리려면 아래 줄을 <Stars value={diary.intensity} size={16} /> 로 바꾸면 돼요 */}
          <IntensityGauge value={diary.intensity} color={emotion.color} />
          {diary.tags.length > 0 && (
            <View style={styles.tags}>
              {diary.tags.map((t) => (
                <View key={t} style={styles.tag}>
                  <Text style={styles.tagText}>#{t}</Text>
                </View>
              ))}
            </View>
          )}
          {/* 12/10: '약 복용' 때 기록한 약 이름 */}
          {diary.medicines && diary.medicines.length > 0 && (
            <Text style={styles.medicines}>💊 {diary.medicines.join(", ")}</Text>
          )}
        </View>

        {/* AI 한 줄 정리 (서버가 만들어 넣으면 실시간으로 바뀌어요) */}
        <View style={styles.aiCard}>
          <View style={styles.aiBadge}>
            <Text style={styles.aiBadgeText}>AI 한 줄 정리</Text>
          </View>
          {diary.aiSummary ? (
            <>
              <Text style={styles.aiText}>{`“${diary.aiSummary}”`}</Text>
              <Text style={styles.aiNote}>AI가 기록을 요약한 것이며 진단이 아니에요</Text>
            </>
          ) : diary.aiSummaryFailed ? (
            <View style={styles.aiRow}>
              <Text style={styles.aiWaiting}>AI 정리를 만들지 못했어요</Text>
              <Pressable onPress={goEdit} hitSlop={10}>
                <Text style={styles.aiLink}>수정해서 다시 시도</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.aiRow}>
              <ActivityIndicator size="small" color={colors.textSub} />
              <Text style={styles.aiWaiting}>AI가 기록을 정리하고 있어요…</Text>
            </View>
          )}
        </View>

        {/* 메모에 위험 신호 단어가 있으면 도움 안내 */}
        {diary.aiNeedsHelp && (
          <Pressable style={styles.helpRow} onPress={() => router.push("/help")}>
            <View style={{ flex: 1 }}>
              <Text style={styles.helpText}>혼자 견디지 않아도 괜찮아요</Text>
              <Text style={styles.helpTitle}>도움이 필요할 때</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.text} />
          </Pressable>
        )}

        {/* 오늘의 기록 */}
        <Text style={styles.sectionLabel}>오늘의 기록</Text>
        <Text style={styles.memo}>{diary.memo || "작성한 메모가 없어요."}</Text>
      </ScrollView>

      <View style={styles.bottom}>
        <AppButton
          label="삭제"
          variant="secondary"
          onPress={() => setDeleteOpen(true)}
          style={{ flex: 1 }}
        />
        <AppButton label="수정" onPress={goEdit} style={{ flex: 1 }} />
      </View>

      {/* 삭제 확인 창 (옆으로 밀거나 바깥을 누르면 닫혀요) */}
      <ActionSheet
        visible={deleteOpen}
        title="이 기록을 삭제할까요?"
        message="삭제한 기록은 되돌릴 수 없어요."
        actions={[{ label: "삭제", destructive: true, onPress: doDelete }]}
        onClose={() => setDeleteOpen(false)}
      />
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
  medicines: {
    marginTop: 8,
    paddingHorizontal: 12,
    textAlign: "center",
    fontSize: fontSize.small,
    lineHeight: 19,
    color: colors.textSub,
  },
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
  aiNote: { marginTop: 8, fontSize: fontSize.tiny, color: colors.textMuted },
  aiRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  aiWaiting: { flex: 1, fontSize: fontSize.small, lineHeight: 20, color: colors.textSub },
  aiLink: { fontSize: fontSize.tiny + 1, fontWeight: "700", color: colors.text },
  helpRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  helpText: { fontSize: fontSize.tiny + 1, color: colors.textSub },
  helpTitle: { marginTop: 2, fontSize: fontSize.small, fontWeight: "700", color: colors.text },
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
