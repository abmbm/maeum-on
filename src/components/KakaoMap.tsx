// [공통] 카카오맵 컴포넌트
// 카카오맵 JavaScript API를 react-native-webview 안에 띄워요.
// 키는 .env 의 EXPO_PUBLIC_KAKAO_JS_KEY 를 사용해요.
// 카카오 개발자 콘솔: 카카오맵 사용 설정 ON + 도메인 http://localhost 등록 필요
import { type ComponentRef, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { WebView, WebViewMessageEvent } from "react-native-webview";

export type LatLng = { lat: number; lng: number };

export type MapMarker = LatLng & {
  id: string;
  name: string;
};

// 지도를 특정 위치로 옮기고 싶을 때 사용. id를 바꿔야 같은 위치라도 다시 이동해요.
export type FocusRequest = LatLng & { id: number };

type Props = {
  center?: LatLng;
  level?: number; // 확대 정도 (숫자가 작을수록 가까이)
  markers?: MapMarker[];
  myLocation?: LatLng | null; // 내 현재 위치 (점으로 표시)
  fitToMarkers?: boolean; // true면 마커가 바뀔 때 모든 마커가 화면에 들어오게 지도를 맞춰요
  focus?: FocusRequest | null; // 이 위치로 지도 이동
  onMarkerPress?: (id: string) => void;
};

const KAKAO_JS_KEY = process.env.EXPO_PUBLIC_KAKAO_JS_KEY;

// 기본 중심: 배화여자대학교 근처 (시연 지역 정해지면 바꾸기)
const DEFAULT_CENTER: LatLng = { lat: 37.5786, lng: 126.9686 };

function buildHtml(center: LatLng, level: number, markers: MapMarker[], fit: boolean) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; }
    .me {
      width: 14px; height: 14px; border-radius: 50%;
      background: #222222; border: 3px solid #ffffff;
      box-shadow: 0 0 0 6px rgba(34, 34, 34, 0.18);
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = null;
    var meOverlay = null;
    function send(msg) {
      if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(msg));
    }
    window.onerror = function (m) { send({ type: "error", message: String(m) }); };
    function sdkFailed() {
      send({ type: "error", message: "카카오맵을 불러오지 못했어요. 키와 도메인(http://localhost) 등록을 확인하세요." });
    }
    // 앱에서 불러 쓰는 함수: 내 위치 점 표시
    window.setMyLocation = function (lat, lng) {
      if (!map) return;
      var pos = new kakao.maps.LatLng(lat, lng);
      if (!meOverlay) {
        meOverlay = new kakao.maps.CustomOverlay({ position: pos, content: '<div class="me"></div>', zIndex: 3 });
        meOverlay.setMap(map);
      } else {
        meOverlay.setPosition(pos);
      }
    };
    // 앱에서 불러 쓰는 함수: 지도 이동
    window.moveTo = function (lat, lng) {
      if (map) map.panTo(new kakao.maps.LatLng(lat, lng));
    };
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
        map = new kakao.maps.Map(document.getElementById("map"), {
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
        // 모든 마커가 보이게 지도 맞추기 (위 검색창·아래 카드에 가리지 않게 여백을 줘요)
        if (${fit} && list.length > 1) {
          var bounds = new kakao.maps.LatLngBounds();
          list.forEach(function (m) { bounds.extend(new kakao.maps.LatLng(m.lat, m.lng)); });
          map.setBounds(bounds, 170, 40, 250, 40);
        } else if (${fit} && list.length === 1) {
          map.setCenter(new kakao.maps.LatLng(list[0].lat, list[0].lng));
        }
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
  myLocation,
  fitToMarkers = false,
  focus,
  onMarkerPress,
}: Props) {
  const webviewRef = useRef<ComponentRef<typeof WebView>>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorText, setErrorText] = useState("");

  // 마커를 안 넘기면 테스트용으로 중심에 마커 하나를 찍어요
  const markerList = markers ?? [{ id: "test", name: "테스트 위치", ...center }];

  const html = useMemo(
    () => buildHtml(center, level, markerList, fitToMarkers),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [center.lat, center.lng, level, JSON.stringify(markerList), fitToMarkers],
  );

  // 마커가 바뀌면 지도를 새로 그리니까, 다시 준비될 때까지 기다려요
  useEffect(() => {
    setStatus("loading");
  }, [html]);

  // 지도가 준비되면 내 위치 점을 다시 그려요
  useEffect(() => {
    if (status !== "ready" || !myLocation) return;
    webviewRef.current?.injectJavaScript(
      `window.setMyLocation(${myLocation.lat}, ${myLocation.lng}); true;`,
    );
  }, [status, myLocation]);

  // 이동 요청이 오면 지도를 그 위치로 옮겨요
  // (이미 처리한 요청은 기억해서, 필터로 지도를 새로 그릴 때 엉뚱하게 다시 이동하지 않게)
  const lastFocusId = useRef<number | null>(null);
  useEffect(() => {
    if (status !== "ready" || !focus || focus.id === lastFocusId.current) return;
    webviewRef.current?.injectJavaScript(`window.moveTo(${focus.lat}, ${focus.lng}); true;`);
    lastFocusId.current = focus.id;
  }, [status, focus]);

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
        ref={webviewRef}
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
