"use client";

import type { MeasurementPoint } from "@/config/measurement-profile";
import { DecimalInput } from "@/components/admin/crm/DecimalInput";

export interface MeasurementValue {
  body?: number;
  finished?: number;
}

interface Props {
  points: MeasurementPoint[];
  values: Record<string, MeasurementValue>;
  unit: "cm" | "in";
  onChange: (pointId: string, field: "body" | "finished", value: number | undefined) => void;
}

export function MeasurementTable({ points, values, unit, onChange }: Props) {
  return (
    <div className="border border-white/10">
      <div className="grid grid-cols-[1fr_110px_110px] bg-white/[0.03] text-[10px] tracking-[0.12em] uppercase text-white/40">
        <div className="px-4 py-2.5">Body Part</div>
        <div className="px-3 py-2.5 text-center border-l border-white/10">Body ({unit})</div>
        <div className="px-3 py-2.5 text-center border-l border-white/10">Finished ({unit})</div>
      </div>
      <div className="divide-y divide-white/5">
        {points.map((p) => {
          const v = values[p.id] ?? {};
          return (
            <div key={p.id} className="grid grid-cols-[1fr_110px_110px] items-center">
              <div className="px-4 py-2 text-[13px] text-white/75">{p.label}</div>
              <div className="border-l border-white/10">
                <DecimalInput
                  aria-label={`${p.label} body`}
                  value={v.body ?? null}
                  placeholder="—"
                  className="w-full bg-transparent text-center text-[13px] text-white px-2 py-2 focus:outline-none focus:bg-white/5 placeholder:text-white/20"
                  onValue={(value) => onChange(p.id, "body", value ?? undefined)}
                />
              </div>
              <div className="border-l border-white/10">
                {p.hasFinished ? (
                  <DecimalInput
                    aria-label={`${p.label} finished`}
                    value={v.finished ?? null}
                    placeholder="—"
                    className="w-full bg-transparent text-center text-[13px] text-white px-2 py-2 focus:outline-none focus:bg-white/5 placeholder:text-white/20"
                    onValue={(value) => onChange(p.id, "finished", value ?? undefined)}
                  />
                ) : (
                  <div className="text-center text-white/15 text-[13px] py-2">—</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
