// [6] 감정 기록하기 (새로 쓰기 + 수정 겸용)
// - 홈의 + 버튼: 오늘 기록
// - 캘린더 빈 날짜: 그날 기록 (date 파라미터)
// - 일기 상세의 수정 버튼: 기존 기록 수정 (id 파라미터)
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppButton, Chip, EmotionIcon, Header, Screen, Stars, TextField } from "../../components";
import { DAILY_TAGS, EMOTIONS, type EmotionId } from "../../constants/emotions";
import { colors, fontSize, radius } from "../../constants/theme";
import { useAppStore } from "../../store/AppStore";
import { formatKoreanFull, fromDateKey, toDateKey } from "../../utils/date";

export default function DiaryEditScreen() {
  const { id, date } = useLocalSearchParams<{ id?: string; date?: string }>();
  const { diaries, addDiary, updateDiary } = useAppStore();
  const existing = id ? diaries.find((d) => d.id === id) : undefined;
  const targetDate = existing?.date ?? date ?? toDateKey(new Date());

  const [emotion, setEmotion] = useState<EmotionId | null>(existing?.emotion ?? null);
  const [intensity, setIntensity] = useState(existing?.intensity ?? 3);
  const [tags, setTags] = useState<string[]>(existing?.tags ?? []);
  const [memo, setMemo] = useState(existing?.memo ?? "");

  const toggleTag = (tag: string) =>
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));

  const handleSave = () => {
    if (!emotion) {
      Alert.alert("지금 기분을 선택해 주세요.");
      return;
    }
    // TODO(백엔드): Firebase에 저장 / TODO(2단계): 저장 후 Gemini로 AI 한 줄 정리 생성
    if (existing) {
      updateDiary({ ...existing, emotion, intensity, tags, memo });
    } else {
      addDiary({ date: targetDate, emotion, intensity, tags, memo });
    }
    router.back();
  };

  return (
    <Screen>
      <Header left="close" title={existing ? "감정 기록 수정" : "감정 기록하기"} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.dateText}>{formatKoreanFull(fromDateKey(targetDate))}</Text>

          {/* 감정 선택 */}
          <Text style={styles.label}>지금 어떤 기분인가요?</Text>
          <View style={styles.emotionGrid}>
            {EMOTIONS.map((e) => {
              const selected = emotion === e.id;
              return (
                <Pressable
                  key={e.id}
                  onPress={() => setEmotion(e.id)}
                  style={[styles.emotionBtn, selected && styles.emotionBtnOn]}
                  accessibilityState={{ selected }}
                >
                  <EmotionIcon id={e.id} size={24} color={selected ? colors.onPrimary : colors.textSub} />
                  <Text style={[styles.emotionLabel, selected && { color: colors.onPrimary }]}>{e.label}</Text>
                </Pressable>
              );
            })}
          </View>

          {/* 감정 강도 */}
          <View style={styles.intensityHead}>
            <Text style={styles.label}>감정의 강도는 어느 정도인가요?</Text>
            <Text style={styles.intensityValue}>{intensity} / 5</Text>
          </View>
          <View style={styles.starsBox}>
            <Stars value={intensity} onChange={setIntensity} size={34} />
            <View style={styles.scaleRow}>
              <Text style={styles.scaleText}>약하게</Text>
              <Text style={styles.scaleText}>아주 강하게</Text>
            </View>
          </View>

          {/* 오늘의 활동 */}
          <Text style={styles.label}>오늘의 활동 (중복 선택 가능)</Text>
          <View style={styles.tagWrap}>
            {DAILY_TAGS.map((t) => (
              <Chip key={t} label={t} selected={tags.includes(t)} onPress={() => toggleTag(t)} />
            ))}
          </View>

          {/* 자유 메모 */}
          <Text style={styles.label}>자유 메모</Text>
          <TextField
            multiline
            height={130}
            placeholder="오늘 있었던 일을 짧게 적어도 좋아요"
            value={memo}
            onChangeText={setMemo}
          />
        </ScrollView>
        <View style={styles.bottom}>
          <AppButton label="저장하기" onPress={handleSave} />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingBottom: 24 },
  dateText: { fontSize: fontSize.small, color: colors.textSub, marginBottom: 8 },
  label: { fontSize: fontSize.body, fontWeight: "700", color: colors.text, marginTop: 24, marginBottom: 12 },
  emotionGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  emotionBtn: {
    width: "23%",
    aspectRatio: 1,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  emotionBtnOn: { backgroundColor: colors.primary },
  emotionLabel: { fontSize: fontSize.small - 1, fontWeight: "600", color: colors.textSub },
  intensityHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  intensityValue: { fontSize: fontSize.small, fontWeight: "700", color: colors.textSub, marginBottom: 12 },
  starsBox: { alignItems: "center", gap: 10, paddingVertical: 16, borderRadius: radius.md, backgroundColor: colors.surface },
  scaleRow: { flexDirection: "row", justifyContent: "space-between", width: 230 },
  scaleText: { fontSize: fontSize.tiny, color: colors.textMuted },
  tagWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  bottom: { paddingHorizontal: 20, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.border },
});
