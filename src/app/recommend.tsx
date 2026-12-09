// [16] AI 전문가 추천 (선택형 챗)
// - 처음 쓰는 사람: 질문 5개(후기 5축)에 알약 버튼으로 답하기 → 나와 잘 맞는 기관 3곳
// - 전에 골라 둔 성향이 있으면: "이렇게 파악했어요" 확인 후 바로 추천
// - 매칭률은 다른 사람들의 성향 후기 비율로 계산해요 (별점·순위가 아니라 '나와 맞는지')
// - 보민 recommendPlaces/saveStylePrefs가 있으면 그걸 쓰고, 없으면 아래 임시 계산을 써요
import { router } from "expo-router";
import { type ComponentRef, useEffect, useMemo, useRef, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppButton, Header, Screen } from "../components";
import { colors, fontSize, radius } from "../constants/theme";
import type { Place } from "../data/types";
import { useAppStore } from "../store/AppStore";

type Rec = { place: Place; match: number; matchedTags: string[] };
type RecommendApi = {
  stylePrefs?: string[];
  saveStylePrefs?: (tags: string[]) => void;
  recommendPlaces?: () => Rec[];
};

// 후기 5축 (후기 화면의 성향 태그와 같은 글자여야 매칭돼요)
const QUESTIONS = [
  { q: "상담할 때 어떤 대화가 편해요?", options: ["공감·경청형", "해결책 제시형", "질문 유도형"] },
  { q: "진료 시간은 어떤 게 좋아요?", options: ["충분히 들어줌", "핵심 위주 효율적"] },
  { q: "설명은 어떻게 들으면 좋아요?", options: ["자세히 설명", "간결하게 전달"] },
  { q: "치료 방식은 어느 쪽이 마음 편해요?", options: ["약물 중심", "상담 병행", "약물에 신중"] },
  { q: "어떤 분위기면 편할 것 같아요?", options: ["따뜻함", "차분·담백", "편안하고 유쾌"] },
];
const SKIP = "상관없어요";
// 추천 결과를 앱이 켜져 있는 동안 기억해요 ("다시 고르기"를 누르기 전까지 유지)
let memory: { answers: (string | null)[]; phase: "ask" | "confirm" | "result" } | null = null;

// 임시 계산: 고른 태그마다 (그 태그를 고른 후기 수 ÷ 전체 후기 수)의 평균
function localRecommend(places: Place[], tags: string[]): Rec[] {
  return places
    .map((place) => {
      const p = place as unknown as { styleCounts?: Record<string, number>; reviewCount?: number };
      const total = p.reviewCount ?? 0;
      const counts = p.styleCounts ?? {};
      const matchedTags = tags.filter((t) => (counts[t] ?? 0) > 0);
      const match =
        total > 0 && tags.length > 0
          ? Math.round((tags.reduce((s, t) => s + (counts[t] ?? 0) / total, 0) / tags.length) * 100)
          : 0;
      return { place, match, matchedTags };
    })
    .sort((a, b) => b.match - a.match);
}

const sameTags = (a: string[], b: string[]) =>
  a.length === b.length && a.every((t) => b.includes(t));

function Bot({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.botRow}>
      {/* 12/10: 나뭇잎 아이콘 → 마음온 캐릭터 '온이'가 말해요 */}
      <View style={styles.botAvatar}>
        <Image
          source={require("../../assets/images/maeumon-logo.png")}
          style={styles.botLogo}
          resizeMode="contain"
          accessibilityLabel="마음온 캐릭터"
        />
      </View>
      <View style={styles.botBubble}>{children}</View>
    </View>
  );
}

function Me({ text }: { text: string }) {
  return (
    <View style={styles.meBubble}>
      <Text style={styles.meText}>{text}</Text>
    </View>
  );
}

export default function RecommendScreen() {
  const store = useAppStore();
  const { places } = store;
  const api = store as unknown as RecommendApi;
  const saved = api.stylePrefs ?? [];

  const [answers, setAnswers] = useState<(string | null)[]>(memory?.answers ?? []);
  const [phase, setPhase] = useState<"ask" | "confirm" | "result">(
    memory?.phase ?? (saved.length > 0 ? "result" : "ask"),
  );
  // 화면을 나가도 지금 상태(답·결과)를 기억
  useEffect(() => {
    memory = { answers, phase };
  }, [answers, phase]);

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const fromAnswers = answers.length > 0;
  const tags = fromAnswers ? (answers.filter(Boolean) as string[]) : saved;

  const answer = (option: string) => {
    const next = [...answers, option === SKIP ? null : option];
    setAnswers(next);
    if (next.length === QUESTIONS.length) setPhase("confirm");
  };

  const restart = () => {
    setAnswers([]);
    setPhase("ask");
  };

  const showResults = () => {
    api.saveStylePrefs?.(tags);
    setPhase("result");
  };

  // 추천 결과: 보민 함수가 있고 저장된 선호가 지금 고른 것과 같으면 그걸, 아니면 임시 계산
  const recs = useMemo(() => {
    const list =
      api.recommendPlaces && api.stylePrefs && sameTags(api.stylePrefs, tags)
        ? api.recommendPlaces()
        : localRecommend(places, tags);
    return list.filter((r) => r.match > 0).slice(0, 3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, places, api.stylePrefs, tags.join("|")]);

  const goMap = (focusId: string) =>
    router.navigate({
      pathname: "/map",
      params: { focusId, ids: recs.map((r) => r.place.id).join(",") },
    });

  return (
    <Screen>
      <Header title="AI 추천" />
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.container}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        <Bot>
          <Text style={styles.botText}>
            나와 잘 맞는 전문가를 찾아볼게요.{"\n"}다른 사람들이 남긴 진료 스타일 후기를 바탕으로
            추천해요.
          </Text>
        </Bot>

        {/* 지금까지 답한 질문들 */}
        {answers.map((a, i) => (
          <View key={i} style={styles.pair}>
            <Bot>
              <Text style={styles.botText}>{QUESTIONS[i].q}</Text>
            </Bot>
            <Me text={a ?? SKIP} />
          </View>
        ))}

        {/* 지금 물어보는 질문 */}
        {phase === "ask" && answers.length < QUESTIONS.length && (
          <View style={styles.pair}>
            <Bot>
              <Text style={styles.botStep}>
                {answers.length + 1} / {QUESTIONS.length}
              </Text>
              <Text style={styles.botText}>{QUESTIONS[answers.length].q}</Text>
            </Bot>
            <View style={styles.options}>
              {[...QUESTIONS[answers.length].options, SKIP].map((o) => (
                <Pressable
                  key={o}
                  onPress={() => answer(o)}
                  style={({ pressed }) => [
                    styles.option,
                    o === SKIP && styles.optionSkip,
                    pressed && { opacity: 0.6 },
                  ]}
                >
                  <Text style={[styles.optionText, o === SKIP && styles.optionSkipText]}>{o}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* 확인 */}
        {phase !== "ask" && (
          <View style={styles.pair}>
            <Bot>
              <Text style={styles.botText}>
                {fromAnswers ? "이렇게 파악했어요." : "지난번에 고른 성향이에요."}
              </Text>
              {tags.length > 0 ? (
                <View style={styles.tagWrap}>
                  {tags.map((t) => (
                    <View key={t} style={styles.tagOn}>
                      <Text style={styles.tagOnText}>{t}</Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={styles.botSub}>특별히 고른 성향이 없어요.</Text>
              )}
            </Bot>
            {phase === "confirm" && (
              <View style={styles.confirmRow}>
                <AppButton
                  label="다시 고르기"
                  variant="secondary"
                  onPress={restart}
                  style={{ flex: 1 }}
                />
                <AppButton
                  label="추천 받기"
                  onPress={showResults}
                  disabled={tags.length === 0}
                  style={{ flex: 1 }}
                />
              </View>
            )}
          </View>
        )}

        {/* 결과 */}
        {phase === "result" && (
          <View style={styles.pair}>
            <Bot>
              <Text style={styles.botText}>
                {recs.length > 0
                  ? `나와 잘 맞을 것 같은 곳 ${recs.length}곳이에요.`
                  : "아직 후기가 쌓인 기관이 적어서 추천이 어려워요. 상담 후 후기를 남겨 주시면 추천이 더 정확해져요."}
              </Text>
            </Bot>
            {recs.map((r, i) => (
              <View key={r.place.id} style={[styles.card, i === 0 && styles.cardFirst]}>
                <View style={styles.cardHead}>
                  <View style={[styles.rank, i === 0 && styles.rankFirst]}>
                    <Text style={[styles.rankText, i === 0 && { color: colors.onPrimary }]}>
                      {i + 1}
                    </Text>
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.cardName}>{r.place.name}</Text>
                    <Text style={styles.cardMeta}>
                      {r.place.type}
                      {r.place.distance ? ` · ${r.place.distance}` : ""}
                    </Text>
                  </View>
                  <View style={styles.matchBox}>
                    <Text style={styles.matchNum}>{r.match}%</Text>
                    <Text style={styles.matchLabel}>매칭률</Text>
                  </View>
                </View>
                {r.matchedTags.length > 0 && (
                  <View style={styles.tagWrap}>
                    {r.matchedTags.map((t) => (
                      <View key={t} style={styles.tag}>
                        <Text style={styles.tagText}>#{t}</Text>
                      </View>
                    ))}
                  </View>
                )}
                <Text style={styles.reason}>
                  {r.matchedTags.length > 0
                    ? `${r.matchedTags.slice(0, 2).join(", ")} 성향이 잘 맞아요`
                    : "고른 성향과 겹치는 후기가 아직 적어요"}
                </Text>
                <View style={styles.cardButtons}>
                  <AppButton
                    label="지도에서 보기"
                    variant="secondary"
                    onPress={() => goMap(r.place.id)}
                    style={{ flex: 1 }}
                  />
                  <AppButton
                    label="상세 정보"
                    onPress={() =>
                      router.push({ pathname: "/place/[id]", params: { id: r.place.id } })
                    }
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
            ))}
            <View style={styles.footer}>
              <Text style={styles.note}>
                다른 사람들의 성향 후기 비율로 계산한 참고 정보예요. 좋고 나쁨이나 진단이 아니에요.
              </Text>
              <Pressable onPress={restart} hitSlop={10}>
                <Text style={styles.link}>다시 고르기</Text>
              </Pressable>
            </View>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40, gap: 14 },
  pair: { gap: 10 },
  botRow: { flexDirection: "row", alignItems: "flex-start", gap: 8, paddingRight: 40 },
  botAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  botLogo: { width: 30, height: 30 },
  botBubble: {
    flexShrink: 1,
    padding: 14,
    borderRadius: radius.lg,
    borderTopLeftRadius: 4,
    backgroundColor: colors.surface,
    gap: 8,
  },
  botText: { fontSize: fontSize.body - 1, lineHeight: 22, color: colors.text },
  botSub: { fontSize: fontSize.small, color: colors.textSub },
  botStep: { fontSize: fontSize.tiny, fontWeight: "700", color: colors.primaryDark },
  meBubble: {
    alignSelf: "flex-end",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.lg,
    borderTopRightRadius: 4,
    backgroundColor: colors.primary,
  },
  meText: { fontSize: fontSize.small + 1, fontWeight: "700", color: colors.onPrimary },
  options: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingLeft: 34 },
  option: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.bg,
  },
  optionText: { fontSize: fontSize.small, fontWeight: "700", color: colors.primaryDark },
  optionSkip: { borderColor: colors.border },
  optionSkipText: { color: colors.textSub, fontWeight: "600" },
  tagWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tagOn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
  },
  tagOnText: { fontSize: fontSize.tiny + 1, fontWeight: "700", color: colors.primaryDark },
  confirmRow: { flexDirection: "row", gap: 10, paddingLeft: 34 },
  card: {
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    gap: 10,
  },
  cardFirst: { borderWidth: 2.5, borderColor: colors.primary },
  cardHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  rank: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  rankFirst: { backgroundColor: colors.primary },
  rankText: { fontSize: fontSize.small, fontWeight: "800", color: colors.textSub },
  cardName: { fontSize: fontSize.body + 1, fontWeight: "800", color: colors.text },
  cardMeta: { fontSize: fontSize.tiny + 1, color: colors.textMuted },
  matchBox: { alignItems: "flex-end" },
  matchNum: { fontSize: fontSize.title, fontWeight: "800", color: colors.primary },
  matchLabel: { fontSize: fontSize.tiny, color: colors.textMuted },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
  },
  tagText: { fontSize: fontSize.tiny + 1, color: colors.textSub },
  reason: { fontSize: fontSize.small, color: colors.text },
  cardButtons: { flexDirection: "row", gap: 8 },
  footer: { gap: 8, alignItems: "flex-start", paddingTop: 4 },
  note: { fontSize: fontSize.tiny, lineHeight: 16, color: colors.textMuted },
  link: { fontSize: fontSize.tiny + 1, fontWeight: "700", color: colors.text },
});
