// [5] 홈 화면: 감정 캘린더
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { EmotionIcon, Fab, Screen } from "../../components";
import MonthPicker from "../../components/MonthPicker";
import { EMOTIONS, getEmotion, type EmotionId } from "../../constants/emotions";
import { colors, fontSize, radius } from "../../constants/theme";
import type { Diary } from "../../data/types";
import { useAppStore } from "../../store/AppStore";
import { formatKoreanFull, toDateKey, WEEKDAYS } from "../../utils/date";

// 특정 달에 가장 많이 기록된 감정과 횟수
function topEmotionOf(diaries: Diary[], year: number, month: number) {
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const counts = new Map<EmotionId, number>();
  diaries
    .filter((d) => d.date.startsWith(prefix))
    .forEach((d) => counts.set(d.emotion, (counts.get(d.emotion) ?? 0) + 1));
  let top: { id: EmotionId; count: number } | null = null;
  counts.forEach((count, id) => {
    if (!top || count > top.count) top = { id, count };
  });
  return { top: top as { id: EmotionId; count: number } | null, counts };
}

export default function HomeScreen() {
  const { diaries, nickname, diariesLoading } = useAppStore();
  const today = new Date();
  const todayKey = toDateKey(today);
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  // 12/10: 방금 누른 날짜 (테두리로 잠깐 표시한 뒤 다음 화면으로 넘어가요)
  const [tappedKey, setTappedKey] = useState<string | null>(null);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const diaryByDate = new Map(diaries.map((d) => [d.date, d]));
  const isThisMonth = year === today.getFullYear() && month === today.getMonth();

  // 캘린더 칸 만들기 (앞쪽은 지난달 날짜를 흐리게)
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthLast = new Date(year, month, 0).getDate();
  const cells: { date: Date; inMonth: boolean }[] = [];
  for (let i = firstWeekday - 1; i >= 0; i--) {
    cells.push({ date: new Date(year, month - 1, prevMonthLast - i), inMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++)
    cells.push({ date: new Date(year, month, d), inMonth: true });

  // 이번 달 요약
  const { top } = topEmotionOf(diaries, year, month);
  const prev = topEmotionOf(diaries, year, month - 1 < 0 ? 11 : month - 1);
  const prevCount = top ? (prev.counts.get(top.id) ?? 0) : 0;
  const diff = top ? top.count - prevCount : 0;
  const diffText =
    diff > 0
      ? `지난달보다 ${diff}회 늘었어요.`
      : diff < 0
        ? `지난달보다 ${-diff}회 줄었어요.`
        : "지난달과 같아요.";

  // 날짜를 누르면: 그 날에 테두리를 잠깐 보여준 뒤 이동 (내가 누른 날이 맞는지 눈으로 확인)
  const tapDay = (date: Date) => {
    const key = toDateKey(date);
    setTappedKey(key);
    setTimeout(() => {
      handleDayPress(date);
      setTappedKey(null);
    }, 80); // 0.08초만 보여주고 이동 (12/10: 0.15초는 느려서 줄임)
  };

  const handleDayPress = (date: Date) => {
    const key = toDateKey(date);
    const diary = diaryByDate.get(key);
    if (diary) {
      router.push({ pathname: "/diary/[id]", params: { id: diary.id } });
    } else if (key <= todayKey) {
      router.push({ pathname: "/diary/new", params: { date: key } });
    }
  };

  const moveMonth = (delta: number) => setCursor(new Date(year, month + delta, 1));

  // 달력을 좌우로 밀면 이전/다음 달 (날짜를 톡 누르는 건 그대로 동작)
  const moveRef = useRef(moveMonth);
  moveRef.current = moveMonth;
  const swipe = useRef(
    PanResponder.create({
      // 가로로 20 이상, 세로보다 확실히 많이 움직였을 때만 '밀기'로 인식
      onMoveShouldSetPanResponderCapture: (_, g) =>
        Math.abs(g.dx) > 20 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_, g) => {
        if (g.dx < -50)
          moveRef.current(1); // 왼쪽으로 밀기 → 다음 달
        else if (g.dx > 50) moveRef.current(-1); // 오른쪽으로 밀기 → 이전 달
      },
    }),
  ).current;

  return (
    <Screen edges={["top"]}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* 닉네임을 불러오기 전에는 "님,"만 덩그러니 보이지 않게 */}
        <Text style={styles.greeting}>
          {nickname ? `${nickname}님, 오늘 마음은 어때요?` : "오늘 마음은 어때요?"}
        </Text>
        <Text style={styles.date}>{formatKoreanFull(today)}</Text>

        {/* 월 이동: 글자를 누르면 연·월 고르기 창, 화살표는 한 달씩 */}
        <View style={styles.monthRow}>
          <Pressable
            onPress={() => setMonthPickerOpen(true)}
            style={styles.monthButton}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`${year}년 ${month + 1}월, 눌러서 다른 달 고르기`}
          >
            <Text style={styles.month}>
              {year !== today.getFullYear() ? `${year}년 ` : ""}
              {month + 1}월
            </Text>
            <Ionicons name="chevron-down" size={18} color={colors.textSub} />
          </Pressable>
          <View style={styles.arrows}>
            {!isThisMonth && (
              <Pressable
                onPress={() => setCursor(new Date(today.getFullYear(), today.getMonth(), 1))}
                style={styles.todayChip}
                accessibilityLabel="이번 달로 돌아가기"
              >
                <Text style={styles.todayChipText}>이번 달</Text>
              </Pressable>
            )}
            <Pressable onPress={() => moveMonth(-1)} hitSlop={10} accessibilityLabel="이전 달">
              <Ionicons name="chevron-back" size={20} color={colors.textSub} />
            </Pressable>
            <Pressable onPress={() => moveMonth(1)} hitSlop={10} accessibilityLabel="다음 달">
              <Ionicons name="chevron-forward" size={20} color={colors.textSub} />
            </Pressable>
          </View>
        </View>

        {/* 요일 + 날짜 (좌우로 밀면 달이 바뀌어요) */}
        <View style={styles.grid} {...swipe.panHandlers}>
          {WEEKDAYS.map((w) => (
            <View key={w} style={[styles.cell, styles.weekdayCell]}>
              <Text style={styles.weekday}>{w}</Text>
            </View>
          ))}
          {/* 날짜 */}
          {cells.map(({ date, inMonth }) => {
            const key = toDateKey(date);
            const diary = inMonth ? diaryByDate.get(key) : undefined;
            const isToday = key === todayKey;
            const isFuture = key > todayKey;
            return (
              <Pressable
                key={key}
                style={styles.cell}
                onPress={() => inMonth && tapDay(date)}
                disabled={!inMonth || isFuture}
              >
                {({ pressed }) => (
                  <View
                    key={diary ? diary.emotion : "empty"}
                    style={[
                      styles.dayCircle,
                      diary && { backgroundColor: getEmotion(diary.emotion).color },
                      isToday && styles.today,
                      // 12/10: 누르는 동안·방금 누른 날 → 연한 테두리
                      (pressed || tappedKey === key) && styles.dayPressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        (!inMonth || isFuture) && { color: colors.textMuted },
                        diary && styles.dayTextOnColor,
                      ]}
                    >
                      {date.getDate()}
                    </Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>

        {/* 감정 색상 안내 */}
        <View style={styles.legend}>
          {EMOTIONS.map((e) => (
            <View key={e.id} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: e.color }]} />
              <Text style={styles.legendText}>{e.label}</Text>
            </View>
          ))}
        </View>

        {/* 이번 달 요약 */}
        {/* 가장 많이 느낀 감정이 있으면 그 감정 색을 옅게 깔아요 (끝의 "59"는 투명도 약 35%) */}
        <View
          style={[
            styles.summary,
            !diariesLoading && top && { backgroundColor: `${getEmotion(top.id).color}59` },
          ]}
        >
          <Text style={styles.summaryTitle}>
            {isThisMonth ? "이번 달" : `${month + 1}월`} 가장 많이 느낀 감정
          </Text>
          {diariesLoading ? (
            // 기록을 불러오는 동안 "기록이 없어요"가 잠깐 보이지 않게
            <View style={styles.summaryRow}>
              <ActivityIndicator color={colors.textSub} />
              <Text style={styles.summarySub}>기록을 불러오는 중이에요…</Text>
            </View>
          ) : top ? (
            <View style={styles.summaryRow}>
              <View style={styles.summaryIcon}>
                <EmotionIcon id={top.id} size={26} color={colors.text} />
              </View>
              <View>
                <Text style={styles.summaryMain}>
                  {getEmotion(top.id).label} ({top.count}회)
                </Text>
                <Text style={styles.summarySub}>{diffText}</Text>
              </View>
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.summarySub}>
                {isThisMonth
                  ? "이번 달 기록이 아직 없어요.\n오늘의 마음부터 남겨 보세요."
                  : `${month + 1}월에는 남긴 기록이 없어요.`}
              </Text>
              {isThisMonth && (
                <Pressable
                  onPress={() => router.push("/diary/new")}
                  style={({ pressed }) => [styles.emptyButton, pressed && { opacity: 0.6 }]}
                  accessibilityRole="button"
                >
                  <Text style={styles.emptyButtonText}>오늘 기록하기</Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      <Fab label="오늘 기록하기" onPress={() => router.push("/diary/new")} />

      <MonthPicker
        visible={monthPickerOpen}
        value={cursor}
        maxDate={today}
        onSelect={(y, m) => {
          setCursor(new Date(y, m, 1));
          setMonthPickerOpen(false);
        }}
        onClose={() => setMonthPickerOpen(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingTop: 8, paddingBottom: 100 }, // 마이페이지와 같은 위 여백
  greeting: { fontSize: fontSize.title, fontWeight: "800", color: colors.text },
  date: { fontSize: fontSize.small, color: colors.textSub, marginTop: 6 },
  monthRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 28,
  },
  monthButton: { flexDirection: "row", alignItems: "center", gap: 4 },
  month: { fontSize: fontSize.h2, fontWeight: "800", color: colors.text },
  arrows: { flexDirection: "row", alignItems: "center", gap: 16 },
  todayChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  todayChipText: { fontSize: fontSize.tiny + 1, fontWeight: "700", color: colors.text },
  grid: { flexDirection: "row", flexWrap: "wrap", marginTop: 12 },
  // 12/10 오후: 달력 크게 (칸 높이 46 → 54, 동그라미 36 → 42) — 아래 빈 공간을 달력이 채우게
  cell: { width: `${100 / 7}%`, height: 54, alignItems: "center", justifyContent: "center" },
  weekdayCell: { height: 34 }, // 요일 줄은 낮게
  weekday: { fontSize: fontSize.tiny, color: colors.textMuted },
  // 12/10: 테두리를 처음부터 투명하게 깔아 두고 색만 바꿔요 (안드로이드에서 네모로 깨지는 것 방지)
  dayCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    borderColor: "transparent",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  today: { borderColor: colors.primary },
  dayPressed: { borderColor: colors.textMuted }, // 누른 날 표시: 연한 테두리만 (크기는 그대로)
  dayText: { fontSize: fontSize.body, color: colors.text },
  dayTextOnColor: { fontWeight: "700", color: colors.text },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 12 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: fontSize.tiny, color: colors.textSub },
  summary: {
    marginTop: 16, // 달력과 요약 사이 여백 살짝 줄임 (24 → 16)
    padding: 20,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    gap: 14,
  },
  summaryTitle: { fontSize: fontSize.small, fontWeight: "700", color: colors.text },
  summaryRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  summaryIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryMain: { fontSize: fontSize.body + 1, fontWeight: "800", color: colors.text },
  summarySub: { fontSize: fontSize.small, lineHeight: 20, color: colors.textSub, marginTop: 2 },
  emptyBox: { gap: 12, alignItems: "flex-start" },
  emptyButton: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radius.full,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyButtonText: { fontSize: fontSize.small, fontWeight: "700", color: colors.text },
});
