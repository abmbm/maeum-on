// [공통] 잠깐 떴다 사라지는 알림 (예: "즐겨찾기에 추가했어요")
// 화면을 막지 않고 1.6초 뒤 저절로 사라져요. 누를 필요 없어요.
import { useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, StyleSheet, Text } from "react-native";
import { colors, fontSize, radius } from "../constants/theme";

export type ToastMessage = { text: string; id: number } | null; // id가 바뀌면 같은 문장도 다시 떠요

type Props = {
  message: ToastMessage;
  bottom?: number; // 화면 아래에서 얼마나 띄울지
  onHide: () => void;
};

export default function Toast({ message, bottom = 32, onHide }: Props) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!message) return;
    AccessibilityInfo.announceForAccessibility(message.text); // 화면 읽기 사용자에게도 알려줘요
    opacity.setValue(0);
    Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: true }).start();
    const timer = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(() =>
        onHide(),
      );
    }, 1600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message?.id]);

  if (!message) return null;

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, { bottom, opacity }]}>
      <Text style={styles.text}>{message.text}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  text: { fontSize: fontSize.small, fontWeight: "700", color: colors.onPrimary },
});
