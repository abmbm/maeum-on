// 모든 화면의 바깥 틀. 휴대폰 상단 상태바/하단 홈바에 내용이 가려지지 않게 해줘요.
import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";
import { colors } from "../constants/theme";

type Props = {
  children: ReactNode;
  edges?: Edge[]; // 탭 화면은 ["top"], 탭이 없는 화면은 ["top", "bottom"]
  style?: StyleProp<ViewStyle>;
};

export function Screen({ children, edges = ["top", "bottom"], style }: Props) {
  return (
    <SafeAreaView edges={edges} style={[{ flex: 1, backgroundColor: colors.bg }, style]}>
      {children}
    </SafeAreaView>
  );
}
