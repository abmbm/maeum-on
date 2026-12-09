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
  TextInput,
  View,
} from "react-native";
import { AppButton, Header, Screen, TextField } from "../../components";
import ActionSheet from "../../components/ActionSheet";
import DatePickerField from "../../components/DatePickerField";
import { isLongVisitReview, LONG_VISIT } from "../../components/LongVisitBadge";
import { colors, fontSize, radius } from "../../constants/theme";
import { useAppStore } from "../../store/AppStore";
import { fromDateKey, toDateKey } from "../../utils/date";

// 주소에서 구 이름만 꺼내기 ("서울특별시 송파구 올림픽로…" → "송파구")
const districtOf = (address: string) => address.split(" ").find((w) => w.endsWith("구")) ?? "";

export default function CounselingEditScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const {
    counselingRecords,
    places,
    getPlace,
    addCounseling,
    updateCounseling,
    deleteCounseling,
    reviews,
  } = useAppStore();
  const existing = id ? counselingRecords.find((r) => r.id === id) : undefined;

  const [date, setDate] = useState<Date>(existing ? fromDateKey(existing.date) : new Date());
  const [placeId, setPlaceId] = useState<string | null>(existing?.placeId ?? null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [placeQuery, setPlaceQuery] = useState(""); // 12/10: 기관 고르기 검색어
  const [insight, setInsight] = useState(existing?.insight ?? "");
  const [nextTopics, setNextTopics] = useState(existing?.nextTopics ?? "");
  // 안내 창: 기관 미선택 / 저장 후 후기 권유
  const [placeAlertOpen, setPlaceAlertOpen] = useState(false);
  const [reviewAskOpen, setReviewAskOpen] = useState(false);
  // 후기 권유 종류: 첫 후기 / 4번째 방문 후기 (12/10)
  const [askKind, setAskKind] = useState<"first" | "long">("first");
  const [deleteOpen, setDeleteOpen] = useState(false);

  // ───── 기관 고르기 목록 만들기 (12/10) ─────
  // 최근 다닌 기관: 내 상담 기록에서 가장 최근 날짜 순으로, 겹치지 않게 최대 3곳
  const recentPlaceIds = [...counselingRecords]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((r) => r.placeId)
    .filter((pid, i, arr) => arr.indexOf(pid) === i && getPlace(pid))
    .slice(0, 3);
  const q = placeQuery.trim();
  const pickerSections: { title: string; items: typeof places }[] = q
    ? [
        {
          title: "",
          items: places.filter((p) => p.name.includes(q) || p.address.includes(q)),
        },
      ]
    : [
        {
          title: "최근 다닌 기관",
          items: recentPlaceIds.map((pid) => getPlace(pid)!).filter(Boolean),
        },
        {
          title: recentPlaceIds.length > 0 ? "전체 기관" : "",
          items: places.filter((p) => !recentPlaceIds.includes(p.id)),
        },
      ].filter((sec) => sec.items.length > 0);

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

    // 12/10 후기 권유 규칙 (매번 묻지 않게)
    // - 이 기관에 내 후기가 없으면 → "이 상담이 나와 잘 맞았나요?" (첫 후기)
    // - 이번이 딱 4번째 상담이고, 아직 4회 방문 후기를 안 남겼으면 → "벌써 4번째 상담이에요" 한 번 더
    // - 그 밖에는 묻지 않고 바로 목록으로
    const myReviews = reviews.filter((r) => r.mine && r.placeId === placeId);
    const visits = counselingRecords.filter((r) => r.placeId === placeId).length + 1; // 방금 저장한 것 포함
    if (myReviews.length === 0) {
      setAskKind("first");
      setReviewAskOpen(true);
    } else if (visits === LONG_VISIT && !myReviews.some(isLongVisitReview)) {
      setAskKind("long");
      setReviewAskOpen(true);
    } else {
      router.back();
    }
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
            <Pressable
              style={[styles.select, styles.outlined]}
              onPress={() => setPickerOpen(!pickerOpen)}
            >
              <Text style={[styles.selectText, !placeId && { color: colors.textMuted }]}>
                {placeId ? getPlace(placeId)?.name : "방문한 기관을 선택하세요"}
              </Text>
              <Ionicons
                name={pickerOpen ? "chevron-up" : "chevron-down"}
                size={18}
                color={colors.textSub}
              />
            </Pressable>
            {/* 12/10: 기관이 많아져도 찾기 쉽게
                - 맨 위 검색칸 (이름·동네·구로 찾기)
                - 검색 전에는 "최근 다닌 기관"을 먼저, 그 아래 전체 기관
                - 목록은 높이를 정해 두고 그 안에서만 스크롤 */}
            {pickerOpen && (
              <View style={styles.options}>
                <View style={styles.optionSearch}>
                  <Ionicons name="search" size={16} color={colors.textMuted} />
                  <TextInput
                    style={styles.optionSearchInput}
                    placeholder="기관 이름이나 동네로 검색 (예: 연세, 서초)"
                    placeholderTextColor={colors.textMuted}
                    value={placeQuery}
                    onChangeText={setPlaceQuery}
                  />
                  {placeQuery.length > 0 && (
                    <Pressable onPress={() => setPlaceQuery("")} hitSlop={10}>
                      <Ionicons name="close-circle" size={16} color={colors.textMuted} />
                    </Pressable>
                  )}
                </View>
                <ScrollView
                  style={styles.optionList}
                  nestedScrollEnabled
                  keyboardShouldPersistTaps="handled"
                >
                  {pickerSections.map((sec) => (
                    <View key={sec.title}>
                      {sec.title !== "" && <Text style={styles.optionSection}>{sec.title}</Text>}
                      {sec.items.map((p) => (
                        <Pressable
                          key={p.id}
                          style={({ pressed }) => [
                            styles.option,
                            p.id === placeId && styles.optionOn,
                            pressed && { backgroundColor: colors.surface },
                          ]}
                          onPress={() => {
                            setPlaceId(p.id);
                            setPickerOpen(false);
                            setPlaceQuery("");
                          }}
                        >
                          <Text style={styles.optionName}>{p.name}</Text>
                          <Text style={styles.optionType}>
                            {p.type}
                            {districtOf(p.address) ? ` · ${districtOf(p.address)}` : ""}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  ))}
                  {pickerSections.every((sec) => sec.items.length === 0) && (
                    <Text style={styles.optionEmpty}>찾는 기관이 없어요</Text>
                  )}
                </ScrollView>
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
        title={
          askKind === "long" ? `벌써 ${LONG_VISIT}번째 상담이에요!` : "이 상담이 나와 잘 맞았나요?"
        }
        message={
          askKind === "long"
            ? `꾸준히 다녀 본 경험으로 후기를 한 번 더 남겨 주세요. '${LONG_VISIT}회 방문 후기' 배지가 붙어 다른 사람에게 더 믿을 만한 정보가 돼요.`
            : "진료 스타일 후기를 남기면 다른 사람이 나에게 맞는 전문가를 찾는 데 도움이 돼요."
        }
        actions={[
          {
            label: askKind === "long" ? `${LONG_VISIT}회 방문 후기 남기기` : "후기 남기기",
            onPress: goReview,
          },
        ]}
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
  optionSearch: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    height: 46,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  optionSearchInput: {
    flex: 1,
    fontSize: fontSize.small + 1,
    color: colors.text,
    paddingVertical: 0,
  },
  optionList: { maxHeight: 320 }, // 이 높이 안에서만 스크롤
  optionSection: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
    fontSize: fontSize.tiny + 1,
    fontWeight: "700",
    color: colors.textMuted,
  },
  optionOn: { backgroundColor: colors.primarySoft },
  optionEmpty: { padding: 16, fontSize: fontSize.small, color: colors.textSub },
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
