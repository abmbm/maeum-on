// [13] 성향 후기 작성 + 수정 (12/10: reviewId를 받으면 내 후기 고치기)
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppButton, Chip, Header, Screen, TextField } from "../../components";
import ActionSheet from "../../components/ActionSheet";
import LongVisitBadge, { LONG_VISIT } from "../../components/LongVisitBadge";
import { STYLE_AXES } from "../../constants/places";
import { colors, fontSize, radius } from "../../constants/theme";
import { useAppStore } from "../../store/AppStore";

export default function ReviewWriteScreen() {
  const { placeId, reviewId } = useLocalSearchParams<{ placeId?: string; reviewId?: string }>();
  const { getPlace, addReview, updateReview, counselingRecords, reviews } = useAppStore();
  // 수정 모드: 고칠 내 후기 (마이 > 내가 쓴 후기의 ✏️에서 와요)
  const editing = reviewId ? reviews.find((r) => r.id === reviewId && r.mine) : undefined;
  const place = getPlace(editing?.placeId ?? placeId ?? "");
  // 12/10: 이 기관에 상담 기록을 몇 번 남겼는지 → 후기와 함께 저장 (4번 이상이면 '4회 방문 후기' 배지)
  const visits = place ? counselingRecords.filter((r) => r.placeId === place.id).length : 0;
  const longVisit = visits >= LONG_VISIT;

  // 축(대화 방식, 진료 템포 ...)마다 하나씩 선택
  // 수정 모드면 예전에 고른 태그를 축마다 다시 골라 둬요
  const [picked, setPicked] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const tag of editing?.tags ?? []) {
      const axis = STYLE_AXES.find((a) => a.options.includes(tag));
      if (axis) init[axis.id] = tag;
    }
    return init;
  });
  const [comment, setComment] = useState(editing?.comment ?? "");
  // 안내 창: 아무것도 안 골랐을 때 / 등록 완료
  const [emptyAlertOpen, setEmptyAlertOpen] = useState(false);
  const [doneOpen, setDoneOpen] = useState(false);

  const pick = (axisId: string, option: string) =>
    setPicked((prev) => {
      const next = { ...prev };
      if (next[axisId] === option)
        delete next[axisId]; // 한 번 더 누르면 선택 해제
      else next[axisId] = option;
      return next;
    });

  const handleSubmit = () => {
    if (!place) return;
    const tags = Object.values(picked);
    if (tags.length === 0) {
      setEmptyAlertOpen(true);
      return;
    }
    if (editing) {
      updateReview(editing.id, tags, comment.trim()); // 수정: 태그·코멘트만 바꾸고 통계도 다시 계산
    } else {
      // 12/10: '방문 인증'은 이 기관에 내 상담 기록이 1개 이상 있을 때만 (전에는 무조건 true였어요)
      addReview({ placeId: place.id, tags, comment: comment.trim(), verified: visits > 0, visits });
    }
    setDoneOpen(true);
  };

  // 등록 완료 창을 닫으면(확인, 옆으로 밀기, 바깥 누르기) 이전 화면으로
  const finish = () => {
    setDoneOpen(false);
    router.back();
  };

  return (
    <Screen>
      <Header left="close" title={editing ? "후기 수정" : "성향 후기 작성"} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          {place && <Text style={styles.placeName}>{place.name}</Text>}
          {/* 4번 이상 다닌 기관이면: 이 후기에 배지가 붙는다고 알려줘요 */}
          {/* 12/10: 상담 기록이 없으면 '방문 인증' 없이 올라간다고 알려줘요 */}
          {visits === 0 && !editing && (
            <Text style={styles.noVisitText}>
              이 기관의 상담 기록이 아직 없어서 “방문 인증” 표시 없이 등록돼요.
            </Text>
          )}
          {longVisit && !editing && (
            <View style={styles.longVisit}>
              <LongVisitBadge />
              <Text style={styles.longVisitText}>
                {visits}번 상담한 기관이에요. 이 후기에는 배지가 붙어 더 믿을 만한 후기로 보여요.
              </Text>
            </View>
          )}
          <View style={styles.notice}>
            <Text style={styles.noticeText}>
              “좋고 나쁨이 아니라, 어떤 스타일이었는지 알려주세요.{"\n"}나와 잘 맞는 전문가를 찾는
              데 큰 도움이 됩니다.”
            </Text>
          </View>

          {STYLE_AXES.map((axis) => (
            <View key={axis.id} style={styles.axis}>
              <Text style={styles.question}>{axis.question}</Text>
              <View style={styles.options}>
                {axis.options.map((opt) => (
                  <Chip
                    key={opt}
                    shape="box"
                    label={opt}
                    selected={picked[axis.id] === opt}
                    onPress={() => pick(axis.id, opt)}
                  />
                ))}
              </View>
            </View>
          ))}

          <TextField
            label="한 줄 코멘트 (선택)"
            placeholder="예: 끝까지 이야기를 들어주셔서 편했어요"
            value={comment}
            onChangeText={setComment}
            maxLength={80}
          />
        </ScrollView>
        <View style={styles.bottom}>
          <AppButton
            label={editing ? "수정 완료" : "익명으로 등록하기"}
            onPress={handleSubmit}
            disabled={!place}
          />
        </View>
      </KeyboardAvoidingView>

      {/* 아무 스타일도 안 골랐을 때 */}
      <ActionSheet
        visible={emptyAlertOpen}
        title="하나 이상 선택해 주세요"
        message="어떤 스타일이었는지 골라 주시면 다른 분들께 큰 도움이 돼요."
        actions={[]}
        cancelLabel="확인"
        onClose={() => setEmptyAlertOpen(false)}
      />

      {/* 등록 완료 */}
      <ActionSheet
        visible={doneOpen}
        title={editing ? "후기를 고쳤어요" : "후기가 등록되었어요"}
        message={
          editing ? "바뀐 내용이 기관 정보에도 반영돼요." : "소중한 경험을 나눠 주셔서 고마워요."
        }
        actions={[]}
        cancelLabel="확인"
        onClose={finish}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  noVisitText: {
    fontSize: fontSize.small,
    color: colors.textMuted,
    marginBottom: 12,
    textAlign: "center", // 가운데 정렬
  },
  longVisit: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  longVisitText: { flex: 1, fontSize: fontSize.small, color: colors.textSub, lineHeight: 18 },
  container: { paddingHorizontal: 20, paddingBottom: 24 },
  placeName: {
    fontSize: fontSize.small,
    color: colors.textSub,
    textAlign: "center",
    marginBottom: 12,
  },
  notice: { padding: 16, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  noticeText: {
    fontSize: fontSize.small - 1,
    lineHeight: 19,
    color: colors.textSub,
    textAlign: "center",
  },
  axis: { marginTop: 24, gap: 10 },
  question: { fontSize: fontSize.small + 1, fontWeight: "700", color: colors.text },
  options: { flexDirection: "row", gap: 8 },
  bottom: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
