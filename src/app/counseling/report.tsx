// [10] 상담 준비 리포트 (최근 2주 기록 요약)
// AI 문장(감정 흐름 · 이야기해 볼 것)은 서버(Cloud Functions)가 Gemini로 만들어요 → loadReportAI
import { Ionicons } from "@expo/vector-icons";
import { useEffect } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { EmotionIcon, Header, Screen } from "../../components";
import { getEmotion, type EmotionId } from "../../constants/emotions";
import { colors, fontSize, radius } from "../../constants/theme";
import { useAppStore } from "../../store/AppStore";
import { daysAgo, formatDot, fromDateKey } from "../../utils/date";

const DAYS = 14;
const BAR_MAX = 110;
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

function mostFrequent<T>(items: T[]): { value: T; count: number } | null {
  const counts = new Map<T, number>();
  items.forEach((i) => counts.set(i, (counts.get(i) ?? 0) + 1));
  let best: { value: T; count: number } | null = null;
  counts.forEach((count, value) => {
    if (!best || count > best.count) best = { value, count };
  });
  return best;
}

// "AI 요약" 배지
function AiBadge() {
  return (
    <View style={styles.aiBadge}>
      <Text style={styles.aiBadgeText}>AI 요약</Text>
    </View>
  );
}

export default function ReportScreen() {
  const { diaries, counselingRecords, getPlace, reportAI, reportAIStatus, loadReportAI } =
    useAppStore();

  // 화면을 열면 AI 리포트 불러오기 (이미 만든 게 있으면 그걸 써요)
  useEffect(() => {
    loadReportAI();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 최근 14일 날짜 목록 (오래된 날 → 오늘)
  const days = Array.from({ length: DAYS }, (_, i) => daysAgo(DAYS - 1 - i));
  const start = days[0];
  const end = days[DAYS - 1];
  const recent = diaries.filter((d) => d.date >= start && d.date <= end);
  const byDate = new Map(recent.map((d) => [d.date, d]));

  const topEmotion = mostFrequent<EmotionId>(recent.map((d) => d.emotion));
  const topTag = mostFrequent<string>(recent.flatMap((d) => d.tags));
  const avgIntensity =
    recent.length > 0 ? recent.reduce((sum, d) => sum + d.intensity, 0) / recent.length : 0;
  const lastCounseling = [...counselingRecords].sort((a, b) => b.date.localeCompare(a.date))[0];

  const rangeText = `최근 2주 (${formatDot(fromDateKey(start))} ~ ${formatDot(fromDateKey(end))})`;

  const aiLoading = reportAIStatus === "loading" || (reportAIStatus === "idle" && !reportAI);
  const aiFailed = reportAIStatus === "failed" && !reportAI;
  const topics = reportAI?.topics ?? [];

  // 공유 문장: 실제 기록 요약 + AI 문장(있을 때만)
  const handleShare = () => {
    const summary = topEmotion
      ? `기록한 날: ${recent.length}일 / 주요 감정: ${getEmotion(topEmotion.value).label} ${topEmotion.count}회` +
        (topTag ? ` / 주요 활동: ${topTag.value}` : "")
      : "최근 2주 기록이 없어요.";
    const flow = reportAI?.flow ? `\n\n감정 흐름 (AI 요약)\n${reportAI.flow}` : "";
    const talk =
      topics.length > 0
        ? `\n\n이번 상담에서 이야기해 볼 것 (AI 요약)\n${topics.map((s, i) => `${i + 1}. ${s}`).join("\n")}`
        : "";
    Share.share({
      message: `[마음온 상담 준비 리포트]\n${rangeText}\n${summary}${flow}${talk}\n\n※ AI가 기록을 요약한 것이며 진단이 아니에요.`,
    });
  };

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
        <View style={styles.sectionRow}>
          <Text style={[styles.section, styles.inRow]}>감정 변화 추이</Text>
          <Text style={styles.sectionMeta}>
            14일 중 <Text style={styles.sectionMetaStrong}>{recent.length}일</Text> 기록
          </Text>
        </View>
        <View style={styles.chart}>
          {recent.length === 0 ? (
            <View style={styles.chartEmpty}>
              <Text style={styles.chartEmptyText}>최근 2주 동안 남긴 감정 기록이 없어요.</Text>
              <Text style={styles.chartHint}>홈에서 기록을 남기면 여기에 그래프로 정리돼요.</Text>
            </View>
          ) : (
            <>
              <View style={styles.bars}>
                {days.map((key) => {
                  const d = byDate.get(key);
                  const date = fromDateKey(key);
                  const isToday = key === end;
                  return (
                    <View key={key} style={styles.barCol}>
                      {d ? <Text style={styles.barValue}>{d.intensity}</Text> : null}
                      <View
                        style={[
                          styles.bar,
                          d
                            ? {
                                height: Math.max(4, (BAR_MAX * d.intensity) / 5), // 0점이어도 색은 보이게
                                backgroundColor: getEmotion(d.emotion).color,
                              }
                            : styles.barEmpty,
                        ]}
                        accessibilityLabel={
                          d
                            ? `${date.getMonth() + 1}월 ${date.getDate()}일 ${getEmotion(d.emotion).label}, 강도 ${d.intensity}`
                            : `${date.getMonth() + 1}월 ${date.getDate()}일 기록 없음`
                        }
                      />
                      <Text style={[styles.barLabel, isToday && styles.barLabelToday]}>
                        {isToday ? "오늘" : date.getDate()}
                      </Text>
                      <Text style={styles.barWeek}>{WEEK[date.getDay()]}</Text>
                    </View>
                  );
                })}
              </View>
              <Text style={styles.chartHint}>
                막대 높이와 숫자는 감정 강도(0~5), 색은 감정 종류예요. 회색 짧은 막대는 기록이 없는
                날이에요.
              </Text>
            </>
          )}
        </View>

        {/* AI ② 감정 흐름 (그래프 바로 아래) */}
        {recent.length > 0 && (
          <View style={styles.flowCard}>
            <View style={styles.flowHead}>
              <AiBadge />
              <Text style={styles.flowTitle}>이번 2주 감정 흐름</Text>
            </View>
            {aiLoading ? (
              <View style={styles.aiRow}>
                <ActivityIndicator size="small" color={colors.textSub} />
                <Text style={styles.aiWaiting}>AI가 기록을 정리하고 있어요…</Text>
              </View>
            ) : aiFailed ? (
              <View style={styles.aiRow}>
                <Text style={styles.aiWaiting}>정리하지 못했어요</Text>
                <Pressable onPress={() => loadReportAI(true)} hitSlop={10}>
                  <Text style={styles.aiLink}>다시 시도</Text>
                </Pressable>
              </View>
            ) : (
              <Text style={styles.flowText}>{reportAI?.flow}</Text>
            )}
          </View>
        )}

        {/* 가장 많이 기록된 것 */}
        <Text style={styles.section}>가장 많이 기록된 것</Text>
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
                <Text style={styles.statValue}>
                  {topTag.value} ({topTag.count}회)
                </Text>
              </View>
            ) : (
              <Text style={styles.statNone}>기록 없음</Text>
            )}
          </View>
        </View>
        {recent.length > 0 && (
          <View style={styles.avgCard}>
            <Text style={styles.statLabel}>평균 감정 강도</Text>
            <Text style={styles.statValue}>{avgIntensity.toFixed(1)} / 5</Text>
          </View>
        )}

        {/* AI ③ 이번 상담에서 이야기해 볼 것 */}
        <View style={styles.sectionRow}>
          <Text style={[styles.section, styles.inRow]}>이번 상담에서 이야기해 볼 것</Text>
          <AiBadge />
        </View>
        {recent.length === 0 && !lastCounseling ? (
          <Text style={styles.sampleNote}>
            감정 기록이나 상담 기록이 쌓이면 AI가 이야기해 볼 것을 정리해 줘요.
          </Text>
        ) : aiLoading ? (
          <View style={[styles.aiRow, styles.aiBox]}>
            <ActivityIndicator size="small" color={colors.textSub} />
            <Text style={styles.aiWaiting}>내 기록을 바탕으로 정리하고 있어요…</Text>
          </View>
        ) : aiFailed || topics.length === 0 ? (
          <View style={[styles.aiRow, styles.aiBox]}>
            <Text style={styles.aiWaiting}>정리하지 못했어요</Text>
            <Pressable onPress={() => loadReportAI(true)} hitSlop={10}>
              <Text style={styles.aiLink}>다시 시도</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {topics.map((text, i) => (
              <View
                key={`${i}-${text}`}
                style={[styles.suggestion, i === 0 && styles.suggestionFirst]}
              >
                <View style={[styles.num, i === 0 && styles.numFirst]}>
                  <Text style={[styles.numText, i === 0 && { color: colors.text }]}>{i + 1}</Text>
                </View>
                <Text style={[styles.suggestionText, i === 0 && { color: colors.onPrimary }]}>
                  {text}
                </Text>
              </View>
            ))}
            <View style={styles.aiFooter}>
              <Text style={styles.aiNote}>AI가 기록을 요약한 것이며 진단이 아니에요</Text>
              <Pressable onPress={() => loadReportAI(true)} hitSlop={10}>
                <Text style={styles.aiLink}>새로 정리</Text>
              </Pressable>
            </View>
          </>
        )}

        {/* 지난 상담 메모 */}
        {lastCounseling?.nextTopics ? (
          <>
            <Text style={styles.section}>지난 상담 때 적어둔 것</Text>
            <View style={styles.memoBox}>
              <Text style={styles.memoDate}>
                {formatDot(fromDateKey(lastCounseling.date))}
                {getPlace(lastCounseling.placeId)
                  ? ` · ${getPlace(lastCounseling.placeId)?.name}`
                  : ""}
              </Text>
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
  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 28,
    marginBottom: 12,
  },
  section: {
    fontSize: fontSize.body,
    fontWeight: "700",
    color: colors.text,
    marginTop: 28,
    marginBottom: 12,
  },
  inRow: { marginTop: 0, marginBottom: 0 },
  sectionMeta: { fontSize: fontSize.tiny + 1, color: colors.textMuted },
  sectionMetaStrong: { fontWeight: "800", color: colors.text },
  chart: { padding: 16, borderRadius: radius.lg, backgroundColor: colors.surface, gap: 12 },
  chartEmpty: { paddingVertical: 24, alignItems: "center", gap: 6 },
  chartEmptyText: { fontSize: fontSize.small, fontWeight: "700", color: colors.textSub },
  bars: { flexDirection: "row", alignItems: "flex-end", height: BAR_MAX + 48, gap: 4 },
  barCol: { flex: 1, alignItems: "center", justifyContent: "flex-end", gap: 3 },
  bar: { width: "100%", borderRadius: 4 },
  barEmpty: { height: 4, backgroundColor: colors.surfaceStrong },
  barValue: { fontSize: 9, fontWeight: "700", color: colors.textSub },
  barLabel: { fontSize: 9, color: colors.textMuted },
  barLabelToday: { fontWeight: "800", color: colors.text },
  barWeek: { fontSize: 8, color: colors.textMuted },
  chartHint: { fontSize: fontSize.tiny, lineHeight: 16, color: colors.textMuted },
  // AI 공통
  aiBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  aiBadgeText: { fontSize: fontSize.tiny, fontWeight: "700", color: colors.onPrimary },
  aiRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  aiBox: { padding: 16, borderRadius: radius.md, backgroundColor: colors.surface },
  aiWaiting: { flex: 1, fontSize: fontSize.small, lineHeight: 20, color: colors.textSub },
  aiLink: { fontSize: fontSize.tiny + 1, fontWeight: "700", color: colors.text },
  aiFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
  },
  aiNote: { flex: 1, fontSize: fontSize.tiny, color: colors.textMuted },
  // 감정 흐름 카드
  flowCard: {
    marginTop: 12,
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  flowHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  flowTitle: { fontSize: fontSize.small, fontWeight: "700", color: colors.text },
  flowText: { fontSize: fontSize.small + 1, lineHeight: 22, color: colors.text },
  statRow: { flexDirection: "row", gap: 10 },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  avgCard: {
    marginTop: 10,
    padding: 16,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statLabel: { fontSize: fontSize.tiny + 1, color: colors.textMuted },
  statValueRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  statValue: { fontSize: fontSize.small + 1, fontWeight: "800", color: colors.text },
  statNone: { fontSize: fontSize.small, color: colors.textMuted },
  sampleNote: {
    fontSize: fontSize.tiny + 1,
    lineHeight: 18,
    color: colors.textMuted,
    marginBottom: 12,
  },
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
  memoBox: {
    padding: 16,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  memoDate: { fontSize: fontSize.tiny + 1, color: colors.textMuted },
  memoText: { fontSize: fontSize.small + 1, color: colors.text, lineHeight: 20 },
});
