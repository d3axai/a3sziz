import { Link } from "wouter";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Check, CircleAlert, LoaderCircle, ShieldCheck } from "lucide-react";
import ActivationOrb from "@/components/ActivationOrb";
import { trpc } from "@/lib/trpc";

function getDeviceId() {
  const key = "aziz-browser-device";
  try {
    const existing = window.localStorage.getItem(key);
    if (existing && /^[A-Za-z0-9_-]{16,128}$/.test(existing)) return existing;
    const next = window.crypto.randomUUID().replaceAll("-", "");
    window.localStorage.setItem(key, next);
    return next;
  } catch {
    return window.crypto.randomUUID().replaceAll("-", "");
  }
}

type ResultStatus = "valid" | "expired" | "blocked" | "invalid" | "device_limit" | "inactive" | "session_expired" | "device_mismatch";

const statusCopy: Record<ResultStatus, { title: string; description: string; tone: string }> = {
  valid: { title: "تم التفعيل بنجاح", description: "تم ربط الاشتراك بهذا الجهاز. يمكنك الآن العودة إلى اللعبة.", tone: "success" },
  expired: { title: "انتهى الاشتراك", description: "انتهت صلاحية هذا الاشتراك. أدخل كودًا صالحًا للمتابعة.", tone: "warning" },
  blocked: { title: "تم إيقاف هذا الكود", description: "هذا الاشتراك غير متاح حاليًا. تواصل مع إدارة اللعبة للمساعدة.", tone: "error" },
  invalid: { title: "كود غير صالح", description: "تحقق من الكود المدخل ثم حاول مرة أخرى.", tone: "error" },
  device_limit: { title: "تجاوز حد الأجهزة", description: "هذا الاشتراك مرتبط بالعدد المسموح من الأجهزة.", tone: "warning" },
  inactive: { title: "أدخل كود التفعيل", description: "استخدم الكود الذي استلمته لربط اشتراكك بهذا الجهاز.", tone: "neutral" },
  session_expired: { title: "انتهت جلسة التفعيل", description: "أدخل كود التفعيل مرة أخرى لاستعادة الوصول.", tone: "warning" },
  device_mismatch: { title: "هذا الجهاز غير مرتبط", description: "أعد تفعيل الاشتراك على هذا الجهاز أو تواصل مع الإدارة.", tone: "warning" },
};

export default function Home() {
  const [deviceId, setDeviceId] = useState("");
  const [code, setCode] = useState("");
  const [lastResult, setLastResult] = useState<ResultStatus | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ plan?: string; expiresAt?: string | null } | null>(null);
  const session = trpc.activation.session.useQuery(
    { deviceId },
    { enabled: Boolean(deviceId), retry: false, refetchOnWindowFocus: true },
  );
  const activate = trpc.activation.activate.useMutation({
    onSuccess: (result) => {
      setLastResult(result.status as ResultStatus);
      if (result.status === "valid") {
        setSuccessInfo(result);
        void session.refetch();
      }
    },
  });

  useEffect(() => setDeviceId(getDeviceId()), []);

  const sessionStatus = session.data?.status as ResultStatus | undefined;
  const status = lastResult ?? (sessionStatus && sessionStatus !== "inactive" ? sessionStatus : null);
  const isValid = status === "valid";
  const isChecking = activate.isPending || session.isFetching;
  const copy = status ? statusCopy[status] : statusCopy.inactive;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!deviceId || !code.trim() || activate.isPending) return;
    setLastResult(null);
    activate.mutate({ code: code.trim(), deviceId });
  }

  return (
    <main className="activation-page">
      <div className="activation-art" aria-hidden="true" />
      <div className="activation-scrim" aria-hidden="true" />
      <header className="activation-topbar">
        <span className="brand-chip"><span className="brand-chip-orb">6</span><span>بوابة عزازيز</span></span>
        <Link className="admin-shortcut" href="/admin">لوحة الإدارة <ArrowLeft size={16} aria-hidden="true" /></Link>
      </header>

      <section className="activation-layout" aria-labelledby="activation-title">
        <div className="activation-intro">
          <div className="eyebrow"><span className="eyebrow-mark" /> بوابة التفعيل الرسمية</div>
          <h1 id="activation-title">افتح الطريق<br /><span>إلى اللعبة.</span></h1>
          <p>اربط اشتراكك بجهازك مرة واحدة. سنتحقق من صلاحية الكود تلقائيًا عند عودتك.</p>
          <div className="activation-promise"><ShieldCheck size={17} aria-hidden="true" /><span>اتصال آمن · ربط خاص بالجهاز</span></div>
        </div>

        <div className="activation-card">
          <div className="card-topline"><span>تفعيل الاشتراك</span><span className="secure-mark"><span /> اتصال محمي</span></div>
          <div className="orb-stage"><ActivationOrb checking={isChecking} /><div className="orb-caption">{isChecking ? "جارٍ التحقق من الكود" : isValid ? "الاشتراك متصل" : "بوابتك إلى عزازيز"}</div></div>

          <div className={`activation-status tone-${copy.tone}`} role="status" aria-live="polite">
            <span className="status-icon" aria-hidden="true">
              {isChecking ? <LoaderCircle className="spin-icon" size={18} /> : isValid ? <Check size={18} /> : status && status !== "inactive" ? <CircleAlert size={18} /> : <ShieldCheck size={18} />}
            </span>
            <span><strong>{isChecking ? "لحظة من فضلك" : copy.title}</strong><small>{isChecking ? "نتواصل مع خادم التفعيل بأمان." : copy.description}</small></span>
          </div>

          {!isValid && <form className="activation-form" onSubmit={handleSubmit}>
            <label htmlFor="activation-code">كود التفعيل</label>
            <div className="code-input-wrap">
              <input
                id="activation-code"
                name="activation-code"
                type="text"
                dir="ltr"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                placeholder="6AZ-XXXXXX-XXXXXX"
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                aria-invalid={Boolean(activate.error || (status && status !== "inactive"))}
                aria-describedby="code-hint activation-error"
                required
              />
              <span className="input-symbol" aria-hidden="true">⌘</span>
            </div>
            <small id="code-hint" className="field-hint">أدخل الكود كما استلمته، مع أو بدون الشرطات.</small>
            {(activate.error || (status && status !== "inactive")) && <p id="activation-error" className="inline-error" role="alert">{activate.error ? "تعذر الاتصال بخادم التفعيل. حاول مرة أخرى." : copy.title}</p>}
            <button className="activate-button" type="submit" disabled={isChecking || !code.trim() || !deviceId}>
              <span>{isChecking ? "جارٍ التحقق..." : "تحقق وفعّل"}</span><ArrowLeft size={18} aria-hidden="true" />
            </button>
          </form>}

          {isValid && <div className="success-panel">
            <div className="expiry-line"><span>نوع الاشتراك</span><strong>{(successInfo?.plan ?? session.data?.plan) === "lifetime" ? "دائم" : (successInfo?.plan ?? session.data?.plan) === "day" ? "يوم" : (successInfo?.plan ?? session.data?.plan) === "week" ? "أسبوع" : "شهر"}</strong></div>
            <div className="expiry-line"><span>تاريخ الانتهاء</span><strong>{(successInfo?.expiresAt ?? session.data?.expiresAt) ? new Date((successInfo?.expiresAt ?? session.data?.expiresAt)!).toLocaleDateString("ar", { year: "numeric", month: "long", day: "numeric" }) : "اشتراك دائم"}</strong></div>
            <button className="activate-button success-button" type="button" onClick={() => { setLastResult(null); setCode(""); }}><span>العودة إلى شاشة التفعيل</span><ArrowLeft size={18} aria-hidden="true" /></button>
          </div>}
          <div className="activation-footer"><span className="footer-dot" /> لا تشارك كودك مع أحد <span>•</span> تحقّق تلقائي عند الفتح</div>
        </div>
      </section>
      <footer className="site-footer"><span>عزازيز — نظام اشتراكات اللعبة</span><span>محمي بتشفير الاتصال</span></footer>
    </main>
  );
}
