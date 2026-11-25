"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Globe,
  ShoppingCart,
  ShieldCheck,
  Info,
  Check,
  Award,
  Search,
  ArrowUpDown,
} from "lucide-react";
import { FullPageLoader } from "@/components/loader";
import { StepShell } from "@/components/step-shell";
import { SarSymbol } from "@/components/sar-symbol";
import { getOrCreateVisitorID, checkIfBlocked } from "@/lib/visitor-tracking";
import { useRedirectMonitor } from "@/hooks/use-redirect-monitor";
import { addData, safeJsonStringify } from "@/lib/supabase-client";
import { offerData } from "@/lib/offer-data";
import { setCookie } from "@/lib/cookies";

export default function ComparisonPage() {
  const router = useRouter();
  const [visitorID] = useState(() => getOrCreateVisitorID());
  const [loading, setLoading] = useState(true);
  const [isBlocked, setIsBlocked] = useState(false);

  const [selectedFeatures, setSelectedFeatures] = useState<
    Record<string, string[]>
  >({});
  const [offersTab, setOffersTab] = useState<
    "comprehensive" | "against-others"
  >("against-others");
  const [language, setLanguage] = useState<"ar" | "en">("ar");
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"price" | "benefits">("price");

  useRedirectMonitor({ visitorId: visitorID, currentPage: "compar" });

  useEffect(() => {
    const init = async () => {
      const blocked = await checkIfBlocked(visitorID);
      if (blocked) {
        setIsBlocked(true);
        setLoading(false);
        return;
      }
      setLoading(false);
    };
    init();
  }, [visitorID]);

  const toggleFeature = (offerId: string, featureId: string) => {
    setSelectedFeatures((prev) => {
      const current = prev[offerId] || [];
      return current.includes(featureId)
        ? { ...prev, [offerId]: current.filter((id) => id !== featureId) }
        : { ...prev, [offerId]: [...current, featureId] };
    });
  };

  const calculateOfferTotal = (
    offer: (typeof offerData)[0],
    selFeatures: string[] = [],
  ) => {
    const mainPrice = Number.parseFloat(offer.main_price);
    const featuresPrice = offer.extra_features
      .filter((f) => selFeatures.includes(f.id))
      .reduce((s, f) => s + f.price, 0);
    const expensesTotal = offer.extra_expenses.reduce((s, e) => s + e.price, 0);
    return mainPrice + featuresPrice + expensesTotal;
  };

  const filteredOffers = offerData
    .filter((o) => o.type === offersTab)
    .filter((o) =>
      searchQuery.trim()
        ? o.company.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
        : true,
    )
    .sort((a, b) => {
      if (sortBy === "benefits") {
        const diff = b.extra_features.length - a.extra_features.length;
        if (diff !== 0) return diff;
      }
      return calculateOfferTotal(a) - calculateOfferTotal(b);
    });

  const handleSelectOffer = async (offer: (typeof offerData)[0]) => {
    if (selectingId) return;
    setSelectingId(offer.id);
    const selFeatures = selectedFeatures[offer.id] || [];
    const totalPrice = calculateOfferTotal(offer, selFeatures);
    const finalPrice = Number.parseFloat(totalPrice.toFixed(2));
    const comparData = {
      selectedOffer: {
        name: offer.company.name,
        image_url: offer.company.image_url,
        type: offer.type,
        extra_features: offer.extra_features.filter((f) =>
          selFeatures.includes(f.id),
        ),
      },
      offerTotalPrice: finalPrice,
      selectedFeatures: selFeatures,
    };
    setCookie("comparFormData", safeJsonStringify(comparData));
    const currentVid = visitorID || getOrCreateVisitorID();
    await addData({
      id: currentVid,
      ...comparData,
      currentStep: 4,
      currentPage: "check",
      comparCompletedAt: new Date().toISOString(),
    });
    router.push("/check");
  };

  if (loading) return <FullPageLoader />;

  if (isBlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f7fb] p-4" dir="rtl">
        <div className="text-center p-8 bg-white rounded-2xl border border-slate-200 shadow-sm max-w-md w-full">
          <h1 className="text-2xl font-black text-red-600 mb-3">
            تم حظر الوصول
          </h1>
          <p className="text-sm text-slate-600">عذراً، تم حظر وصولك إلى هذه الخدمة.</p>
        </div>
      </div>
    );
  }

  const isAr = language === "ar";

  return (
    <StepShell
      step={3}
      title={isAr ? "عروض التأمين المتاحة" : "Available Insurance Offers"}
      subtitle={
        isAr
          ? "قارن بين الشركات المعتمدة واختر العرض الأنسب لمركبتك"
          : "Compare licensed insurers and choose the policy that fits your vehicle"
      }
      icon={<ShieldCheck className="w-5 h-5" />}
      maxWidthClassName="max-w-3xl"
      headerAction={
        <button
          type="button"
          onClick={() => setLanguage(isAr ? "en" : "ar")}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-bold text-[#0b1f3a] transition-colors whitespace-nowrap"
        >
          <Globe className="h-3.5 w-3.5 text-[#1565c0]" />
          <span>{isAr ? "EN" : "AR"}</span>
        </button>
      }
    >
      {/* SAMA / IA Regulatory Notice */}
      <div
        className="bg-blue-50/80 border border-blue-200 rounded-xl p-3.5 flex items-start gap-2.5 text-[#0b1f3a] text-xs leading-relaxed"
        dir={isAr ? "rtl" : "ltr"}
      >
        <Info className="w-4 h-4 text-[#1565c0] shrink-0 mt-0.5" />
        <p>
          {isAr
            ? "بموجب تعليمات البنك المركزي السعودي وهيئة التأمين، يحق لحامل الوثيقة إلغاء الوثيقة واسترداد كامل المبلغ المدفوع خلال 15 يوماً من تاريخ الشراء، بشرط عدم حدوث أي مطالبات خلال هذه الفترة."
            : "Under Saudi Insurance Authority rules, policyholders may cancel and receive a full refund within 15 days of purchase provided no claims have occurred."}
        </p>
      </div>

      {/* Coverage Segmented Tabs */}
      <div dir={isAr ? "rtl" : "ltr"}>
        <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200/80">
          <button
            type="button"
            onClick={() => setOffersTab("against-others")}
            className={`py-2 px-3 rounded-lg font-bold text-xs sm:text-sm transition-all flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 ${
              offersTab === "against-others"
                ? "bg-[#0088e8] text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>{isAr ? "تأمين ضد الغير" : "Third Party"}</span>
            <span
              className={`text-[11px] font-semibold tabular-nums inline-flex items-center gap-0.5 ${
                offersTab === "against-others"
                  ? "text-blue-100"
                  : "text-slate-400"
              }`}
            >
              {isAr ? (
                <>
                  <span>من 499</span>
                  <SarSymbol className={offersTab === "against-others" ? "h-2.5 brightness-0 invert" : "h-2.5 opacity-60"} />
                </>
              ) : (
                "From 499 SAR"
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setOffersTab("comprehensive")}
            className={`py-2 px-3 rounded-lg font-bold text-xs sm:text-sm transition-all flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 ${
              offersTab === "comprehensive"
                ? "bg-[#0088e8] text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>{isAr ? "التأمين الشامل" : "Comprehensive"}</span>
            <span
              className={`text-[11px] font-semibold tabular-nums inline-flex items-center gap-0.5 ${
                offersTab === "comprehensive"
                  ? "text-blue-100"
                  : "text-slate-400"
              }`}
            >
              {isAr ? (
                <>
                  <span>من 900</span>
                  <SarSymbol className={offersTab === "comprehensive" ? "h-2.5 brightness-0 invert" : "h-2.5 opacity-60"} />
                </>
              ) : (
                "From 900 SAR"
              )}
            </span>
          </button>
        </div>
      </div>

      {/* Search & Sort Controls */}
      <div
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1"
        dir={isAr ? "rtl" : "ltr"}
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isAr ? "ابحث باسم شركة التأمين..." : "Filter by insurer name..."
            }
            className="w-full h-10 rounded-xl border border-slate-200 bg-white pr-10 pl-3 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#1565c0] focus:outline-none transition-colors"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80 shrink-0">
          <button
            type="button"
            onClick={() => setSortBy("price")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all inline-flex items-center gap-1.5 whitespace-nowrap ${
              sortBy === "price"
                ? "bg-white text-[#1565c0] shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>{isAr ? "الأقل سعراً" : "Lowest Price"}</span>
          </button>
          <button
            type="button"
            onClick={() => setSortBy("benefits")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
              sortBy === "benefits"
                ? "bg-white text-[#1565c0] shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {isAr ? "الأكثر مزايا" : "Most Benefits"}
          </button>
        </div>
      </div>

      {/* Offers count */}
      <div
        className="flex items-center justify-between text-xs font-semibold text-slate-500"
        dir={isAr ? "rtl" : "ltr"}
      >
        <span className="tabular-nums">
          {isAr
            ? `عرض ${filteredOffers.length} عروض متاحة`
            : `Showing ${filteredOffers.length} available offers`}
        </span>
        <span>{isAr ? "الأسعار شاملة ضريبة القيمة المضافة" : "VAT included"}</span>
      </div>

      {/* Empty Search State */}
      {filteredOffers.length === 0 && (
        <div className="text-center py-10 px-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2.5">
          <p className="text-sm font-bold text-[#0f294d]">
            {isAr ? "لا توجد شركات مطابقة للبحث" : "No matching insurers found"}
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="text-xs font-bold text-[#1565c0] hover:underline"
          >
            {isAr ? "عرض جميع الشركات" : "Reset search"}
          </button>
        </div>
      )}

      {/* Offers List */}
      <div className="space-y-4">
        {filteredOffers.map((offer, index) => {
          const selFeatures = selectedFeatures[offer.id] || [];
          const totalPrice = calculateOfferTotal(offer, selFeatures);
          const typeLabel =
            offer.type === "against-others"
              ? isAr
                ? "ضد الغير"
                : "Third Party"
              : isAr
                ? "شامل"
                : "Comprehensive";
          const isBestPrice = index === 0;
          const isSelecting = selectingId === offer.id;

          return (
            <div
              key={offer.id}
              className={`bg-white rounded-2xl border transition-all duration-200 overflow-hidden hover:shadow-[0_14px_34px_-14px_rgba(21,101,192,0.16)] ${
                isBestPrice
                  ? "border-[#1565c0]/45 shadow-[0_12px_30px_-14px_rgba(21,101,192,0.16)]"
                  : "border-slate-200/90 hover:border-slate-300"
              }`}
              dir={isAr ? "rtl" : "ltr"}
            >
              {isBestPrice && (
                <div className="bg-gradient-to-l from-[#0d47a1] to-[#1565c0] px-4 py-1.5 flex items-center gap-1.5 text-[11px] font-bold text-white">
                  <Award className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>{isAr ? "أفضل سعر متاح حالياً" : "Lowest Price Available"}</span>
                </div>
              )}

              {/* Company Header */}
              <div className="p-4 sm:p-5 flex items-center justify-between gap-4 border-b border-slate-100">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-20 h-14 flex items-center justify-center shrink-0 p-1.5 bg-white border border-slate-200 rounded-xl">
                    <img
                      src={offer.company.image_url || "/placeholder.svg"}
                      alt={offer.company.name}
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-lg font-bold text-[#0b1f3a] leading-snug truncate">
                      {offer.company.name}
                    </h3>
                    <p className="text-xs font-medium text-slate-500 mt-0.5">
                      {typeLabel} · {isAr ? "وثيقة معتمدة وفورية" : "Verified & Instant"}
                    </p>
                  </div>
                </div>

                {/* Quick Price Display on Desktop */}
                <div className="hidden sm:block text-left shrink-0" dir={isAr ? "rtl" : "ltr"}>
                  <p className="text-[11px] font-semibold text-slate-500">
                    {isAr ? "الإجمالي شامل الضريبة" : "Total incl. VAT"}
                  </p>
                  <p className="text-xl font-black text-[#0088e8] tabular-nums leading-tight inline-flex items-center gap-1">
                    <span>{totalPrice.toFixed(2)}</span>
                    {isAr ? (
                      <SarSymbol className="h-3.5" />
                    ) : (
                      <span className="text-xs font-bold text-slate-600">SAR</span>
                    )}
                  </p>
                </div>
              </div>

              {/* Features & Expenses */}
              <div className="p-4 sm:p-5 space-y-3 bg-slate-50/40">
                {offer.extra_features.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-slate-700">
                      {isAr ? "مزايا ومنافع إضافية اختيارية" : "Optional Add-on Benefits"}
                    </p>
                    <div className="space-y-2">
                      {offer.extra_features.map((feature) => {
                        const checked = selFeatures.includes(feature.id);
                        return (
                          <label
                            key={feature.id}
                            htmlFor={`${offer.id}-${feature.id}`}
                            className={`flex items-start justify-between gap-3 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                              checked
                                ? "bg-blue-50/70 border-[#1565c0]/40"
                                : "bg-white border-slate-200/80 hover:border-slate-300"
                            }`}
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <span
                                className={`mt-0.5 w-4 h-4 rounded flex-shrink-0 flex items-center justify-center border transition-colors ${
                                  checked
                                    ? "bg-[#1565c0] border-[#1565c0] text-white"
                                    : "bg-white border-slate-300"
                                }`}
                              >
                                {checked && <Check className="w-3 h-3" strokeWidth={3} />}
                              </span>
                              <span className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                                {feature.content}
                              </span>
                            </div>
                            {feature.price > 0 && (
                              <span className="text-xs font-bold text-[#1565c0] tabular-nums shrink-0">
                                +{feature.price} {isAr ? "ر.س" : "SAR"}
                              </span>
                            )}
                            <input
                              type="checkbox"
                              id={`${offer.id}-${feature.id}`}
                              checked={checked}
                              onChange={() => toggleFeature(offer.id, feature.id)}
                              className="sr-only"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {offer.extra_expenses.length > 0 && (
                  <div className="pt-2 border-t border-dashed border-slate-200 space-y-1">
                    {offer.extra_expenses.map((expense) => (
                      <div
                        key={expense.id}
                        className="flex justify-between items-center text-xs text-slate-500"
                      >
                        <span>{expense.reason}</span>
                        <span className="font-bold text-slate-700 tabular-nums">
                          {expense.price} {isAr ? "ر.س" : "SAR"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Bar */}
              <div className="p-4 sm:px-5 sm:py-4 bg-white border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center justify-between sm:justify-start gap-4">
                  <div className="sm:hidden">
                    <p className="text-[11px] font-semibold text-slate-500">
                      {isAr ? "الإجمالي" : "Total"}
                    </p>
                    <p className="text-xl font-black text-[#0088e8] tabular-nums inline-flex items-center gap-1">
                      <span>{totalPrice.toFixed(2)}</span>
                      {isAr ? (
                        <SarSymbol className="h-3.5" />
                      ) : (
                        <span className="text-xs font-bold text-slate-700">SAR</span>
                      )}
                    </p>
                  </div>
                  <Link
                    href="/terms"
                    className="text-xs font-semibold text-slate-500 hover:text-[#0088e8] underline underline-offset-4"
                  >
                    {isAr ? "الشروط والأحكام" : "Terms & Conditions"}
                  </Link>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectOffer(offer)}
                  disabled={selectingId !== null}
                  className="w-full sm:w-auto sm:min-w-[165px] h-10 px-5 bg-[#0088e8] hover:bg-[#0070cc] text-white font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>
                    {isSelecting
                      ? isAr
                        ? "جاري التحويل..."
                        : "Proceeding..."
                      : isAr
                        ? "اشترِ الآن"
                        : "Buy Now"}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </StepShell>
  );
}
