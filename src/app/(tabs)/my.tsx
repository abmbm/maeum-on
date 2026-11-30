// [14] 마이페이지
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Screen } from "../../components";
import ActionSheet from "../../components/ActionSheet";
import { colors, fontSize, radius } from "../../constants/theme";
import { useAppStore } from "../../store/AppStore";
import { logOut, toKoreanError } from "../../services/auth";

function MenuRow({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.menuRow} onPress={onPress}>
      <Text style={styles.menuLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
    </Pressable>
  );
}

// 안내 창 내용 (준비 중 / 로그아웃 확인 / 로그아웃 실패)
type Notice =
  | { type: "soon"; name: string }
  | { type: "logout" }
  | { type: "logoutFail"; message: string }
  | null;

export default function MyScreen() {
  const { nickname, diaries, streakDays } = useAppStore();
  const [notice, setNotice] = useState<Notice>(null);

  const soon = (name: string) => setNotice({ type: "soon", name });

  const handleLogout = async () => {
    setNotice(null);
    try {
      await logOut();
      router.replace("/login");
    } catch (e) {
      setNotice({ type: "logoutFail", message: toKoreanError(e) });
    }
  };

  return (
    <Screen edges={["top"]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>마이페이지</Text>

        {/* 프로필 */}
        <View style={styles.profile}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={28} color={colors.textSub} />
          </View>
          <View>
            <Text style={styles.name}>{nickname ? `${nickname}님` : "마음온 사용자"}</Text>
            <Text style={styles.count}>나를 위한 기록 {diaries.length}회째</Text>
          </View>
        </View>

        {/* 연속 기록 */}
        <View style={styles.streak}>
          <View style={styles.streakHead}>
            <Ionicons name="flame" size={16} color={colors.primary} />
            <Text style={styles.streakLabel}>
              {streakDays > 0 ? "꾸준히 기록 중이에요" : "오늘의 마음을 남겨 볼까요?"}
            </Text>
          </View>
          <Text style={styles.streakMain}>
            {streakDays > 0 ? `현재 ${streakDays}일 연속 기록` : "새로 시작해요"}
          </Text>
          <Text style={styles.streakSub}>
            {nickname ? `${nickname}님의` : "나의"} 마음을 매일 살피고 있어요. 쉬어가는 날이 있어도
            괜찮아요.
          </Text>
        </View>

        {/* 도움이 필요할 때 */}
        <Pressable style={styles.help} onPress={() => router.push("/help")}>
          <View style={styles.helpIcon}>
            <Ionicons name="hand-left-outline" size={18} color={colors.text} />
          </View>
          <Text style={styles.helpText}>지금 도움이 필요할 때</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
        </Pressable>

        <Text style={styles.group}>나의 활동</Text>
        <MenuRow label="즐겨찾기한 기관" onPress={() => router.push("/mypage/bookmarks")} />
        <MenuRow label="내가 쓴 후기" onPress={() => router.push("/mypage/reviews")} />

        <Text style={styles.group}>앱 설정</Text>
        <MenuRow label="기록 알림 설정" onPress={() => router.push("/mypage/notify")} />
        <MenuRow label="앱 잠금 설정" onPress={() => router.push("/mypage/lock")} />

        <Text style={styles.group}>계정</Text>
        <MenuRow label="개인정보 및 데이터 관리" onPress={() => router.push("/mypage/privacy")} />
        <Pressable style={styles.menuRow} onPress={() => setNotice({ type: "logout" })}>
          <Text style={[styles.menuLabel, { color: colors.textSub }]}>로그아웃</Text>
        </Pressable>
      </ScrollView>

      {/* 안내 창 (옆으로 밀거나 바깥을 누르면 닫혀요) */}
      <ActionSheet
        visible={notice?.type === "soon"}
        title={notice?.type === "soon" ? notice.name : ""}
        message="준비 중인 기능이에요."
        actions={[]}
        cancelLabel="확인"
        onClose={() => setNotice(null)}
      />
      <ActionSheet
        visible={notice?.type === "logout"}
        title="로그아웃할까요?"
        actions={[{ label: "로그아웃", destructive: true, onPress: handleLogout }]}
        onClose={() => setNotice(null)}
      />
      <ActionSheet
        visible={notice?.type === "logoutFail"}
        title="로그아웃하지 못했어요"
        message={notice?.type === "logoutFail" ? notice.message : ""}
        actions={[]}
        cancelLabel="확인"
        onClose={() => setNotice(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },
  title: { fontSize: fontSize.title, fontWeight: "800", color: colors.text, marginTop: 12 },
  profile: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 20 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  name: { fontSize: fontSize.h2, fontWeight: "800", color: colors.text },
  count: { fontSize: fontSize.small, color: colors.textSub, marginTop: 2 },
  streak: {
    marginTop: 20,
    padding: 20,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 2.5,
    borderColor: colors.primary,
    gap: 6,
  },
  streakHead: { flexDirection: "row", alignItems: "center", gap: 6 },
  streakLabel: { fontSize: fontSize.small, fontWeight: "700", color: colors.primaryDark },
  streakMain: { fontSize: fontSize.title + 2, fontWeight: "800", color: colors.text },
  streakSub: { fontSize: fontSize.tiny + 1, color: colors.textSub },
  help: {
    marginTop: 14,
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  helpIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  helpText: { flex: 1, fontSize: fontSize.body, fontWeight: "700", color: colors.text },
  group: { fontSize: fontSize.tiny + 1, color: colors.textMuted, marginTop: 28, marginBottom: 4 },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
  },
  menuLabel: { fontSize: fontSize.body, color: colors.text },
});
