"use client";

/**
 * 언어 선택. 기본은 영어 — 이 게임의 시장은 런던이다.
 * 자동 감지는 하지 않는다. 브라우저 언어가 한국어라고 런던 지하철 게임을
 * 한국어로 열어주는 게 맞다고 단정할 수 없다. 고르게 두는 편이 정직하다.
 */

import { useEffect } from "react";
import { hydrateLocale, LOCALES, useLocaleStore } from "@/lib/i18n";

export default function LanguageToggle() {
  const locale = useLocaleStore((s) => s.locale);
  const setLocale = useLocaleStore((s) => s.setLocale);

  useEffect(() => {
    hydrateLocale();
  }, []);

  return (
    <div className="flex overflow-hidden rounded-lg border border-[var(--paper)]/25 bg-[var(--ink)]/85 shadow-lg backdrop-blur">
      {LOCALES.map((l) => (
        <button
          key={l.id}
          onClick={() => setLocale(l.id)}
          lang={l.id}
          aria-current={locale === l.id}
          className={`px-2.5 py-2 text-xs font-semibold transition-colors ${
            locale === l.id
              ? "bg-[var(--accent)] text-[var(--ink)]"
              : "text-[var(--paper)]/60 hover:text-[var(--paper)]"
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
