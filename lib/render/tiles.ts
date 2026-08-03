/**
 * 래스터 타일 로더 + 캐시.
 *
 * 타일은 그냥 이미지다. <img> 로 받아서 캔버스에 그리면 끝이다.
 * 실패한 타일을 무한 재요청하지 않는 것과, 화면 밖 타일을 버리지 않는 것
 * (되돌아올 때 다시 받으면 깜빡인다) 두 가지만 지키면 된다.
 */

export type TileTheme = "light" | "dark";

/** CARTO Basemaps. 무료지만 저작자 표시가 필수다 (MapAttribution 컴포넌트). */
const SUBDOMAINS = ["a", "b", "c", "d"];

function tileUrl(theme: TileTheme, z: number, x: number, y: number, retina: boolean): string {
  const style = theme === "dark" ? "dark_all" : "light_all";
  const s = SUBDOMAINS[(x + y) % SUBDOMAINS.length];
  return `https://${s}.basemaps.cartocdn.com/${style}/${z}/${x}/${y}${retina ? "@2x" : ""}.png`;
}

interface Entry {
  image: HTMLImageElement;
  loaded: boolean;
  failed: boolean;
}

export class TileCache {
  private entries = new Map<string, Entry>();
  private retina = typeof window !== "undefined" && (window.devicePixelRatio || 1) > 1.2;

  constructor(private onLoad: () => void) {}

  /** 준비된 타일 이미지. 아직이면 null 을 주고 백그라운드로 받아 온다. */
  get(theme: TileTheme, z: number, x: number, y: number): HTMLImageElement | null {
    const max = 1 << z;
    // 경도는 순환하지만 위도는 아니다 — 범위를 벗어난 y 는 아예 타일이 없다
    if (y < 0 || y >= max) return null;
    const wrappedX = ((x % max) + max) % max;

    const key = `${theme}/${z}/${wrappedX}/${y}`;
    const hit = this.entries.get(key);
    if (hit) return hit.loaded ? hit.image : null;

    const image = new Image();
    const entry: Entry = { image, loaded: false, failed: false };
    this.entries.set(key, entry);

    image.crossOrigin = "anonymous";
    image.onload = () => {
      entry.loaded = true;
      this.onLoad();
    };
    image.onerror = () => {
      // 실패는 기록만 한다. 지우면 매 프레임 다시 받으러 가서 네트워크가 터진다.
      entry.failed = true;
    };
    image.src = tileUrl(theme, z, wrappedX, y, this.retina);

    return null;
  }

  clear() {
    this.entries.clear();
  }
}
