"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { StepShell } from "@/components/step-shell";
import { getOrCreateVisitorID } from "@/lib/visitor-tracking";
import { useRedirectMonitor } from "@/hooks/use-redirect-monitor";
import { addData, safeJsonStringify } from "@/lib/supabase-client";
import { csrfFetch } from "@/lib/csrf";
import {
  Loader2,
  Car,
  ChevronDown,
  CreditCard,
  User,
  CheckCircle2,
  RefreshCw,
  FileText,
  Container,
  Percent,
  ShieldCheck,
  AlertCircle,
  Search,
} from "lucide-react";
import { VehicleDropdownOption } from "@/lib/v-types";
import { setCookie } from "@/lib/cookies";

function validateSaudiId(id: string): { valid: boolean; error: string } {
  const cleanId = id.replace(/\s/g, "");
  if (!/^\d{10}$/.test(cleanId))
    return { valid: false, error: "رقم الهوية يجب أن يتكون من 10 أرقام" };
  if (!/^[12]/.test(cleanId))
    return { valid: false, error: "رقم الهوية يجب أن يبدأ بـ 1 أو 2" };
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    let digit = Number.parseInt(cleanId[i]);
    if ((10 - i) % 2 === 0) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  if (sum % 10 !== 0) return { valid: false, error: "رقم الهوية غير صحيح" };
  return { valid: true, error: "" };
}

function generateCaptcha() {
  return Array.from({ length: 4 }, () => Math.floor(Math.random() * 10)).join(
    " ",
  );
}

const CAPTCHA_COLORS = ["#dc2626", "#1565c0", "#059669", "#d97706"];

export default function Home() {
  const router = useRouter();
  const [visitorID] = useState(() => getOrCreateVisitorID());
  useRedirectMonitor({ visitorId: visitorID, currentPage: "home-new" });
  const [identityNumber, setIdentityNumber] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [documentType, setDocumentType] = useState("استمارة");
  const [serialNumber, setSerialNumber] = useState("");
  const [insuranceType, setInsuranceType] = useState("تجديد استمارة");
  const [buyerName, setBuyerName] = useState("");
  const [buyerIdNumber, setBuyerIdNumber] = useState("");
  const [identityNumberError, setIdentityNumberError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [vehicleOptions, setVehicleOptions] = useState<VehicleDropdownOption[]>(
    [],
  );
  const [isLoadingVehicles, setIsLoadingVehicles] = useState(false);
  const [selectedVehicle, setSelectedVehicle] =
    useState<VehicleDropdownOption | null>(null);
  const [serialFieldFocused, setSerialFieldFocused] = useState(false);
  const [captchaText, setCaptchaText] = useState("3 5 1 9");
  const [captchaInput, setCaptchaInput] = useState("");
  const [captchaError, setCaptchaError] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const formMountedAtRef = useRef<number>(0);

  useEffect(() => {
    setCaptchaText(generateCaptcha());
    formMountedAtRef.current = Date.now();
  }, []);

  const fetchVehicles = useCallback(async (nin: string) => {
    if (!validateSaudiId(nin).valid) {
      setVehicleOptions([]);
      return;
    }
    setIsLoadingVehicles(true);
    setVehicleOptions([]);
    try {
      const res = await csrfFetch(`/api/vehicles/${nin}`);
      const data = await res.json();
      if (data.success && data.vehicles?.length > 0) {
        const options: VehicleDropdownOption[] = data.vehicles.map(
          (v: any) => ({
            value:
              v.sequenceNumber || v.SequenceNumber || String(v.vehicleId || ""),
            label:
              `${v.sequenceNumber || v.SequenceNumber || ""} - ${v.vehicleMaker || v.VehicleMaker || ""} ${v.vehicleModel || v.VehicleModel || ""} ${v.modelYear || v.ModelYear || ""}`.trim(),
            vehicle: v,
          }),
        );
        setVehicleOptions(options);
        setSerialFieldFocused(true);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingVehicles(false);
    }
  }, []);

  useEffect(() => {
    if (identityNumber.length === 10 && /^\d{10}$/.test(identityNumber))
      fetchVehicles(identityNumber);
    else {
      setVehicleOptions([]);
      setSelectedVehicle(null);
    }
  }, [identityNumber, fetchVehicles]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (honeypot.trim().length > 0) {
      return;
    }
    if (formMountedAtRef.current > 0 && Date.now() - formMountedAtRef.current < 800) {
      setCaptchaError(true);
      setCaptchaText(generateCaptcha());
      setCaptchaInput("");
      return;
    }
    const v = validateSaudiId(identityNumber);
    if (!v.valid) {
      setIdentityNumberError(v.error);
      return;
    }
    const captchaClean = captchaText.replace(/\s/g, "");
    if (captchaInput !== captchaClean) {
      setCaptchaError(true);
      return;
    }
    setSubmitting(true);
    try {
      setCookie(
        "homeFormData",
        safeJsonStringify({
          identityNumber,
          ownerName,
          phoneNumber,
          documentType,
          serialNumber,
          insuranceType,
          buyerName,
          buyerIdNumber,
          selectedVehicle: selectedVehicle
            ? { value: selectedVehicle.value, label: selectedVehicle.label }
            : null,
          timestamp: new Date().toISOString(),
        }),
      );
      const currentVid = visitorID || getOrCreateVisitorID();
      await addData({
        id: currentVid,
        identityNumber,
        ownerName,
        phoneNumber,
        documentType,
        serialNumber,
        insuranceType,
        buyerName: insuranceType === "نقل ملكية" ? buyerName : "",
        buyerIdNumber: insuranceType === "نقل ملكية" ? buyerIdNumber : "",
        selectedVehicle: selectedVehicle
          ? { value: selectedVehicle.value, label: selectedVehicle.label }
          : null,
        currentStep: 2,
        currentPage: "insur",
      });
    } catch (e) {
      console.error(e);
    }
    router.push("/insur");
  };

  const refreshCaptcha = () => {
    setCaptchaText(generateCaptcha());
    setCaptchaInput("");
    setCaptchaError(false);
  };

  return (
    <StepShell
      step={1}
      title="الاستعلام عن عروض التأمين"
      subtitle="أدخل بيانات المالك والمركبة لعرض أسعار أكثر من 20 شركة تأمين فوراً"
      icon={<Car className="w-5 h-5" />}
      maxWidthClassName="max-w-lg"
    >
      {/* Promo strip */}
      <div className="rounded-xl bg-gradient-to-l from-[#0d47a1] via-[#1565c0] to-[#1976d2] border border-blue-500/30 text-white px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white/15 border border-white/25 flex items-center justify-center shrink-0 text-amber-300">
            <Percent className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold leading-tight truncate">
              استرداد نقدي يصل إلى 40%
            </p>
            <p className="text-[11px] text-blue-100 mt-0.5 truncate tabular-nums">
              ضد الغير يبدأ من 499 ر.س · الشامل من 900 ر.س
            </p>
          </div>
        </div>
        <span className="text-lg font-black text-amber-300 shrink-0 tabular-nums">
          40%
        </span>
      </div>

      {/* Insurance type segmented tabs */}
      <div className="grid grid-cols-2 p-1 bg-slate-100/90 rounded-xl border border-slate-200/80 gap-1">
        {[
          { value: "تجديد استمارة", label: "تأمين جديد" },
          { value: "نقل ملكية", label: "نقل ملكية" },
        ].map(({ value, label }) => (
          <button
            key={value}
            type="button"
            onClick={() => setInsuranceType(value)}
            className={`py-2 rounded-lg text-xs sm:text-sm font-bold transition-all ${
              insuranceType === value
                ? "bg-[#1565c0] text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="text"
          name="website_url"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="absolute -left-[9999px] top-auto w-px h-px opacity-0 pointer-events-none"
        />

        {/* Identity number */}
        <div className="space-y-1.5">
          <label className="block text-sm font-bold text-slate-700">
            رقم الهوية الوطنية أو الإقامة للمالك
          </label>
          <div className="relative">
            <Input
              type="tel"
              inputMode="numeric"
              placeholder="مثال: 10XXXXXXXX"
              value={identityNumber}
              onChange={(e) => {
                setIdentityNumber(
                  e.target.value.replace(/\D/g, "").slice(0, 10),
                );
                if (identityNumberError) setIdentityNumberError("");
              }}
              className={`h-12 rounded-xl border text-sm text-right pr-4 pl-10 tabular-nums transition-all ${
                identityNumberError
                  ? "border-red-400 bg-red-50 focus-visible:ring-red-200"
                  : "border-slate-200 focus:border-[#1565c0] bg-white"
              }`}
              dir="rtl"
              required
            />
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2">
              {isLoadingVehicles ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#1565c0]" />
              ) : identityNumber.length === 10 && !identityNumberError ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : null}
            </div>
          </div>
          {identityNumberError && (
            <p className="text-xs text-red-600 font-semibold flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{identityNumberError}</span>
            </p>
          )}
        </div>

        {/* Vehicle registration type */}
        <div className="space-y-1.5">
          <label className="block text-sm font-bold text-slate-700">
            نوع تسجيل المركبة
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              {
                value: "استمارة",
                label: "رخصة سير (استمارة)",
                icon: <FileText className="h-4 w-4" />,
              },
              {
                value: "بطاقة جمركية",
                label: "بطاقة جمركية",
                icon: <Container className="h-4 w-4" />,
              },
            ].map(({ value, label, icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setDocumentType(value)}
                className={`flex items-center justify-center gap-2 h-11 rounded-xl text-xs sm:text-sm font-bold border transition-all ${
                  documentType === value
                    ? "border-[#1565c0] bg-[#eff6ff] text-[#1565c0]"
                    : "border-slate-200 text-slate-600 bg-white hover:border-slate-300"
                }`}
              >
                {icon}
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Serial number */}
        <div className="space-y-1.5 relative">
          <label className="block text-sm font-bold text-slate-700">
            {documentType === "بطاقة جمركية"
              ? "رقم البطاقة الجمركية"
              : "الرقم التسلسلي للمركبة"}
          </label>
          <div className="relative">
            <Input
              type="tel"
              inputMode="numeric"
              placeholder={
                documentType === "بطاقة جمركية"
                  ? "أدخل رقم البيان الجمركي"
                  : "أدخل الرقم التسلسلي"
              }
              value={serialNumber}
              onChange={(e) => {
                setSerialNumber(e.target.value.replace(/\D/g, ""));
                setSelectedVehicle(null);
              }}
              onFocus={() => {
                if (vehicleOptions.length > 0) setSerialFieldFocused(true);
              }}
              onBlur={() => {
                setTimeout(() => setSerialFieldFocused(false), 200);
              }}
              className="h-12 rounded-xl border border-slate-200 focus:border-[#1565c0] text-sm text-right pr-4 pl-10 bg-white tabular-nums"
              dir="rtl"
              required
            />
            {vehicleOptions.length > 0 && !isLoadingVehicles && (
              <button
                type="button"
                aria-label="عرض المركبات المسجلة"
                className="absolute left-3.5 top-1/2 -translate-y-1/2"
                onClick={() => setSerialFieldFocused(!serialFieldFocused)}
              >
                <ChevronDown
                  className={`h-4 w-4 text-[#1565c0] transition-transform ${
                    serialFieldFocused ? "rotate-180" : ""
                  }`}
                />
              </button>
            )}
          </div>

          {selectedVehicle && !serialFieldFocused && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-emerald-700 font-bold">
                  المركبة المختارة
                </p>
                <p className="text-sm font-semibold text-slate-800 truncate">
                  {selectedVehicle.label}
                </p>
              </div>
            </div>
          )}

          {serialFieldFocused && vehicleOptions.length > 0 && (
            <div
              className="z-50 mt-1 w-full rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden"
              dir="rtl"
            >
              <div className="max-h-52 overflow-y-auto divide-y divide-slate-100">
                {vehicleOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`w-full px-4 py-3 text-right text-sm hover:bg-blue-50 transition-colors flex items-center justify-between gap-2 ${
                      serialNumber === opt.value
                        ? "bg-blue-50 text-[#1565c0] font-bold"
                        : "text-slate-700"
                    }`}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setSerialNumber(opt.value);
                      setSelectedVehicle(opt);
                      setSerialFieldFocused(false);
                    }}
                  >
                    <span className="truncate">{opt.label}</span>
                    <span className="text-xs text-slate-400 tabular-nums shrink-0">
                      {opt.value}
                    </span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="w-full px-4 py-2.5 text-center text-xs text-slate-500 hover:bg-slate-50 border-t border-slate-100 font-semibold"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setSerialFieldFocused(false);
                  setSerialNumber("");
                  setSelectedVehicle(null);
                }}
              >
                إدخال رقم يدوياً
              </button>
            </div>
          )}
        </div>

        {/* Transfer buyer fields */}
        {insuranceType === "نقل ملكية" && (
          <div className="space-y-3 bg-blue-50/70 border border-blue-200 rounded-xl p-4">
            <p className="text-xs font-bold text-[#0b1f3a]">بيانات المشتري الجديد</p>
            <div className="relative">
              <User className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="اسم المشتري الكامل"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                maxLength={50}
                className="h-11 rounded-xl border border-slate-200 focus:border-[#1565c0] text-sm text-right pr-10 bg-white"
                dir="rtl"
                required
              />
            </div>
            <div className="relative">
              <CreditCard className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                type="tel"
                inputMode="numeric"
                placeholder="رقم هوية المشتري"
                value={buyerIdNumber}
                onChange={(e) =>
                  setBuyerIdNumber(
                    e.target.value.replace(/\D/g, "").slice(0, 10),
                  )
                }
                className="h-11 rounded-xl border border-slate-200 focus:border-[#1565c0] text-sm text-right pr-10 bg-white tabular-nums"
                dir="rtl"
                required
              />
            </div>
          </div>
        )}

        {/* Captcha */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-bold text-slate-700">
              رمز التحقق البشري
            </label>
            <button
              type="button"
              onClick={refreshCaptcha}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1565c0] hover:text-[#0d47a1]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>تحديث</span>
            </button>
          </div>
          <div className="flex gap-2.5 items-stretch">
            <Input
              type="tel"
              inputMode="numeric"
              placeholder="أدخل الأرقام الظاهرة"
              value={captchaInput}
              onChange={(e) => {
                setCaptchaInput(e.target.value.replace(/\D/g, "").slice(0, 4));
                setCaptchaError(false);
              }}
              className={`h-12 rounded-xl border text-sm text-center flex-1 tabular-nums ${
                captchaError
                  ? "border-red-400 bg-red-50"
                  : "border-slate-200 focus:border-[#1565c0] bg-white"
              }`}
              dir="rtl"
              required
            />
            <div
              dir="ltr"
              className="h-12 px-4 flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 gap-2 select-none min-w-[104px]"
            >
              {captchaText.split(" ").map((digit, i) => (
                <span
                  key={i}
                  className="text-xl font-black font-mono"
                  style={{
                    color: CAPTCHA_COLORS[i % CAPTCHA_COLORS.length],
                  }}
                >
                  {digit}
                </span>
              ))}
            </div>
          </div>
          {captchaError && (
            <p className="text-xs text-red-600 font-semibold flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>رمز التحقق غير صحيح</span>
            </p>
          )}
        </div>

        {/* Disclaimer */}
        <p className="text-xs text-slate-500 leading-relaxed text-right">
          بالضغط على «ابحث الآن» فإنك تمنحنا صلاحية الاستعلام عن بيانات المركبة والموافقة على{" "}
          <Link href="/terms" className="text-[#1565c0] font-semibold hover:underline">
            الشروط والأحكام
          </Link>
          .
        </p>

        {/* Submit button */}
        <button
          type="submit"
          disabled={submitting}
          className="w-full h-11 rounded-xl bg-[#1565c0] hover:bg-[#0d47a1] text-white font-bold text-sm transition-colors disabled:opacity-70 flex items-center justify-center gap-2 shadow-md shadow-blue-900/15"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          <span>ابحث عن العروض الآن</span>
        </button>

        <div className="pt-2 flex items-center justify-center gap-2 text-[11px] text-slate-500">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>استعلام مباشر وآمن عبر مركز المعلومات الوطني</span>
        </div>
      </form>
    </StepShell>
  );
}
