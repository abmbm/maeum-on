// [공통] 날짜 선택 칸
// - 숫자로 직접 입력: 20261028 처럼 숫자만 치면 2026.10.28 로 점이 자동으로 들어가요
// - 오른쪽 달력 아이콘: 누르면 달력이 떠요 (안드로이드는 고르면 자동으로 닫힘)
// - format을 넘기면 칸 아래에 "2026년 10월 28일 수요일" 같은 안내가 보여요
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { useEffect, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { colors, fontSize, radius } from "../constants/theme";

type Props = {
  label?: string;
  value: Date;
  onChange: (date: Date) => void;
  maximumDate?: Date; // 이 날짜 이후는 못 고름 (예: 오늘)
  minimumDate?: Date;
  format?: (date: Date) => string; // 칸 아래 안내 문구 모양 (없으면 안내 안 보임)
  fieldStyle?: StyleProp<ViewStyle>; // 입력 칸 모양 바꾸기 (예: 배경 없이 테두리만)
};

const pad = (n: number) => String(n).padStart(2, "0");
const toDot = (d: Date) => `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
const dayValue = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

// 숫자만 받아서 2026.10.28 모양으로 점을 넣어줘요
function withDots(digits: string): string {
  return [digits.slice(0, 4), digits.slice(4, 6), digits.slice(6, 8)].filter(Boolean).join(".");
}

// 숫자 8자리를 진짜 있는 날짜로 바꿔요 (2월 30일 같은 건 null)
function parseDigits(digits: string): Date | null {
  if (digits.length !== 8) return null;
  const y = Number(digits.slice(0, 4));
  const m = Number(digits.slice(4, 6));
  const d = Number(digits.slice(6, 8));
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return date;
}

export default function DatePickerField({
  label,
  value,
  onChange,
  maximumDate,
  minimumDate,
  format,
  fieldStyle,
}: Props) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(toDot(value));
  const [error, setError] = useState("");

  // 달력으로 고르거나 밖에서 날짜가 바뀌면 입력칸도 맞춰요
  useEffect(() => {
    setText(toDot(value));
    setError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value.getTime()]);

  const commit = (digits: string): boolean => {
    const date = parseDigits(digits);
    if (!date) {
      setError("날짜를 다시 확인해 주세요. 예: 2026.10.28");
      return false;
    }
    if (maximumDate && dayValue(date) > dayValue(maximumDate)) {
      setError("미래 날짜는 고를 수 없어요.");
      return false;
    }
    if (minimumDate && dayValue(date) < dayValue(minimumDate)) {
      setError("너무 이전 날짜예요.");
      return false;
    }
    setError("");
    onChange(date);
    return true;
  };

  const handleType = (input: string) => {
    const digits = input.replace(/\D/g, "").slice(0, 8);
    setText(withDots(digits));
    if (digits.length === 8) commit(digits);
    else setError("");
  };

  // 다 안 쓰고 나가거나 틀린 날짜면, 원래 날짜로 되돌려요
  const handleBlur = () => {
    const digits = text.replace(/\D/g, "");
    if (digits.length === 8 && commit(digits)) return;
    if (digits.length !== 8) setError("날짜를 다시 확인해 주세요. 예: 2026.10.28");
    setText(toDot(value));
  };

  const handlePick = (event: DateTimePickerEvent, picked?: Date) => {
    if (Platform.OS === "android") setOpen(false);
    if (event.type === "set" && picked) onChange(picked);
  };

  return (
    <View>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.field, fieldStyle]}>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={handleType}
          onBlur={handleBlur}
          placeholder="2026.10.28"
          placeholderTextColor={colors.textMuted}
          keyboardType="number-pad"
          maxLength={10}
          accessibilityLabel={`${label ?? "날짜"} 직접 입력`}
        />
        <Pressable
          onPress={() => setOpen((prev) => !prev)}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="달력에서 날짜 고르기"
        >
          <Ionicons name="calendar-outline" size={22} color={colors.textSub} />
        </Pressable>
      </View>
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : format ? (
        <Text style={styles.caption}>{format(value)}</Text>
      ) : null}
      {open && (
        <DateTimePicker
          value={value}
          mode="date"
          display={Platform.OS === "ios" ? "inline" : "default"}
          onChange={handlePick}
          maximumDate={maximumDate}
          minimumDate={minimumDate}
          locale="ko-KR"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: fontSize.small, fontWeight: "700", color: colors.text, marginBottom: 8 },
  field: {
    height: 50,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  input: { flex: 1, height: "100%", fontSize: fontSize.body, color: colors.text },
  caption: { marginTop: 6, fontSize: fontSize.small, color: colors.textSub },
  error: { marginTop: 6, fontSize: fontSize.small, color: colors.text, fontWeight: "600" },
});
