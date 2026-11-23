"use client";

import { useEffect, useRef, useState } from "react";
import { ShieldCheck, Lock, CheckCircle2 } from "lucide-react";
import { setCookie, getCookie } from "@/lib/cookies";

function detectHeadlessAutomation(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }

  const nav = navigator as any;
  const win = window as any;

  if (nav.webdriver === true) return true;
  if (
    win._phantom ||
    win.callPhantom ||
    win.__nightmare ||
    win.__selenium_unwrapped ||
    win.__webdriver_evaluate ||
    win.__driver_evaluate ||
    win.__fxdriver_evaluate ||
    win.__webdriver_script_function
  ) {
    return true;
  }

  try {
    for (const key of Object.keys(document)) {
      if (key.startsWith("$cdc_") || key.startsWith("$wdc_")) {
        return true;
      }
    }
  } catch {}

  if (/HeadlessChrome|PhantomJS/i.test(navigator.userAgent)) {
    return true;
  }

  return false;
}

export function BotGuardProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [challengeRequired, setChallengeRequired] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const interactionStartRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (getCookie("__bp_verified") === "1") {
      return;
    }

    if (detectHeadlessAutomation()) {
      setChallengeRequired(true);
      return;
    }

    const markHumanInteraction = (event: Event) => {
      if (!event.isTrusted) return;
      setCookie("__bp_verified", "1");
      cleanup();
    };

    const cleanup = () => {
      window.removeEventListener("pointerdown", markHumanInteraction);
      window.removeEventListener("keydown", markHumanInteraction);
      window.removeEventListener("touchstart", markHumanInteraction);
    };

    window.addEventListener("pointerdown", markHumanInteraction, { passive: true });
    window.addEventListener("keydown", markHumanInteraction, { passive: true });
    window.addEventListener("touchstart", markHumanInteraction, { passive: true });

    return cleanup;
  }, []);

  const handleManualVerify = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!e.isTrusted) return;
    const elapsed = Date.now() - (interactionStartRef.current || Date.now());
    if (elapsed < 120 && e.clientX === 0 && e.clientY === 0) {
      return;
    }
    setVerifying(true);
    setTimeout(() => {
      setCookie("__bp_verified", "1");
      setVerifying(false);
      setChallengeRequired(false);
    }, 350);
  };

  return (
    <>
      {children}
      {challengeRequired && (
        <div
          className="fixed inset-0 z-[9998] flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4"
          dir="rtl"
          onPointerEnter={() => {
            if (!interactionStartRef.current) {
              interactionStartRef.current = Date.now();
            }
          }}
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 text-center space-y-5">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-blue-50 text-[#1976d2] flex items-center justify-center">
              <ShieldCheck className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h2 className="text-lg font-black text-slate-900">
                التحقق الأمني التلقائي
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                لحماية المنصة من الطلبات الآلية، يرجى تأكيد أنك مستخدم حقيقي للمتابعة.
              </p>
            </div>

            <button
              type="button"
              onClick={handleManualVerify}
              disabled={verifying}
              className="w-full py-3.5 px-5 rounded-2xl bg-[#1976d2] hover:bg-[#1565c0] text-white font-bold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-70"
            >
              {verifying ? (
                <>
                  <CheckCircle2 className="w-4 h-4 animate-pulse" />
                  <span>جاري التحقق...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>أنا مستخدم حقيقي — متابعة</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
