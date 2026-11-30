// [14-3] 앱 잠금 설정 (마이페이지 → 앱 설정)
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { Header, Screen } from "../../components";
import ActionSheet from "../../components/ActionSheet";
import { colors, fontSize, radius } from "../../constants/theme";
import { authenticate, canUseAppLock, isAppLockOn, setAppLockOn } from "../../services/appLock";

export default function AppLockScreen() {
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    isAppLockOn()
      .then(setOn)
      .finally(() => setBusy(false));
  }, []);

  // 켜거나 끌 때 모두 본인 확인을 한 번 받아요 (다른 사람이 몰래 끄지 못하게)
  const toggle = async (next: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      if (next && !(await canUseAppLock())) {
        setNotice("휴대폰 설정에서 화면 잠금(지문·PIN·패턴)을 먼저 설정해 주세요.");
        return;
      }
      const ok = await authenticate(next ? "앱 잠금을 켜려면 본인 확인이 필요해요" : "앱 잠금을 끄려면 본인 확인이 필요해요");
      if (!ok) return;
      await setAppLockOn(next);
      setOn(next);
    } catch (e) {
      console.warn("[앱 잠금 설정 실패]", e);
      setNotice("설정을 바꾸지 못했어요. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Header title="앱 잠금 설정" />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.row}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.label}>앱 잠금 사용</Text>
            <Text style={styles.sub}>앱을 열 때 지문이나 휴대폰 잠금으로 확인해요.</Text>
          </View>
          <Switch
            value={on}
            onValueChange={toggle}
            disabled={busy}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor={colors.bg}
          />
        </View>

        <View style={styles.info}>
          <Ionicons name="shield-checkmark-outline" size={18} color={colors.textSub} />
          <Text style={styles.infoText}>
            지문·PIN은 마음온이 저장하거나 볼 수 없고, 휴대폰이 직접 확인해요. 다른 앱에 갔다가
            돌아올 때도 다시 잠겨요.
          </Text>
        </View>
      </ScrollView>

      <ActionSheet
        visible={notice !== null}
        title="앱 잠금"
        message={notice ?? ""}
        actions={[]}
        cancelLabel="확인"
        onClose={() => setNotice(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 16 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 18,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  label: { fontSize: fontSize.body, fontWeight: "700", color: colors.text },
  sub: { fontSize: fontSize.small, color: colors.textSub },
  info: { flexDirection: "row", gap: 8, paddingHorizontal: 4 },
  infoText: { flex: 1, fontSize: fontSize.small, lineHeight: 20, color: colors.textSub },
});
