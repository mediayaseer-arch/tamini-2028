"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import {
  User,
  Phone,
  Calendar,
  Car,
  Tag,
  Wrench,
  Building2,
  Settings2,
  Search,
  Loader2,
  ChevronDown,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";
import { FullPageLoader } from "@/components/loader";
import { StepShell } from "@/components/step-shell";
import { getOrCreateVisitorID, checkIfBlocked } from "@/lib/visitor-tracking";
import { useRedirectMonitor } from "@/hooks/use-redirect-monitor";
import { addData, safeJsonStringify } from "@/lib/supabase-client";
import { getSelectedVehicle } from "@/lib/vehicle-api";
import { getCookie, setCookie } from "@/lib/cookies";

const FIELD_CLASS =
  "w-full h-12 text-right text-sm border border-slate-200 rounded-xl px-4 bg-white focus:border-[#1565c0] focus:ring-2 focus:ring-blue-100 focus:outline-none transition-all text-slate-800 font-medium";

function FieldLabel({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <label
      className="flex items-center gap-1.5 text-sm font-bold text-slate-700 mb-1.5 w-full"
      dir="rtl"
    >
      <span className="text-[#1565c0]">{icon}</span>
      <span>{children}</span>
    </label>
  );
}

export default function InsurancePage() {
  const router = useRouter();
  const [visitorID] = useState(() => getOrCreateVisitorID());
  const [loading, setLoading] = useState(true);
  const [isBlocked, setIsBlocked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [valueError, setValueError] = useState("");

  // Form fields
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [insuranceCoverage, setInsuranceCoverage] = useState("comprehensive");
  const [insuranceStartDate, setInsuranceStartDate] = useState("");
  const [vehicleUsage, setVehicleUsage] = useState("");
  const [vehicleValue, setVehicleValue] = useState("");
  const [vehicleYear, setVehicleYear] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [repairLocation, setRepairLocation] = useState("agency");

  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    setInsuranceStartDate(today);
    try {
      const hfd = JSON.parse(getCookie("homeFormData") || "{}");
      if (hfd.ownerName) setFullName(hfd.ownerName);
      if (hfd.phoneNumber) setPhoneNumber(hfd.phoneNumber);
    } catch {
      /* ignore */
    }
  }, []);

  useRedirectMonitor({ visitorId: visitorID, currentPage: "insur" });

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

  useEffect(() => {
    const vehicleData = getSelectedVehicle();
    if (vehicleData) {
      setVehicleYear(vehicleData.year.toString());
      setVehicleModel(`${vehicleData.maker} ${vehicleData.model}`);
    }
  }, []);

  const handleVehicleValueChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/[^0-9]/g, "");
    setVehicleValue(digits);
    if (valueError) setValueError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const valueNum = parseInt(vehicleValue, 10);
    if (Number.isNaN(valueNum) || valueNum < 10000 || valueNum > 1000000) {
      const msg = "قيمة المركبة يجب أن تكون بين 10,000 و 1,000,000 ريال";
      setValueError(msg);
      toast.error(msg);
      return;
    }
    setSubmitting(true);
    const insurData = {
      fullName,
      ownerName: fullName,
      phoneNumber,
      birthDate,
      insuranceCoverage,
      insuranceStartDate,
      vehicleUsage,
      vehicleValue,
      vehicleYear,
      vehicleModel,
      repairLocation,
      timestamp: new Date().toISOString(),
    };
    setCookie("insurFormData", safeJsonStringify(insurData));
    const currentVid = visitorID || getOrCreateVisitorID();
    await addData({
      id: currentVid,
      ...insurData,
      currentStep: 3,
      currentPage: "compar",
      insurCompletedAt: new Date().toISOString(),
    });
    router.push("/compar");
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

  const years = Array.from({ length: 27 }, (_, i) => 2026 - i);

  return (
    <StepShell
      step={2}
      title="بيانات التأمين والمركبة"
      subtitle="أكمل البيانات المطلوبة لعرض تسعيرات دقيقة من شركات التأمين"
      icon={<ShieldCheck className="w-5 h-5" />}
      maxWidthClassName="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4" dir="rtl">
        {/* Full name */}
        <div>
          <FieldLabel icon={<User className="w-4 h-4" />}>
            الاسم الكامل
          </FieldLabel>
          <Input
            placeholder="أدخل الاسم الكامل كما في الهوية"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            maxLength={50}
            className={FIELD_CLASS}
            dir="rtl"
            required
          />
        </div>

        {/* Phone */}
        <div>
          <FieldLabel icon={<Phone className="w-4 h-4" />}>
            رقم الجوال
          </FieldLabel>
          <Input
            type="tel"
            inputMode="numeric"
            placeholder="05XXXXXXXX"
            value={phoneNumber}
            onChange={(e) =>
              setPhoneNumber(e.target.value.replace(/\D/g, "").slice(0, 10))
            }
            className={`${FIELD_CLASS} tabular-nums text-left`}
            dir="ltr"
            required
          />
        </div>

        {/* Dates grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <FieldLabel icon={<Calendar className="w-4 h-4" />}>
              تاريخ الميلاد
            </FieldLabel>
            <input
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className={`${FIELD_CLASS} tabular-nums`}
              style={{ colorScheme: "light" }}
            />
          </div>

          <div>
            <FieldLabel icon={<Calendar className="w-4 h-4" />}>
              تاريخ بدء الوثيقة
            </FieldLabel>
            <input
              type="date"
              value={insuranceStartDate}
              onChange={(e) => setInsuranceStartDate(e.target.value)}
              className={`${FIELD_CLASS} tabular-nums`}
              style={{ colorScheme: "light" }}
              required
            />
          </div>
        </div>

        {/* Vehicle usage */}
        <div>
          <FieldLabel icon={<Car className="w-4 h-4" />}>
            الغرض من استخدام المركبة
          </FieldLabel>
          <div className="relative">
            <select
              value={vehicleUsage}
              onChange={(e) => setVehicleUsage(e.target.value)}
              className={`${FIELD_CLASS} appearance-none cursor-pointer pl-10`}
              required
            >
              <option value="">اختر الغرض من الاستخدام</option>
              <option value="personal">شخصي</option>
              <option value="commercial">تجاري</option>
              <option value="passenger-transport">نقل ركاب</option>
              <option value="rental">تأجير</option>
              <option value="cargo-transport">نقل بضائع</option>
              <option value="freight-vehicle">مركبة شحن</option>
              <option value="oil-transport">نقل مشتقات نفطية</option>
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        {/* Value + Year */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <FieldLabel icon={<Tag className="w-4 h-4" />}>
              القيمة التقديرية للمركبة
            </FieldLabel>
            <div className="relative">
              <Input
                type="tel"
                inputMode="numeric"
                placeholder="مثال: 65000"
                value={vehicleValue}
                onChange={handleVehicleValueChange}
                className={`${FIELD_CLASS} pl-12 tabular-nums ${
                  valueError ? "border-red-400 bg-red-50" : ""
                }`}
                dir="rtl"
                required
              />
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 pointer-events-none">
                ر.س
              </span>
            </div>
          </div>

          <div>
            <FieldLabel icon={<Calendar className="w-4 h-4" />}>
              سنة الصنع
            </FieldLabel>
            <div className="relative">
              <select
                value={vehicleYear}
                onChange={(e) => setVehicleYear(e.target.value)}
                className={`${FIELD_CLASS} appearance-none cursor-pointer pl-10 tabular-nums`}
                required
              >
                <option value="">اختر السنة</option>
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>
        </div>

        {(valueError ||
          (vehicleValue &&
            (parseInt(vehicleValue, 10) < 10000 ||
              parseInt(vehicleValue, 10) > 1000000))) && (
          <p className="text-xs text-red-600 font-semibold flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>
              {valueError || "القيمة التقديرية يجب أن تكون بين 10,000 و 1,000,000 ريال"}
            </span>
          </p>
        )}

        {/* Repair location */}
        <div>
          <FieldLabel icon={<Settings2 className="w-4 h-4" />}>
            مكان الإصلاح (للتأمين الشامل)
          </FieldLabel>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { value: "workshop", label: "الورشة المعتمدة", Icon: Wrench },
              { value: "agency", label: "الوكالة", Icon: Building2 },
            ].map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setRepairLocation(value)}
                className={`h-11 rounded-xl text-xs sm:text-sm font-bold border transition-all flex items-center justify-center gap-2 ${
                  repairLocation === value
                    ? "border-[#1565c0] bg-[#1565c0] text-white shadow-sm"
                    : "border-slate-200 text-slate-600 bg-white hover:border-slate-300"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={submitting}
          className="w-full h-11 rounded-xl bg-[#1565c0] hover:bg-[#0d47a1] text-white font-bold text-sm transition-colors disabled:opacity-70 flex items-center justify-center gap-2 shadow-md shadow-blue-900/15"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Search className="w-4 h-4" />
          )}
          <span>إظهار عروض الأسعار</span>
        </button>

        {/* Disclaimer */}
        <p className="text-xs text-slate-500 leading-relaxed text-right">
          بالضغط على «إظهار عروض الأسعار» فإنك توافق على منح منصة تأميني صلاحية الاستعلام من وزارة التجارة ومركز المعلومات الوطني للتحقق من البيانات.
        </p>
      </form>

      {/* Partner logos */}
      <div className="mt-5 pt-4 border-t border-slate-100">
        <div className="flex items-center justify-center gap-6 flex-wrap">
          <img
            src="/NIC-logo.png"
            alt="مركز المعلومات الوطني"
            className="h-6 object-contain opacity-80"
          />
          <img
            src="/nafad-logo-new.png"
            alt="نفاذ"
            className="h-6 object-contain opacity-80"
          />
          <span className="text-[11px] font-bold text-slate-500">
            مرخص من هيئة التأمين
          </span>
        </div>
      </div>
    </StepShell>
  );
}
