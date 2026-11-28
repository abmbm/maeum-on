// [공통] 감정 강도 슬라이더 (0~5, 0.5 단위)
// - 막대 아무 곳이나 누르거나, 손가락으로 좌우로 밀어서 정해요
// - 새 패키지 없이 만들어서 Expo Go에서 바로 돼요
import { type ComponentRef, useRef, useState } from "react";
import { StyleSheet, View, type GestureResponderEvent } from "react-native";
import { colors } from "../constants/theme";

type Props = {
  value: number;
  onChange: (v: number) => void;
  color?: string; // 채워지는 막대 색 (예: 고른 감정 색). 없으면 주요 색
};

const MIN = 0;
const MAX = 5;
const STEP = 0.5;
const THUMB = 28;

export default function IntensitySlider({ value, onChange, color = colors.primary }: Props) {
  const trackRef = useRef<ComponentRef<typeof View>>(null);
  const box = useRef({ left: 0, width: 0 }); // 화면에서 막대의 위치와 너비
  const [width, setWidth] = useState(0);
  // 손가락 위치(x) → 0.5 단위 점수
  const updateAt = (pageX: number) => {
    const { left, width: w } = box.current;
    if (w <= 0) return;
    const ratio = (pageX - left) / w;
    const raw = Math.round((ratio * MAX) / STEP) * STEP;
    const next = Math.min(MAX, Math.max(MIN, raw));
    if (next !== value) onChange(next);
  };

  const ratio = (value - MIN) / (MAX - MIN);
  const thumbLeft = ratio * width - THUMB / 2;

  return (
    <View
      style={styles.hitArea}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false} // 미는 도중 화면 스크롤이 가로채지 않게
      // 처음 닿을 때: 화면이 스크롤됐을 수 있으니 위치를 다시 재고 계산
      onResponderGrant={(e: GestureResponderEvent) => {
        const pageX = e.nativeEvent.pageX;
        trackRef.current?.measureInWindow((x, _y, w) => {
          box.current = { left: x, width: w };
          updateAt(pageX);
        });
      }}
      onResponderMove={(e: GestureResponderEvent) => updateAt(e.nativeEvent.pageX)}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="감정 강도"
      accessibilityValue={{ min: MIN, max: MAX, now: value, text: `${value}점 (5점 만점)` }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => {
        const delta = e.nativeEvent.actionName === "increment" ? STEP : -STEP;
        onChange(Math.min(MAX, Math.max(MIN, value + delta)));
      }}
    >
      <View
        ref={trackRef}
        style={styles.track}
        onLayout={(e) => {
          setWidth(e.nativeEvent.layout.width);
          trackRef.current?.measureInWindow((x, _y, w) => {
            box.current = { left: x, width: w };
          });
        }}
      >
        <View style={[styles.fill, { width: ratio * width, backgroundColor: color }]} />
      </View>
      {/* 0, 1, 2, 3, 4, 5 눈금 */}
      <View style={styles.ticks} pointerEvents="none">
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <View
            key={n}
            style={[styles.tick, n <= value && { backgroundColor: colors.onPrimary }]}
          />
        ))}
      </View>
      {width > 0 && (
        <View
          pointerEvents="none"
          style={[styles.thumb, { left: thumbLeft, borderColor: color }]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // 손가락으로 잡기 쉽게 막대보다 위아래로 넓게
  hitArea: { height: 44, justifyContent: "center", marginHorizontal: THUMB / 2 },
  track: {
    height: 10,
    borderRadius: 999,
    backgroundColor: colors.border,
    overflow: "hidden",
  },
  fill: { height: "100%", borderRadius: 999 },
  ticks: {
    position: "absolute",
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  tick: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.textMuted },
  thumb: {
    position: "absolute",
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: colors.bg,
    borderWidth: 3,
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
});
