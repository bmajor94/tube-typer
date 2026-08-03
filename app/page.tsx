import LineSelect from "@/components/LineSelect";
import { lineSummaries } from "@/lib/lines";

/**
 * 첫 화면 = 노선 선택. 서버 컴포넌트로 두는 게 핵심이다 —
 * 역 배열은 서버 번들에만 남고 요약만 클라이언트로 내려간다.
 */
export default function Home() {
  return <LineSelect lines={lineSummaries()} />;
}
