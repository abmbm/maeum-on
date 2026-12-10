// [14] 마이페이지
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { AppButton, Screen, TextField } from "../../components";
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
  const {
    nickname,
    diaries,
    streakDays,
    updateNickname,
    avatar,
    setAvatar,
    profilePhotoUri,
    pickProfilePhoto,
  } = useAppStore();
  // 기본 프로필일 때 보여줄 닉네임 첫 글자 (이모지·한글도 한 글자로)
  const initial = Array.from(nickname.trim())[0] ?? "";
  const [notice, setNotice] = useState<Notice>(null);
  const [avatarOpen, setAvatarOpen] = useState(false); // 12/10: 프로필 이미지 고르기 창

  // 닉네임 수정 창
  const [editOpen, setEditOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [editError, setEditError] = useState("");
  const [saving, setSaving] = useState(false);

  const openEdit = () => {
    setDraft(nickname);
    setEditError("");
    setEditOpen(true);
  };
  const closeEdit = () => {
    if (!saving) setEditOpen(false);
  };
  const saveNickname = async () => {
    const name = draft.trim();
    if (!name) {
      setEditError("닉네임을 입력해 주세요.");
      return;
    }
    if (name === nickname) {
      setEditOpen(false);
      return;
    }
    setSaving(true);
    setEditError("");
    try {
      await updateNickname(name);
      setEditOpen(false);
    } catch (e) {
      setEditError(e instanceof Error ? e.message : "저장하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  };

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
        {/* 프로필 */}
        <View style={styles.profile}>
          {/* 12/10: 프로필 동그라미를 누르면 이미지 고르기 (기본 / 온이) */}
          <Pressable
            onPress={() => setAvatarOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="프로필 이미지 바꾸기"
          >
            <View style={styles.avatar}>
              {avatar === "photo" && profilePhotoUri ? (
                <Image
                  source={{ uri: profilePhotoUri }}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />
              ) : avatar === "oni" ? (
                <Image
                  source={require("../../../assets/images/oni-profile.png")}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />
              ) : initial ? (
                // 기본 프로필: 닉네임 첫 글자
                <Text style={styles.avatarInitial}>{initial}</Text>
              ) : (
                <Ionicons name="person" size={28} color={colors.textSub} />
              )}
            </View>
            {/* 오른쪽 아래 작은 카메라: 바꿀 수 있다는 표시 */}
            <View style={styles.avatarBadge}>
              <Ionicons name="camera" size={11} color={colors.textSub} />
            </View>
          </Pressable>
          <View style={{ flex: 1 }}>
            {/* 이름 옆 연필을 누르면 닉네임을 바꿀 수 있어요 */}
            <Pressable
              style={styles.nameRow}
              onPress={openEdit}
              hitSlop={8}
              accessibilityLabel="닉네임 수정"
            >
              <Text style={styles.name}>{nickname ? `${nickname}님` : "마음온 사용자"}</Text>
              <Ionicons name="pencil" size={15} color={colors.textMuted} />
            </Pressable>
            <Text style={styles.count}>나를 위한 기록 {diaries.length}회째</Text>
          </View>
        </View>

        {/* 연속 기록 */}
        <View style={styles.streak}>
          <View style={styles.streakHead}>
            <Ionicons name="flame" size={16} color={colors.textSub} />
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

      {/* 12/10: 프로필 이미지 고르기 */}
      <ActionSheet
        visible={avatarOpen}
        title="프로필 이미지"
        message="갤러리 사진은 이 휴대폰에만 저장되고 다른 사람에게 보이지 않아요."
        actions={[
          {
            label: "갤러리에서 사진 고르기",
            onPress: () => {
              setAvatarOpen(false);
              pickProfilePhoto().catch((e) => console.warn("[프로필 사진 고르기 실패]", e));
            },
          },
          {
            label: "마음온 캐릭터",
            onPress: () => {
              setAvatar("oni");
              setAvatarOpen(false);
            },
          },
          {
            label: "기본 프로필",
            onPress: () => {
              setAvatar("default");
              setAvatarOpen(false);
            },
          },
        ]}
        onClose={() => setAvatarOpen(false)}
      />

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

      {/* 닉네임 수정 창 */}
      <Modal visible={editOpen} transparent animationType="fade" onRequestClose={closeEdit}>
        <KeyboardAvoidingView
          style={styles.backdrop}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={closeEdit} />
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>닉네임 수정</Text>
            <TextField
              placeholder="앱에서 불릴 이름"
              value={draft}
              onChangeText={setDraft}
              maxLength={10}
              autoFocus
              editable={!saving}
              onSubmitEditing={saveNickname}
              returnKeyType="done"
            />
            <Text style={styles.dialogHint}>
              {editError ? (
                <Text style={styles.dialogError}>{editError}</Text>
              ) : (
                "10자까지 쓸 수 있어요."
              )}
            </Text>
            {saving ? (
              <ActivityIndicator color={colors.textSub} style={{ paddingVertical: 12 }} />
            ) : (
              <View style={styles.dialogButtons}>
                <AppButton
                  label="취소"
                  variant="secondary"
                  onPress={closeEdit}
                  style={{ flex: 1 }}
                />
                <AppButton label="저장" onPress={saveNickname} style={{ flex: 1 }} />
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingTop: 8, paddingBottom: 40 }, // 제목을 지워서 위 여백을 줄였어요
  title: { fontSize: fontSize.title, fontWeight: "800", color: colors.text, marginTop: 12 },
  profile: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden", // 이미지를 동그랗게 자르기
  },
  avatarImage: { width: 56, height: 56 },
  avatarInitial: { fontSize: 22, fontWeight: "800", color: colors.textSub },
  avatarBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  name: { fontSize: fontSize.h2, fontWeight: "800", color: colors.text },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start" },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    padding: 24,
  },
  dialog: { backgroundColor: colors.bg, borderRadius: radius.xl, padding: 22, gap: 12 },
  dialogTitle: { fontSize: fontSize.h2, fontWeight: "800", color: colors.text },
  dialogHint: { fontSize: fontSize.small, color: colors.textMuted },
  dialogError: { color: colors.danger, fontWeight: "600" },
  dialogButtons: { flexDirection: "row", gap: 10, marginTop: 4 },
  count: { fontSize: fontSize.small, color: colors.textSub, marginTop: 2 },
  streak: {
    marginTop: 20,
    padding: 20,
    borderRadius: radius.lg,
    // '도움이 필요할 때' 카드처럼 초록 없이 흰 바탕 + 연한 테두리
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  streakHead: { flexDirection: "row", alignItems: "center", gap: 6 },
  streakLabel: { fontSize: fontSize.small, fontWeight: "700", color: colors.textSub },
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
