// scripts/addSeoulDistricts.js
// 심평원 병원정보 API로 서대문구·서초구 정신건강의학과를 받아서 scripts/places.json 에 더해요. (12/10)
// 실행 순서 (맨 위 폴더에서):
//   1) node --env-file=.env scripts/addSeoulDistricts.js   ← places.json 에 새 기관 추가
//   2) node scripts/seedPlaces.js                          ← Firestore 에 올리기
// - .env 의 HIRA_API_KEY 를 써요 (fetchHira.js 와 같은 키). 키는 절대 커밋·공유 금지
// - 여러 번 실행해도 괜찮아요: 같은 구 기관(sdm.., sc..)은 지우고 새로 채워요. 송파구(p01~p12)는 그대로
// - 새 기관은 후기가 없어서 앱에서 "아직 후기가 없어요"로 보여요

const fs = require("fs");
const path = require("path");

const KEY = process.env.HIRA_API_KEY;
if (!KEY) {
  console.error(".env 에 HIRA_API_KEY 가 없어요. (node --env-file=.env 로 실행했는지 확인)");
  process.exit(1);
}

// 구청 근처를 중심으로 반경 안의 기관을 받아서, 주소에 그 구 이름이 있는 곳만 남겨요
const DISTRICTS = [
  { prefix: "sdm", name: "서대문구", center: { lat: 37.5791, lng: 126.9368 } },
  { prefix: "sc", name: "서초구", center: { lat: 37.4837, lng: 127.0324 } },
];
const RADIUS_M = 5000; // 구 전체가 들어오게 넉넉히
const MAX_PER_DISTRICT = 30; // 지도가 너무 빽빽하지 않게 구마다 최대 30곳

async function fetchDistrict(d) {
  const params = new URLSearchParams({
    serviceKey: KEY,
    pageNo: "1",
    numOfRows: "200",
    dgsbjtCd: "03", // 진료과목: 정신건강의학과
    xPos: String(d.center.lng),
    yPos: String(d.center.lat),
    radius: String(RADIUS_M),
    _type: "json",
  });
  const url = `https://apis.data.go.kr/B551182/hospInfoServicev2/getHospBasisList?${params}`;
  const text = await (await fetch(url)).text();

  let body;
  try {
    body = JSON.parse(text).response.body;
  } catch {
    throw new Error(`${d.name} 응답을 읽지 못했어요:\n${text.slice(0, 300)}`);
  }
  const raw = body.items?.item ?? [];
  const items = Array.isArray(raw) ? raw : [raw];

  return items
    .filter((h) => (h.addr ?? "").includes(d.name)) // 그 구 주소만
    .filter((h) => (h.yadmNm ?? "").includes("정신")) // 이름에 '정신'이 들어간 곳만 (내과 등 겸진 제외)
    .map((h) => ({
      name: h.yadmNm,
      address: h.addr,
      phone: h.telno || "",
      lat: Number(h.YPos),
      lng: Number(h.XPos),
      distanceM: Number(h.distance) || 0,
    }))
    .filter((h) => h.lat > 33 && h.lat < 39 && h.lng > 124 && h.lng < 132) // 좌표 이상한 곳 제외
    .sort((a, b) => a.distanceM - b.distanceM)
    .slice(0, MAX_PER_DISTRICT)
    .map((h, i) => ({
      id: `${d.prefix}${String(i + 1).padStart(2, "0")}`,
      name: h.name,
      type: "정신건강의학과",
      address: h.address,
      phone: h.phone,
      hours: "운영시간은 전화로 확인해 주세요",
      distance: d.name, // 송파 기준 거리 대신 구 이름을 보여줘요
      nightWeekend: false,
      lat: h.lat,
      lng: h.lng,
    }));
}

async function main() {
  const file = path.join(__dirname, "places.json");
  const places = JSON.parse(fs.readFileSync(file, "utf8"));

  let kept = places;
  const added = [];
  for (const d of DISTRICTS) {
    const list = await fetchDistrict(d);
    // 예전에 넣은 같은 구 병원만 지우고 (sdm01, sc01 …). 센터·상담소(sdmc01, scs01 …)는 그대로
    kept = kept.filter((p) => !new RegExp(`^${d.prefix}\\d+$`).test(p.id));
    added.push(...list);
    console.log(`${d.name}: ${list.length}곳`);
  }

  const result = [...kept, ...added];
  fs.writeFileSync(file, JSON.stringify(result, null, 2) + "\n");
  console.log(`places.json 저장 완료: 전체 ${result.length}곳 (새로 ${added.length}곳)`);
  console.log("다음: node scripts/seedPlaces.js");
}

main().catch((e) => {
  console.error("실패:", e.message);
  process.exit(1);
});
