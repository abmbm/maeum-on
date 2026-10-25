// [9] 상담 기록 작성 (새로 쓰기 + 수정 겸용)
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppButton, Header, Screen, TextField } from "../../components";
import { colors, fontSize, radius } from "../../constants/theme";
import { useAppStore } from "../../store/AppStore";
import { dotToDateKey, formatDot, fromDateKey } from "../../utils/date";

export default function CounselingEditScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { counselingRecords, places, getPlace, addCounseling, updateCounseling } = useAppStore();
  const existing = id ? counselingRecords.find((r) => r.id === id) : undefined;

  const [dateText, setDateText] = useState(formatDot(existing ? fromDateKey(existing.date) : new Date()));
  const [placeId, setPlaceId] = useState<string | null>(existing?.placeId ?? null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [insight, setInsight] = useState(existing?.insight ?? "");
  const [nextTopics, setNextTopics] = useState(existing?.nextTopics ?? "");

  const handleSave = () => {
    const date = dotToDateKey(dateText);
    if (!date) {
      Alert.alert("날짜 형식을 확인해 주세요.", "예: 2026.03.10");
      return;
    }
    if (!placeId) {
      Alert.alert("방문 기관을 선택해 주세요.");
      return;
    }
    // TODO(백엔드): Firebase에 저장
    if (existing) {
      updateCounseling({ ...existing, date, placeId, insight, nextTopics });
      router.back();
      return;
    }
    addCounseling({ date, placeId, insight, nextTopics });
    Alert.alert("이 상담이 나와 잘 맞았나요?", "진료 스타일 후기를 남기면 다른 사람이 나에게 맞는 전문가를 찾는 데 도움이 돼요.", [
      { text: "나중에", style: "cancel", onPress: () => router.back() },
      { text: "후기 남기기", onPress: () => router.replace({ pathname: "/review/new", params: { placeId } }) },
    ]);
  };

  return (
    <Screen>
      <Header left="close" title={existing ? "상담 기록" : "상담 기록 작성"} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          {/* 상담 날짜 */}
          <View>
            <Text style={styles.label}>상담 날짜</Text>
            <View style={styles.dateRow}>
              <View style={{ flex: 1 }}>
                {/* TODO: 날짜 선택 달력은 추후 추가 (지금은 직접 입력) */}
                <TextField value={dateText} onChangeText={setDateText} placeholder="2026.03.10" keyboardType="numbers-and-punctuation" />
              </View>
              <Ionicons name="calendar-outline" size={20} color={colors.textSub} style={styles.dateIcon} />
            </View>
          </View>

          {/* 방문 기관 */}
          <View>
            <Text style={styles.label}>방문 기관</Text>
            <Pressable style={styles.select} onPress={() => setPickerOpen(!pickerOpen)}>
              <Text style={[styles.selectText, !placeId && { color: colors.textMuted }]}>
                {placeId ? getPlace(placeId)?.name : "방문한 기관을 선택하세요"}
              </Text>
              <Ionicons name={pickerOpen ? "chevron-up" : "chevron-down"} size={18} color={colors.textSub} />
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
          />
          <TextField
            label="다음 상담에서 말할 것"
            multiline
            height={120}
            placeholder="잊지 말고 이야기하고 싶은 고민이 있나요?"
            value={nextTopics}
            onChangeText={setNextTopics}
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
  container: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, gap: 24 },
  label: { fontSize: fontSize.small, fontWeight: "700", color: colors.text, marginBottom: 8 },
  dateRow: { justifyContent: "center" },
  dateIcon: { position: "absolute", right: 16 },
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
  options: { marginTop: 6, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
  option: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  optionName: { fontSize: fontSize.body, color: colors.text, fontWeight: "600" },
  optionType: { fontSize: fontSize.tiny + 1, color: colors.textMuted, marginTop: 2 },
  bottom: { paddingHorizontal: 20, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.border },
});
