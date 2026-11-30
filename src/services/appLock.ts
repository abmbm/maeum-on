// src/services/appLock.ts
// 앱 잠금: 켜 두면 앱을 열 때·다른 앱에 갔다 돌아올 때 지문(또는 휴대폰 PIN)으로 잠금을 풀어요.
// - 켜짐/꺼짐은 이 휴대폰에만 저장해요 (AsyncStorage). 지문·PIN 자체는 앱이 보지 않고 휴대폰이 확인해요.

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as LocalAuthentication from "expo-local-authentication";

const KEY = "maeum-on.appLock";

// 설정 화면에서 켜고 끄면 잠금 화면(AppLockGate)도 바로 알 수 있게 알려줘요
const listeners = new Set<(on: boolean) => void>();
export function onAppLockChange(fn: (on: boolean) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export async function isAppLockOn(): Promise<boolean> {
  return (await AsyncStorage.getItem(KEY)) === "1";
}

export async function setAppLockOn(on: boolean): Promise<void> {
  if (on) await AsyncStorage.setItem(KEY, "1");
  else await AsyncStorage.removeItem(KEY);
  listeners.forEach((fn) => fn(on));
}

// 휴대폰에 화면 잠금(지문·얼굴·PIN·패턴)이 설정돼 있는지
export async function canUseAppLock(): Promise<boolean> {
  const level = await LocalAuthentication.getEnrolledLevelAsync();
  return level !== LocalAuthentication.SecurityLevel.NONE;
}

// 지문(안 되면 휴대폰 PIN)으로 본인 확인. 성공하면 true
export async function authenticate(message = "마음온 잠금 해제"): Promise<boolean> {
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: message,
    cancelLabel: "취소",
    disableDeviceFallback: false, // 지문이 안 되면 휴대폰 PIN·패턴으로도 풀 수 있게
  });
  return result.success;
}
