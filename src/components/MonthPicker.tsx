// [공통] 연·월 고르기 창 (화면 가운데에 떠요)
// 위에서 연도를 넘기고 달을 고른 뒤, "확인"을 눌러야 그 달로 이동해요. (미니멀: 글자만, 고른 달만 검은 알약)
// 옆으로 밀기(뒤로가기 제스처)나 바깥을 누르면 닫혀요.
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fontSize, radius } from "../constants/theme";

type Props = {
  visible: boolean;
  value: Date; // 지금 보고 있는 달
  maxDate?: Date; // 이 달 이후는 못 고름 (예: 오늘)
  onSelect: (year: number, month: number) => void; // month: 0(1월) ~ 11(12월)
  onClose: () => void;
};

const MONTHS = Array.from({ length: 12 }, (_, i) => i);

export default function MonthPicker({ visible, value, maxDate, onSelect, onClose }: Props) {
  const [year, setYear] = useState(value.getFullYear()); // 창에서 보고 있는 연도
  // 아직 확정 전인 선택 (확인을 눌러야 캘린더가 바뀌어요)
  const [picked, setPicked] = useState({ y: value.getFullYear(), m: value.getMonth() });

  // 창을 열 때마다 지금 보고 있는 달에서 시작
  useEffect(() => {
    if (visible) {
      setYear(value.getFullYear());
      setPicked({ y: value.getFullYear(), m: value.getMonth() });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const maxYear = maxDate?.getFullYear() ?? 9999;
  const maxMonth = maxDate?.getMonth() ?? 11;
  const isFuture = (m: number) => year > maxYear || (year === maxYear && m > maxMonth);

  // "이번 달로": 선택만 이번 달로 옮겨요 (확인을 눌러야 이동)
  const pickThisMonth = () => {
    const now = maxDate ?? new Date();
    setYear(now.getFullYear());
    setPicked({ y: now.getFullYear(), m: now.getMonth() });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="닫기">
        <Pressable style={styles.box} onPress={() => {}}>
          {/* 연도 넘기기 */}
          <View style={styles.yearRow}>
            <Pressable
              onPress={() => setYear((y) => y - 1)}
              hitSlop={12}
              accessibilityLabel="이전 해"
            >
              <Ionicons name="chevron-back" size={22} color={colors.text} />
            </Pressable>
            <Text style={styles.yearText}>{year}년</Text>
            <Pressable
              onPress={() => setYear((y) => y + 1)}
              disabled={year >= maxYear}
              hitSlop={12}
              accessibilityLabel="다음 해"
            >
              <Ionicons
                name="chevron-forward"
                size={22}
                color={year >= maxYear ? colors.textMuted : colors.text}
              />
            </Pressable>
          </View>

          {/* 12개월: 글자만, 고른 달만 검은 알약 */}
          <View style={styles.grid}>
            {MONTHS.map((m) => {
              const selected = year === picked.y && m === picked.m;
              const disabled = isFuture(m);
              return (
                <Pressable
                  key={m}
                  onPress={() => setPicked({ y: year, m })}
                  disabled={disabled}
                  style={({ pressed }) => [styles.month, pressed && !selected && { opacity: 0.5 }]}
                  accessibilityState={{ selected, disabled }}
                >
                  <View style={[styles.pill, selected && styles.pillSelected]}>
                    <Text
                      style={[
                        styles.monthText,
                        selected && styles.monthTextSelected,
                        disabled && { color: colors.textMuted },
                      ]}
                    >
                      {m + 1}월
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* 아래 버튼: 왼쪽 취소·이번 달로 / 오른쪽 확인 */}
          <View style={styles.buttons}>
            <View style={styles.leftGroup}>
              <Pressable onPress={onClose} style={styles.button} accessibilityRole="button">
                <Text style={styles.cancelText}>취소</Text>
              </Pressable>
              <Pressable onPress={pickThisMonth} style={styles.button} accessibilityRole="button">
                <Text style={styles.cancelText}>이번 달로</Text>
              </Pressable>
            </View>
            <Pressable
              onPress={() => onSelect(picked.y, picked.m)}
              style={styles.button}
              accessibilityRole="button"
              accessibilityLabel={`${picked.y}년 ${picked.m + 1}월로 이동`}
            >
              <Text style={styles.actionText}>확인</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  box: {
    width: "100%",
    maxWidth: 340,
    padding: 22,
    borderRadius: radius.xl,
    backgroundColor: colors.bg,
  },
  yearRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    marginBottom: 16,
  },
  yearText: { fontSize: fontSize.body + 2, fontWeight: "800", color: colors.text },
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: 6 },
  month: { width: "25%", height: 44, alignItems: "center", justifyContent: "center" },
  pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, overflow: "hidden" },
  pillSelected: { backgroundColor: colors.primary },
  monthText: { fontSize: fontSize.body, color: colors.text },
  monthTextSelected: { color: colors.onPrimary, fontWeight: "700" },
  buttons: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 18,
    marginHorizontal: -12,
  },
  leftGroup: { flexDirection: "row", alignItems: "center" },
  button: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: radius.md },
  cancelText: { fontSize: fontSize.body, color: colors.textSub, fontWeight: "600" },
  actionText: { fontSize: fontSize.body, color: colors.text, fontWeight: "700" },
});
