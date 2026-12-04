// [9] 상담 기록 작성 (새로 쓰기 + 수정 겸용)
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { AppButton, Header, Screen, TextField } from "../../components";
import ActionSheet from "../../components/ActionSheet";
import DatePickerField from "../../components/DatePickerField";
import { colors, fontSize, radius } from "../../constants/theme";
import { useAppStore } from "../../store/AppStore";
import { fromDateKey, toDateKey } from "../../utils/date";

export default function CounselingEditScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { counselingRecords, places, getPlace, addCounseling, updateCounseling, deleteCounseling } =
    useAppStore();
  const existing = id ? counselingRecords.find((r) => r.id === id) : undefined;

  const [date, setDate] = useState<Date>(existing ? fromDateKey(existing.date) : new Date());
  const [placeId, setPlaceId] = useState<string | null>(existing?.placeId ?? null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [insight, setInsight] = useState(existing?.insight ?? "");
  const [nextTopics, setNextTopics] = useState(existing?.nextTopics ?? "");
  // 안내 창: 기관 미선택 / 저장 후 후기 권유
  const [placeAlertOpen, setPlaceAlertOpen] = useState(false);
  const [reviewAskOpen, setReviewAskOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const handleSave = () => {
    if (!placeId) {
      setPlaceAlertOpen(true);
      return;
    }
    const dateKey = toDateKey(date);
    if (existing) {
      updateCounseling({ ...existing, date: dateKey, placeId, insight, nextTopics });
      router.back();
      return;
    }
    addCounseling({ date: dateKey, placeId, insight, nextTopics });
    // 새 기록이면 후기 남기기를 권해요 (기록이 탐색으로 이어지는 흐름)
    setReviewAskOpen(true);
  };

  const goReview = () => {
    setReviewAskOpen(false);
    router.replace({ pathname: "/review/new", params: { placeId: placeId ?? "" } });
  };

  // 기존 기록 삭제 (확인 창에서 "삭제"를 눌렀을 때)
  const doDelete = () => {
    if (!existing) return;
    setDeleteOpen(false);
    deleteCounseling(existing.id);
    router.back();
  };

  // "나중에", 옆으로 밀기, 바깥 누르기 → 저장은 이미 됐으니 목록으로 돌아가요
  const skipReview = () => {
    setReviewAskOpen(false);
    router.back();
  };

  return (
    <Screen>
      <Header left="close" title={existing ? "상담 기록" : "상담 기록 작성"} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          {/* 상담 날짜: 누르면 달력 (오늘 이후는 못 고름) */}
          <DatePickerField
            label="상담 날짜"
            value={date}
            onChange={setDate}
            maximumDate={new Date()}
            fieldStyle={styles.outlined}
          />

          {/* 방문 기관 */}
          <View>
            <Text style={styles.label}>방문 기관</Text>
            <Pressable style={[styles.select, styles.outlined]} onPress={() => setPickerOpen(!pickerOpen)}>
              <Text style={[styles.selectText, !placeId && { color: colors.textMuted }]}>
                {placeId ? getPlace(placeId)?.name : "방문한 기관을 선택하세요"}
              </Text>
              <Ionicons
                name={pickerOpen ? "chevron-up" : "chevron-down"}
                size={18}
                color={colors.textSub}
              />
            </Pressable>
            {pickerOpen && (
              <View style={styles.options}>
                {places.map((p) => (
                  <Pressable
                    key={p.id}
                    style={styles.option}
                    onPress={() => {
                      setPlaceId(p.id);
                      setPickerOpen(false);
                    }}
                  >
                    <Text style={styles.optionName}>{p.name}</Text>
                    <Text style={styles.optionType}>{p.type}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          <TextField
            label="상담에서 얻은 인사이트"
            multiline
            height={140}
            placeholder="선생님이 해주신 말씀이나 새롭게 깨달은 점을 적어주세요"
            value={insight}
            onChangeText={setInsight}
            style={styles.outlined}
          />
          <TextField
            label="다음 상담에서 말할 것"
            multiline
            height={120}
            placeholder="잊지 말고 이야기하고 싶은 고민이 있나요?"
            value={nextTopics}
            onChangeText={setNextTopics}
            style={styles.outlined}
          />
        </ScrollView>
        <View style={styles.bottom}>
          {/* 기존 기록을 열었을 때만 삭제 버튼이 보여요 */}
          {existing && (
            <AppButton
              label="삭제"
              variant="secondary"
              onPress={() => setDeleteOpen(true)}
              style={{ flex: 1 }}
            />
          )}
          <AppButton label="저장하기" onPress={handleSave} style={{ flex: 1 }} />
        </View>
      </KeyboardAvoidingView>

      {/* 기관을 안 골랐을 때 */}
      <ActionSheet
        visible={placeAlertOpen}
        title="방문 기관을 선택해 주세요"
        message="어느 곳에서 상담을 받았는지 골라 주세요."
        actions={[]}
        cancelLabel="확인"
        onClose={() => setPlaceAlertOpen(false)}
      />

      {/* 삭제 확인 */}
      <ActionSheet
        visible={deleteOpen}
        title="이 상담 기록을 삭제할까요?"
        message="삭제한 기록은 되돌릴 수 없어요. 이 기록으로 남긴 후기는 그대로 남아요."
        actions={[{ label: "삭제", destructive: true, onPress: doDelete }]}
        onClose={() => setDeleteOpen(false)}
      />

      {/* 저장 후 후기 권유 */}
      <ActionSheet
        visible={reviewAskOpen}
        title="이 상담이 나와 잘 맞았나요?"
        message="진료 스타일 후기를 남기면 다른 사람이 나에게 맞는 전문가를 찾는 데 도움이 돼요."
        actions={[{ label: "후기 남기기", onPress: goReview }]}
        cancelLabel="나중에"
        onClose={skipReview}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, gap: 24 },
  label: { fontSize: fontSize.small, fontWeight: "700", color: colors.text, marginBottom: 8 },
  // 12/4: 입력칸을 연초록 배경 → 흰 배경 + 연한 테두리로 (감정 기록 화면과 같은 모양)
  outlined: { backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border },
  select: {
    height: 50,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectText: { fontSize: fontSize.body, color: colors.text },
  options: {
    marginTop: 6,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  option: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  optionName: { fontSize: fontSize.body, color: colors.text, fontWeight: "600" },
  optionType: { fontSize: fontSize.tiny + 1, color: colors.textMuted, marginTop: 2 },
  bottom: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
