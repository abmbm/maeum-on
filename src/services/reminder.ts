// src/services/reminder.ts
// 기록 알림: 매일 정해진 시간에 "오늘의 마음을 남겨 볼까요?" 알림을 휴대폰이 직접 띄워요.
// - 서버 푸시가 아니라 휴대폰 안에서 예약하는 로컬 알림이라 Expo Go에서도 돼요.
// - 켜짐/시간은 이 휴대폰에만 저장해요 (AsyncStorage).

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const KEY = "maeum-on.reminder";
const CHANNEL_ID = "diary-reminder";

export type Reminder = { on: boolean; hour: number; minute: number };
export const DEFAULT_REMINDER: Reminder = { on: false, hour: 21, minute: 0 };

// 앱이 켜져 있을 때 알림이 와도 위쪽 배너로 보여주기 (앱 시작할 때 한 번 불러요)
export function configureNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function getReminder(): Promise<Reminder> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return DEFAULT_REMINDER;
  try {
    return { ...DEFAULT_REMINDER, ...(JSON.parse(raw) as Partial<Reminder>) };
  } catch {
    return DEFAULT_REMINDER;
  }
}

// 안드로이드 알림 채널 만들기. 성공하면 채널 id, 실패하면 undefined (→ 기본 채널로 보내요)
// Expo Go 버전에 따라 채널 만들기가 실패하는 경우가 있어서, 실패해도 알림은 되게 했어요
async function ensureChannel(): Promise<string | undefined> {
  if (Platform.OS !== "android") return undefined;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "기록 알림",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    return CHANNEL_ID;
  } catch (e) {
    console.warn("[알림 채널을 만들지 못해서 기본 채널을 써요]", e);
    return undefined;
  }
}

// 알림 권한 받기. 허용되면 true
async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

// 알림 켜기·끄기·시간 바꾸기. 권한을 거절하면 "denied"를 돌려줘요
export async function saveReminder(next: Reminder): Promise<"ok" | "denied"> {
  // 예약해 둔 기록 알림은 매번 지우고 새로 예약해요 (마음온은 이 알림 하나만 예약해요)
  await Notifications.cancelAllScheduledNotificationsAsync();

  if (next.on) {
    // 안드로이드 13부터는 알림 채널을 먼저 만들어야 권한 창이 떠요
    const channelId = await ensureChannel();
    if (!(await ensurePermission())) {
      await AsyncStorage.setItem(KEY, JSON.stringify({ ...next, on: false }));
      return "denied";
    }
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "마음온",
        body: "오늘의 마음은 어땠나요? 한 줄이라도 남겨 볼까요?",
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: next.hour,
        minute: next.minute,
        ...(channelId ? { channelId } : {}),
      },
    });
  }
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return "ok";
}

// 회원 탈퇴할 때: 예약한 알림과 저장한 설정 지우기
export async function clearReminder(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await AsyncStorage.removeItem(KEY);
}
