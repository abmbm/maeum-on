// [공통] 화면 가운데에 뜨는 선택 창 (기록 관리, 삭제 확인 등)
// 기본 Alert 대신 써요. 옆으로 밀기(뒤로가기 제스처)나 바깥을 누르면 닫혀요.
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fontSize, radius } from "../constants/theme";

export type SheetAction = {
  label: string;
  onPress: () => void;
  destructive?: boolean; // 삭제처럼 조심해야 하는 버튼 (왼쪽, 취소 옆에 놓여요)
};

type Props = {
  visible: boolean;
  title?: string;
  message?: string;
  actions: SheetAction[]; // 비워 두면 "확인" 버튼 하나짜리 안내 창 (cancelLabel="확인")
  cancelLabel?: string;
  onClose: () => void; // 취소, 바깥 누르기, 뒤로가기 제스처 모두 여기로 와요
};

export default function ActionSheet({
  visible,
  title,
  message,
  actions,
  cancelLabel = "취소",
  onClose,
}: Props) {
  // 대표 버튼: 조심 버튼(삭제)이 아닌 것 중 마지막. 없으면 그냥 마지막 버튼
  const mainAction =
    [...actions].reverse().find((a) => !a.destructive) ?? actions[actions.length - 1];
  const leftActions = actions.filter((a) => a !== mainAction);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose} // 안드로이드 뒤로가기(옆으로 밀기)
    >
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="닫기">
        {/* 창 안쪽을 눌렀을 때는 닫히지 않게 막아요 */}
        <Pressable style={styles.box} onPress={() => {}}>
          {title ? <Text style={styles.title}>{title}</Text> : null}
          {message ? <Text style={styles.message}>{message}</Text> : null}
          <View style={styles.buttons}>
            {actions.length === 0 ? (
              // 버튼이 하나뿐인 안내 창: 오른쪽에 "확인"만
              <>
                <View />
                <Pressable
                  onPress={onClose}
                  style={({ pressed }) => [styles.button, pressed && styles.pressed]}
                  accessibilityRole="button"
                >
                  <Text style={styles.actionText}>{cancelLabel}</Text>
                </Pressable>
              </>
            ) : (
              <>
                {/* 왼쪽: 취소 + 나머지 버튼 / 오른쪽: 대표 버튼 하나 */}
                <View style={styles.leftGroup}>
                  <Pressable
                    onPress={onClose}
                    style={({ pressed }) => [styles.button, pressed && styles.pressed]}
                    accessibilityRole="button"
                  >
                    <Text style={styles.cancelText}>{cancelLabel}</Text>
                  </Pressable>
                  {leftActions.map((a) => (
                    <ActionButton key={a.label} action={a} />
                  ))}
                </View>
                {mainAction ? <ActionButton action={mainAction} /> : null}
              </>
            )}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function ActionButton({ action }: { action: SheetAction }) {
  return (
    <Pressable
      onPress={action.onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      accessibilityRole="button"
    >
      <Text style={styles.actionText}>{action.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  box: {
    width: "100%",
    maxWidth: 340,
    padding: 22,
    borderRadius: radius.xl,
    backgroundColor: colors.bg,
    gap: 8,
  },
  title: { fontSize: fontSize.body + 2, fontWeight: "800", color: colors.text },
  message: { fontSize: fontSize.small, lineHeight: 24, color: colors.textSub },
  buttons: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 18,
    marginHorizontal: -12, // 글자 버튼의 눌리는 여백만큼 바깥으로 맞춰요
  },
  leftGroup: { flexDirection: "row", alignItems: "center" },
  button: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: radius.md },
  cancelText: { fontSize: fontSize.body, color: colors.textSub, fontWeight: "600" },
  actionText: { fontSize: fontSize.body, color: colors.text, fontWeight: "700" },
  pressed: { opacity: 0.6 },
});
