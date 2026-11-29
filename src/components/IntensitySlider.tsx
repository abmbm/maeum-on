// [공통] 감정 강도 슬라이더 (0~5, 0.5 단위)
// - 막대 아무 곳이나 누르거나, 손가락으로 좌우로 밀어서 정해요
// - 새 패키지 없이 만들어서 Expo Go에서 바로 돼요
// - 11/29: 감도 배율, 미는 동안 부드럽게, 스크롤 즉시 잠금, 0~5 숫자 눈금
import { type ComponentRef, useEffect, useMemo, useRef, useState } from "react";
import { PanResponder, StyleSheet, Text, View } from "react-native";
import { colors, fontSize } from "../constants/theme";

type Props = {
  value: number;
  onChange: (v: number) => void;
  color?: string; // 채워지는 막대 색 (예: 고른 감정 색). 없으면 주요 색
  onSlidingChange?: (sliding: boolean) => void; // 미는 동안 true → 화면 스크롤 잠그기
};

const MIN = 0;
const MAX = 5;
const STEP = 0.5;
const THUMB = 28;
const SENSITIVITY = 1.6; // 클수록 조금만 밀어도 많이 움직여요 (1 = 막대 길이만큼)
const TICKS = [0, 1, 2, 3, 4, 5];

const clamp = (v: number) => Math.min(MAX, Math.max(MIN, v));
const snap = (v: number) => clamp(Math.round(v / STEP) * STEP);

export default function IntensitySlider({
  value,
  onChange,
  color = colors.primary,
  onSlidingChange,
}: Props) {
  const trackRef = useRef<ComponentRef<typeof View>>(null);
  const box = useRef({ left: 0, width: 0 }); // 화면에서 막대의 위치와 너비
  const [width, setWidth] = useState(0);
  const [shown, setShown] = useState(value); // 화면에 보이는 값 (미는 동안 부드럽게)
  const last = useRef(value); // 마지막으로 알린 값 (0.5 단위)
  const start = useRef({ x: 0, v: 0 }); // 누른 위치와 그때 값
  const dragging = useRef(false);

  // 밖에서 값이 바뀌면 (예: 기존 일기 불러오기) 따라가기
  useEffect(() => {
    if (!dragging.current) {
      setShown(value);
      last.current = value;
    }
  }, [value]);

  // 최신 함수를 ref로 들고 있어야 PanResponder가 옛날 함수를 안 씀
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const slidingRef = useRef(onSlidingChange);
  slidingRef.current = onSlidingChange;

  const report = (raw: number) => {
    setShown(raw);
    const next = snap(raw);
    if (next !== last.current) {
      last.current = next;
      onChangeRef.current(next); // 0.5칸이 바뀔 때만 화면에 알림
    }
  };

  const end = () => {
    dragging.current = false;
    setShown(last.current); // 손을 떼면 0.5 단위로 착
    slidingRef.current?.(false);
  };

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true, // 안드로이드: 스크롤이 가로채지 못하게
        onPanResponderGrant: (e) => {
          dragging.current = true;
          slidingRef.current?.(true);
          const pageX = e.nativeEvent.pageX;
          // 화면이 스크롤됐을 수 있으니 위치를 다시 재고, 누른 자리로 바로 이동
          trackRef.current?.measureInWindow((x, _y, w) => {
            box.current = { left: x, width: w };
            if (w <= 0) return;
            const tapped = clamp(MIN + ((pageX - x) / w) * (MAX - MIN));
            start.current = { x: pageX, v: tapped };
            report(tapped);
          });
        },
        onPanResponderMove: (_e, g) => {
          const w = box.current.width;
          if (w <= 0) return;
          const dx = g.moveX - start.current.x;
          if (Math.abs(dx) < 6) return; // 톡 누를 때 손가락 흔들림은 무시
          // 누른 자리에서 얼마나 밀었는지 × 감도
          const moved = (dx / w) * (MAX - MIN) * SENSITIVITY;
          report(clamp(start.current.v + moved));
        },
        onPanResponderRelease: end,
        onPanResponderTerminate: end,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const ratio = (shown - MIN) / (MAX - MIN);
  const thumbLeft = ratio * width - THUMB / 2;

  return (
    <View
      style={styles.hitArea}
      {...pan.panHandlers}
      onTouchStart={() => slidingRef.current?.(true)}
      onTouchEnd={() => slidingRef.current?.(false)}
      onTouchCancel={() => slidingRef.current?.(false)}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="감정 강도"
      accessibilityValue={{
        min: MIN,
        max: MAX,
        now: last.current,
        text: `${last.current}점 (5점 만점)`,
      }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => {
        const delta = e.nativeEvent.actionName === "increment" ? STEP : -STEP;
        const next = snap(last.current + delta);
        setShown(next);
        last.current = next;
        onChange(next);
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
      {/* 0~5 눈금 점 */}
      <View style={styles.ticks} pointerEvents="none">
        {TICKS.map((n) => (
          <View
            key={n}
            style={[styles.tick, n <= shown && { backgroundColor: colors.onPrimary }]}
          />
        ))}
      </View>
      {/* 눈금 숫자: 점과 정확히 같은 위치, 값이 딱 그 숫자일 때만 굵게 */}
      {width > 0 &&
        TICKS.map((n) => (
          <Text
            key={n}
            pointerEvents="none"
            style={[
              styles.number,
              { left: ((n - MIN) / (MAX - MIN)) * width - 8 },
              snap(shown) === n && styles.numberOn,
            ]}
          >
            {n}
          </Text>
        ))}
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
  // 손가락으로 잡기 쉽게 막대보다 위아래로 넓게 (아래쪽엔 숫자 자리)
  hitArea: { height: 64, justifyContent: "center", marginHorizontal: THUMB / 2 },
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
  number: {
    position: "absolute",
    bottom: 0,
    width: 16,
    textAlign: "center",
    fontSize: fontSize.tiny,
    color: colors.textMuted,
  },
  numberOn: { color: colors.text, fontWeight: "700" },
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
