import { cn } from "@/lib/utils";

interface SarSymbolProps {
  className?: string;
}

export function SarSymbol({ className }: SarSymbolProps) {
  return (
    <img
      src="/assets/aistudio/Saudi-Riyal-Symbol_dc035ad6.svg"
      alt="ريال سعودي"
      className={cn("inline-block h-[0.95em] w-auto align-baseline", className)}
    />
  );
}
