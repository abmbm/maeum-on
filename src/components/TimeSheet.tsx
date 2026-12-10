// [공통] 시간 고르기 창 (화면 가운데에 떠요) — 12/11 추가
// - 휴대폰 기본 시계(갤럭시 스타일, 언어 설정에 따라 일본어로도 나옴) 대신 쓰는 우리 앱 창이에요
// - 위: 고른 시간 크게 / 가운데: 자주 쓰는 시간 칩 4개 / 아래: 직접 정하기(오전·오후 + 숫자 입력)
// - 직접 정하기는 시·분 칸을 누르면 숫자 키패드가 떠서 1분 단위로 바로 입력해요
//   (휠은 분이 60칸이라 너무 길어서 바꿨어요)
// - "확인"을 눌러야 정해지고, 바깥을 누르거나 뒤로가기·"취소"를 하면 그냥 닫혀요
import { type ComponentRef, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { colors, fontSize, radius } from "../constants/theme";

type Props = {
  visible: boolean;
  hour: number; // 지금 정해진 시간 (0~23)
  minute: number; // 지금 정해진 분 (0~59)
  onSelect: (hour: number, minute: number) => void; // "확인"을 눌렀을 때
  onClose: () => void;
};

// 자주 쓰는 시간 (누르면 바로 그 시간으로 채워져요)
const PRESETS = [
  { label: "아침", hour: 8, minute: 0 },
  { label: "점심", hour: 12, minute: 0 },
  { label: "저녁", hour: 21, minute: 0 },
  { label: "자기 전", hour: 23, minute: 0 },
];

const pad2 = (n: number) => String(n).padStart(2, "0");
// 21, 0 → "오후 9:00"
const timeLabel = (hour: number, minute: number) =>
  `${hour < 12 ? "오전" : "오후"} ${hour % 12 === 0 ? 12 : hour % 12}:${pad2(minute)}`;

export default function TimeSheet({ visible, onClose, ...rest }: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      {/* 창이 열릴 때마다 새로 만들어서, 항상 지금 정해진 시간에서 시작해요 */}
      {visible && <TimeBody onClose={onClose} {...rest} />}
    </Modal>
  );
}

function TimeBody({ hour, minute, onSelect, onClose }: Omit<Props, "visible">) {
  // 오전(0)/오후(1), 시·분 입력칸 글자를 따로 들고 있어요
  const [ampm, setAmpm] = useState(hour < 12 ? 0 : 1);
  const [hourText, setHourText] = useState(String(hour % 12 === 0 ? 12 : hour % 12));
  const [minText, setMinText] = useState(pad2(minute));
  const minRef = useRef<ComponentRef<typeof TextInput>>(null);

  // 입력한 글자가 올바른지 (시 1~12, 분 0~59)
  const h12 = Number(hourText);
  const min = Number(minText);
  const valid = hourText !== "" && minText !== "" && h12 >= 1 && h12 <= 12 && min >= 0 && min <= 59;
  // 다시 24시간으로: 오전 12시 = 0시, 오후 12시 = 12시
  const hour24 = (h12 % 12) + (ampm === 1 ? 12 : 0);

  const pickPreset = (h: number, m: number) => {
    setAmpm(h < 12 ? 0 : 1);
    setHourText(String(h % 12 === 0 ? 12 : h % 12));
    setMinText(pad2(m));
  };

  // 시 칸: 숫자만 받고, 두 자리를 쳤거나 2~9를 쳤으면 분 칸으로 넘어가요
  const changeHour = (t: string) => {
    const digits = t.replace(/[^0-9]/g, "").slice(0, 2);
    setHourText(digits);
    if (digits.length === 2 || (digits.length === 1 && Number(digits) >= 2)) {
      minRef.current?.focus();
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="닫기">
        {/* 상자 안을 눌렀을 때는 닫히지 않게 */}
        <Pressable style={styles.box} onPress={() => {}}>
          {/* ① 위: 고른 시간 크게 */}
          <Text style={styles.caption}>알림 시간</Text>
          <Text style={styles.pickedText}>
            {valid ? timeLabel(hour24, min) : "시간을 입력해 주세요"}
          </Text>

          {/* ② 자주 쓰는 시간 */}
          <View style={styles.presets}>
            {PRESETS.map((p) => {
              const on = valid && hour24 === p.hour && min === p.minute;
              return (
                <Pressable
                  key={p.label}
                  onPress={() => pickPreset(p.hour, p.minute)}
                  style={[styles.preset, on && styles.presetOn]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                >
                  <Text style={[styles.presetLabel, on && styles.presetTextOn]}>{p.label}</Text>
                  <Text style={[styles.presetTime, on && styles.presetTextOn]}>
                    {timeLabel(p.hour, p.minute)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* ③ 직접 정하기: 오전·오후 + 시 : 분 (누르면 숫자 키패드) */}
          <Text style={styles.sectionTitle}>직접 정하기</Text>
          <View style={styles.directRow}>
            <View style={styles.segment}>
              {["오전", "오후"].map((label, i) => (
                <Pressable
                  key={label}
                  onPress={() => setAmpm(i)}
                  style={[styles.segmentItem, ampm === i && styles.segmentOn]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: ampm === i }}
                >
                  <Text style={[styles.segmentText, ampm === i && styles.segmentTextOn]}>
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.inputs}>
              <TextInput
                value={hourText}
                onChangeText={changeHour}
                keyboardType="number-pad"
                maxLength={2}
                selectTextOnFocus
                style={styles.input}
                accessibilityLabel="시 (1부터 12)"
              />
              <Text style={styles.colon}>:</Text>
              <TextInput
                ref={minRef}
                value={minText}
                onChangeText={(t) => setMinText(t.replace(/[^0-9]/g, "").slice(0, 2))}
                onBlur={() => minText.length === 1 && setMinText(pad2(Number(minText)))}
                keyboardType="number-pad"
                maxLength={2}
                selectTextOnFocus
                style={styles.input}
                accessibilityLabel="분 (0부터 59)"
              />
            </View>
          </View>
          {!valid && <Text style={styles.error}>시는 1~12, 분은 0~59로 입력해 주세요</Text>}

          {/* ④ 아래 버튼: 왼쪽 취소 / 오른쪽 확인 (날짜 고르기 창과 같은 배치) */}
          <View style={styles.buttons}>
            <Pressable onPress={onClose} style={styles.button} accessibilityRole="button">
              <Text style={styles.subText}>취소</Text>
            </Pressable>
            <Pressable
              onPress={() => onSelect(hour24, min)}
              disabled={!valid}
              style={styles.button}
              accessibilityRole="button"
              accessibilityLabel={valid ? `${timeLabel(hour24, min)}로 정하기` : "확인"}
            >
              <Text style={[styles.okText, !valid && { color: colors.textMuted }]}>확인</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  box: {
    width: "100%",
    maxWidth: 360,
    padding: 20,
    borderRadius: radius.xl,
    backgroundColor: colors.bg,
  },
  caption: { fontSize: fontSize.small, color: colors.textSub, fontWeight: "600" },
  pickedText: { marginTop: 4, fontSize: fontSize.title, fontWeight: "800", color: colors.text },
  presets: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 16 },
  // 칩: 두 개씩 한 줄 (투명 테두리를 처음부터 깔아서 안드로이드에서도 둥글게)
  preset: {
    width: "48%",
    flexGrow: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: "transparent",
  },
  presetOn: { borderColor: colors.text, backgroundColor: colors.text },
  presetLabel: { fontSize: fontSize.small, color: colors.textSub, fontWeight: "600" },
  presetTime: { marginTop: 2, fontSize: fontSize.body, color: colors.text, fontWeight: "700" },
  presetTextOn: { color: colors.bg },
  sectionTitle: {
    marginTop: 18,
    fontSize: fontSize.small,
    color: colors.textSub,
    fontWeight: "600",
  },
  directRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 8 },
  segment: {
    flexDirection: "row",
    padding: 3,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceStrong,
  },
  segmentItem: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: "transparent",
    backgroundColor: "transparent",
  },
  segmentOn: { backgroundColor: colors.bg, borderColor: colors.border },
  segmentText: { fontSize: fontSize.small + 1, color: colors.textMuted, fontWeight: "600" },
  segmentTextOn: { color: colors.text, fontWeight: "800" },
  inputs: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center" },
  input: {
    width: 56,
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    textAlign: "center",
    fontSize: fontSize.title,
    fontWeight: "800",
    color: colors.text,
  },
  colon: { marginHorizontal: 6, fontSize: fontSize.title, fontWeight: "800", color: colors.text },
  error: { marginTop: 8, fontSize: fontSize.small, color: colors.danger },
  buttons: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    marginHorizontal: -12,
  },
  button: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: radius.md },
  subText: { fontSize: fontSize.body, color: colors.textSub, fontWeight: "600" },
  okText: { fontSize: fontSize.body, color: colors.text, fontWeight: "700" },
});
