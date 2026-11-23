"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Phone, Mail, ShieldCheck } from "lucide-react";
import { eraseCookie } from "@/lib/cookies";

const HIDE_FOOTER_PATHS = ["/step4", "/step5", "/step6"];

export function LegalFooter() {
  const pathname = usePathname();
  const currentYear = new Date().getFullYear();

  if (HIDE_FOOTER_PATHS.some((p) => pathname?.startsWith(p))) {
    return null;
  }

  return (
    <footer
      className="bg-[#f8fbff] text-slate-600 border-t border-slate-200/80"
      dir="rtl"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Brand & Regulatory License (Matching Tameeni Footer) */}
          <div className="md:col-span-5 space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <img
                src="/assets/aistudio/972cd712-6ef2-4660-9eab-e7484f14ffc6_41f8d560.webp"
                alt="تأميني"
                className="h-9 w-9 rounded-xl border border-blue-100 shadow-xs"
              />
              <span className="text-lg font-black text-[#0088e8] leading-none">
                تأميني
              </span>
            </Link>
            <p className="text-xs text-slate-500 leading-relaxed max-w-md">
              تأميني لوساطة التأمين الإلكتروني شركة مرخصة من هيئة التأمين بموجب
              ترخيص الوساطة التأمينية الإلكترونية رقم و.س.ط/ش/101201807، وتزاول
              أعمالها تحت إشراف ورقابة هيئة التأمين.
            </p>
            <div className="flex items-center gap-3 pt-1 flex-wrap">
              <img
                src="/vision2030-grey.svg"
                alt="رؤية السعودية 2030"
                className="h-6 object-contain opacity-80"
              />
              <img
                src="/nafad-logo-new.png"
                alt="النفاذ الوطني"
                className="h-5 object-contain opacity-80"
              />
              <img
                src="/NIC-logo.png"
                alt="مركز المعلومات الوطني"
                className="h-5 object-contain opacity-80"
              />
            </div>
            <div className="pt-1.5">
              <img
                src="/assets/aistudio/saudi-made-ar_ccb50d7b.webp"
                alt="بُنيت بأيادٍ سعودية"
                className="h-9 w-auto rounded-lg object-cover shadow-xs"
              />
            </div>
          </div>

          {/* Quick links & legal */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="text-xs font-bold text-[#1c2430]">روابط مهمة</h3>
            <ul className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
              <li>
                <Link
                  href="/"
                  className="text-slate-600 hover:text-[#0088e8] transition-colors"
                >
                  الصفحة الرئيسية
                </Link>
              </li>
              <li>
                <Link
                  href="/home-new"
                  className="text-slate-600 hover:text-[#0088e8] transition-colors"
                >
                  تأمين السيارات
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="text-slate-600 hover:text-[#0088e8] transition-colors"
                >
                  سياسة الخصوصية
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="text-slate-600 hover:text-[#0088e8] transition-colors"
                >
                  الشروط والأحكام
                </Link>
              </li>
              <li>
                <Link
                  href="/cookies"
                  className="text-slate-600 hover:text-[#0088e8] transition-colors"
                >
                  سياسة الكوكيز
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    eraseCookie("cookie_consent");
                    window.location.reload();
                  }}
                  className="text-slate-600 hover:text-[#0088e8] transition-colors text-right"
                >
                  إعدادات الكوكيز
                </button>
              </li>
            </ul>
          </div>

          {/* Contact & payments */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-bold text-[#1c2430]">
              تواصل معنا والدفع الآمن
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2 text-slate-600">
                <Phone className="h-3.5 w-3.5 text-[#0088e8] shrink-0" />
                <span className="font-bold tabular-nums text-[#1c2430]" dir="ltr">
                  8001244010
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Mail className="h-3.5 w-3.5 text-[#0088e8] shrink-0" />
                <span>info@tameeni.com</span>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-1 flex-wrap">
              <div className="bg-white border border-slate-200/90 rounded-lg px-2 py-1 flex items-center justify-center h-7">
                <img src="/mada.jpg" alt="Mada" className="h-3.5 object-contain" />
              </div>
              <div className="bg-white border border-slate-200/90 rounded-lg px-2 py-1 flex items-center justify-center h-7">
                <img src="/visa.svg" alt="VISA" className="h-3 object-contain" />
              </div>
              <div className="bg-white border border-slate-200/90 rounded-lg px-2 py-1 flex items-center justify-center h-7">
                <img src="/mas.svg" alt="Mastercard" className="h-4 object-contain" />
              </div>
              <div className="bg-white border border-slate-200/90 rounded-lg px-2 py-1 flex items-center justify-center h-7">
                <img src="/apple-pay.png" alt="Apple Pay" className="h-3.5 object-contain" />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-5 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500">
          <p className="text-center sm:text-right">
            © تأميني {currentYear}. جميع الحقوق محفوظة — وساطة تأميني للتأمين
            التعاوني
          </p>
          <div className="flex items-center gap-2 text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>بيانات محمية بتشفير SSL 256-bit</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
