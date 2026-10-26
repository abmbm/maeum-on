// [공통] 카카오맵 컴포넌트
// 카카오맵 JavaScript API를 react-native-webview 안에 띄워요.
// 키는 .env 의 EXPO_PUBLIC_KAKAO_JS_KEY 를 사용해요.
// 카카오 개발자 콘솔에 사이트 도메인 http://localhost 가 등록되어 있어야 지도가 떠요.
import { useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { WebView, WebViewMessageEvent } from "react-native-webview";

export type MapMarker = {
  id: string;
  name: string;
  lat: number; // 위도
  lng: number; // 경도
};

type Props = {
  center?: { lat: number; lng: number };
  level?: number; // 확대 정도 (숫자가 작을수록 가까이)
  markers?: MapMarker[];
  onMarkerPress?: (id: string) => void;
};

const KAKAO_JS_KEY = process.env.EXPO_PUBLIC_KAKAO_JS_KEY;

// 기본 중심: 배화여자대학교 근처 (시연 지역 정해지면 바꾸기)
const DEFAULT_CENTER = { lat: 37.5786, lng: 126.9686 };

function buildHtml(center: { lat: number; lng: number }, level: number, markers: MapMarker[]) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
  <style>html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; }</style>
</head>
<body>
  <div id="map"></div>
  <script>
    function send(msg) {
      if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(msg));
    }
    window.onerror = function (m) { send({ type: "error", message: String(m) }); };
    function sdkFailed() {
      send({ type: "error", message: "카카오맵을 불러오지 못했어요. 키와 도메인(http://localhost) 등록을 확인하세요." });
    }
  </script>
  <script
    src="https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_JS_KEY}&autoload=false"
    onerror="sdkFailed()"
  ></script>
  <script>
    if (typeof kakao === "undefined") {
      sdkFailed();
    } else {
      kakao.maps.load(function () {
        var c = ${JSON.stringify(center)};
        var list = ${JSON.stringify(markers)};
        var map = new kakao.maps.Map(document.getElementById("map"), {
          center: new kakao.maps.LatLng(c.lat, c.lng),
          level: ${level},
        });
        list.forEach(function (m) {
          var marker = new kakao.maps.Marker({
            position: new kakao.maps.LatLng(m.lat, m.lng),
            title: m.name,
          });
          marker.setMap(map);
          kakao.maps.event.addListener(marker, "click", function () {
            send({ type: "markerPress", id: m.id });
          });
        });
        send({ type: "ready" });
      });
    }
  </script>
</body>
</html>`;
}

export default function KakaoMap({
  center = DEFAULT_CENTER,
  level = 4,
  markers,
  onMarkerPress,
}: Props) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorText, setErrorText] = useState("");

  // 마커를 안 넘기면 테스트용으로 중심에 마커 하나를 찍어요
  const markerList = markers ?? [{ id: "test", name: "테스트 위치", ...center }];

  const html = useMemo(
    () => buildHtml(center, level, markerList),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [center.lat, center.lng, level, JSON.stringify(markerList)],
  );

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === "ready") setStatus("ready");
      if (msg.type === "error") {
        setStatus("error");
        setErrorText(msg.message);
      }
      if (msg.type === "markerPress" && onMarkerPress) onMarkerPress(msg.id);
    } catch {
      // 알 수 없는 메시지는 무시
    }
  };

  if (!KAKAO_JS_KEY) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>
          카카오맵 키가 없어요. .env 에 EXPO_PUBLIC_KAKAO_JS_KEY 를 넣고 npx expo start -c 로 다시
          실행하세요.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <WebView
        source={{ html, baseUrl: "http://localhost" }}
        originWhitelist={["*"]}
        javaScriptEnabled
        domStorageEnabled
        onMessage={handleMessage}
        style={styles.webview}
      />
      {status === "loading" && (
        <View style={styles.overlay}>
          <ActivityIndicator />
        </View>
      )}
      {status === "error" && (
        <View style={styles.overlay}>
          <Text style={styles.message}>{errorText}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  webview: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#ffffff",
  },
  message: { fontSize: 14, lineHeight: 20, color: "#555555", textAlign: "center" },
});
