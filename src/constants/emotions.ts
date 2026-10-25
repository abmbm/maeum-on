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
export const EMOTIONS: Emotion[] = [
  { id: "joy", label: "기쁨", color: "#F2C14E", icon: "emoticon-excited-outline" },
  { id: "calm", label: "평온", color: "#8DBF9F", icon: "emoticon-happy-outline" },
  { id: "neutral", label: "보통", color: "#C8C3BA", icon: "emoticon-neutral-outline" },
  { id: "tired", label: "지침", color: "#A9A2CC", icon: "emoticon-sick-outline" },
  { id: "anxious", label: "불안", color: "#E9A377", icon: "emoticon-confused-outline" },
  { id: "sad", label: "슬픔", color: "#7FA4CB", icon: "emoticon-cry-outline" },
  { id: "angry", label: "화남", color: "#D9776F", icon: "emoticon-angry-outline" },
];

export function getEmotion(id: EmotionId): Emotion {
  return EMOTIONS.find((e) => e.id === id) ?? EMOTIONS[2];
}

// 일상 활동 태그
export const DAILY_TAGS = ["수면", "운동", "약 복용", "사람", "일·학업", "날씨"];
