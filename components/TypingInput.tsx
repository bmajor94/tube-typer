"use client";

/**
 * 입력 줄. 이 게임에서 유일하게 키 입력마다 리렌더되는 컴포넌트다.
 * 그래서 여기엔 캔버스도, 통계도, 진행바도 두지 않는다 — 딱 글자만.
 */

import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { bestCandidate, matchInput, normalize } from "@/lib/matcher";
import { useGame } from "@/lib/store";
import { playArrive, playError, playFinish, playKey } from "@/lib/sound";
import type { Station } from "@/lib/types";
import { useT } from "@/lib/i18n";

/**
 * 물리 키보드가 없는 기기인가. 보조 칩(아래)을 띄울지의 유일한 기준이다.
 * 화면 너비로 판단하지 않는다 — 창을 좁힌 데스크톱은 여전히 키보드가 있다.
 * 서버 스냅샷은 false 라 SSR 결과와 어긋나지 않는다.
 */
const COARSE = "(pointer: coarse)";

function useCoarsePointer(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(COARSE);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(COARSE).matches,
    () => false,
  );
}

interface Props {
  station: Station;
  /** Blind 모드에서는 역명을 가린다 */
  blind: boolean;
  isLast: boolean;
}

export default function TypingInput({ station, blind, isLast }: Props) {
  const [value, setValue] = useState("");
  const [shake, setShake] = useState(false);
  const [hintLevel, setHintLevel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const touch = useCoarsePointer();
  const t = useT();
  const advance = useGame((s) => s.advance);
  const registerKey = useGame((s) => s.registerKey);

  // 역이 바뀌면 부모가 key 를 갈아 이 컴포넌트를 새로 마운트한다.
  // effect 로 state 를 되돌리는 것보다 싸고, 입력이 남아 있을 여지가 없다.

  const status = matchInput(value, station);
  const ghost = bestCandidate(value, station);
  const typedLength = normalize(value).length;

  /** 정답 완성 — 입력을 비우고 열차를 보낸다 */
  const complete = useCallback(() => {
    setValue("");
    setHintLevel(0);
    advance();
    if (isLast) playFinish();
    else playArrive();
  }, [advance, isLast]);

  const onChange = useCallback(
    (next: string) => {
      const added = next.length - value.length;
      setValue(next);

      const result = matchInput(next, station);

      if (added > 0) {
        registerKey(result !== "mismatch", added);
        if (result === "mismatch") {
          playError();
          setShake(true);
          window.setTimeout(() => setShake(false), 100);
        } else {
          playKey();
        }
      }

      if (result === "complete") complete();
    },
    [value, station, registerKey, complete],
  );

  const revealed = ghost.slice(0, hintLevel);

  /**
   * 모바일에서 `King's Cross St Pancras` 를 유리판 위에서 다 치라고 하면 거기서 끝난다.
   * 그렇다고 후보를 처음부터 띄우면 타이핑 게임이 객관식이 된다.
   * 그래서 **몇 글자를 맞게 친 뒤에만** 나머지를 넘겨주는 칩을 띄운다 —
   * 역 이름을 아는 사람만 쓸 수 있고, 아는 사람의 손가락만 아껴 준다.
   */
  const showChip =
    touch && status === "partial" && typedLength >= 3 && ghost.length > typedLength;

  // 입력은 원문 그대로, 고스트는 정규화 형태라 길이가 어긋난다.
  // 사용자가 공백으로 끝내면 고스트 앞의 공백이 겹쳐 보이므로 하나 지운다.
  let remainder = ghost.slice(typedLength);
  if (value.endsWith(" ")) remainder = remainder.replace(/^ /, "");

  return (
    <div className="flex w-full flex-col items-center gap-2">
      {/* 힌트로 공개된 글자 (Blind 모드) */}
      {blind && hintLevel > 0 && (
        <div className="font-mono text-sm tracking-[0.3em] text-[var(--accent)]">
          {revealed}
          <span className="text-[var(--paper)]/40">
            {"•".repeat(Math.max(0, ghost.length - hintLevel))}
          </span>
        </div>
      )}

      {/* 완성 칩은 입력창 **위**에 둔다. 아래에 두면 모바일 키보드가 올라온 순간
          화면 밖으로 밀려나서, 정작 필요한 기기에서만 안 보인다. */}
      {showChip && (
        <button
          type="button"
          // 넘겨받은 글자는 타수에 넣지 않는다. 통과는 시켜주되 기록은 정직하게
          // (SPEC 3.3) — 안 그러면 칩을 연타하는 쪽이 더 빠른 타자가 된다.
          onClick={complete}
          className="max-w-full truncate rounded-full border border-[var(--accent)]/60 bg-[var(--accent)]/15 px-4 py-2 font-mono text-sm text-[var(--accent)]"
        >
          {ghost} <span className="opacity-60">· {t("input.complete")}</span>
        </button>
      )}

      {/* 입력 줄 — 실제 input 은 투명하게 겹쳐 두고 글자는 우리가 그린다 */}
      <div
        className={`relative w-full max-w-xl cursor-text rounded-full border-2 px-5 py-3 shadow-lg transition-colors ${
          status === "mismatch"
            ? "border-[var(--error)] bg-[var(--error)]/15"
            : "border-[var(--paper)]/25 bg-[var(--ink)]/85"
        } ${shake ? "animate-shake" : ""}`}
        onClick={() => inputRef.current?.focus()}
      >
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 h-full w-full cursor-text bg-transparent px-5 font-mono text-xl text-transparent caret-transparent outline-none"
          autoFocus
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label={t("input.aria")}
        />
        {/* 한 줄 고정. 길어져도 줄바꿈되면 입력창이 커지면서 화면이 출렁인다. */}
        <div className="pointer-events-none flex min-h-[1.75rem] items-center overflow-hidden whitespace-nowrap font-mono text-xl">
          <span className={status === "mismatch" ? "text-[var(--error)]" : "text-[var(--paper)]"}>
            {value}
          </span>
          <span className="ml-[1px] inline-block h-6 w-[2px] animate-blink bg-[var(--accent)]" />
          {!blind && status !== "mismatch" && (
            <span className="text-[var(--paper)]/30">{remainder}</span>
          )}
        </div>
      </div>

      {blind && (
        <button
          type="button"
          onClick={() => {
            setHintLevel((n) => n + 1);
            inputRef.current?.focus();
          }}
          className="text-xs uppercase tracking-widest text-[var(--paper)]/50 transition-colors hover:text-[var(--accent)]"
        >
          {t("input.hint")}
        </button>
      )}
    </div>
  );
}
