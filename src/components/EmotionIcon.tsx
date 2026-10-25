// 감정 아이콘
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { getEmotion, type EmotionId } from "../constants/emotions";

type Props = { id: EmotionId; size?: number; color: string };

export function EmotionIcon({ id, size = 24, color }: Props) {
  return <MaterialCommunityIcons name={getEmotion(id).icon} size={size} color={color} />;
}
