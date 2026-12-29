"use client";

import type { CaseStatus } from "@/lib/types";
import { STATUS_LABELS } from "@/lib/i18n";
import { useLang } from "./LanguageProvider";

export function StatusBadge({ status }: { status: CaseStatus }) {
  const { lang } = useLang();
  const cfg = STATUS_LABELS[status];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.color}`}
    >
      {cfg[lang]}
    </span>
  );
}
