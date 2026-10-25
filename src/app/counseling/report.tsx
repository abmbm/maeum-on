// [10] 상담 준비 리포트 (최근 2주 기록 요약)
// AI 문장은 지금 예시 데이터예요. 2단계에서 Gemini 결과로 교체할 예정이에요.
import { Ionicons } from "@expo/vector-icons";
import { ScrollView, Share, StyleSheet, Pressable, Text, View } from "react-native";
import { EmotionIcon, Header, Screen } from "../../components";
import { getEmotion, type EmotionId } from "../../constants/emotions";
import { colors, fontSize, radius } from "../../constants/theme";
import { MOCK_REPORT_SUGGESTIONS } from "../../data/mock";
import { useAppStore } from "../../store/AppStore";
import { daysAgo, formatDot, fromDateKey } from "../../utils/date";

const DAYS = 14;
const BAR_MAX = 110;

function mostFrequent<T>(items: T[]): { value: T; count: number } | null {
  const counts = new Map<T, number>();
  items.forEach((i) => counts.set(i, (counts.get(i) ?? 0) + 1));
  let best: { value: T; count: number } | null = null;
  counts.forEach((count, value) => {
    if (!best || count > best.count) best = { value, count };
  });
  return best;
}

export default function ReportScreen() {
  const { diaries, counselingRecords } = useAppStore();

  // 최근 14일 날짜 목록 (오래된 날 → 오늘)
  const days = Array.from({ length: DAYS }, (_, i) => daysAgo(DAYS - 1 - i));
  const start = days[0];
  const end = days[DAYS - 1];
  const recent = diaries.filter((d) => d.date >= start && d.date <= end);
  const byDate = new Map(recent.map((d) => [d.date, d]));

  const topEmotion = mostFrequent<EmotionId>(recent.map((d) => d.emotion));
  const topTag = mostFrequent<string>(recent.flatMap((d) => d.tags));
  const lastCounseling = [...counselingRecords].sort((a, b) => b.date.localeCompare(a.date))[0];

  const rangeText = `최근 2주 (${formatDot(fromDateKey(start))} ~ ${formatDot(fromDateKey(end))})`;

  const handleShare = () =>
    Share.share({
      message: `[마음온 상담 준비 리포트]\n${rangeText}\n\n이번 상담에서 이야기해 볼 것\n${MOCK_REPORT_SUGGESTIONS.map(
        (s, i) => `${i + 1}. ${s}`,
      ).join("\n")}`,
    });

  return (
    <Screen>
      <Header
        title="상담 준비 리포트"
        right={
          <Pressable onPress={handleShare} hitSlop={12} accessibilityLabel="공유하기">
            <Ionicons name="share-social-outline" size={20} color={colors.text} />
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.range}>{rangeText}</Text>

        {/* 감정 변화 추이 */}
        <Text style={styles.section}>감정 변화 추이</Text>
        <View style={styles.chart}>
          <View style={styles.bars}>
            {days.map((key) => {
              const d = byDate.get(key);
              return (
                <View key={key} style={styles.barCol}>
                  <View
                    style={[
                      styles.bar,
                      d
                        ? { height: (BAR_MAX * d.intensity) / 5, backgroundColor: getEmotion(d.emotion).color }
                        : styles.barEmpty,
                    ]}
                  />
                  <Text style={styles.barLabel}>{fromDateKey(key).getDate()}</Text>
                </View>
              );
            })}
          </View>
          <Text style={styles.chartHint}>막대 높이는 감정 강도, 색은 감정 종류예요.</Text>
        </View>

        {/* 가장 많이 기록된 기록 */}
        <Text style={styles.section}>가장 많이 기록된 기록</Text>
        <View style={styles.statRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>주요 감정</Text>
            {topEmotion ? (
              <View style={styles.statValueRow}>
                <EmotionIcon id={topEmotion.value} size={18} color={colors.text} />
                <Text style={styles.statValue}>
                  {getEmotion(topEmotion.value).label} ({topEmotion.count}회)
                </Text>
              </View>
            ) : (
              <Text style={styles.statNone}>기록 없음</Text>
            )}
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>주요 활동</Text>
            {topTag ? (
              <View style={styles.statValueRow}>
                <Ionicons name="pricetag-outline" size={16} color={colors.text} />
                <Text style={styles.statValue}>{topTag.value}</Text>
              </View>
            ) : (
              <Text style={styles.statNone}>기록 없음</Text>
            )}
          </View>
        </View>

        {/* 이번 상담에서 이야기해 볼 것 */}
        <Text style={styles.section}>이번 상담에서 이야기해 볼 것</Text>
        {MOCK_REPORT_SUGGESTIONS.map((text, i) => (
          <View key={text} style={[styles.suggestion, i === 0 && styles.suggestionFirst]}>
            <View style={[styles.num, i === 0 && styles.numFirst]}>
              <Text style={[styles.numText, i === 0 && { color: colors.text }]}>{i + 1}</Text>
            </View>
            <Text style={[styles.suggestionText, i === 0 && { color: colors.onPrimary }]}>{text}</Text>
          </View>
        ))}

        {/* 지난 상담 메모 */}
        {lastCounseling?.nextTopics ? (
          <>
            <Text style={styles.section}>지난 상담 때 적어둔 것</Text>
            <View style={styles.memoBox}>
              <Text style={styles.memoDate}>{formatDot(fromDateKey(lastCounseling.date))}</Text>
              <Text style={styles.memoText}>{lastCounseling.nextTopics}</Text>
            </View>
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingBottom: 32 },
  range: { fontSize: fontSize.small, color: colors.textSub },
  section: { fontSize: fontSize.body, fontWeight: "700", color: colors.text, marginTop: 28, marginBottom: 12 },
  chart: { padding: 16, borderRadius: radius.lg, backgroundColor: colors.surface, gap: 12 },
  bars: { flexDirection: "row", alignItems: "flex-end", height: BAR_MAX + 20, gap: 4 },
  barCol: { flex: 1, alignItems: "center", justifyContent: "flex-end", gap: 4 },
  bar: { width: "100%", borderRadius: 4 },
  barEmpty: { height: 4, backgroundColor: colors.surfaceStrong },
  barLabel: { fontSize: 9, color: colors.textMuted },
  chartHint: { fontSize: fontSize.tiny, color: colors.textMuted },
  statRow: { flexDirection: "row", gap: 10 },
  statCard: { flex: 1, padding: 16, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, gap: 8 },
  statLabel: { fontSize: fontSize.tiny + 1, color: colors.textMuted },
  statValueRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  statValue: { fontSize: fontSize.small + 1, fontWeight: "800", color: colors.text },
  statNone: { fontSize: fontSize.small, color: colors.textMuted },
  suggestion: {
    flexDirection: "row",
    gap: 12,
    padding: 16,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    marginBottom: 10,
    alignItems: "flex-start",
  },
  suggestionFirst: { backgroundColor: colors.primary },
  num: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.surfaceStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  numFirst: { backgroundColor: colors.onPrimary },
  numText: { fontSize: fontSize.tiny, fontWeight: "800", color: colors.textSub },
  suggestionText: { flex: 1, fontSize: fontSize.small, lineHeight: 20, color: colors.text },
  memoBox: { padding: 16, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, gap: 6 },
  memoDate: { fontSize: fontSize.tiny + 1, color: colors.textMuted },
  memoText: { fontSize: fontSize.small + 1, color: colors.text, lineHeight: 20 },
});
