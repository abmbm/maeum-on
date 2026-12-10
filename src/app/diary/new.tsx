// [6] 감정 기록하기 (새로 쓰기 + 수정 겸용)
// - 홈의 + 버튼: 오늘 기록 (위쪽 날짜를 눌러 다른 날로 바꿀 수 있어요)
// - 캘린더 빈 날짜: 그날 기록 (date 파라미터)
// - 일기 상세의 수정 버튼: 기존 기록 수정 (id 파라미터)
import { router, useLocalSearchParams } from "expo-router";
import { type ComponentRef, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { AppButton, Chip, EmotionIcon, Header, Screen, TextField } from "../../components";
import ActionSheet from "../../components/ActionSheet";
import DatePickerField from "../../components/DatePickerField";
import IntensitySlider from "../../components/IntensitySlider";
import MedicinePicker from "../../components/MedicinePicker";
import {
  DAILY_TAG_ICONS,
  DAILY_TAGS,
  EMOTIONS,
  getEmotion,
  type EmotionId,
} from "../../constants/emotions";
import { colors, fontSize, radius } from "../../constants/theme";
import { useAppStore } from "../../store/AppStore";
import { formatKoreanFull, fromDateKey, toDateKey } from "../../utils/date";

export default function DiaryEditScreen() {
  const { id, date } = useLocalSearchParams<{ id?: string; date?: string }>();
  const { diaries, addDiary, updateDiary, searchMedicines } = useAppStore();
  const existing = id ? diaries.find((d) => d.id === id) : undefined;
  const initialDate = existing?.date ?? date ?? toDateKey(new Date());

  const [pickedDate, setPickedDate] = useState<Date>(fromDateKey(initialDate));
  const [emotion, setEmotion] = useState<EmotionId | null>(existing?.emotion ?? null);
  const [intensity, setIntensity] = useState(existing?.intensity ?? 3);
  const [tags, setTags] = useState<string[]>(existing?.tags ?? []);
  const [memo, setMemo] = useState(existing?.memo ?? "");
  const [medicines, setMedicines] = useState<string[]>(existing?.medicines ?? []);
  const tookMedicine = tags.includes("약 복용");
  const [sliding, setSliding] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // 슬라이더를 미는 동안 스크롤 잠그기 (화면 다시 그리기를 기다리지 않고 즉시)
  const lockScroll = (on: boolean) => {
    scrollRef.current?.setNativeProps({ scrollEnabled: !on });
    setSliding(on);
  };
  // "이 날짜에 이미 기록이 있어요" 창 열림 여부
  const [overwriteOpen, setOverwriteOpen] = useState(false);
  // "지금 기분을 선택해 주세요" 창 열림 여부
  const [emotionAlertOpen, setEmotionAlertOpen] = useState(false);

  const toggleTag = (tag: string) =>
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));

  // 실제로 저장하고 화면을 닫아요
  const doSave = () => {
    if (!emotion) return;
    const dateKey = toDateKey(pickedDate);
    // AI 한 줄 정리는 저장되면 서버 함수(functions/index.js)가 자동으로 만들어요
    if (existing) {
      // '약 복용' 태그를 뺐으면 먹은 약도 비워요
      const meds = tookMedicine ? medicines : [];
      updateDiary({ ...existing, date: dateKey, emotion, intensity, tags, memo, medicines: meds });
      // 날짜를 바꾸면 일기 id(=날짜)도 바뀌어서, 이전 상세 화면은 기록을 못 찾아요 → 홈으로 바로 이동
      if (dateKey !== existing.date) {
        router.dismissTo("/home");
        return;
      }
    } else {
      addDiary({
        date: dateKey,
        emotion,
        intensity,
        tags,
        memo,
        ...(tookMedicine && medicines.length > 0 ? { medicines } : {}),
      });
    }
    router.back();
  };

  const handleSave = () => {
    if (!emotion) {
      setEmotionAlertOpen(true);
      return;
    }
    // 하루에 기록 1개: 고른 날짜에 다른 기록이 이미 있으면 바꿀지 물어봐요
    const dateKey = toDateKey(pickedDate);
    const conflict = diaries.find((d) => d.date === dateKey && d.id !== existing?.id);
    if (conflict) {
      setOverwriteOpen(true);
      return;
    }
    doSave();
  };

  return (
    <Screen>
      <Header left="close" title={existing ? "감정 기록 수정" : "감정 기록하기"} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          ref={scrollRef}
          scrollEnabled={!sliding}
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          {/* 기록 날짜: 누르면 달력 (오늘 이후는 못 고름) */}
          <DatePickerField
            value={pickedDate}
            onChange={setPickedDate}
            maximumDate={new Date()}
            format={formatKoreanFull}
            fieldStyle={styles.outlined}
          />

          {/* 감정 선택 */}
          <Text style={styles.label}>지금 어떤 기분인가요?</Text>
          <View style={styles.emotionGrid}>
            {EMOTIONS.map((e) => {
              const selected = emotion === e.id;
              return (
                <Pressable
                  key={e.id}
                  onPress={() => setEmotion((prev) => (prev === e.id ? null : e.id))}
                  // 고르면 그 감정의 색으로 칠해요 (캘린더 색과 같아요)
                  style={[
                    styles.emotionBtn,
                    selected && { backgroundColor: e.color, borderColor: e.color },
                  ]}
                  accessibilityState={{ selected }}
                >
                  <EmotionIcon
                    id={e.id}
                    size={24}
                    color={selected ? colors.text : colors.textSub}
                  />
                  <Text style={[styles.emotionLabel, selected && styles.emotionLabelOn]}>
                    {e.label}
                  </Text>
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
            {/* 감정을 고르면 막대가 그 감정 색으로 채워져요 */}
            <IntensitySlider
              value={intensity}
              onChange={setIntensity}
              color={emotion ? getEmotion(emotion).color : undefined}
              onSlidingChange={lockScroll}
            />
            <View style={styles.scaleRow}>
              <Text style={styles.scaleText}>약하게</Text>
              <Text style={styles.scaleText}>아주 강하게</Text>
            </View>
          </View>

          {/* 오늘의 활동 */}
          <Text style={styles.label}>오늘의 활동 (중복 선택 가능)</Text>
          <View style={styles.tagWrap}>
            {DAILY_TAGS.map((t) => (
              <Chip
                key={t}
                label={t}
                icon={DAILY_TAG_ICONS[t]}
                selected={tags.includes(t)}
                onPress={() => toggleTag(t)}
              />
            ))}
          </View>
          {/* '약 복용'을 고르면 먹은 약 이름을 찾아서 기록 */}
          {tookMedicine && (
            <MedicinePicker value={medicines} onChange={setMedicines} search={searchMedicines} />
          )}

          {/* 자유 메모 */}
          <Text style={styles.label}>자유 메모</Text>
          <TextField
            multiline
            height={130}
            placeholder="오늘 있었던 일을 짧게 적어도 좋아요"
            value={memo}
            onChangeText={setMemo}
            style={styles.outlined}
          />
        </ScrollView>
        <View style={styles.bottom}>
          <AppButton label="저장하기" onPress={handleSave} />
        </View>
      </KeyboardAvoidingView>

      {/* 이미 기록이 있는 날짜일 때 (옆으로 밀거나 바깥을 누르면 닫혀요) */}
      <ActionSheet
        visible={overwriteOpen}
        title="이 날짜에 이미 기록이 있어요"
        message="저장하면 그날 기록이 지금 쓴 기록으로 바뀌어요."
        actions={[
          {
            label: "바꾸기",
            destructive: true,
            onPress: () => {
              setOverwriteOpen(false);
              doSave();
            },
          },
        ]}
        onClose={() => setOverwriteOpen(false)}
      />

      {/* 감정을 안 골랐을 때 */}
      <ActionSheet
        visible={emotionAlertOpen}
        title="지금 기분을 선택해 주세요"
        message="감정 7가지 중 지금과 가장 가까운 것을 하나 골라 주세요."
        actions={[]}
        cancelLabel="확인"
        onClose={() => setEmotionAlertOpen(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 },
  label: {
    fontSize: fontSize.body,
    fontWeight: "700",
    color: colors.text,
    marginTop: 24,
    marginBottom: 12,
  },
  emotionGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  emotionBtn: {
    width: "23%",
    paddingTop: 14,
    paddingBottom: 12, // 아래 여백을 조금 더 줘서 글씨가 바닥에 붙지 않게
    borderRadius: radius.md,
    borderWidth: 1, // 배경색 대신 얇은 테두리로 버튼 자리만 보여줘요
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  emotionLabelOn: { color: colors.text, fontWeight: "700" },
  emotionLabel: {
    fontSize: fontSize.small - 1,
    fontWeight: "600",
    color: colors.textSub,
    includeFontPadding: false, // 안드로이드 글씨 위아래 숨은 여백 없애기
  },
  intensityHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  intensityValue: {
    fontSize: fontSize.small,
    fontWeight: "700",
    color: colors.textSub,
    marginBottom: 12,
  },
  starsBox: {
    gap: 6,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  // 이 화면은 연두 배경 없이 흰 바탕 + 얇은 테두리 (날짜 칸, 메모 칸)
  outlined: { backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border },
  scaleRow: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 4 },
  scaleText: { fontSize: fontSize.tiny, color: colors.textMuted },
  tagWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  bottom: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
