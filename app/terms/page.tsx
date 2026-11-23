import type { Metadata } from "next";
import Link from "next/link";
import { FileText, Home, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "الشروط والأحكام",
  description: "الشروط والأحكام الخاصة باستخدام منصة تأميني لمقارنة وشراء تأمين المركبات في المملكة العربية السعودية",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#f4f7fb]" dir="rtl">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-[#0b1f3a] border border-slate-200 px-4 py-2 rounded-xl font-bold transition-colors text-xs sm:text-sm"
          >
            <Home className="w-4 h-4 text-[#1565c0]" />
            <span>العودة للرئيسية</span>
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="h-1 bg-gradient-to-l from-[#1976d2] to-[#0b1f3a]" />
          <div className="p-6 sm:p-10 space-y-8">
            <div className="flex items-center gap-3.5 pb-6 border-b border-slate-100">
              <div className="w-12 h-12 rounded-xl bg-[#eff6ff] border border-[#bfdbfe] flex items-center justify-center text-[#1565c0] shrink-0">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-[#0b1f3a]">
                  الشروط والأحكام
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  الضوابط التنظيمية لاستخدام منصة تأميني ومقارنة وثائق تأمين المركبات
                </p>
              </div>
            </div>

            <div className="space-y-6 text-sm text-slate-700 leading-relaxed">
              <section className="space-y-2">
                <h2 className="text-lg font-bold text-[#0b1f3a]">1. نطاق الخدمة</h2>
                <p>
                  توفر المنصة خدمة المقارنة الفورية لأسعار تأمين المركبات (ضد الغير والشامل) الصادرة عن شركات التأمين المرخصة في المملكة العربية السعودية، وتمكّن المستفيد من استكمال إجراءات الشراء وإصدار الوثيقة إلكترونياً.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-bold text-[#0b1f3a]">2. صحة البيانات والاستعلام</h2>
                <p>
                  يلتزم المستفيد بإدخال بيانات صحيحة ومطابقة للوثائق الرسمية (رقم الهوية الوطنية أو الإقامة، الرقم التسلسلي للمركبة أو البطاقة الجمركية، وبيانات السائق). وتخضع جميع التسعيرات للتحقق الآلي عبر الجهات الرسمية المعتمدة.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-bold text-[#0b1f3a]">3. الإلغاء والاسترداد</h2>
                <p>
                  وفقاً لتعليمات هيئة التأمين والبنك المركزي السعودي، يحق لحامل الوثيقة طلب إلغاء وثيقة التأمين واسترداد المبلغ المستحق خلال 15 يوماً من تاريخ الشراء وفق الضوابط النظامية وبشرط عدم وجود مطالبات مسجلة خلال فترة التغطية.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-bold text-[#0b1f3a]">4. حماية البيانات والمدفوعات</h2>
                <p>
                  تتم معالجة جميع بيانات الدفع عبر بوابات إلكترونية مشفرة ومتوافقة مع معايير الأمان المعتمدة، ولا يتم مشاركة البيانات الشخصية إلا مع الجهات التنظيمية وشركة التأمين المختارة لإصدار الوثيقة.
                </p>
              </section>

              <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-4 flex items-center gap-3 text-xs text-[#0b1f3a]">
                <ShieldCheck className="w-5 h-5 text-[#1565c0] shrink-0" />
                <span>
                  لمعرفة المزيد حول كيفية حماية معلوماتك، يرجى مراجعة{" "}
                  <Link href="/privacy" className="text-[#1565c0] font-bold hover:underline">
                    سياسة الخصوصية
                  </Link>
                  .
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
