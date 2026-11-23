import { type ReactNode } from "react";
import Link from "next/link";
import { Check, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface StepShellProps {
  step: number;
  totalSteps?: number;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  children: ReactNode;
  maxWidthClassName?: string;
  cardClassName?: string;
  headerAction?: ReactNode;
}

const STEP_LABELS = [
  "بيانات المركبة",
  "تفاصيل التأمين",
  "مقارنة العروض",
  "إتمام الدفع",
];

export function StepShell({
  step,
  totalSteps = 4,
  title,
  subtitle,
  icon,
  children,
  maxWidthClassName = "max-w-lg",
  cardClassName,
  headerAction,
}: StepShellProps) {
  const clampedStep = Math.max(1, Math.min(step, totalSteps));
  const progressPct = Math.round((clampedStep / totalSteps) * 100);

  return (
    <div
      className="min-h-full flex-1 bg-gradient-to-b from-[#eff6ff] via-[#f8fbff] to-[#f4f8fd] flex flex-col"
      dir="rtl"
    >
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/75">
        <div
          className={cn(
            "mx-auto w-full px-4 sm:px-6 h-15 py-3 flex items-center justify-between gap-4",
            maxWidthClassName,
          )}
        >
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2 shrink-0 group">
            <img
              src="/assets/aistudio/972cd712-6ef2-4660-9eab-e7484f14ffc6_41f8d560.webp"
              alt="تأميني"
              className="h-8 w-8 rounded-lg border border-blue-100"
            />
            <span className="text-sm font-black text-[#0088e8] tracking-tight whitespace-nowrap">
              تأميني
            </span>
          </Link>

          {/* Step Progress */}
          <div
            className="flex items-center gap-1.5 sm:gap-2.5"
            aria-label={`الخطوة ${clampedStep} من ${totalSteps}`}
          >
            {Array.from({ length: totalSteps }).map((_, i) => {
              const stepNum = i + 1;
              const isCurrent = stepNum === clampedStep;
              const isDone = stepNum < clampedStep;
              return (
                <div key={stepNum} className="flex items-center gap-1.5">
                  <div
                    className={cn(
                      "flex items-center justify-center rounded-full text-[11px] font-bold transition-all tabular-nums",
                      isDone
                        ? "w-6 h-6 bg-emerald-600 text-white"
                        : isCurrent
                          ? "h-6 px-2.5 bg-[#0088e8] text-white ring-4 ring-[#0088e8]/15"
                          : "w-6 h-6 bg-slate-100 text-slate-400 border border-slate-200",
                    )}
                  >
                    {isDone ? (
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    ) : (
                      <span>{stepNum}</span>
                    )}
                  </div>
                  <span
                    className={cn(
                      "hidden sm:inline text-xs font-bold whitespace-nowrap",
                      isCurrent
                        ? "text-[#0088e8]"
                        : isDone
                          ? "text-emerald-700"
                          : "text-slate-400",
                    )}
                  >
                    {STEP_LABELS[i] || `الخطوة ${stepNum}`}
                  </span>
                  {stepNum < totalSteps && (
                    <span
                      className={cn(
                        "hidden md:block w-5 h-[1.5px] rounded-full transition-colors",
                        isDone ? "bg-emerald-500" : "bg-slate-200",
                      )}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* Optional Header Action */}
          <div className="shrink-0 flex items-center">
            {headerAction ?? (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                تشفير آمن
              </span>
            )}
          </div>
        </div>

        {/* Continuous Step Progress Indicator */}
        <div className="h-[2.5px] w-full bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-[#0088e8] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Main Content */}
      <main
        className={cn(
          "mx-auto w-full flex-1 px-4 sm:px-6 py-7 sm:py-9 space-y-5",
          maxWidthClassName,
        )}
      >
        {/* Title Block */}
        <div className="text-center space-y-1.5">
          {icon && (
            <div className="flex justify-center mb-2.5">
              <div className="w-11 h-11 rounded-2xl bg-white border border-blue-100 shadow-[0_6px_20px_-6px_rgba(0,136,232,0.18)] flex items-center justify-center text-[#0088e8]">
                {icon}
              </div>
            </div>
          )}
          <h1 className="text-lg sm:text-xl font-black text-[#1c2430] tracking-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-md mx-auto">
              {subtitle}
            </p>
          )}
        </div>

        {/* Card Surface */}
        <div
          className={cn(
            "bg-white rounded-2xl border border-slate-200/85 shadow-[0_18px_45px_-20px_rgba(0,136,232,0.12)] overflow-hidden",
            cardClassName,
          )}
        >
          <div className="h-[3px] bg-gradient-to-l from-[#0070cc] via-[#0088e8] to-[#38bdf8]" />
          <div className="p-5 sm:p-6 space-y-4">{children}</div>
        </div>
      </main>
    </div>
  );
}
