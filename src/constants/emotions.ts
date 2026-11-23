import type { ComponentProps } from "react";
import type { MaterialCommunityIcons } from "@expo/vector-icons";

export type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

export type EmotionId = "joy" | "calm" | "neutral" | "tired" | "anxious" | "sad" | "angry";

export type Emotion = {
  id: EmotionId;
  label: string;
  color: string; // 캘린더, 그래프에 쓰이는 감정 색상
  icon: IconName;
};

// 감정 7가지 (모든 화면 공통)
// 2026-11-23: 회색기를 빼서 맑게, 평온은 메인 초록과 겹치지 않게 물빛으로
export const EMOTIONS: Emotion[] = [
  { id: "joy", label: "기쁨", color: "#FFE27A", icon: "emoticon-excited-outline" },
  { id: "calm", label: "평온", color: "#9EE7E2", icon: "emoticon-happy-outline" },
  { id: "neutral", label: "보통", color: "#C4C9C1", icon: "emoticon-neutral-outline" }, // 11/23 더 진하게 (선택했을 때 잘 보이게)
  { id: "tired", label: "지침", color: "#CDBFF2", icon: "emoticon-sick-outline" },
  { id: "anxious", label: "불안", color: "#FFC29A", icon: "emoticon-confused-outline" },
  { id: "sad", label: "슬픔", color: "#A7CCF6", icon: "emoticon-cry-outline" },
  { id: "angry", label: "화남", color: "#FF9F97", icon: "emoticon-angry-outline" },
];

export function getEmotion(id: EmotionId): Emotion {
  return EMOTIONS.find((e) => e.id === id) ?? EMOTIONS[2];
}

// 일상 활동 태그
export const DAILY_TAGS = ["수면", "운동", "약 복용", "사람", "일·학업", "날씨"];

// 활동 태그 아이콘 (MaterialCommunityIcons 이름)
export const DAILY_TAG_ICONS: Record<string, IconName> = {
  수면: "bed-empty",
  운동: "run",
  "약 복용": "pill",
  사람: "account-group-outline",
  "일·학업": "book-open-variant",
  날씨: "weather-partly-cloudy",
};
