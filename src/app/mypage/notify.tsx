// [14-4] 기록 알림 설정 (마이페이지 → 앱 설정)
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { Header, Screen } from "../../components";
import ActionSheet from "../../components/ActionSheet";
import { colors, fontSize, radius } from "../../constants/theme";
import { DEFAULT_REMINDER, getReminder, saveReminder, type Reminder } from "../../services/reminder";

// 21:00 → "오후 9:00"
function timeText(hour: number, minute: number) {
  const ampm = hour < 12 ? "오전" : "오후";
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${ampm} ${h}:${String(minute).padStart(2, "0")}`;
}

export default function NotifyScreen() {
  const [reminder, setReminder] = useState<Reminder>(DEFAULT_REMINDER);
  const [busy, setBusy] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    getReminder()
      .then(setReminder)
      .finally(() => setBusy(false));
  }, []);

  const apply = async (next: Reminder) => {
    setBusy(true);
    try {
      const result = await saveReminder(next);
      if (result === "denied") {
        setReminder({ ...next, on: false });
        setNotice("알림 권한이 꺼져 있어요. 휴대폰 설정 → 애플리케이션 → Expo Go → 알림에서 허용해 주세요.");
      } else {
        setReminder(next);
      }
    } catch (e) {
      console.warn("[기록 알림 설정 실패]", e);
      setNotice("알림을 설정하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  const handlePick = (event: DateTimePickerEvent, picked?: Date) => {
    if (Platform.OS === "android") setPickerOpen(false);
    if (event.type === "set" && picked) {
      apply({ ...reminder, hour: picked.getHours(), minute: picked.getMinutes() });
    }
  };

  const pickerValue = new Date();
  pickerValue.setHours(reminder.hour, reminder.minute, 0, 0);

  return (
    <Screen>
      <Header title="기록 알림 설정" />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.box}>
          <View style={styles.row}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.label}>매일 기록 알림</Text>
              <Text style={styles.sub}>정한 시간에 오늘의 마음을 남기도록 알려드려요.</Text>
            </View>
            <Switch
              value={reminder.on}
              onValueChange={(on) => apply({ ...reminder, on })}
              disabled={busy}
              trackColor={{ true: colors.primary, false: colors.border }}
              thumbColor={colors.bg}
            />
          </View>

          {reminder.on && (
            <Pressable
              style={styles.timeRow}
              onPress={() => setPickerOpen(true)}
              disabled={busy}
              accessibilityLabel="알림 시간 바꾸기"
            >
              <Text style={styles.label}>알림 시간</Text>
              <View style={styles.timeValue}>
                <Text style={styles.timeText}>{timeText(reminder.hour, reminder.minute)}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </View>
            </Pressable>
          )}
        </View>

        <View style={styles.info}>
          <Ionicons name="notifications-outline" size={18} color={colors.textSub} />
          <Text style={styles.infoText}>
            알림은 휴대폰이 직접 띄워요. 기록 내용은 알림에 나오지 않아요.
          </Text>
        </View>
      </ScrollView>

      {pickerOpen && (
        <DateTimePicker value={pickerValue} mode="time" is24Hour={false} onChange={handlePick} />
      )}

      <ActionSheet
        visible={notice !== null}
        title="기록 알림"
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
  box: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 18 },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  timeValue: { flexDirection: "row", alignItems: "center", gap: 4 },
  timeText: { fontSize: fontSize.body, fontWeight: "700", color: colors.primaryDark },
  label: { fontSize: fontSize.body, fontWeight: "700", color: colors.text },
  sub: { fontSize: fontSize.small, color: colors.textSub },
  info: { flexDirection: "row", gap: 8, paddingHorizontal: 4 },
  infoText: { flex: 1, fontSize: fontSize.small, lineHeight: 20, color: colors.textSub },
});
