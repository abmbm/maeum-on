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
  selectedId?: string | null; // 12/10: 고른 기관 마커만 크고 노랗게 표시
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
      background: #575254; border: 3px solid #ffffff;
      box-shadow: 0 0 0 6px rgba(252, 211, 129, 0.55);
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
    // 12/10: 마커 모양 (온이 팔레트) - 보통은 작은 진회색 핀, 고른 기관은 크고 노란 핀
    // dot: 핀 가운데 동그라미 색 (없으면 흰색)
    // sw: 테두리 두께 (없으면 1.6)
    function pinImage(fill, stroke, w, h, dot, sw) {
      var svg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 24 32">' +
        '<path d="M12 1C6 1 1 5.8 1 11.8 1 19.8 12 31 12 31s11-11.2 11-19.2C23 5.8 18 1 12 1z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (sw || 1.6) + '"/>' +
        '<circle cx="12" cy="11.8" r="4.2" fill="' + (dot || "#ffffff") + '"/></svg>';
      return new kakao.maps.MarkerImage(
        "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg),
        new kakao.maps.Size(w, h),
        { offset: new kakao.maps.Point(w / 2, h) } // 핀 끝이 기관 위치에 오게
      );
    }
    var PIN_NORMAL, PIN_SELECTED;
    var markerById = {};
    var selectedId = null;
    // 앱에서 불러 쓰는 함수: 고른 기관 마커만 크게·노랗게 + 맨 위로
    window.setSelected = function (id) {
      if (selectedId && markerById[selectedId]) {
        markerById[selectedId].setImage(PIN_NORMAL);
        markerById[selectedId].setZIndex(1);
      }
      selectedId = id;
      if (id && markerById[id]) {
        markerById[id].setImage(PIN_SELECTED);
        markerById[id].setZIndex(10);
      }
    };
    // 12/10: 지도가 많이 축소돼 있으면(여러 구가 다 보이는 상태) 동네가 보이게 확대한 뒤 이동
    var moved = false; // 한 번이라도 이동했으면, 뒤늦은 "전체 맞추기"가 덮어쓰지 않게
    window.moveTo = function (lat, lng) {
      if (!map) return;
      moved = true;
      if (map.getLevel() > 5) map.setLevel(4);
      map.panTo(new kakao.maps.LatLng(lat, lng));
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
        // 12/10: 크기 줄임 (보통 26×35 → 20×27, 고른 기관 40×53 → 28×37)
        // 12/10 오후: 기본 핀도 온이 연필 노랑으로. 고른 기관은 더 크고 가운데 점이 테라코타라 구분돼요
        // 얇은 테두리: 회색 대신 노랑을 진하게 한 꿀색 (탁하지 않고 핀이 또렷해 보여요)
        PIN_NORMAL = pinImage("#FCD381", "#D99A2B", 26, 35, null, 0.8);
        PIN_SELECTED = pinImage("#FCD381", "#D99A2B", 34, 44, "#C8654D", 0.8);
        var c = ${JSON.stringify(center)};
        // 12/10: 좌표가 한국 밖(0·비어 있음·위도/경도 뒤바뀜)인 기관은 빼요
        //   → 이런 점이 하나라도 있으면 "모든 마커 보이게"가 일본·바다까지 넓어져서 엉뚱한 데서 시작했어요
        var list = ${JSON.stringify(markers)}.filter(function (m) {
          return m.lat > 33 && m.lat < 39 && m.lng > 124 && m.lng < 132;
        });
        map = new kakao.maps.Map(document.getElementById("map"), {
          center: new kakao.maps.LatLng(c.lat, c.lng),
          level: ${level},
        });
        list.forEach(function (m) {
          var marker = new kakao.maps.Marker({
            position: new kakao.maps.LatLng(m.lat, m.lng),
            title: m.name,
            image: PIN_NORMAL,
          });
          marker.setMap(map);
          markerById[m.id] = marker;
          kakao.maps.event.addListener(marker, "click", function () {
            send({ type: "markerPress", id: m.id });
          });
        });
        // 모든 마커가 보이게 지도 맞추기 (위 검색창·아래 카드에 가리지 않게 여백을 줘요)
        function fitAll() {
          map.relayout(); // 화면 크기를 다시 재고 (처음엔 크기가 0이라 엉뚱하게 맞춰질 수 있어요)
          if (${fit} && list.length > 1) {
            var bounds = new kakao.maps.LatLngBounds();
            list.forEach(function (m) { bounds.extend(new kakao.maps.LatLng(m.lat, m.lng)); });
            map.setBounds(bounds, 170, 40, 250, 40);
          } else if (${fit} && list.length === 1) {
            map.setCenter(new kakao.maps.LatLng(list[0].lat, list[0].lng));
          } else {
            map.setCenter(new kakao.maps.LatLng(c.lat, c.lng)); // 기관이 없으면 기본 중심(송파)
          }
        }
        fitAll();
        // 화면이 다 그려진 뒤 한 번 더 맞춰요 (12/10). 그사이 기관으로 이동했으면 건너뛰어요
        setTimeout(function () { if (!moved) fitAll(); }, 400);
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
  selectedId = null,
  onMarkerPress,
}: Props) {
  const webviewRef = useRef<ComponentRef<typeof WebView>>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorText, setErrorText] = useState("");
  // 12/10: 어느 지도(html)가 준비됐는지. 마커가 바뀌어 지도를 새로 그리는 순간에 이동 요청이 오면
  // 사라질 옛 지도에 이동을 보내 버려서 "검색 결과를 눌러도 이동 안 함" 문제가 있었어요
  //   → 지금 그려진 지도가 준비된 뒤에만 이동을 보내요
  const [readyHtml, setReadyHtml] = useState<string | null>(null);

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
    if (status !== "ready" || readyHtml !== html) return; // 새 지도가 아직 준비 전이면 기다려요
    if (!focus || focus.id === lastFocusId.current) return;
    webviewRef.current?.injectJavaScript(`window.moveTo(${focus.lat}, ${focus.lng}); true;`);
    lastFocusId.current = focus.id;
  }, [status, readyHtml, html, focus]);

  // 12/10: 고른 기관이 바뀌거나 지도를 새로 그리면, 그 마커를 크게·노랗게
  useEffect(() => {
    if (status !== "ready" || readyHtml !== html) return;
    webviewRef.current?.injectJavaScript(
      `window.setSelected(${JSON.stringify(selectedId)}); true;`,
    );
  }, [status, readyHtml, html, selectedId]);

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === "ready") {
        setStatus("ready");
        setReadyHtml(html); // 이 지도가 준비됐다고 기억
      }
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
  message: { fontSize: 14, lineHeight: 20, color: "#575254", textAlign: "center" },
});
