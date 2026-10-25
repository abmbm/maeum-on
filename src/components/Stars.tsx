// 감정 강도 별 (onChange가 있으면 눌러서 고를 수 있어요)
import { Ionicons } from "@expo/vector-icons";
import { Pressable, View } from "react-native";
import { colors } from "../constants/theme";

type Props = { value: number; onChange?: (v: number) => void; size?: number };

export function Stars({ value, onChange, size = 18 }: Props) {
  return (
    <View style={{ flexDirection: "row", gap: onChange ? 10 : 2 }}>
      {[1, 2, 3, 4, 5].map((n) => {
        const icon = (
          <Ionicons
            name={n <= value ? "star" : "star-outline"}
            size={size}
            color={n <= value ? colors.primary : colors.textMuted}
          />
        );
        return onChange ? (
          <Pressable key={n} onPress={() => onChange(n)} hitSlop={6} accessibilityLabel={`강도 ${n}`}>
            {icon}
          </Pressable>
        ) : (
          <View key={n}>{icon}</View>
        );
      })}
    </View>
  );
}
