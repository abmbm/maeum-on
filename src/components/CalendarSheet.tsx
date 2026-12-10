// [공통] 날짜 고르기 달력 창 (화면 가운데에 떠요)
// - 휴대폰 기본 달력(갤럭시 스타일) 대신 쓰는 우리 앱 달력이에요. 홈 달력·연월 고르기 창과 같은 모양
// - 날짜를 누르면 동그라미로 표시되고, "확인"을 눌러야 정해져요
// - 옆으로 밀면 이전/다음 달, "2026년 12월 ▾"를 누르면 연도·달 휠이 나와요 (12/4)
// - 미래(maximumDate 이후) 날짜는 흐리게, 못 눌러요
// - 바깥을 누르거나 뒤로가기를 하면 닫혀요
// - 12/4 추가 (DatePickerField에서 사용)
import { Ionicons } from "@expo/vector-icons";
import { type ComponentRef, useRef, useState } from "react";
import { Modal, PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, fontSize, radius } from "../constants/theme";
import { WEEKDAYS } from "../utils/date";

type Props = {
  visible: boolean;
  value: Date; // 지금 정해져 있는 날짜 (창을 열면 이 달부터 보여요)
  maximumDate?: Date; // 이 날 이후는 못 고름 (예: 오늘)
  minimumDate?: Date; // 이 날 이전은 못 고름
  onSelect: (date: Date) => void; // "확인"을 눌렀을 때 고른 날짜
  onClose: () => void;
};

// 시간은 빼고 날짜만 비교하려고 "그날 0시"의 숫자로 바꿔요
const dayValue = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export default function CalendarSheet({ visible, onClose, ...rest }: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      {/* 창이 열릴 때마다 달력 내용을 새로 만들어서, 항상 지금 정해진 날짜에서 시작해요 */}
      {visible && <CalendarBody onClose={onClose} {...rest} />}
    </Modal>
  );
}

// 달력 창 안쪽 내용
function CalendarBody({
  value,
  maximumDate,
  minimumDate,
  onSelect,
  onClose,
}: Omit<Props, "visible">) {
  // cursor: 지금 보고 있는 달(그 달 1일) / picked: 아직 확인 전인 고른 날짜
  const [cursor, setCursor] = useState(new Date(value.getFullYear(), value.getMonth(), 1));
  const [picked, setPicked] = useState(value);
  // mode: "day" = 날짜 고르기, "month" = 연·월 고르기 (위의 "2026년 12월 ▾"를 누르면 바뀜)
  const [mode, setMode] = useState<"day" | "month">("day");

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const blanks = new Date(year, month, 1).getDay(); // 1일 앞에 비워 둘 칸 수 (일요일 시작)
  const lastDay = new Date(year, month + 1, 0).getDate(); // 이 달 마지막 날
  const tail = (7 - ((blanks + lastDay) % 7)) % 7; // 마지막 줄도 7칸을 채우려고 뒤에 비울 칸 수
  const cells: (number | null)[] = [
    ...Array<null>(blanks).fill(null),
    ...Array.from({ length: lastDay }, (_, i) => i + 1),
    ...Array<null>(tail).fill(null),
  ];
  // 7칸씩 끊어서 한 주(줄)씩 만들어요 → 줄마다 칸을 똑같이 나눠서 오른쪽이 비지 않아요
  const weeks = Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));

  const today = new Date();
  const isDisabled = (d: Date) =>
    (maximumDate && dayValue(d) > dayValue(maximumDate)) ||
    (minimumDate && dayValue(d) < dayValue(minimumDate));

  // 다음 달 버튼: 다음 달 1일부터 이미 못 고르는 날이면 막아요 (이전 달도 같은 방식)
  const nextDisabled =
    !!maximumDate && dayValue(new Date(year, month + 1, 1)) > dayValue(maximumDate);
  const prevDisabled = !!minimumDate && dayValue(new Date(year, month, 0)) < dayValue(minimumDate);
  const move = (diff: number) => setCursor(new Date(year, month + diff, 1));

  // 옆으로 밀어서 달 넘기기 (홈 달력과 같은 방식)
  // - 가로로 20px 넘게, 세로보다 확실히 많이 밀 때만 잡아요 → 날짜 톡 누르기는 그대로 돼요
  // - 손을 뗐을 때 왼쪽으로 50px 넘게 밀었으면 다음 달, 오른쪽이면 이전 달
  // (앱 설정의 React Compiler가 알아서 필요할 때만 새로 만들어요)
  const swipe = PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_e, g) =>
      Math.abs(g.dx) > 20 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderRelease: (_e, g) => {
      if (g.dx < -50 && !nextDisabled) setCursor(new Date(year, month + 1, 1));
      else if (g.dx > 50 && !prevDisabled) setCursor(new Date(year, month - 1, 1));
    },
  });

  // 연·월 고르기에 보여줄 연도들: 고를 수 있는 범위 (없으면 앞뒤 몇 년)
  const minYear = minimumDate?.getFullYear() ?? today.getFullYear() - 5;
  const maxYear = maximumDate?.getFullYear() ?? today.getFullYear() + 1;
  const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i); // 옛날 → 최신 (위 → 아래)
  const monthDisabled = (y: number, m: number) =>
    (!!maximumDate && dayValue(new Date(y, m, 1)) > dayValue(maximumDate)) ||
    (!!minimumDate && dayValue(new Date(y, m + 1, 0)) < dayValue(minimumDate));

  // 연도 휠을 돌리면: 같은 달로 그 해로 이동 (그 해 그 달이 미래면 고를 수 있는 마지막 달로)
  const pickYear = (y: number) => {
    let m = month;
    while (m > 0 && monthDisabled(y, m)) m -= 1;
    setCursor(new Date(y, m, 1));
  };

  // "오늘": 오늘 날짜를 고르고 이번 달로 이동 (확인을 눌러야 정해져요)
  const pickToday = () => {
    setCursor(new Date(today.getFullYear(), today.getMonth(), 1));
    setPicked(today);
    setMode("day");
  };

  return (
    <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="닫기">
      {/* 상자 안을 눌렀을 때는 닫히지 않게 */}
      <Pressable style={styles.box} onPress={() => {}}>
        {/* ① 위: 고른 날짜 크게 */}
        <Text style={styles.pickedText}>
          {picked.getMonth() + 1}월 {picked.getDate()}일 {WEEKDAYS[picked.getDay()]}요일
        </Text>

        {/* ② "2026년 12월 ▾" (누르면 연·월 고르기) + 달 넘기기 화살표 */}
        <View style={styles.monthRow}>
          <Pressable
            onPress={() => setMode(mode === "day" ? "month" : "day")}
            style={styles.monthButton}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`${year}년 ${month + 1}월, 눌러서 연도와 달 고르기`}
          >
            <Text style={styles.monthText}>
              {year}년 {month + 1}월
            </Text>
            <Ionicons
              name={mode === "day" ? "chevron-down" : "chevron-up"}
              size={18}
              color={colors.textSub}
            />
          </Pressable>
          {mode === "day" && (
            <View style={styles.arrows}>
              <Pressable
                onPress={() => move(-1)}
                disabled={prevDisabled}
                hitSlop={10}
                accessibilityLabel="이전 달"
              >
                <Ionicons
                  name="chevron-back"
                  size={20}
                  color={prevDisabled ? colors.textMuted : colors.textSub}
                />
              </Pressable>
              <Pressable
                onPress={() => move(1)}
                disabled={nextDisabled}
                hitSlop={10}
                accessibilityLabel="다음 달"
              >
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={nextDisabled ? colors.textMuted : colors.textSub}
                />
              </Pressable>
            </View>
          )}
        </View>

        {mode === "day" ? (
          /* ③ 날짜 고르기: 요일 줄 + 한 주씩 7칸 (옆으로 밀면 달이 바뀌어요) */
          <View {...swipe.panHandlers}>
            <View style={styles.week}>
              {WEEKDAYS.map((w) => (
                <View key={w} style={styles.cell}>
                  <Text style={styles.weekday}>{w}</Text>
                </View>
              ))}
            </View>
            {weeks.map((week, wi) => (
              <View key={wi} style={styles.week}>
                {week.map((day, i) => {
                  if (day === null) return <View key={`b${i}`} style={styles.cell} />;
                  const date = new Date(year, month, day);
                  const selected = dayValue(date) === dayValue(picked);
                  const isToday = dayValue(date) === dayValue(today);
                  const disabled = isDisabled(date);
                  return (
                    <Pressable
                      key={day}
                      style={styles.cell}
                      onPress={() => setPicked(date)}
                      disabled={disabled}
                      accessibilityRole="button"
                      accessibilityState={{ selected, disabled: !!disabled }}
                      accessibilityLabel={`${month + 1}월 ${day}일`}
                    >
                      <View
                        style={[
                          styles.dayCircle,
                          isToday && !selected && styles.today,
                          selected && styles.selected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.dayText,
                            disabled && { color: colors.textMuted },
                            selected && styles.selectedText,
                          ]}
                        >
                          {day}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        ) : (
          /* ④ 연·월 고르기: 휠 두 개 (왼쪽 연도, 오른쪽 달). 위아래로 돌려서 가운데 줄이 선택돼요 */
          <View style={styles.wheels}>
            <Wheel
              items={years.map((y) => ({ label: `${y}년`, disabled: false }))}
              index={years.indexOf(year)}
              onChange={(i) => pickYear(years[i])}
            />
            {/* 연도가 바뀌면 달 휠을 새로 그려서 맞는 달에 서 있게 해요 */}
            <Wheel
              key={year}
              items={Array.from({ length: 12 }, (_, m) => ({
                label: `${m + 1}월`,
                disabled: monthDisabled(year, m),
              }))}
              index={month}
              onChange={(m) => setCursor(new Date(year, m, 1))}
            />
          </View>
        )}

        {/* ⑤ 아래 버튼: 왼쪽 취소·오늘 / 오른쪽 확인 (연월 고르기 창과 같은 배치) */}
        <View style={styles.buttons}>
          <View style={styles.leftGroup}>
            <Pressable onPress={onClose} style={styles.button} accessibilityRole="button">
              <Text style={styles.subText}>취소</Text>
            </Pressable>
            <Pressable onPress={pickToday} style={styles.button} accessibilityRole="button">
              <Text style={styles.subText}>오늘</Text>
            </Pressable>
          </View>
          {/* 날짜 화면: 확인 = 날짜 정하기 / 연·월 휠 화면: 완료 = 그 달 날짜 화면으로 */}
          <Pressable
            onPress={() => (mode === "day" ? onSelect(picked) : setMode("day"))}
            style={styles.button}
            accessibilityRole="button"
            accessibilityLabel={
              mode === "day"
                ? `${picked.getMonth() + 1}월 ${picked.getDate()}일로 정하기`
                : `${year}년 ${month + 1}월 날짜 고르기`
            }
          >
            <Text style={styles.okText}>{mode === "day" ? "확인" : "완료"}</Text>
          </Pressable>
        </View>
      </Pressable>
    </Pressable>
  );
}

// ───────── 휠(돌려서 고르기) ─────────
// 위아래로 굴리면 한 칸(ITEM_H)씩 착 멈추고, 가운데 줄에 온 항목이 선택돼요
// 고를 수 없는 항목(미래 달)에서 멈추면 가장 가까운 고를 수 있는 항목으로 돌아가요
const ITEM_H = 40; // 한 칸 높이
const VISIBLE = 5; // 한 번에 보이는 칸 수 (가운데 1 + 위아래 2씩)

type WheelProps = {
  items: { label: string; disabled: boolean }[];
  index: number; // 처음 가운데에 올 항목
  onChange: (index: number) => void;
};

// 12/11: 시간 고르기 창(TimeSheet)에서도 같은 휠을 쓰려고 밖으로 꺼냈어요 (export)
export function Wheel({ items, index, onChange }: WheelProps) {
  const listRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [center, setCenter] = useState(index); // 지금 가운데 줄에 있는 항목 (굵게 보여요)

  const clampIndex = (y: number) => Math.min(items.length - 1, Math.max(0, Math.round(y / ITEM_H)));

  // 멈췄을 때: 가운데 항목 확정 (못 고르는 항목이면 가까운 고를 수 있는 항목으로)
  const settle = (y: number) => {
    let i = clampIndex(y);
    while (i > 0 && items[i].disabled) i -= 1;
    if (i * ITEM_H !== y) listRef.current?.scrollTo({ y: i * ITEM_H, animated: true });
    setCenter(i);
    if (i !== index) onChange(i);
  };

  return (
    <View style={styles.wheel}>
      {/* 가운데 선택 줄 표시 (둥근 띠) */}
      <View pointerEvents="none" style={styles.wheelBand} />
      <ScrollView
        ref={listRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_H}
        decelerationRate="fast"
        nestedScrollEnabled
        contentOffset={{ x: 0, y: index * ITEM_H }}
        contentContainerStyle={{ paddingVertical: ITEM_H * ((VISIBLE - 1) / 2) }}
        scrollEventThrottle={16}
        onScroll={(e) => setCenter(clampIndex(e.nativeEvent.contentOffset.y))}
        onMomentumScrollEnd={(e) => settle(e.nativeEvent.contentOffset.y)}
        onScrollEndDrag={(e) => {
          // 휙 던지지 않고 천천히 놓았을 때도 멈춘 자리로 확정
          if (Math.abs(e.nativeEvent.velocity?.y ?? 0) < 0.1) settle(e.nativeEvent.contentOffset.y);
        }}
      >
        {items.map((it, i) => (
          <Pressable
            key={it.label}
            style={styles.wheelItem}
            disabled={it.disabled}
            // 항목을 톡 눌러도 그 항목이 가운데로 와요
            onPress={() => {
              listRef.current?.scrollTo({ y: i * ITEM_H, animated: true });
              setCenter(i);
              if (i !== index) onChange(i);
            }}
          >
            <Text
              style={[
                styles.wheelText,
                i === center && styles.wheelTextOn,
                it.disabled && { color: colors.border },
              ]}
            >
              {it.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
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
  pickedText: { fontSize: fontSize.title, fontWeight: "800", color: colors.text },
  monthRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 18,
    marginBottom: 4,
  },
  monthText: { fontSize: fontSize.body + 1, fontWeight: "800", color: colors.text },
  arrows: { flexDirection: "row", alignItems: "center", gap: 18 },
  week: { flexDirection: "row" }, // 한 줄(한 주)
  cell: { flex: 1, height: 42, alignItems: "center", justifyContent: "center" }, // 줄을 7등분
  monthButton: { flexDirection: "row", alignItems: "center", gap: 4 },
  wheels: { flexDirection: "row", gap: 12, marginTop: 8 },
  wheel: { flex: 1, height: ITEM_H * VISIBLE, overflow: "hidden" },
  wheelBand: {
    position: "absolute",
    left: 0,
    right: 0,
    top: ITEM_H * ((VISIBLE - 1) / 2),
    height: ITEM_H,
    borderRadius: 999,
    backgroundColor: "#F4EDE3", // 선택 줄 띠 (온이 종이 베이지)
  },
  wheelItem: { height: ITEM_H, alignItems: "center", justifyContent: "center" },
  wheelText: { fontSize: fontSize.body, color: colors.textMuted },
  wheelTextOn: { fontSize: fontSize.body + 2, fontWeight: "800", color: colors.text },
  weekday: { fontSize: fontSize.tiny, color: colors.textMuted },
  // 12/10 고침: 고른 날이 가끔 네모로 보이던 문제 (안드로이드에서 배경색·테두리를 나중에 붙이면
  //   동그란 모서리가 안 먹는 경우가 있어요) → 처음부터 투명 배경·투명 테두리를 깔아 두고 색만 바꿔요
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: "transparent",
    backgroundColor: "transparent",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  today: { borderColor: colors.border }, // 오늘: 연한 테두리만
  selected: { backgroundColor: colors.text, borderColor: colors.text }, // 고른 날: 진한 동그라미
  dayText: { fontSize: fontSize.small + 1, color: colors.text },
  selectedText: { color: colors.bg, fontWeight: "700" },
  buttons: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    marginHorizontal: -12,
  },
  leftGroup: { flexDirection: "row", alignItems: "center" },
  button: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: radius.md },
  subText: { fontSize: fontSize.body, color: colors.textSub, fontWeight: "600" },
  okText: { fontSize: fontSize.body, color: colors.text, fontWeight: "700" },
});
