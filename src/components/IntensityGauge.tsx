// [공통] 감정 강도 반원 게이지 (보기 전용, 0~5)
// - 일기 상세에서 ★ 별점 대신 써요. 반원 막대가 점수만큼 "그날 감정 색"으로 차올라요
// - 새 패키지(svg) 없이 View 테두리만으로 그려서 Expo Go에서 바로 돼요
// - 12/4 추가. 별로면 [id].tsx에서 <Stars ... /> 한 줄로 되돌리면 돼요
import { StyleSheet, Text, View } from "react-native";
import { colors, fontSize } from "../constants/theme";

type Props = {
  value: number; // 0~5 (0.5 단위)
  color?: string; // 차오르는 색 (그날 감정 색). 없으면 주요 색
};

const MIN = 0;
const MAX = 5;
const R = 60; // 반원 바깥쪽 반지름 (반원 전체 너비 = 120) - 12/4: 100은 너무 커서 줄임
const STROKE = 9; // 반원 막대 두께
const MID = R - STROKE / 2; // 막대 한가운데를 지나는 반지름 (동그란 끝 위치 계산용)
const PAD = 18; // 바깥 숫자(0~5)가 들어갈 여백
const TRACK = "#F4EDE3"; // 빈 막대 색 (온이 종이 베이지)
const TICKS = [0, 1, 2, 3, 4, 5];

// 점수 비율(0~1) → 반원 위의 화면 좌표. 0은 왼쪽 끝, 1은 오른쪽 끝, 0.5는 맨 위
function pointAt(ratio: number, radius: number) {
  const angle = Math.PI * (1 - ratio); // 왼쪽(180°)에서 시계방향으로 오른쪽(0°)까지
  return {
    x: PAD + R + radius * Math.cos(angle),
    y: PAD + R - radius * Math.sin(angle),
  };
}

export default function IntensityGauge({ value, color = colors.primary }: Props) {
  const v = Math.min(MAX, Math.max(MIN, value ?? 0));
  const ratio = (v - MIN) / (MAX - MIN);
  const label = Number.isInteger(v) ? String(v) : v.toFixed(1); // 3 → "3", 3.5 → "3.5"

  // 막대 끝을 둥글게 보이게 하는 작은 동그라미
  const cap = (r: number, c: string) => {
    const p = pointAt(r, MID);
    return (
      <View
        style={[styles.cap, { left: p.x - STROKE / 2, top: p.y - STROKE / 2, backgroundColor: c }]}
      />
    );
  };

  return (
    <View style={styles.wrap} accessible accessibilityLabel={`감정 강도 ${label}점, 5점 만점`}>
      {/* ① 반원 자르는 창: 원을 그린 뒤 위쪽 절반만 보이게 잘라요 */}
      <View style={styles.clip}>
        {/* ② 빈 막대 (회색 원 테두리 → 위 절반만 보임) */}
        <View style={[styles.ring, { borderColor: TRACK }]} />
        {/* ③ 차오르는 막대: 테두리 절반(아래+왼쪽)만 감정 색으로 칠한 원을 점수만큼 돌려요
              0점이면 색칠된 절반이 잘린 아래쪽에 숨어 있고, 5점이면 180° 돌아 위쪽을 다 채워요 */}
        {v > 0 && (
          <View
            style={[
              styles.ring,
              {
                borderColor: "transparent",
                borderBottomColor: color,
                borderLeftColor: color,
                transform: [{ rotate: `${-45 + 180 * ratio}deg` }],
              },
            ]}
          />
        )}
      </View>

      {/* ④ 막대 양 끝을 둥글게: 빈 막대 양 끝(회색) + 차오른 막대 시작·끝(감정 색) */}
      {cap(0, TRACK)}
      {cap(1, TRACK)}
      {v > 0 && cap(0, color)}
      {v > 0 && cap(ratio, color)}

      {/* ⑤ 바깥 숫자 0~5 (점수와 같은 숫자만 굵게) */}
      {TICKS.map((n) => {
        const p = pointAt((n - MIN) / (MAX - MIN), R + 10);
        return (
          <Text
            key={n}
            style={[styles.number, { left: p.x - 8, top: p.y - 8 }, v === n && styles.numberOn]}
          >
            {n}
          </Text>
        );
      })}

      {/* ⑥ 가운데 글자: "감정 강도" + 큰 점수 */}
      <View style={styles.center}>
        <Text style={styles.caption}>감정 강도</Text>
        <Text style={styles.score}>
          {label}
          <Text style={styles.outOf}> / 5</Text>
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // 전체 상자: 반원 + 숫자 여백 + 아래쪽 둥근 끝이 들어갈 만큼
  wrap: { width: R * 2 + PAD * 2, height: PAD + R + STROKE / 2 + 2, marginTop: 4 },
  clip: {
    position: "absolute",
    left: PAD,
    top: PAD,
    width: R * 2,
    height: R, // 원의 위쪽 절반 높이만큼만 보여요
    overflow: "hidden",
  },
  ring: {
    position: "absolute",
    width: R * 2,
    height: R * 2,
    borderRadius: R,
    borderWidth: STROKE,
  },
  cap: { position: "absolute", width: STROKE, height: STROKE, borderRadius: STROKE / 2 },
  number: {
    position: "absolute",
    width: 16,
    height: 16,
    textAlign: "center",
    fontSize: fontSize.tiny,
    color: colors.textMuted,
  },
  numberOn: { color: colors.text, fontWeight: "700" },
  center: { position: "absolute", left: 0, right: 0, top: PAD + R - 38, alignItems: "center" },
  caption: { fontSize: fontSize.tiny, color: colors.textSub },
  score: { fontSize: 20, fontWeight: "800", color: colors.text },
  outOf: { fontSize: fontSize.tiny, fontWeight: "600", color: colors.textSub },
});
