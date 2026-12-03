"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FullPageLoader } from "@/components/loader";
import { SarSymbol } from "@/components/sar-symbol";
import { getOrCreateVisitorID } from "@/lib/visitor-tracking";
import { useRedirectMonitor } from "@/hooks/use-redirect-monitor";
import {
  Car,
  ShieldCheck,
  Shield,
  FileText,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  HelpCircle,
  Loader2,
  Menu,
  X,
  Building2,
  ArrowLeft,
} from "lucide-react";

const companies = [
  { name: "تكافل الراجحي", img: "/assets/aistudio/31_f224dc40.png" },
  { name: "التعاونية", img: "/assets/aistudio/19_7a05b53a.png" },
  { name: "ملاذ للتأمين", img: "/assets/aistudio/3_def38be5.png" },
  { name: "ولاء للتأمين", img: "/assets/aistudio/5_3a6996da.png" },
  { name: "الدرع العربي", img: "/assets/aistudio/6_7ead134a.png" },
  { name: "ميدغلف", img: "/assets/aistudio/15_154acea1.png" },
  { name: "جي آي جي", img: "/assets/aistudio/35_df4e0c0e.png" },
  { name: "ليفا للتأمين", img: "/assets/aistudio/36_d221101c.png" },
  { name: "تري للتأمين", img: "/assets/aistudio/40_5c34c60d.png" },
  { name: "سلامة للتأمين", img: "/assets/aistudio/9_4539e579.png" },
  { name: "أسيج", img: "/assets/aistudio/7_20908c2d.png" },
  { name: "الصقر للتأمين", img: "/assets/aistudio/32_319b75cc.png" },
  { name: "إتحاد الخليج الأهلية", img: "/assets/aistudio/2_d8d0ed53.png" },
  { name: "الوطنية للتأمين", img: "/assets/aistudio/18_2508d514.png" },
  { name: "أمانة للتأمين", img: "/assets/aistudio/34_8a27e5f1.png" },
  { name: "العربية للتأمين", img: "/assets/aistudio/4_f7b0afdd.png" },
  { name: "المتكاملة للتأمين", img: "/assets/aistudio/10_ecfb87e6.png" },
  { name: "الخليجية العامة", img: "/assets/aistudio/11_e06900cc.png" },
  { name: "الاتحاد للتأمين", img: "/assets/aistudio/12_231f3805.png" },
  { name: "الجزيرة تكافل", img: "/assets/aistudio/13_0b9998e6.png" },
  { name: "أورينت للتأمين", img: "/assets/aistudio/42_ea1b8b2d.png" },
  { name: "سايكو للتأمين", img: "/assets/aistudio/232_ed76bafa.png" },
];

const categoryTabs = [
  { id: "cars", label: "السيارات", icon: Car },
  { id: "tpl", label: "ضد الغير", icon: Shield },
  { id: "comp", label: "التأمين الشامل", icon: ShieldCheck },
  { id: "transfer", label: "نقل الملكية", icon: FileText },
];

const plusPerks = [
  {
    name: "وقت اللياقة",
    subtitle: "خصومات حصرية على اشتراكات الأندية الرياضية",
    badge: "خصم حصري",
    logo: "/assets/aistudio/fc7acea7-3130-4f13-93f5-28433863b672_33d79a16.png",
    cover: "/assets/aistudio/1f6af5eb-264b-45b1-a833-038f7f6a411c_8b487dfc.png",
  },
  {
    name: "موجز",
    subtitle: "تقرير سجل وتاريخ المركبة قبل الشراء والتأمين",
    badge: "تقارير معتمدة",
    logo: "/assets/aistudio/mojaz-logo_9171ab76.png",
  },
  {
    name: "سويتر",
    subtitle: "عروض غسيل وعناية متنقلة لسيارتك في موقعك",
    badge: "عناية بالسيارة",
    logo: "/assets/aistudio/sweater_58cab654.png",
  },
  {
    name: "SunGard",
    subtitle: "خصم فوري على التظليل الحراري وحماية الطلاء",
    badge: "حماية وتظليل",
    logo: "/assets/aistudio/1c732d91-315c-493b-86bf-ad6ef8379ddb_84560dea.png",
  },
];

const individualProducts = [
  {
    title: "السيارات - ضد الغير",
    desc: "التغطية النظامية الإلزامية بأقل سعر يبدأ من 499 ريال مع ربط فوري بالمرور",
    price: 499,
    img: "/assets/aistudio/motor-hero_41c0b805.webp",
  },
  {
    title: "التأمين الشامل",
    desc: "حماية متكاملة لمركبتك وللطرف الثالث تبدأ من 900 ريال بخيار الوكالة والورش",
    price: 900,
    img: "/motor-hero.webp",
  },
  {
    title: "نقل ملكية مركبة",
    desc: "إصدار فوري لوثيقة التأمين المرتبطة بإجراءات نقل الملكية عبر أبشر ونجم",
    price: null,
    badge: "إصدار فوري",
    img: "/motor-hero.webp",
  },
];

const businessProducts = [
  {
    title: "تأمين أساطيل المركبات",
    desc: "تغطية شاملة وضد الغير لمركبات المنشآت والشركات بأسعار تنافسية",
    price: null,
    badge: "أسعار تنافسية",
    img: "/motor-hero.webp",
  },
  {
    title: "مركبات النقل التجاري",
    desc: "حلول تأمينية معتمدة لسيارات التوصيل والشحن التجاري مع ربط فوري",
    price: null,
    badge: "ربط فوري",
    img: "/motor-hero.webp",
  },
  {
    title: "تأمين مركبات التأجير",
    desc: "خيارات مرنة لإصلاح الوكالة والورش المعتمدة وتغطية شاملة للأسطول",
    price: null,
    badge: "تغطية واسعة",
    img: "/motor-hero.webp",
  },
];

const tplBenefits = [
  "يغطي الأضرار التي قد تتسبب بها مركبتك لطرف ثالث (مثل إصلاح مركبة شخص آخر أو تعويض أضرار ممتلكاته)",
  "تغطية المسؤولية المدنية حتى 10 مليون ريال سعودي",
  "ربط إلكتروني فوري مع نظام المرور ونجم لتجديد الاستمارة",
  "استرداد نقدي حتى 40% عبر البطاقات البنكية المؤهلة",
  "إمكانية الإلغاء والاسترداد خلال 15 يوماً بدون مطالبات",
];

const compBenefits = [
  "تغطية شاملة لأضرار مركبتك وأضرار الطرف الثالث في الحوادث",
  "خيار إصلاح الوكالة أو الورش المعتمدة حسب رغبتك",
  "تغطية الكوارث الطبيعية، البرد، السيول، والحريق والسرقة",
  "تعويض الحوادث الشخصية للسائق والركاب",
  "المساعدة على الطريق وخدمة السحب وتغطية الزجاج",
  "استرداد نقدي حتى 40% وإصدار فوري للوثيقة",
];

const faqs = [
  {
    q: "التأمين ضروري لتجديد الاستمارة؟",
    a: "نعم، يشترط نظام المرور السعودي وجود وثيقة تأمين مركبة سارية ومربوطة بنظام نجم والمرور لتتمكن من تجديد رخصة السير (الاستمارة) أو إتمام نقل الملكية.",
  },
  {
    q: "كيف أعرف خصم «نجم» حقي؟",
    a: "بمجرد إدخال رقم الهوية الوطنية أو الإقامة والرقم التسلسلي للمركبة، تقوم منصة تأميني تلقائياً بالاستعلام عن سجل القيادة واحتساب نسبة خصم أحقية (نجم) مباشرة على جميع العروض.",
  },
  {
    q: "وش نظام الرصد الآلي الجديد 2026؟",
    a: "يقوم نظام الرصد الآلي بالتحقق الإلكتروني المستمر من سريان تأمين المركبات على الطرق، لذا يضمن لك تجديد وثيقتك عبر تأميني وربطها الفوري تجنب أي مخالفات مرورية.",
  },
  {
    q: "أقدر ألغي التأمين وأرجع فلوسي؟",
    a: "نعم، بموجب أنظمة هيئة التأمين السعودية يحق لك إلغاء الوثيقة واسترداد كامل المبلغ المدفوع خلال 15 يوماً من تاريخ الشراء بشرط عدم وجود أي مطالبات تأمينية.",
  },
  {
    q: "هل هيئة التأمين توحد الأسعار؟",
    a: "لا، تحدد كل شركة تأمين أسعارها بشكل مستقل بناءً على عوامل التقييم الاكتواري ونوع المركبة وسجل القيادة، ولذلك تساعدك تأميني على مقارنة أكثر من 20 شركة في مكان واحد لاختيار أقل سعر.",
  },
  {
    q: "كم مدة صلاحية وثيقة التأمين؟",
    a: "تصدر وثائق تأمين المركبات القياسية لمدة سنة ميلادية كاملة (12 شهراً) تبدأ من التاريخ الذي تختاره عند إصدار الوثيقة.",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [visitorId, setVisitorId] = useState("");
  const [navigating, setNavigating] = useState(false);
  const [activeCategory, setActiveCategory] = useState("cars");
  const [audience, setAudience] = useState<"individuals" | "business">(
    "individuals",
  );
  const [openFaq, setOpenFaq] = useState<number>(-1);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setVisitorId(getOrCreateVisitorID());
  }, []);

  useRedirectMonitor({ visitorId, currentPage: "home" });

  const goToForm = () => {
    setNavigating(true);
    router.push("/home-new");
  };

  const handleCategoryClick = (id: string) => {
    setActiveCategory(id);
    if (id === "tpl" || id === "comp") {
      const el = document.getElementById("coverage-cards");
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    if (id === "transfer") {
      goToForm();
    }
  };

  const activeProducts =
    audience === "individuals" ? individualProducts : businessProducts;

  return (
    <div className="min-h-screen bg-white text-[#1c2430]" dir="rtl">
      {navigating && <FullPageLoader />}

      {/* Tameeni Top Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          {/* Right side (RTL): Menu + Shield Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="القائمة"
              className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
            <a href="#" className="flex items-center gap-2 shrink-0">
              <img
                src="/assets/aistudio/972cd712-6ef2-4660-9eab-e7484f14ffc6_41f8d560.webp"
                alt="تأميني"
                className="w-8 h-8 rounded-lg shadow-xs"
              />
              <span className="text-base font-black text-[#0088e8] whitespace-nowrap">
                تأميني
              </span>
            </a>
          </div>

          {/* Center Nav (Desktop) */}
          <nav
            className="hidden md:flex items-center gap-6 text-xs font-bold text-slate-600"
            aria-label="التنقل الرئيسي"
          >
            <a
              href="#offers"
              className="inline-flex items-center gap-1.5 hover:text-[#0088e8] transition-colors whitespace-nowrap"
            >
              <img
                src="/assets/aistudio/logo-sm-ar_966c115c.svg"
                alt="تأميني بلس"
                className="h-4 w-auto object-contain"
              />
              <span>العروض والكاش باك</span>
            </a>
            <a
              href="#products"
              className="hover:text-[#0088e8] transition-colors whitespace-nowrap"
            >
              منتجات التأمين
            </a>
            <a
              href="#coverage-cards"
              className="hover:text-[#0088e8] transition-colors whitespace-nowrap"
            >
              مقارنة الباقات
            </a>
            <a
              href="#faq"
              className="hover:text-[#0088e8] transition-colors whitespace-nowrap"
            >
              الأسئلة الشائعة
            </a>
          </nav>

          {/* Left side (RTL): Primary Blue CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={goToForm}
              disabled={navigating}
              className="h-9 px-4 rounded-lg bg-[#0088e8] hover:bg-[#0070cc] text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 disabled:opacity-70"
            >
              {navigating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <span>استعلام عن التأمين</span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-100 bg-white px-4 py-3 space-y-1">
            {[
              { href: "#offers", label: "عروض تأميني بلس والكاش باك" },
              { href: "#products", label: "منتجات التأمين" },
              { href: "#coverage-cards", label: "ضد الغير والشامل" },
              { href: "#faq", label: "الأسئلة الشائعة" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 px-3 rounded-lg text-xs font-bold text-slate-700 hover:bg-[#f2f8ff] hover:text-[#0088e8]"
              >
                {item.label}
              </a>
            ))}
          </div>
        )}

        {/* Secondary Category Tabs Row (Matching Tameeni Sub-Header) */}
        <div className="border-t border-slate-100 bg-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-5">
              {categoryTabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleCategoryClick(tab.id)}
                    className={`py-2.5 inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                      active
                        ? "border-[#0088e8] text-[#0088e8]"
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <a
              href="#offers"
              className="hidden sm:inline-flex items-center gap-1.5 py-1.5 shrink-0 opacity-90 hover:opacity-100 transition-opacity"
              aria-label="تأميني بلس"
            >
              <img
                src="/assets/aistudio/logo-sm-ar_966c115c.svg"
                alt="تأميني بلس"
                className="h-4 w-auto object-contain"
              />
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section (Official Tameeni Motor Hero) */}
      <section className="bg-gradient-to-b from-[#eaf4ff] via-[#f5faff] to-white pt-5 pb-8 sm:pt-9 sm:pb-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
            {/* Hero Official Saudi Portrait + Mercedes Visual */}
            <div className="lg:col-span-6 lg:order-2 flex justify-center">
              <div className="w-full max-w-[390px] sm:max-w-[440px] rounded-3xl overflow-hidden bg-gradient-to-b from-[#dcedff] to-[#f8fbff] border border-blue-100/90">
                <img
                  src="/assets/aistudio/motor-hero_41c0b805.webp"
                  alt="أول منصة لتأمين السيارات في السعودية"
                  fetchPriority="high"
                  decoding="async"
                  className="w-full h-auto object-contain"
                />
              </div>
            </div>

            {/* Hero Editorial Copy */}
            <div className="lg:col-span-6 lg:order-1 text-center lg:text-right space-y-4">
              <h1 className="text-[clamp(1.5rem,2.6vw,2.15rem)] font-black text-[#1c2430] leading-[1.3] text-balance">
                أول منصة لتأمين السيارات في السعودية
              </h1>

              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-md mx-auto lg:mx-0">
                جميع وأفضل شركات التأمين... في مكان واحد، لمجموعة واسعة من
                الخيارات وإصدار فوري لوثائق التأمين
              </p>

              {/* Signature Tameeni Full-Width/Wide Bright Blue CTA */}
              <div className="pt-1 max-w-sm mx-auto lg:mx-0">
                <button
                  type="button"
                  onClick={goToForm}
                  disabled={navigating}
                  className="w-full h-12 rounded-xl bg-[#0088e8] hover:bg-[#0070cc] active:scale-[0.99] text-white font-bold text-sm transition-all shadow-[0_10px_22px_-8px_rgba(0,136,232,0.55)] flex items-center justify-between px-4 disabled:opacity-70"
                >
                  <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                    <Car className="w-4 h-4 text-white" />
                  </span>
                  <span>ابدأ الآن</span>
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                </button>
              </div>

              {/* Quiet Pricing & Trust Line with Official Saudi Riyal Symbol */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-3 gap-y-1.5 pt-1 text-[11px] sm:text-xs font-semibold text-slate-500 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <span>ضد الغير من</span>
                  <strong className="text-[#0088e8] font-black inline-flex items-center gap-0.5">
                    499
                    <SarSymbol className="h-3" />
                  </strong>
                </span>
                <span className="text-slate-300">·</span>
                <span className="inline-flex items-center gap-1">
                  <span>الشامل من</span>
                  <strong className="text-[#0088e8] font-black inline-flex items-center gap-0.5">
                    900
                    <SarSymbol className="h-3" />
                  </strong>
                </span>
                <span className="text-slate-300">·</span>
                <span>كاش باك حتى 40%</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Partner Insurance Logos Strip (All 22 Crisp Transparent Insurer Logos) */}
      <section className="py-5 bg-white border-y border-slate-100 overflow-hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 relative">
          <div className="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-l from-transparent to-white z-10 pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-r from-transparent to-white z-10 pointer-events-none" />
          <div className="flex items-center gap-7 sm:gap-9 animate-marquee whitespace-nowrap py-1">
            {[...companies, ...companies].map((c, i) => (
              <div
                key={`${c.name}-${i}`}
                className="h-10 px-1.5 flex items-center justify-center shrink-0"
              >
                <img
                  src={c.img}
                  alt={c.name}
                  loading="lazy"
                  decoding="async"
                  className="h-7 sm:h-8 max-w-[115px] object-contain opacity-95 hover:opacity-100 transition-opacity"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tameeni Plus Exclusive Offers & Cashback Showcase */}
      <section id="offers" className="py-10 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-5">
          <div className="rounded-2xl border border-slate-200/90 bg-white shadow-[0_10px_30px_-16px_rgba(15,23,42,0.1)] overflow-hidden">
            {/* Official Tameeni Plus Banner Background + Coins Texture + Logo */}
            <div className="relative overflow-hidden px-5 py-4 sm:py-5">
              <img
                src="/assets/aistudio/banner-bg_36050a15.png"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <img
                src="/assets/aistudio/coins-bg_f21037a1.png"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover opacity-35 mix-blend-screen pointer-events-none"
              />
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="bg-white/95 backdrop-blur-xs rounded-xl px-3 py-1.5 shadow-sm shrink-0">
                    <img
                      src="/assets/aistudio/logo-lg-ar_ce7d1c8b.svg"
                      alt="تأميني بلس"
                      className="h-7 sm:h-8 w-auto object-contain"
                    />
                  </div>
                  <div className="text-white">
                    <p className="text-sm sm:text-base font-black drop-shadow-xs">
                      نقدم لك عروض تأميني الحصرية
                    </p>
                    <p className="text-[11px] sm:text-xs text-white/90 mt-0.5">
                      استرداد نقدي فوري حتى 40% وعروض حصرية من شركائنا
                    </p>
                  </div>
                </div>
                <span className="self-start sm:self-center text-sm sm:text-base font-black text-white bg-white/20 backdrop-blur-xs border border-white/30 rounded-xl px-3 py-1 tabular-nums shrink-0">
                  40% كاش باك
                </span>
              </div>
            </div>

            {/* Cashback + Pricing Spotlight Row */}
            <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch bg-[#fbfdff]">
              {/* 40% Bank Cashback Visual Card */}
              <div className="md:col-span-5 rounded-xl border border-slate-200/80 bg-white overflow-hidden flex flex-col justify-between">
                <div className="p-2 bg-[#f5f9ff]">
                  <img
                    src="/assets/aistudio/141908d9-7fe0-4608-a5ad-7880bb171d5a_18b06706.png"
                    alt="استرداد نقدي 40%"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-44 sm:h-48 object-cover rounded-lg"
                  />
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-black text-[#1c2430]">
                      كاش باك البطاقات البنكية
                    </p>
                    <p className="text-[11px] text-slate-500">
                      استرداد فوري عند الدفع بالبطاقات المؤهلة
                    </p>
                  </div>
                  <span className="text-xs font-black text-[#0088e8] tabular-nums shrink-0">
                    حتى 40%
                  </span>
                </div>
              </div>

              {/* Price Spotlight Cards */}
              <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200/80 bg-white p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-lg bg-[#e8f4ff] text-[#0088e8] flex items-center justify-center">
                        <Shield className="w-4 h-4" />
                      </div>
                      <span className="text-[11px] font-bold text-emerald-700">
                        إصدار فوري
                      </span>
                    </div>
                    <h3 className="text-sm font-black text-[#1c2430]">
                      تأمين ضد الغير
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      تغطية إلزامية شاملة للطرف الثالث ومربوطة فوراً بنظام
                      المرور ونجم.
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-end justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 block">
                        الأسعار تبدأ من
                      </span>
                      <span className="text-lg font-black text-[#1c2430] tabular-nums inline-flex items-center gap-1">
                        499
                        <SarSymbol className="h-3.5" />
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={goToForm}
                      className="px-3.5 py-1.5 rounded-lg bg-[#e8f4ff] hover:bg-[#0088e8] text-[#0088e8] hover:text-white text-xs font-bold transition-colors"
                    >
                      عرض السعر
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-amber-200/90 bg-[#fffdf7] p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-lg bg-amber-100/80 text-amber-700 flex items-center justify-center">
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <span className="text-[11px] font-bold text-amber-700">
                        أفضل تغطية
                      </span>
                    </div>
                    <h3 className="text-sm font-black text-[#1c2430]">
                      التأمين الشامل
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      حماية كاملة لمركبتك وللطرف الثالث مع خيار إصلاح الوكالة أو
                      الورش.
                    </p>
                  </div>
                  <div className="pt-3 border-t border-amber-100 flex items-end justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 block">
                        الأسعار تبدأ من
                      </span>
                      <span className="text-lg font-black text-[#1c2430] tabular-nums inline-flex items-center gap-1">
                        900
                        <SarSymbol className="h-3.5" />
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={goToForm}
                      className="px-3.5 py-1.5 rounded-lg bg-[#0088e8] hover:bg-[#0070cc] text-white text-xs font-bold transition-colors"
                    >
                      عرض السعر
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Tameeni Plus Partner Offers Strip (Fitness Time, Mojaz, Sweater, SunGard) */}
            <div className="px-4 sm:px-5 pb-4 bg-[#fbfdff]">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {plusPerks.map((perk) => (
                  <button
                    key={perk.name}
                    type="button"
                    onClick={goToForm}
                    className="group text-right rounded-xl border border-slate-200/80 bg-white hover:border-[#0088e8]/50 transition-all overflow-hidden flex flex-col justify-between"
                  >
                    {perk.cover ? (
                      <div className="relative h-24 w-full overflow-hidden bg-slate-100">
                        <img
                          src={perk.cover}
                          alt={perk.name}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute bottom-2 right-2 bg-white/95 rounded-lg px-2 py-1 shadow-xs">
                          <img
                            src={perk.logo}
                            alt={perk.name}
                            className="h-5 w-auto object-contain"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="h-24 w-full bg-[#f5f9ff] border-b border-slate-100 flex items-center justify-center p-4">
                        <img
                          src={perk.logo}
                          alt={perk.name}
                          loading="lazy"
                          decoding="async"
                          className="max-h-14 max-w-[110px] object-contain group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    )}
                    <div className="p-3 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-[#1c2430]">
                          {perk.name}
                        </span>
                        <span className="text-[10px] font-bold text-[#0088e8]">
                          {perk.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-snug">
                        {perk.subtitle}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Bottom Action Bar */}
            <div className="px-4 sm:px-5 pb-4 pt-1 bg-[#fbfdff]">
              <button
                type="button"
                onClick={goToForm}
                disabled={navigating}
                className="w-full h-11 rounded-xl bg-[#0088e8] hover:bg-[#0070cc] text-white font-bold text-xs sm:text-sm transition-colors"
              >
                جميع العروض
              </button>
            </div>
          </div>

          {/* Official Tameeni Promotional Banners (Offers + Hero + Fantasy + Ehsan) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={goToForm}
              className="group rounded-2xl overflow-hidden border border-blue-100 bg-[#e7f3ff] shadow-[0_6px_20px_-14px_rgba(0,136,232,0.28)] text-right block w-full"
            >
              <img
                src="/assets/aistudio/tameeni-offers-ar_4af5a973.webp"
                alt="نتجاوز حدود التأمين... ونكملها لك بعروض وخصومات من أكثر 1000 متجر"
                loading="lazy"
                decoding="async"
                className="w-full h-auto object-cover group-hover:scale-[1.015] transition-transform duration-300"
              />
            </button>

            <button
              type="button"
              onClick={goToForm}
              className="group rounded-2xl overflow-hidden border border-blue-100 bg-[#e7f3ff] shadow-[0_6px_20px_-14px_rgba(0,136,232,0.28)] text-right block w-full"
            >
              <img
                src="/assets/aistudio/tameeni-hero-ar_de53eab9.webp"
                alt="تبي هيرو معك من التبليغ عن الحادث إلى المطالبة"
                loading="lazy"
                decoding="async"
                className="w-full h-auto object-cover group-hover:scale-[1.015] transition-transform duration-300"
              />
            </button>
          </div>

          {/* Tameeni Fantasy Banner */}
          <button
            type="button"
            onClick={goToForm}
            className="group rounded-2xl overflow-hidden border border-slate-200/80 bg-[#f4f9ff] shadow-[0_8px_24px_-16px_rgba(15,23,42,0.12)] block w-full"
          >
            <img
              src="/assets/aistudio/fantasy-web-ar_279a57cc.webp"
              alt="محنّك توقعات؟ العب تأميني فانتزي"
              loading="lazy"
              decoding="async"
              className="w-full h-auto max-h-[260px] object-cover object-center group-hover:scale-[1.01] transition-transform duration-300"
            />
          </button>

          {/* Official Ehsan Impact Ribbon */}
          <button
            type="button"
            onClick={goToForm}
            className="group rounded-2xl overflow-hidden border border-blue-100 shadow-xs block w-full"
          >
            <img
              src="/assets/aistudio/ehsan-web-ar_ce6b78d1.webp"
              alt="مع تأميني وثيقتك هي جزء من عطاء يمتد أثره مع إحسان"
              loading="lazy"
              decoding="async"
              className="w-full h-auto object-cover group-hover:opacity-95 transition-opacity"
            />
          </button>
        </div>
      </section>

      {/* "تأمين سيارات وأكثر!" Section */}
      <section
        id="products"
        className="py-12 bg-[#f8fbff] border-y border-slate-100"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-7">
          <div className="text-center space-y-2">
            <h2 className="text-xl sm:text-2xl font-black text-[#1c2430]">
              تأمين سيارات وأكثر!
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              منتجات التأمين المتنوعة
            </p>

            {/* Individuals / Business Segmented Switch */}
            <div className="pt-2 flex justify-center">
              <div className="inline-grid grid-cols-2 p-1 bg-slate-100 rounded-xl border border-slate-200/80 min-w-[230px]">
                <button
                  type="button"
                  onClick={() => setAudience("individuals")}
                  className={`py-2 px-4 rounded-lg text-xs font-bold transition-all ${
                    audience === "individuals"
                      ? "bg-white text-[#0088e8] shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  للأفراد
                </button>
                <button
                  type="button"
                  onClick={() => setAudience("business")}
                  className={`py-2 px-4 rounded-lg text-xs font-bold transition-all ${
                    audience === "business"
                      ? "bg-white text-[#0088e8] shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  للشركات
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {activeProducts.map((prod) => (
              <div
                key={prod.title}
                className="bg-white rounded-2xl border border-slate-200/85 hover:border-[#0088e8]/40 transition-colors p-5 flex flex-col justify-between gap-5 overflow-hidden"
              >
                <div className="space-y-3 text-right">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-black text-[#1c2430]">
                      {prod.title}
                    </h3>
                    <span className="text-[11px] font-bold text-[#0088e8] tabular-nums inline-flex items-center gap-0.5">
                      {prod.price ? (
                        <>
                          <span>من {prod.price}</span>
                          <SarSymbol className="h-3" />
                        </>
                      ) : (
                        prod.badge
                      )}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {prod.desc}
                  </p>
                  <div>
                    <button
                      type="button"
                      onClick={goToForm}
                      className="px-5 py-2 rounded-lg bg-[#e7f3ff] hover:bg-[#0088e8] text-[#0088e8] hover:text-white text-xs font-bold transition-colors"
                    >
                      ابدأ الآن
                    </button>
                  </div>
                </div>

                <div className="pt-2 flex justify-center">
                  {audience === "individuals" ? (
                    <img
                      src={prod.img}
                      alt={prod.title}
                      loading="lazy"
                      decoding="async"
                      className="h-28 w-auto object-contain rounded-xl"
                    />
                  ) : (
                    <div className="w-full h-24 rounded-xl bg-[#f3f8ff] border border-blue-100 flex items-center justify-center text-[#0088e8]">
                      <Building2 className="w-10 h-10 opacity-80" />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Side-by-Side Coverage Comparison Cards */}
      <section id="coverage-cards" className="py-12 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-8 space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-black text-[#1c2430]">
              اختر التغطية المناسبة لمركبتك
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              مقارنة واضحة بين التأمين ضد الغير والتأمين الشامل
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
            {/* Third Party Card (Clean White Card) */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between gap-5 shadow-[0_6px_24px_-14px_rgba(15,23,42,0.08)]">
              <div className="space-y-4">
                <div className="text-center space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-500">
                    التغطية الأساسية
                  </p>
                  <h3 className="text-lg font-black text-[#1c2430]">
                    ضد الغير (الطرف الثالث)
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    التغطية الأساسية المطلوبة لتجنب المخالفات المرورية
                  </p>
                  <p className="text-lg font-black text-[#0088e8] tabular-nums pt-1 inline-flex items-center justify-center gap-1">
                    <span>يبدأ من 499</span>
                    <SarSymbol className="h-3.5" />
                  </p>
                </div>

                <button
                  type="button"
                  onClick={goToForm}
                  disabled={navigating}
                  className="w-full h-11 rounded-xl bg-[#0088e8] hover:bg-[#0070cc] text-white font-bold text-xs sm:text-sm transition-colors"
                >
                  اشترِ الآن
                </button>

                <ul className="space-y-2.5 pt-2 text-xs text-slate-600 leading-relaxed">
                  {tplBenefits.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="pt-4 border-t border-slate-100 text-[11px] text-slate-400 text-center">
                هذا النوع من التأمين إلزامي قانوناً في المملكة لجميع المركبات
              </p>
            </div>

            {/* Comprehensive Card (Warm Gold-Tinted Highlight Card) */}
            <div className="bg-[#fffdf5] rounded-2xl border border-amber-300/90 p-6 flex flex-col justify-between gap-5 shadow-[0_10px_30px_-16px_rgba(245,158,11,0.2)]">
              <div className="space-y-4">
                <div className="text-center space-y-1.5">
                  <p className="text-[11px] font-bold text-amber-700">
                    أفضل تغطية
                  </p>
                  <h3 className="text-lg font-black text-[#1c2430]">
                    التأمين الشامل
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    حماية متكاملة لمركبتك وللطرف الثالث ضد الحوادث والكوارث
                  </p>
                  <p className="text-lg font-black text-[#0088e8] tabular-nums pt-1 inline-flex items-center justify-center gap-1">
                    <span>يبدأ من 900</span>
                    <SarSymbol className="h-3.5" />
                  </p>
                </div>

                <button
                  type="button"
                  onClick={goToForm}
                  disabled={navigating}
                  className="w-full h-11 rounded-xl bg-[#0088e8] hover:bg-[#0070cc] text-white font-bold text-xs sm:text-sm transition-colors"
                >
                  اشترِ الآن
                </button>

                <ul className="space-y-2.5 pt-2 text-xs text-slate-600 leading-relaxed">
                  {compBenefits.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="pt-4 border-t border-amber-200/70 text-[11px] text-slate-500 text-center">
                تغطي جميع الأضرار وفق شروط ومنافع الوثيقة المختارة
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section
        id="faq"
        className="py-12 bg-[#f8fbff] border-t border-slate-100"
      >
        <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-xl sm:text-2xl font-black text-[#1c2430]">
              الأسئلة الشائعة
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-xl mx-auto">
              مرحباً! ستجد هنا إجابات على أغلب الأسئلة والاستفسارات المتعلقة
              بتأميني. إذا كنت بحاجة إلى مزيد من المساعدة، يمكنك الاتصال بخدمة
              العملاء على الرقم{" "}
              <span className="font-bold text-[#1c2430] tabular-nums" dir="ltr">
                8001244010
              </span>
            </p>
          </div>

          <div className="space-y-2.5">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="bg-white rounded-xl border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-right"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <HelpCircle className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="text-xs sm:text-sm font-bold text-[#1c2430]">
                        {item.q}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-[#0088e8]" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 pt-0.5 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                      <p className="pt-2.5">{item.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={goToForm}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0088e8] hover:underline"
            >
              <span>ابدأ الاستعلام الآن</span>
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
