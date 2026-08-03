/**
 * 노선 생성 설정 — scripts/fetch-lines.mjs 가 읽는다.
 *
 * TfL API 가 주는 것: 역 순서, 좌표, zone.
 * 여기서 사람이 정하는 것: **어느 경로를 그 노선의 대표로 볼 것인가**, 별칭, 랜드마크.
 *
 * 대표 경로가 왜 사람 몫인가: Central·District·Northern 은 지선이 갈라져
 * "노선을 완주한다"는 말이 하나로 정해지지 않는다. TfL 의 orderedLineRoutes 중
 * 사람들이 그 노선이라고 부르는 종점-종점 하나를 골라 박아 둔다. 자동으로
 * "가장 긴 것"을 고르면 Piccadilly 가 Heathrow 대신 Uxbridge 로 가버린다.
 */

/** 실제 튜브 노선 컬러 (TfL 공식 팔레트) */
export const LINES = [
  {
    id: "bakerloo",
    tfl: "bakerloo",
    route: "Harrow & Wealdstone ↔ Elephant & Castle",
    name: "Bakerloo line",
    displayName: "Bakerloo Line",
    color: "#B36305",
    textColor: "#FFFFFF",
    opened: 1906,
    notes: "Baker Street 와 Waterloo 를 이어 붙인 이름. 북서 교외에서 시내 남쪽까지.",
  },
  {
    id: "central",
    tfl: "central",
    route: "Epping ↔ West Ruislip",
    name: "Central line",
    displayName: "Central Line",
    color: "#E32017",
    textColor: "#FFFFFF",
    opened: 1900,
    notes: "런던을 동서로 관통하는 최장 노선. 지선이 많아 Epping–West Ruislip 을 대표로 잡았다.",
  },
  {
    id: "circle",
    tfl: "circle",
    route: "Edgware Road (Circle Line) ↔ Hammersmith (H&C Line)",
    name: "Circle line",
    displayName: "Circle Line",
    color: "#FFD300",
    textColor: "#113B92",
    opened: 1871,
    isCircular: true,
    notes: "2009년부터 완전한 원이 아니라 Hammersmith 로 빠지는 나선형이다. 데이터도 그 실제 운행 경로를 따른다.",
  },
  {
    id: "district",
    tfl: "district",
    route: "Upminster ↔ Ealing Broadway",
    name: "District line",
    displayName: "District Line",
    color: "#00782A",
    textColor: "#FFFFFF",
    opened: 1868,
    notes: "역 수가 가장 많은 노선. Upminster–Ealing Broadway 가 가장 긴 단일 운행 경로다.",
  },
  {
    id: "hammersmith-city",
    tfl: "hammersmith-city",
    route: "Barking ↔ Hammersmith (H&C Line)",
    name: "Hammersmith & City line",
    displayName: "Hammersmith & City Line",
    color: "#F3A9BB",
    textColor: "#113B92",
    opened: 1863,
    notes: "세계에서 가장 오래된 지하 구간(1863)을 물려받은 노선.",
  },
  {
    id: "jubilee",
    tfl: "jubilee",
    route: "Stanmore ↔ Stratford",
    name: "Jubilee line",
    displayName: "Jubilee Line",
    color: "#A0A5A9",
    textColor: "#FFFFFF",
    opened: 1979,
    notes:
      "MVP 대상 노선. 27개역으로 길이가 적당하고 랜드마크 밀도가 런던에서 가장 높음. Westminster(빅벤), Waterloo(런던아이), London Bridge(샤드), North Greenwich(O2), Canary Wharf(원캐나다스퀘어), Wembley Park(웸블리) 모두 이 노선 위에 있음.",
  },
  {
    id: "metropolitan",
    tfl: "metropolitan",
    route: "Amersham ↔ Aldgate",
    name: "Metropolitan line",
    displayName: "Metropolitan Line",
    color: "#9B0056",
    textColor: "#FFFFFF",
    opened: 1863,
    // Wembley Park–Finchley Road 는 Met 급행 구간이라 중간에 Met 역이 없다(7.1km).
    maxGapKm: 8,
    notes: "세계 최초의 지하철. Amersham·Chalfont 은 런던을 벗어난 Buckinghamshire 다.",
  },
  {
    id: "northern",
    tfl: "northern",
    route: "High Barnet ↔ Morden via Bank",
    name: "Northern line",
    displayName: "Northern Line",
    color: "#000000",
    textColor: "#FFFFFF",
    opened: 1890,
    notes: "Bank 지선과 Charing Cross 지선 중 Bank 경로를 대표로 잡았다.",
  },
  {
    id: "piccadilly",
    tfl: "piccadilly",
    route: "Cockfosters ↔ Heathrow Terminal 5",
    name: "Piccadilly line",
    displayName: "Piccadilly Line",
    color: "#003688",
    textColor: "#FFFFFF",
    opened: 1906,
    notes: "Uxbridge 지선이 더 길지만, 사람들이 이 노선이라고 하면 히스로행이다.",
  },
  {
    id: "victoria",
    tfl: "victoria",
    route: "Walthamstow Central ↔ Brixton",
    name: "Victoria line",
    displayName: "Victoria Line",
    color: "#0098D4",
    textColor: "#FFFFFF",
    opened: 1968,
    notes: "16개역. 전 구간 지하이고 전 역이 환승역이다. 가장 짧아서 첫 판으로 좋다.",
  },
  {
    id: "elizabeth",
    tfl: "elizabeth",
    route: "Heathrow Terminal 5 ↔ Shenfield",
    name: "Elizabeth line",
    displayName: "Elizabeth Line",
    color: "#6950A1",
    textColor: "#FFFFFF",
    opened: 2022,
    // 중앙 터널 구간은 정차역을 건너뛴다: Acton Main Line–Paddington 6.2km
    maxGapKm: 8,
    notes: "지하철이 아니라 광역철도라 역간 거리가 길다. 그래서 완주 시간이 짧고 리듬이 빠르다.",
  },
];

/**
 * 자동 생성이 못 잡는 별칭만 여기 둔다.
 * matcher.ts 가 이미 처리하는 것(아포스트로피, &↔and, 괄호 생략, St↔Saint,
 * Street↔St, Road↔Rd)은 넣지 말 것 — 중복이고, 정규화 충돌 위험만 늘린다.
 */
export const ALIASES = {
  // 런던 사람들이 실제로 부르는 축약형
  "kings-cross-st-pancras": ["kings cross", "kx", "kings x", "st pancras"],
  "tottenham-court-road": ["tcr"],
  "elephant-castle": ["elephant"],
  "wembley-park": ["wembley"],
  "kensington-olympia": ["olympia"],
  // 소유격 s 가 겹쳐 정규화만으로는 못 잡는다: "st jamess park" ← "st james park"
  "st-jamess-park": ["st james park"],
  "earls-court": ["earls ct"],
  // 히스로는 터미널 번호 표기가 사람마다 다르다
  "heathrow-terminals-2-3": ["heathrow t2 t3", "heathrow terminal 2", "heathrow terminal 3"],
  "heathrow-terminal-4": ["heathrow t4"],
  "heathrow-terminal-5": ["heathrow t5"],
  // Elizabeth line 은 내셔널레일 표기가 섞여 있다
  paddington: ["london paddington"],
  waterloo: ["london waterloo"],
  victoria: ["london victoria"],
  // 흔한 오타·구표기
  "canons-park": ["cannons park"],
};

/**
 * 랜드마크는 lib/render/landmarks.ts 에 벡터로 등록된 id 만 붙인다.
 * 여기 없는 id 를 쓰면 캔버스가 절차적 건물로 대체해 버려서 차별점이 사라진다.
 */
const L = (id, title, blurb, priority) => ({
  id,
  title,
  blurb,
  art: `/art/landmarks/${id}.png`,
  priority,
});

/** 역 slug → 랜드마크. 여러 노선이 같은 역을 지나면 양쪽 모두에 붙는다. */
export const LANDMARKS = {
  "wembley-park": L("wembley-stadium", "Wembley Stadium", "The arch of the national stadium, visible across north-west London.", 1),
  "st-johns-wood": L("abbey-road", "Abbey Road Crossing", "The most photographed zebra crossing in the world.", 3),
  "baker-street": L("baker-street-221b", "221B Baker Street", "Sherlock Holmes' fictional address, now a museum.", 3),
  "green-park": L("buckingham-palace", "Buckingham Palace", "A short walk south through the park.", 2),
  "st-jamess-park": L("buckingham-palace", "Buckingham Palace", "The palace stands at the far end of the park.", 2),
  "westminster": L("big-ben", "Elizabeth Tower (Big Ben)", "The exit stairs open directly beneath it.", 1),
  "waterloo": L("london-eye", "London Eye", "135 metres over the South Bank.", 1),
  "southwark": L("tate-modern", "Tate Modern", "A power station turned gallery.", 3),
  "blackfriars": L("tate-modern", "Tate Modern", "Across the river by the Millennium Bridge.", 3),
  "london-bridge": L("the-shard", "The Shard", "Western Europe's tallest building, straight above the station.", 1),
  "canary-wharf": L("one-canada-square", "One Canada Square", "The pyramid-topped tower of the Docklands skyline.", 1),
  "north-greenwich": L("the-o2", "The O2", "The Millennium Dome and its twelve yellow masts.", 1),
  "stratford": L("arcelormittal-orbit", "ArcelorMittal Orbit", "The red spiral of the Olympic Park.", 2),
};
