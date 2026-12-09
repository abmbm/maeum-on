// [4] 개인정보·민감정보 동의 화면
// 12/10 수정: 법적으로 알려야 할 내용(개인정보 보호법 제15·22·23·28조의8)을 항목별로 넣었어요
// - 항목: ① 개인정보 수집·이용 ② 민감정보(건강) 수집·이용 ③ 국외 이전(AI 정리) ④ 이용약관 - 모두 필수
// - 동의(체크)를 누르면 그 항목의 전문이 "반드시" 펼쳐져요 → 내용을 안 보고 동의할 수 없게
// - 전체 동의를 누르면 모든 항목이 동의 + 펼쳐져요
// - 오른쪽 ˅ 버튼으로 내용만 열고 닫을 수도 있어요
// ⚠️ 문구는 시연용 초안이에요. 실제 서비스 전에는 법률 검토를 받아야 해요
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppButton, Screen } from "../components";
import { colors, fontSize, radius } from "../constants/theme";
import { saveConsent, toKoreanError } from "../services/auth";

// ───────── 동의 항목과 전문 ─────────
// sections: [소제목, 내용] 묶음. 내용을 고치려면 여기만 바꾸면 돼요
type Term = { key: string; title: string; sections: [string, string][] };

const TERMS: Term[] = [
  {
    key: "personal",
    title: "개인정보 수집·이용 동의",
    sections: [
      [
        "수집 목적",
        "회원 가입 및 본인 확인, 감정 기록·상담 기록 저장, 상담 준비 리포트 제공, 기관 추천, 기록 알림, 고객 문의 대응",
      ],
      [
        "수집 항목",
        "(필수) 이메일, 비밀번호(암호화되어 저장), 닉네임\n(서비스 이용 중 생성) 가입일, 동의 일시, 즐겨찾기한 기관, 상담 스타일 선호, 기록 알림 설정\n※ 지도의 '내 위치'는 화면 표시에만 쓰고 서버에 저장하지 않아요.",
      ],
      [
        "보유·이용 기간",
        "회원 탈퇴 시까지. 탈퇴하면 지체 없이 파기해요.\n단, 작성한 기관 후기는 작성자 정보를 지운 익명 상태로 남아요.",
      ],
      [
        "동의를 거부할 권리",
        "동의를 거부할 수 있어요. 다만 필수 항목이라 거부하면 회원 가입과 서비스 이용이 어려워요.",
      ],
    ],
  },
  {
    key: "sensitive",
    title: "민감정보(건강 정보) 수집·이용 동의",
    sections: [
      [
        "왜 따로 동의를 받나요?",
        "감정 기록과 상담 기록은 마음 건강과 관련된 '민감정보'예요. 개인정보 보호법 제23조에 따라 다른 개인정보와 따로 동의를 받아요.",
      ],
      [
        "수집 목적",
        "감정 기록 보관, 감정 흐름 그래프·상담 준비 리포트 작성, AI 한 줄 정리, 위험 신호가 보일 때 '도움이 필요할 때' 안내",
      ],
      [
        "수집 항목",
        "감정 종류·강도, 활동 태그, 자유 메모, AI 정리 결과, 상담 날짜·방문 기관·상담 메모·다음에 이야기할 것",
      ],
      [
        "보유·이용 기간",
        "회원 탈퇴 시 또는 기록을 직접 삭제할 때까지. 탈퇴하면 지체 없이 파기해요.",
      ],
      [
        "보호 조치",
        "본인만 열람할 수 있도록 접근 권한을 제한하고, 앱 잠금(지문·얼굴 인식)을 켤 수 있어요.",
      ],
      [
        "동의를 거부할 권리",
        "동의를 거부할 수 있어요. 다만 마음온의 핵심 기능(감정 기록)을 쓸 수 없어요.",
      ],
    ],
  },
  {
    key: "overseas",
    title: "개인정보 국외 이전 동의 (AI 정리)",
    sections: [
      ["이전받는 자", "Google LLC (Google Gemini API, Google Firebase)"],
      ["이전되는 국가", "미국 등 Google 데이터센터가 있는 국가"],
      ["이전 항목", "감정 기록(감정·강도·활동 태그·메모), 최근 상담 메모 중 '다음에 이야기할 것'"],
      [
        "이전 시기·방법",
        "일기를 저장하거나 리포트의 AI 정리를 요청할 때, 암호화된 네트워크로 전송해요.",
      ],
      ["이전 목적", "AI 한 줄 정리, 감정 흐름 문장, 상담에서 이야기해 볼 것 작성"],
      [
        "보유·이용 기간",
        "AI가 결과를 만드는 동안 처리돼요. 현재 무료 이용 등급을 쓰고 있어 Google이 서비스 개선에 활용할 수 있어요. 실제 서비스에서는 학습에 쓰이지 않는 유료 등급으로 바꿀 예정이에요.",
      ],
      [
        "동의를 거부할 권리",
        "동의를 거부할 수 있어요. 다만 일기를 저장하면 AI 정리가 자동으로 실행되어, 거부하면 서비스 이용이 어려워요.",
      ],
    ],
  },
  {
    key: "terms",
    title: "서비스 이용약관 동의",
    sections: [
      ["서비스 내용", "마음온은 감정 기록, 상담 준비, 정신건강 기관 찾기를 돕는 서비스예요."],
      [
        "의료 서비스가 아니에요",
        "AI 정리와 리포트는 진단이나 치료가 아니에요. 위급한 상황에서는 자살예방상담전화 109, 정신건강위기상담 1577-0199, 응급 119로 연락해 주세요.",
      ],
      [
        "후기 작성",
        "기관 후기는 다른 사용자에게 익명으로 보여요. 욕설·허위 내용·개인정보가 담긴 후기는 삭제될 수 있어요.",
      ],
      ["탈퇴", "마이 > 개인정보 및 데이터 관리에서 언제든 탈퇴할 수 있어요."],
    ],
  },
];

// ───────── 체크박스 ─────────
function CheckBox({ checked, size = 20 }: { checked: boolean; size?: number }) {
  return (
    <View style={[styles.checkbox, { width: size, height: size }, checked && styles.checkboxOn]}>
      {checked && <Ionicons name="checkmark" size={size - 6} color={colors.onPrimary} />}
    </View>
  );
}

export default function ConsentScreen() {
  const [agreed, setAgreed] = useState<Record<string, boolean>>({}); // 항목별 동의
  const [open, setOpen] = useState<Record<string, boolean>>({}); // 항목별 펼침
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const allAgreed = TERMS.every((t) => agreed[t.key]);

  // 항목 동의 누르기: 동의하면 전문을 꼭 펼쳐서 보여줘요 (해제할 때는 그대로)
  const toggleAgree = (key: string) => {
    const next = !agreed[key];
    setAgreed({ ...agreed, [key]: next });
    if (next) setOpen({ ...open, [key]: true });
  };

  // 전체 동의: 모두 동의 + 모두 펼치기 / 다시 누르면 모두 해제
  const toggleAll = () => {
    const next = !allAgreed;
    setAgreed(Object.fromEntries(TERMS.map((t) => [t.key, next])));
    if (next) setOpen(Object.fromEntries(TERMS.map((t) => [t.key, true])));
  };

  const handleStart = async () => {
    if (loading || !allAgreed) return;
    setLoading(true);
    setError("");
    try {
      await saveConsent();
      router.replace("/home");
    } catch (e) {
      setError(toKoreanError(e)); // 팝업 대신 버튼 위에 문구
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.top}>
          <View style={styles.iconBox}>
            <Ionicons name="shield-half" size={30} color={colors.textSub} />
          </View>
          <Text style={styles.title}>소중한 기록을 안전하게</Text>
          <Text style={styles.sub}>
            마음온에 기록되는 감정과 상담 정보는{"\n"}
            <Text style={styles.bold}>민감정보</Text>에 해당해요. 아래 내용을 꼭 읽어 주세요.
          </Text>
        </View>

        {/* 전체 동의 */}
        <Pressable
          onPress={toggleAll}
          style={styles.allRow}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: allAgreed }}
        >
          <CheckBox checked={allAgreed} size={24} />
          <Text style={styles.allText}>전체 동의</Text>
        </Pressable>
        <Text style={styles.allNote}>전체 동의를 누르면 모든 내용이 펼쳐져요.</Text>

        {/* 항목별 */}
        <View style={styles.list}>
          {TERMS.map((t) => {
            const isOpen = !!open[t.key];
            const isAgreed = !!agreed[t.key];
            return (
              <View key={t.key} style={styles.item}>
                <View style={styles.itemRow}>
                  <Pressable
                    onPress={() => toggleAgree(t.key)}
                    style={styles.itemLeft}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isAgreed }}
                    accessibilityLabel={`${t.title} (필수)`}
                  >
                    <CheckBox checked={isAgreed} />
                    <Text style={styles.itemTitle}>
                      {t.title} <Text style={styles.required}>(필수)</Text>
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setOpen({ ...open, [t.key]: !isOpen })}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={isOpen ? "내용 접기" : "내용 보기"}
                  >
                    <Ionicons
                      name={isOpen ? "chevron-up" : "chevron-down"}
                      size={20}
                      color={colors.textMuted}
                    />
                  </Pressable>
                </View>

                {/* 전문 (동의를 누르면 자동으로 펼쳐져요) */}
                {isOpen && (
                  <View style={styles.body}>
                    {t.sections.map(([h, body]) => (
                      <View key={h} style={styles.section}>
                        <Text style={styles.sectionTitle}>{h}</Text>
                        <Text style={styles.sectionText}>{body}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          })}
        </View>

        {!!error && <Text style={styles.error}>{error}</Text>}
        <AppButton
          label={loading ? "저장 중..." : "동의하고 시작하기"}
          onPress={handleStart}
          disabled={!allAgreed || loading}
          style={{ marginTop: 24 }}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // 12/10: 위 여백 8 → 32
  container: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 32, paddingBottom: 24 },
  top: { alignItems: "center", gap: 10 },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  title: { fontSize: fontSize.title, fontWeight: "800", color: colors.text },
  sub: { fontSize: fontSize.body - 1, color: colors.textSub, textAlign: "center", lineHeight: 22 },
  bold: { fontWeight: "800", color: colors.text },
  allRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 28,
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  allText: { fontSize: fontSize.body + 1, fontWeight: "800", color: colors.text },
  allNote: { fontSize: fontSize.tiny, color: colors.textMuted, marginTop: 6, marginLeft: 4 },
  list: { marginTop: 12, gap: 10 },
  item: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  itemRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  itemLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  itemTitle: { flex: 1, fontSize: fontSize.small + 1, fontWeight: "600", color: colors.text },
  required: { color: colors.textMuted, fontWeight: "500" },
  body: {
    marginTop: 12,
    padding: 14,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    gap: 12,
  },
  section: { gap: 3 },
  sectionTitle: { fontSize: fontSize.small, fontWeight: "700", color: colors.text },
  sectionText: { fontSize: fontSize.small, color: colors.textSub, lineHeight: 19 },
  checkbox: {
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.textMuted,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
  },
  checkboxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  error: { fontSize: fontSize.small, color: colors.danger, textAlign: "center", marginTop: 16 },
});
