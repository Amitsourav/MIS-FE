"use client";

import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { updateSearchParams, type Filters } from "@/lib/filters";
import { int, pct, ratio } from "@/lib/format";
import type { CrmStageOption } from "@/lib/types";

// Admitverse's live pipeline, in the CRM's column order with the CRM's names and
// colours (CRM-UI src/lib/constants.ts). These always show, even at 0. A retired
// stage (e.g. Connected) shows after them only while leads are still in it.
const AV_STAGES: { value: string; label: string; color: string }[] = [
  { value: "created", label: "Created", color: "#9ca3af" },
  { value: "dnp_pre_qualified", label: "DNP", color: "#fb923c" },
  { value: "qualified", label: "Hot", color: "#db2777" },
  { value: "warm", label: "Warm", color: "#f59e0b" },
  { value: "cold", label: "Cold", color: "#0ea5e9" },
  { value: "opportunity", label: "Opportunity (Future)", color: "#c084fc" },
  { value: "application_done", label: "Application Done", color: "#14b8a6" },
  { value: "deposit_paid", label: "Deposit Paid", color: "#22c55e" },
  { value: "enrolled", label: "Enrolled", color: "#166534" },
  { value: "lost", label: "Lost", color: "#ef4444" },
];
const RETIRED_COLOR = "#94a3b8";

/** Every Admitverse stage with how many leads are in it now, in CRM order. */
function stageRows(stages: CrmStageOption[]) {
  const byValue = new Map(stages.map((s) => [s.value, s]));
  const live = AV_STAGES.map((s) => ({
    ...s,
    label: byValue.get(s.value)?.label ?? s.label,
    count: byValue.get(s.value)?.count ?? 0,
  }));
  const others = stages
    .filter((s) => !AV_STAGES.some((a) => a.value === s.value))
    .map((s) => ({ ...s, color: RETIRED_COLOR }));
  return [...live, ...others];
}

// Where the leads stand in the CRM right now: same stages, names and counts as
// the CRM. Each opens the Leads page on that stage, with the same dates.
export function CrmStages({ stages, filters }: { stages: CrmStageOption[]; filters: Filters }) {
  const rows = stageRows(stages);
  const total = rows.reduce((n, r) => n + r.count, 0);

  function href(stage: string) {
    const qs = updateSearchParams(new URLSearchParams(), {
      crm_stage: stage,
      brand: filters.brand === "both" ? undefined : filters.brand,
      from: filters.allTime ? undefined : filters.from,
      to: filters.allTime ? undefined : filters.to,
    });
    return `/leads?${qs}`;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Lead stages</CardTitle>
        <CardDescription>
          Where your leads stand now, as in our CRM. Click a stage to see its leads.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {rows.map((r) => (
          <Link
            key={r.value}
            href={href(r.value)}
            className="rounded-lg border p-3 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex items-center gap-2 text-sm font-medium text-slate-600">
              <span
                aria-hidden
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: r.color }}
              />
              {r.label}
            </span>
            <span className="mt-1 block text-2xl font-bold tabular-nums tracking-tight">
              {int(r.count)}
            </span>
            <span className="text-xs text-muted-foreground">{pct(ratio(r.count, total))}</span>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
