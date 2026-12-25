"use client";

import { useEffect, useState } from "react";
import { Check, Plus, X, ZoomIn } from "lucide-react";
import { catalogueImageUrl, isMonogramField, type CrmField, type CrmOption } from "@/lib/crm/catalogue";
import { paymentStatusLabel, statusLabel, type OrderStatus, type PaidStatus } from "@/lib/crm/logic";

export const STATUS_TONE: Record<string, string> = {
  draft: "border-white/15 text-white/55 bg-white/[0.03]",
  consultation: "border-sky-400/30 text-sky-200 bg-sky-400/10",
  measured: "border-indigo-300/30 text-indigo-100 bg-indigo-300/10",
  ordered: "border-[#BDA055]/40 text-[#BDA055] bg-[#BDA055]/10",
  in_production: "border-amber-300/40 text-amber-100 bg-amber-300/10",
  fitting_1: "border-[#BDA055]/50 text-[#f0e2b8] bg-[#BDA055]/15",
  fitting_2: "border-[#BDA055]/50 text-[#f0e2b8] bg-[#BDA055]/15",
  ready: "border-emerald-300/40 text-emerald-100 bg-emerald-400/10",
  delivered: "border-white/20 text-white/80 bg-white/10",
  cancelled: "border-white/10 text-white/35 bg-transparent",
};

export function StatusChip({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] tracking-[0.14em] uppercase ${STATUS_TONE[status] ?? STATUS_TONE.draft}`}>
      {statusLabel(status as OrderStatus)}
    </span>
  );
}

export const PAYMENT_TONE: Record<PaidStatus, string> = {
  paid: "border-emerald-300/40 text-emerald-100 bg-emerald-400/10",
  deposit: "border-[#BDA055]/40 text-[#BDA055] bg-[#BDA055]/10",
  unpaid: "border-white/15 text-white/55 bg-white/[0.03]",
};

export function PaymentChip({ status }: { status: PaidStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] tracking-[0.14em] uppercase ${PAYMENT_TONE[status] ?? PAYMENT_TONE.unpaid}`}>
      {paymentStatusLabel(status)}
    </span>
  );
}

export function ExampleMark() {
  return (
    <span className="inline-flex items-center rounded-full border border-[#BDA055]/50 bg-[#BDA055]/15 px-2 py-0.5 text-[10px] tracking-[0.16em] uppercase text-[#BDA055]">
      Example
    </span>
  );
}

export function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <span className="mb-1.5 block text-[10px] tracking-[0.16em] uppercase text-white/45">
      {children}
      {required ? <span className="text-[#BDA055]"> *</span> : null}
    </span>
  );
}

export const inputClass =
  "w-full bg-black/40 border border-white/10 px-3 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-[#BDA055]/70";

export function GoldButton({ children, className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 bg-[#BDA055] px-4 py-2.5 text-[11px] tracking-[0.16em] uppercase text-black transition hover:bg-[#D1BC85] disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}

export function GhostButton({ children, className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 border border-white/15 px-4 py-2.5 text-[11px] tracking-[0.16em] uppercase text-white/75 transition hover:border-[#BDA055]/60 hover:text-[#BDA055] disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}

export function DeleteButton({ children = "Delete", className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      type="button"
      className={`inline-flex items-center justify-center gap-2 border border-red-400/50 bg-red-950/40 px-4 py-2.5 text-[11px] tracking-[0.16em] uppercase text-red-100 transition hover:border-red-300 hover:bg-red-950/70 disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}

/** False when the admin cancels. Callers must stop and must not delete. */
export function confirmDelete(message: string): boolean {
  return window.confirm(message);
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="border border-dashed border-[#BDA055]/30 bg-[#BDA055]/[0.04] px-6 py-12 text-center">
      <p className="font-cinzel text-xl text-white">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-white/50">{body}</p>
      {action ? <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </div>
  );
}

export function Avatar({ src, initials, alt }: { src?: string | null; initials: string; alt: string }) {
  return (
    <span className="relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full border border-[#BDA055]/40 bg-[#161616] font-cinzel text-sm text-[#BDA055]">
      {src ? <img src={src} alt={alt} className="h-full w-full object-cover" /> : initials}
    </span>
  );
}

function optionFlags(option: CrmOption) {
  return (
    <span className="mt-1 flex flex-wrap gap-1">
      {option.isDefault ? <span className="text-[9px] tracking-[0.12em] uppercase text-white/40">Default</span> : null}
      {option.extraCharge ? <span className="text-[9px] tracking-[0.12em] uppercase text-[#BDA055]">Extra charge</span> : null}
    </span>
  );
}

export function Lightbox({ src, label, description, onClose }: { src: string; label: string; description?: string | null; onClose: () => void }) {
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "+" || event.key === "=") setZoom((value) => Math.min(3, value + 0.25));
      if (event.key === "-") setZoom((value) => Math.max(1, value - 0.25));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-black/90 p-4" role="dialog" aria-modal="true" aria-label={label} data-admin-keep-dark="">
      <div className="mb-3 flex items-center justify-between gap-3 text-white">
        <p className="font-cinzel text-lg">{label}</p>
        <div className="flex items-center gap-2">
          <button type="button" className="border border-white/20 px-3 py-1 text-sm" onClick={() => setZoom((value) => Math.max(1, value - 0.25))}>−</button>
          <span className="w-12 text-center text-xs text-white/60">{Math.round(zoom * 100)}%</span>
          <button type="button" className="border border-white/20 px-3 py-1 text-sm" onClick={() => setZoom((value) => Math.min(3, value + 0.25))}>+</button>
          <button type="button" className="border border-white/20 p-2" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
      </div>
      <div className="grid min-h-0 flex-1 place-items-center overflow-auto px-4" onClick={onClose}>
        <div className="flex max-w-3xl flex-col items-center" onClick={(event) => event.stopPropagation()}>
          <img
            src={src}
            alt={label}
            style={{ transform: `scale(${zoom})`, transformOrigin: "center top" }}
            className="max-h-[68vh] w-auto max-w-full bg-[#FAF9F7] object-contain"
          />
          {description ? <p className="mt-5 max-w-lg text-center text-sm leading-relaxed text-white/80">{description}</p> : null}
        </div>
      </div>
    </div>
  );
}

export function OptionCards({
  field,
  value,
  onChange,
  specialSrc,
  onSpecialFile,
}: {
  field: CrmField;
  value: string | string[] | undefined;
  onChange: (next: string | string[]) => void;
  specialSrc?: string | null;
  onSpecialFile?: (file: File) => void;
}) {
  const [open, setOpen] = useState<CrmOption | null>(null);
  const selected = new Set(Array.isArray(value) ? value : value ? [value] : []);
  const illustrated = field.options.filter((option) => option.image);
  const plain = field.options.filter((option) => !option.image);
  const textSample = illustrated.length === 0 && isMonogramField(field.id);
  const showPlainInline = illustrated.length === 0 && !textSample;

  const toggle = (option: CrmOption) => {
    if (field.multi) {
      const next = new Set(selected);
      if (next.has(option.value)) next.delete(option.value);
      else next.add(option.value);
      onChange([...next]);
      return;
    }
    onChange(option.value);
  };

  const cards = (options: CrmOption[], compact = false) => (
    <div
      role={field.multi ? "group" : "radiogroup"}
      aria-label={field.label}
      className={compact ? "flex flex-wrap gap-2" : "grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"}
    >
      {options.map((option, index) => {
        const isOn = selected.has(option.value);
        const src = option.specialDesign && specialSrc ? specialSrc : option.image ? catalogueImageUrl(option.image) : null;
        return (
          <div
            key={`${option.value}-${index}`}
            role={field.multi ? "checkbox" : "radio"}
            aria-checked={isOn}
            tabIndex={0}
            onClick={() => toggle(option)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                toggle(option);
              }
            }}
            className={`relative cursor-pointer border text-left transition ${
              isOn ? "border-[#BDA055] bg-[#BDA055]/10" : "border-white/10 bg-white/[0.02] hover:border-white/30"
            } ${compact ? "min-h-11 px-3 py-2" : "p-2"}`}
          >
            {!compact && src ? (
              <span className="relative mb-2 block aspect-square overflow-hidden bg-[#FAF9F7]">
                <img src={src} alt={`${option.label} illustration`} title={option.note ?? undefined} className="h-full w-full object-contain" />
                <button
                  type="button"
                  className="absolute right-1 top-1 grid h-7 w-7 place-items-center bg-black/70 text-white" data-admin-keep-dark=""
                  aria-label={`Enlarge ${option.label}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    setOpen(option);
                  }}
                >
                  <ZoomIn size={14} />
                </button>
              </span>
            ) : !compact && !src && isMonogramField(field.id) ? (
              <span className="mb-2 grid aspect-square place-items-center bg-[#FAF9F7] font-serif text-5xl text-[#1C1C1C]" title={option.note ?? undefined}>J</span>
            ) : null}
            <span className="flex items-start justify-between gap-2">
              <span>
                <span className="block text-[11px] leading-snug text-white/90">
                  {option.letter ? <span className="mr-1 text-[#BDA055]">{option.letter}</span> : null}
                  {option.label}
                </span>
                {option.note ? <span className="mt-1 line-clamp-3 block text-[10px] leading-snug text-white/45" title={option.note}>{option.note}</span> : null}
                {optionFlags(option)}
              </span>
              {isOn ? <Check size={14} className="mt-0.5 shrink-0 text-[#BDA055]" /> : null}
            </span>
            {option.specialDesign && onSpecialFile ? (
              <label className="mt-2 flex cursor-pointer items-center gap-1 text-[10px] tracking-[0.12em] uppercase text-[#BDA055]" onClick={(event) => event.stopPropagation()}>
                <Plus size={12} /> Photo
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) {
                      toggle(option);
                      onSpecialFile(file);
                    }
                    event.target.value = "";
                  }}
                />
              </label>
            ) : null}
          </div>
        );
      })}
    </div>
  );

  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-[11px] tracking-[0.14em] uppercase text-white/50">{field.label}</legend>
      {cards(showPlainInline || textSample ? field.options : illustrated, showPlainInline)}
      {!showPlainInline && plain.length > 0 ? (
        <details className="mt-3">
          <summary className="cursor-pointer text-[11px] tracking-[0.14em] uppercase text-white/45">More options ({plain.length})</summary>
          <div className="mt-2">{cards(plain, true)}</div>
        </details>
      ) : null}
      {open ? (
        <Lightbox
          src={open.specialDesign && specialSrc ? specialSrc : catalogueImageUrl(open.image || "")}
          label={`${field.label}: ${open.label}`}
          description={open.specialDesign && specialSrc ? "The picture attached for this option." : open.note}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </fieldset>
  );
}
