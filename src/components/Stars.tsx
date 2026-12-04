// 감정 강도 별 (onChange가 있으면 고를 수 있어요)
// - 0.5 단위: 별의 왼쪽 절반을 누르면 반 별, 오른쪽을 누르면 한 개
// - 누르기 + 손가락으로 좌우로 밀어서 매기기 둘 다 돼요
import { Ionicons } from "@expo/vector-icons";
import { type ComponentRef, useEffect, useRef, useState } from "react";
import { PanResponder, View, type GestureResponderEvent } from "react-native";
import { colors } from "../constants/theme";

type Props = { value: number; onChange?: (v: number) => void; size?: number };

const MIN = 0;
const MAX = 5;
const STEP = 0.5;

// n번째 별 모양: 꽉 찬 별 / 반 별 / 빈 별
function iconFor(n: number, value: number): keyof typeof Ionicons.glyphMap {
  if (value >= n) return "star";
  if (value >= n - 0.5) return "star-half";
  return "star-outline";
}

export function Stars({ value, onChange, size = 18 }: Props) {
  const gap = onChange ? 10 : 2;
  const boxRef = useRef<ComponentRef<typeof View>>(null);
  const box = useRef({ left: 0, width: 0 }); // 화면에서 별 줄의 위치와 너비
  const onChangeRef = useRef(onChange);
  const lastValue = useRef(value);
  // 최신 onChange·value를 ref에 넣어 두기 (12/4: 화면 그리는 중이 아니라 그린 뒤에 넣도록 옮김)
  useEffect(() => {
    onChangeRef.current = onChange;
    lastValue.current = value;
  });

  const measure = () =>
    boxRef.current?.measureInWindow((x, _y, width) => {
      box.current = { left: x, width };
    });

  // 손가락 위치(x) → 0.5 단위 점수
  const updateAt = (pageX: number) => {
    const { left, width } = box.current;
    if (width <= 0) return;
    const ratio = (pageX - left) / width;
    const raw = Math.ceil((ratio * MAX) / STEP) * STEP;
    const next = Math.min(MAX, Math.max(MIN, raw));
    if (next !== lastValue.current) {
      lastValue.current = next;
      onChangeRef.current?.(next);
    }
  };

  // 손가락 따라가기 장치는 처음 한 번만 만들어요 (12/4: useRef → useState로 바꿈)
  // 아래 함수들은 손가락이 닿을 때만 실행돼서 문제없어요. 검사기가 이걸 구분 못 해서 이 줄만 검사를 꺼요
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false, // 미는 도중 화면 스크롤이 가로채지 않게
      // 처음 닿을 때: 화면이 스크롤됐을 수 있으니 위치를 다시 재고 계산
      onPanResponderGrant: (e: GestureResponderEvent) => {
        const pageX = e.nativeEvent.pageX;
        boxRef.current?.measureInWindow((x, _y, width) => {
          box.current = { left: x, width };
          updateAt(pageX);
        });
      },
      onPanResponderMove: (e: GestureResponderEvent) => updateAt(e.nativeEvent.pageX),
    }),
  );

  const stars = [1, 2, 3, 4, 5].map((n) => {
    const icon = iconFor(n, value);
    return (
      <Ionicons
        key={n}
        name={icon}
        size={size}
        color={icon === "star-outline" ? colors.textMuted : colors.primary}
      />
    );
  });

  // 보기 전용 (일기 상세 등)
  if (!onChange) {
    return (
      <View
        style={{ flexDirection: "row", gap }}
        accessible
        accessibilityLabel={`감정 강도 ${value}점 (5점 만점)`}
      >
        {stars}
      </View>
    );
  }

  // 고르기 (감정 기록하기)
  return (
    <View
      ref={boxRef}
      onLayout={measure}
      {...pan.panHandlers}
      style={{ flexDirection: "row", gap, paddingVertical: 6 }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="감정 강도"
      accessibilityValue={{ text: `${value}점 (5점 만점)` }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => {
        const delta = e.nativeEvent.actionName === "increment" ? STEP : -STEP;
        onChange(Math.min(MAX, Math.max(MIN, value + delta)));
      }}
    >
      {stars}
    </View>
  );
}
