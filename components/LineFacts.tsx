import type { Line } from "@/lib/types";

/**
 * 크롤러와 스크린 리더를 위한 노선 정보. 화면에는 게임 캔버스가 전면을 덮고 있어
 * 보이지 않지만, **실제 DOM 에 존재하는 진짜 내용**이다 (sr-only).
 *
 * 검색 유입은 게임 캔버스가 아니라 이 텍스트가 만든다. 캔버스는 <canvas> 하나라
 * 크롤러 입장에서 이 페이지는 빈 페이지다. 역 이름 목록이야말로
 * "how many central line stations can you name" 같은 질의가 찾는 것이다.
 */
export default function LineFacts({ line }: { line: Line }) {
  const first = line.stations[0].name;
  const last = line.stations[line.stations.length - 1].name;
  const landmarks = line.stations.filter((s) => s.landmark);

  return (
    <section className="sr-only">
      <h1>{line.displayName} Typing Game</h1>
      <p>
        Type every station on the London Underground {line.displayName} in order, from {first} to{" "}
        {last}. The line has {line.stations.length} stations
        {line.opened ? ` and opened in ${line.opened}` : ""}.
      </p>

      <h2>All {line.stations.length} stations on the {line.displayName}, in order</h2>
      <ol>
        {line.stations.map((station) => (
          <li key={station.id}>
            {station.name}
            {station.zone ? ` (Zone ${station.zone})` : ""}
          </li>
        ))}
      </ol>

      {landmarks.length > 0 && (
        <>
          <h2>Landmarks along the {line.displayName}</h2>
          <ul>
            {landmarks.map((station) => (
              <li key={station.id}>
                {station.landmark!.title} — {station.landmark!.blurb} (nearest station:{" "}
                {station.name})
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
