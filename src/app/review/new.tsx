// [13] 성향 후기 작성
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppButton, Chip, Header, Screen, TextField } from "../../components";
import ActionSheet from "../../components/ActionSheet";
import { STYLE_AXES } from "../../constants/places";
import { colors, fontSize, radius } from "../../constants/theme";
import { useAppStore } from "../../store/AppStore";

export default function ReviewWriteScreen() {
  const { placeId } = useLocalSearchParams<{ placeId?: string }>();
  const { getPlace, addReview } = useAppStore();
  const place = placeId ? getPlace(placeId) : undefined;

  // 축(대화 방식, 진료 템포 ...)마다 하나씩 선택
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [comment, setComment] = useState("");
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
    // TODO(백엔드): Firebase에 저장 + 기관의 성향 태그 집계 업데이트
    addReview({ placeId: place.id, tags, comment: comment.trim(), verified: true });
    setDoneOpen(true);
  };

  // 등록 완료 창을 닫으면(확인, 옆으로 밀기, 바깥 누르기) 이전 화면으로
  const finish = () => {
    setDoneOpen(false);
    router.back();
  };

  return (
    <Screen>
      <Header left="close" title="성향 후기 작성" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          {place && <Text style={styles.placeName}>{place.name}</Text>}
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
          <AppButton label="익명으로 등록하기" onPress={handleSubmit} disabled={!place} />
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
        title="후기가 등록되었어요"
        message="소중한 경험을 나눠 주셔서 고마워요."
        actions={[]}
        cancelLabel="확인"
        onClose={finish}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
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
