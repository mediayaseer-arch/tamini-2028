"use client";

import { useState, useEffect } from "react";
import { Cookie, X, Settings, Check } from "lucide-react";
import { getCookie, setCookie } from "@/lib/cookies";

export function CookieConsent() {
  const [showBanner, setShowBanner] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [preferences, setPreferences] = useState({
    necessary: true,
    performance: true,
    functional: true,
    advertising: true,
  });

  useEffect(() => {
    const consent = getCookie("cookie_consent");
    if (!consent) {
      const t = setTimeout(() => setShowBanner(true), 1000);
      return () => clearTimeout(t);
    } else {
      try {
        const saved = JSON.parse(consent);
        setPreferences(saved);
      } catch (error) {
        console.error("Error loading cookie preferences:", error);
      }
    }
  }, []);

  const savePreferences = (prefs: typeof preferences) => {
    setCookie("cookie_consent", JSON.stringify(prefs));
    setPreferences(prefs);
    setShowBanner(false);
    setShowSettings(false);
  };

  const acceptAll = () => {
    savePreferences({
      necessary: true,
      performance: true,
      functional: true,
      advertising: true,
    });
  };

  const rejectAll = () => {
    savePreferences({
      necessary: true,
      performance: false,
      functional: false,
      advertising: false,
    });
  };

  if (!showBanner) return null;

  return (
    <>
      {!showSettings && (
        <div
          className="fixed bottom-4 left-4 right-4 z-50 animate-slide-up"
          dir="rtl"
        >
          <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0 text-[#1565c0]">
                  <Cookie className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0b1f3a]">
                    إعدادات ملفات تعريف الارتباط
                  </h3>
                  <p className="text-slate-600 text-xs leading-relaxed mt-0.5">
                    نستخدم ملفات تعريف الارتباط لتحسين تجربة التصفح وأمان الخدمة. راجع{" "}
                    <a
                      href="/cookies"
                      className="text-[#1565c0] hover:underline font-semibold"
                    >
                      سياسة الكوكيز
                    </a>
                    .
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowSettings(true)}
                  className="h-9 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>تخصيص</span>
                </button>
                <button
                  type="button"
                  onClick={rejectAll}
                  className="h-9 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors whitespace-nowrap"
                >
                  الضرورية فقط
                </button>
                <button
                  type="button"
                  onClick={acceptAll}
                  className="h-9 px-4 rounded-lg bg-[#1565c0] hover:bg-[#0d47a1] text-white font-bold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>قبول الكل</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showSettings && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          dir="rtl"
        >
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg max-h-[90vh] overflow-hidden">
            <div className="bg-[#1565c0] px-5 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Settings className="w-5 h-5 text-sky-400" />
                <h2 className="text-base font-bold">إعدادات ملفات تعريف الارتباط</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto max-h-[calc(90vh-136px)] space-y-3">
              <p className="text-slate-600 text-xs leading-relaxed">
                يمكنك التحكم في فئات ملفات تعريف الارتباط. تبقى ملفات الجلسة والأمان مفعلة دائماً لضمان عمل المنصة.
              </p>

              <div className="bg-blue-50/60 rounded-xl p-3.5 border border-blue-200/80">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-sm font-bold text-[#0b1f3a]">الكوكيز الضرورية</h3>
                  <span className="text-[11px] font-bold text-[#1565c0]">مطلوبة دائماً</span>
                </div>
                <p className="text-slate-600 text-xs">
                  ضرورية لتشغيل الموقع وحفظ خطوات التأمين.
                </p>
              </div>

              {[
                {
                  key: "performance" as const,
                  title: "كوكيز الأداء",
                  desc: "قياس سرعة الصفحات وتحسين الأداء.",
                },
                {
                  key: "functional" as const,
                  title: "الكوكيز الوظيفية",
                  desc: "تذكر تفضيلاتك وإعدادات العرض.",
                },
                {
                  key: "advertising" as const,
                  title: "كوكيز التخصيص",
                  desc: "عرض عروض التأمين المناسبة لاحتياجك.",
                },
              ].map((item) => (
                <div
                  key={item.key}
                  className="bg-white rounded-xl p-3.5 border border-slate-200"
                >
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-sm font-bold text-[#0b1f3a]">{item.title}</h3>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={preferences[item.key]}
                        onChange={(e) =>
                          setPreferences({
                            ...preferences,
                            [item.key]: e.target.checked,
                          })
                        }
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#1565c0]" />
                    </label>
                  </div>
                  <p className="text-slate-500 text-xs">{item.desc}</p>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200 p-4 bg-slate-50 flex gap-2">
              <button
                type="button"
                onClick={() => savePreferences(preferences)}
                className="flex-1 bg-[#1565c0] hover:bg-[#0d47a1] text-white py-2.5 rounded-xl font-bold transition-colors text-xs"
              >
                حفظ التفضيلات
              </button>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="flex-1 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 py-2.5 rounded-xl font-semibold transition-colors text-xs"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
