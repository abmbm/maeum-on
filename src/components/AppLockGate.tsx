// [공통] 앱 잠금 화면
// 앱 잠금이 켜져 있으면: 앱을 처음 열 때, 다른 앱에 갔다가 돌아올 때 화면을 가리고 본인 확인을 받아요.
// (최근 앱 목록의 미리보기에도 일기 내용이 보이지 않게, 나가는 순간 바로 가려요)
import { Ionicons } from "@expo/vector-icons";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { AppState, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fontSize, radius } from "../constants/theme";
import { authenticate, isAppLockOn, onAppLockChange } from "../services/appLock";

export default function AppLockGate({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  const [locked, setLocked] = useState(false);
  const [checking, setChecking] = useState(true); // 잠금 설정을 읽는 동안 화면을 잠깐 가려요
  const authenticating = useRef(false); // 지문 창이 떠 있는 동안 생기는 앱 상태 변화는 무시
  const lockedRef = useRef(false); // 앱 상태 변화 알림 안에서 지금 잠겼는지 보려고
  const setLock = useCallback((v: boolean) => {
    lockedRef.current = v;
    setLocked(v);
  }, []);

  const unlock = useCallback(async () => {
    if (authenticating.current) return;
    authenticating.current = true;
    try {
      if (await authenticate()) setLock(false);
    } catch (e) {
      console.warn("[앱 잠금 해제 실패]", e);
    } finally {
      // 지문·PIN 창이 닫히면서 앱 상태가 한 번 더 바뀌어서, 잠깐 뒤에 풀어 줘요
      setTimeout(() => {
        authenticating.current = false;
      }, 800);
    }
  }, [setLock]);

  // 앱을 열 때 잠금 설정 확인 → 켜져 있으면 잠그고 바로 지문 창 띄우기
  useEffect(() => {
    isAppLockOn()
      .then((on) => {
        setEnabled(on);
        if (on) {
          setLock(true);
          unlock();
        }
      })
      .catch((e) => console.warn("[앱 잠금 설정 읽기 실패]", e))
      .finally(() => setChecking(false));
    // 설정 화면에서 켜고 끄면 바로 반영 (켤 때는 방금 확인했으니 잠그지 않아요)
    return onAppLockChange(setEnabled);
  }, [setLock, unlock]);

  // 다른 앱에 갔다 오면 다시 잠가요
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (!enabled || authenticating.current) return;
      if (state === "background") setLock(true);
      if (state === "active" && lockedRef.current) unlock();
    });
    return () => sub.remove();
  }, [enabled, setLock, unlock]);

  return (
    <View style={{ flex: 1 }}>
      {children}
      {(checking || locked) && (
        <View style={styles.cover}>
          {/* 잠금 화면에도 마음온 로고를 보여줘요 (앱을 열 때 스플래시 대신 이 화면이 먼저 보이니까) */}
          <Image
            source={require("../../assets/images/maeumon-logo.png")}
            style={styles.logo}
            resizeMode="contain"
            accessibilityLabel="마음온 로고"
          />
          {locked && (
            <>
              <View style={styles.titleRow}>
                <Ionicons name="lock-closed" size={16} color={colors.textSub} />
                <Text style={styles.title}>마음온이 잠겨 있어요</Text>
              </View>
              <Text style={styles.sub}>지문이나 휴대폰 잠금으로 열 수 있어요.</Text>
              <Pressable style={styles.button} onPress={unlock}>
                <Text style={styles.buttonText}>잠금 해제</Text>
              </Pressable>
            </>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 10,
  },
  logo: { width: 150, height: 110, marginBottom: 12 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { fontSize: fontSize.h2, fontWeight: "800", color: colors.text },
  sub: { fontSize: fontSize.small, color: colors.textSub },
  button: {
    marginTop: 18,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  buttonText: { fontSize: fontSize.body, fontWeight: "700", color: colors.onPrimary },
});
