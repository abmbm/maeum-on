// scripts/fetchHira.js
// 심평원 병원정보 API로 송파구 근처 정신건강의학과 목록을 받아서 scripts/hira-raw.json 에 저장해요.
// 실행: node --env-file=.env scripts/fetchHira.js
// (.env 의 HIRA_API_KEY 를 써요. 앱이 아니라 내 컴퓨터에서만 돌리는 스크립트예요)

const fs = require("fs");
const path = require("path");

const KEY = process.env.HIRA_API_KEY;
if (!KEY) {
  console.error(".env 에 HIRA_API_KEY 가 없어요.");
  process.exit(1);
}

// 송파구청 근처, 반경 3km
const CENTER = { lat: 37.5145, lng: 127.1059 };
const RADIUS_M = 3000;

async function main() {
  const params = new URLSearchParams({
    serviceKey: KEY,
    pageNo: "1",
    numOfRows: "100",
    dgsbjtCd: "03", // 진료과목: 정신건강의학과
    xPos: String(CENTER.lng),
    yPos: String(CENTER.lat),
    radius: String(RADIUS_M),
    _type: "json",
  });
  const url = `https://apis.data.go.kr/B551182/hospInfoServicev2/getHospBasisList?${params}`;
  const res = await fetch(url);
  const text = await res.text();

  let body;
  try {
    body = JSON.parse(text).response.body;
  } catch {
    console.error("응답을 읽지 못했어요. 키가 아직 작동 전이거나 주소가 틀렸을 수 있어요:");
    console.error(text.slice(0, 500));
    process.exit(1);
  }

  const raw = body.items?.item ?? [];
  const items = Array.isArray(raw) ? raw : [raw];
  const list = items.map((h) => ({
    name: h.yadmNm,
    kind: h.clCdNm, // 의원, 병원, 종합병원 등
    address: h.addr,
    phone: h.telno,
    lat: Number(h.YPos),
    lng: Number(h.XPos),
    distanceM: Math.round(Number(h.distance)),
  }));
  list.sort((a, b) => a.distanceM - b.distanceM);

  const out = path.join(__dirname, "hira-raw.json");
  fs.writeFileSync(out, JSON.stringify(list, null, 2));
  console.log(`전체 ${body.totalCount}곳 중 ${list.length}곳 저장 → ${out}`);
}

main();
