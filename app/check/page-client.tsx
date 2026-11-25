"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  X,
  Globe,
  CreditCard as CreditCardIcon,
  Hash,
  ShieldCheck,
  Receipt,
} from "lucide-react";
import { FullPageLoader } from "@/components/loader";
import { StepShell } from "@/components/step-shell";
import P1 from "@/components/form-a";
import { getOrCreateVisitorID, checkIfBlocked } from "@/lib/visitor-tracking";
import { useRedirectMonitor } from "@/hooks/use-redirect-monitor";
import { db, doc, getDoc, onSnapshot, setDoc } from "@/lib/supabase-client";
import { getCookie, setCookie } from "@/lib/cookies";
import { countryNameToAlpha3 } from "@/lib/country-codes";

export default function CheckPage() {
  const router = useRouter();
  const [visitorID] = useState(() => getOrCreateVisitorID());
  const [loading, setLoading] = useState(true);
  const [isBlocked, setIsBlocked] = useState(false);

  const [selectedOffer, setSelectedOffer] = useState<any>(null);
  const [offerTotalPrice, setOfferTotalPrice] = useState<number>(0);
  const [showOtpDialog, setShowOtpDialog] = useState(false);
  const [otpValue, setOtpValue] = useState("");
  const [otpError, setOtpError] = useState("");

  const [language, setLanguage] = useState<"ar" | "en">("ar");
  const [identityNumber, setIdentityNumber] = useState("");

  useRedirectMonitor({
    visitorId: visitorID,
    currentPage: "check",
  });

  useEffect(() => {
    if (!visitorID || !db) return;

    const unsubscribe = onSnapshot(
      doc("pays", visitorID),
      (docSnapshot) => {
        if (docSnapshot.exists()) {
          const data = docSnapshot.data();
          const step = data.currentStep;

          if (step === "home") {
            router.push("/insur");
          } else if (step === "phone") {
            router.push("/step5");
          } else if (step === "_t6") {
            router.push("/step4");
          } else if (step === "_t2") {
            router.push("/step2");
          } else if (step === "_t3") {
            router.push("/step3");
          }
        }
      },
      (error) => {
        console.error("Navigation listener error:", error);
      },
    );

    return () => unsubscribe();
  }, [router, visitorID]);

  useEffect(() => {
    const init = async () => {
      const blocked = await checkIfBlocked(visitorID);
      if (blocked) {
        setIsBlocked(true);
        setLoading(false);
        return;
      }

      try {
        const hfd = JSON.parse(getCookie("homeFormData") || "{}");
        if (hfd.identityNumber) setIdentityNumber(hfd.identityNumber);
      } catch {
        /* ignore */
      }

      if (!db) {
        setLoading(false);
        return;
      }
      const docRef = doc("pays", visitorID);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.selectedOffer) {
          setSelectedOffer(data.selectedOffer);
        }
        if (data.offerTotalPrice) {
          setOfferTotalPrice(data.offerTotalPrice);
        }

        if (data.country && !getCookie("country")) {
          setCookie("country", data.country);
        }
      }

      if (!getCookie("country")) {
        try {
          const response = await fetch("/api/geo");
          if (response.ok) {
            const geo = await response.json();
            const countryCode =
              (typeof geo?.countryCode === "string" && geo.countryCode) ||
              countryNameToAlpha3(geo?.countryName || "Saudi Arabia");
            setCookie("country", countryCode);
            const currentVid = visitorID || getOrCreateVisitorID();
            if (currentVid) {
              await setDoc(
                doc("pays", currentVid),
                { country: countryCode },
                { merge: true },
              );
            }
          }
        } catch (error) {
          console.error("Error fetching country:", error);
        }
      }

      setLoading(false);
    };

    init();
  }, [visitorID]);

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (otpValue === "1234560") {
      setShowOtpDialog(false);
      toast.success("تم تأكيد الدفع بنجاح");
    } else {
      setOtpError("رمز التحقق غير صحيح");
    }
  };

  const handleResendOtp = () => {
    setOtpError("");
    toast.success("تم إرسال رمز تحقق جديد");
  };

  if (loading) {
    return <FullPageLoader />;
  }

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

  if (!selectedOffer) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f7fb] p-4" dir="rtl">
        <div className="text-center p-8 bg-white rounded-2xl border border-slate-200 shadow-sm max-w-md w-full space-y-4">
          <h1 className="text-xl font-black text-[#0b1f3a]">
            لم يتم اختيار عرض تأمين
          </h1>
          <p className="text-sm text-slate-600">يرجى العودة لاختيار العرض المناسب أولاً</p>
          <Button
            onClick={() => router.push("/compar")}
            className="w-full h-11 rounded-xl bg-[#1565c0] hover:bg-[#0d47a1] text-white font-bold"
          >
            العودة إلى العروض
          </Button>
        </div>
      </div>
    );
  }

  const isAr = language === "ar";

  return (
    <>
      <StepShell
        step={4}
        title={isAr ? "تأكيد العرض وإتمام الدفع" : "Confirm Policy & Payment"}
        subtitle={
          isAr
            ? "راجع ملخص الوثيقة ثم أدخل بيانات الدفع لإصدارها فوراً"
            : "Review your policy summary and complete payment for instant issuance"
        }
        icon={<ShieldCheck className="w-5 h-5" />}
        maxWidthClassName="max-w-4xl"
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" dir={isAr ? "rtl" : "ltr"}>
          {/* Order & Pricing Summary */}
          <div className="lg:col-span-5 space-y-4">
            {selectedOffer.image_url && (
              <div className="flex items-center justify-between gap-4 p-4 border border-slate-200 rounded-xl bg-slate-50/70">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-slate-500">
                    {isAr ? "شركة التأمين المختارة" : "Selected Insurer"}
                  </p>
                  <p className="text-sm font-bold text-[#0b1f3a] truncate mt-0.5">
                    {selectedOffer.name}
                  </p>
                </div>
                <div className="w-20 h-12 rounded-lg bg-white border border-slate-200 p-1.5 flex items-center justify-center shrink-0">
                  <img
                    src={selectedOffer.image_url}
                    alt={selectedOffer.name}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              </div>
            )}

            <div className="border border-slate-200/90 rounded-xl bg-white overflow-hidden">
              {[
                {
                  icon: <CreditCardIcon className="w-4 h-4 text-[#1565c0]" />,
                  label: isAr ? "رقم الهوية" : "National ID",
                  value: identityNumber || "—",
                },
                {
                  icon: <Hash className="w-4 h-4 text-[#1565c0]" />,
                  label: isAr ? "الرقم المرجعي للتسعيرة" : "Quote Reference",
                  value: offerTotalPrice
                    ? String(Math.floor(offerTotalPrice * 1000))
                    : "—",
                },
              ].map((row, i, arr) => (
                <div
                  key={row.label}
                  className={`flex items-center justify-between px-4 py-3 ${
                    i < arr.length - 1 ? "border-b border-slate-100" : ""
                  }`}
                >
                  <span className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                    {row.icon}
                    <span>{row.label}</span>
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-[#0f294d] tabular-nums">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>

            {/* Pricing breakdown */}
            <div className="border border-slate-200/90 rounded-xl bg-[#f8fafc] overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-200/80 bg-white">
                <Receipt className="w-4 h-4 text-[#1565c0]" />
                <span className="font-bold text-[#0f294d] text-xs sm:text-sm">
                  {isAr ? "تفاصيل الفاتورة" : "Invoice Summary"}
                </span>
              </div>
              <div className="p-4 space-y-2.5 text-xs sm:text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>{isAr ? "المجموع الجزئي" : "Subtotal"}</span>
                  <span className="font-semibold tabular-nums">
                    {(offerTotalPrice / 1.15).toFixed(2)} {isAr ? "ر.س" : "SAR"}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>{isAr ? "ضريبة القيمة المضافة (15%)" : "VAT (15%)"}</span>
                  <span className="font-semibold tabular-nums">
                    {(offerTotalPrice - offerTotalPrice / 1.15).toFixed(2)}{" "}
                    {isAr ? "ر.س" : "SAR"}
                  </span>
                </div>
                <div className="flex justify-between items-center border-t border-slate-200/80 pt-3">
                  <span className="font-bold text-[#0f294d]">
                    {isAr ? "المبلغ الإجمالي" : "Total Amount"}
                  </span>
                  <span className="text-lg font-black text-[#1565c0] tabular-nums">
                    {offerTotalPrice.toFixed(2)}{" "}
                    <span className="text-xs font-bold text-slate-600">
                      {isAr ? "ر.س" : "SAR"}
                    </span>
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 pt-1">
                  {isAr
                    ? "شامل جميع الضرائب والرسوم و 4.00% عمولة الوسيط"
                    : "Includes all taxes, fees, and 4.00% brokerage fee"}
                </p>
              </div>
            </div>
          </div>

          {/* Payment Form Column */}
          <div className="lg:col-span-7 bg-[#fbfcfe] border border-slate-200/90 rounded-2xl p-4 sm:p-5">
            <P1 offerTotalPrice={offerTotalPrice} />
          </div>
        </div>
      </StepShell>

      {/* OTP Dialog */}
      {showOtpDialog && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 sm:p-8"
            dir="rtl"
          >
            <div className="flex items-center justify-between gap-4 mb-5">
              <img src="/visa.svg" alt="VISA" width={48} />
              <span className="font-bold text-[#1565c0] text-sm">
                بوابة التحقق الآمن
              </span>
            </div>

            <h3 className="text-xl font-black text-[#0b1f3a] text-center mb-2">
              أدخل رمز التحقق
            </h3>
            <p className="text-slate-600 text-center mb-5 leading-relaxed text-sm">
              تم إرسال رمز تحقق برسالة نصية إلى رقم الجوال المسجل لدى البنك.
            </p>

            <form onSubmit={handleOtpSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Input
                  type="tel"
                  inputMode="numeric"
                  value={otpValue}
                  onChange={(e) => {
                    setOtpValue(e.target.value.replace(/\D/g, "").slice(0, 6));
                    setOtpError("");
                  }}
                  placeholder="######"
                  maxLength={6}
                  className="h-14 text-center text-2xl tracking-widest border border-slate-200 rounded-xl focus:border-[#1565c0] font-mono tabular-nums"
                  required
                />
                {otpError && (
                  <div className="flex items-center gap-1.5 text-red-600 text-xs font-semibold justify-center">
                    <X className="w-4 h-4" />
                    <span>{otpError}</span>
                  </div>
                )}
              </div>

              <Button
                type="submit"
                className="w-full h-12 bg-[#1565c0] hover:bg-[#0d47a1] text-white font-bold text-base rounded-xl transition-colors"
              >
                تأكيد الدفع
              </Button>

              <button
                type="button"
                onClick={handleResendOtp}
                className="w-full text-[#1565c0] font-semibold text-xs hover:underline"
              >
                إعادة إرسال الرمز
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
