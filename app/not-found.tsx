import Link from "next/link";
import { ArrowRight, ShieldAlert } from "lucide-react";

export default function NotFound() {
  return (
    <div
      className="min-h-[70vh] flex flex-col items-center justify-center p-6 bg-[#f4f8fd] text-center"
      dir="rtl"
    >
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_20px_50px_-20px_rgba(21,101,192,0.14)] max-w-md w-full overflow-hidden">
        <div className="h-[3px] bg-gradient-to-l from-[#0d47a1] via-[#1976d2] to-[#42a5f5]" />
        <div className="p-8 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200/80 text-[#1565c0] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-3xl font-black text-[#0f294d] tabular-nums">
            404
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            عذراً، الصفحة المطلوبة غير موجودة أو تم نقلها.
          </p>
          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#1565c0] hover:bg-[#0d47a1] text-white rounded-xl font-bold text-xs sm:text-sm transition-colors shadow-sm"
            >
              <ArrowRight className="w-4 h-4" />
              <span>العودة للرئيسية</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
