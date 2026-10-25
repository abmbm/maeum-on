// [15] 도움이 필요할 때
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Header, Screen } from "../components";
import { colors, fontSize, radius } from "../constants/theme";
import { useAppStore } from "../store/AppStore";

const LINES = [
  { name: "자살예방 상담전화", number: "109", desc: "24시간 운영", url: "tel:109", icon: "call" as const },
  { name: "정신건강 위기상담", number: "1577-0199", desc: "24시간 운영", url: "tel:15770199", icon: "call" as const },
  { name: "청소년 모바일 상담", number: "1388", desc: "전화, 문자, 카톡 상담 가능", url: "tel:1388", icon: "chatbubble-ellipses" as const },
];

export default function HelpScreen() {
  const { nickname } = useAppStore();

  return (
    <Screen>
      <Header title="도움이 필요할 때" align="left" />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.top}>
          <View style={styles.iconCircle}>
            <MaterialCommunityIcons name="heart-pulse" size={30} color={colors.textSub} />
          </View>
          <Text style={styles.title}>혼자 견디지 않아도 괜찮아요</Text>
          <Text style={styles.sub}>
            지금 너무 힘들다면 아래 번호로 연락해 보세요.{"\n"}전문 상담사가 {nickname}님의 이야기를 들어줄 거예요.
          </Text>
        </View>

        {LINES.map((line) => (
          <View key={line.number} style={styles.card}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.cardName}>{line.name}</Text>
              <Text style={styles.cardNumber}>{line.number}</Text>
              <Text style={styles.cardDesc}>{line.desc}</Text>
            </View>
            <Pressable
              style={styles.callBtn}
              onPress={() => Linking.openURL(line.url)}
              accessibilityLabel={`${line.name} ${line.number}에 연락하기`}
            >
              <Ionicons name={line.icon} size={20} color={colors.onPrimary} />
            </Pressable>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingBottom: 32 },
  top: { alignItems: "center", gap: 10, marginTop: 16, marginBottom: 28 },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  title: { fontSize: fontSize.title - 2, fontWeight: "800", color: colors.text },
  sub: { fontSize: fontSize.small, color: colors.textSub, textAlign: "center", lineHeight: 20 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    marginBottom: 12,
  },
  cardName: { fontSize: fontSize.small, fontWeight: "700", color: colors.text },
  cardNumber: { fontSize: fontSize.title + 2, fontWeight: "800", color: colors.text },
  cardDesc: { fontSize: fontSize.tiny + 1, color: colors.textMuted },
  callBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
});
