import { useDeferredValue, useState, type FormEvent } from "react";
import { Link } from "wouter";
import {
  ArrowLeft, Ban, Check, CheckCircle2, Clock3, Copy,
  KeyRound, LayoutDashboard, LoaderCircle, LogOut, Plus, RotateCcw,
  Search, ShieldAlert, ShieldCheck, Users, X,
} from "lucide-react";
import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

const planLabels: Record<string, string> = { day: "يوم", week: "أسبوع", month: "شهر", lifetime: "دائم" };
const statusLabels: Record<string, string> = { ready: "جاهز للتفعيل", active: "نشط", expired: "منتهي", suspended: "موقوف" };
type CodeFilter = "all" | "active" | "ready" | "expired" | "suspended";

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("ar", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}

function StatCard({ label, value, icon: Icon, tone }: { label: string; value: number; icon: typeof KeyRound; tone: string }) {
  return <article className={`stat-card stat-${tone}`}><span className="stat-icon"><Icon size={18} aria-hidden="true" /></span><div><span className="stat-label">{label}</span><strong>{value.toLocaleString("ar")}</strong></div></article>;
}

export default function Admin() {
  const auth = useAuth();
  const [loginError, setLoginError] = useState(false);
  const [loginPending, setLoginPending] = useState(false);
  async function login() {
    setLoginError(false);
    setLoginPending(true);
    try { await startLogin(); } catch { setLoginError(true); } finally { setLoginPending(false); }
  }
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [filter, setFilter] = useState<CodeFilter>("all");
  const [showCreate, setShowCreate] = useState(false);
  const [generatedCodes, setGeneratedCodes] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [batchSize, setBatchSize] = useState("1");
  const [plan, setPlan] = useState("week");
  const [maxDevices, setMaxDevices] = useState("1");
  const [note, setNote] = useState("");
  const overview = trpc.admin.overview.useQuery(undefined, { enabled: auth.user?.role === "admin", retry: false });
  const codes = trpc.admin.codes.list.useQuery(
    { search: deferredSearch || undefined, status: filter },
    { enabled: auth.user?.role === "admin", retry: false },
  );
  const create = trpc.admin.codes.create.useMutation();
  const setSuspended = trpc.admin.codes.setSuspended.useMutation();
  const resetDevices = trpc.admin.codes.resetDevices.useMutation();

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const result = await create.mutateAsync({ count: Number(batchSize), plan: plan as "day" | "week" | "month" | "lifetime", maxDevices: Number(maxDevices), note: note.trim() || undefined });
      setGeneratedCodes(result.codes);
      await Promise.all([overview.refetch(), codes.refetch()]);
    } catch { /* Inline error below. */ }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(generatedCodes.join("\n"));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  async function handleSuspend(id: number, suspended: boolean) {
    if (suspended && !window.confirm("سيُلغى الدخول بهذا الكود على جميع الأجهزة فورًا. هل تريد المتابعة؟")) return;
    try {
      await setSuspended.mutateAsync({ id, suspended });
      await Promise.all([overview.refetch(), codes.refetch()]);
    } catch { /* The shared error state appears in the table. */ }
  }

  async function handleReset(id: number) {
    if (!window.confirm("ستُمسح روابط الأجهزة والجلسات لهذا الاشتراك، ويمكن ربطه بجهاز جديد. لن تتغير مدة الاشتراك. متابعة؟")) return;
    try {
      await resetDevices.mutateAsync({ id });
      await codes.refetch();
    } catch { /* The shared error state appears in the table. */ }
  }

  if (auth.loading) return <main className="admin-gate"><LoaderCircle className="spin-icon" size={28} /><p>جارٍ التحقق من صلاحية الإدارة...</p></main>;
  if (!auth.user) return <main className="admin-gate"><div className="admin-gate-card"><div className="admin-gate-orb">6</div><span className="eyebrow">منطقة محمية</span><h1>لوحة الإدارة</h1><p>سجّل الدخول بحساب المدير المصرح له للوصول إلى الأكواد والاشتراكات.</p><button className="activate-button" disabled={loginPending} onClick={() => void login()}><span>{loginPending ? "جارٍ الاتصال بـ Google..." : "تسجيل الدخول الآمن عبر Google"}</span><ArrowLeft size={18} aria-hidden="true" /></button>{loginError && <p role="alert">تعذر تسجيل الدخول عبر Google. تحقق من إعدادات المصادقة ثم حاول مجددًا.</p>}<Link className="back-link" href="/">العودة إلى التفعيل</Link></div></main>;
  if (auth.user.role !== "admin") return <main className="admin-gate"><div className="admin-gate-card"><ShieldAlert size={32} className="gate-warning" /><h1>لا تملك صلاحية الإدارة</h1><p>تم تسجيل دخولك، لكن حسابك غير مضاف إلى دور المدير.</p><button className="subtle-button" onClick={() => void auth.logout()}>تسجيل الخروج</button><Link className="back-link" href="/">العودة إلى التفعيل</Link></div></main>;

  const rows = codes.data ?? [];
  const errorMessage = overview.error || codes.error || create.error || setSuspended.error || resetDevices.error;

  return <main className="admin-shell">
    <aside className="admin-sidebar">
      <Link className="admin-brand" href="/"><span className="brand-chip-orb">6</span><span><strong>عزازيز</strong><small>مركز التفعيل</small></span></Link>
      <div className="sidebar-rule" />
      <span className="sidebar-caption">إدارة النظام</span>
      <nav aria-label="التنقل في لوحة الإدارة" className="admin-nav">
        <a href="#overview" className="nav-item is-current"><LayoutDashboard size={17} aria-hidden="true" /> نظرة عامة</a>
        <a href="#codes" className="nav-item"><KeyRound size={17} aria-hidden="true" /> أكواد التفعيل</a>
      </nav>
      <div className="sidebar-bottom"><span className="admin-avatar">{(auth.user.name || "م").slice(0, 1)}</span><span className="admin-user"><strong>{auth.user.name || "مدير النظام"}</strong><small>مدير مصرح</small></span><button className="icon-button logout-button" aria-label="تسجيل الخروج" title="تسجيل الخروج" onClick={() => void auth.logout()}><LogOut size={17} /></button></div>
    </aside>

    <section className="admin-main">
      <header className="admin-header"><div><div className="breadcrumb">مركز التفعيل <span>/</span> نظرة عامة</div><h1>مرحبًا، {auth.user.name?.split(" ")[0] || "مدير النظام"}</h1><p>إدارة أكواد عزازيز ومتابعة حالة الاشتراكات.</p></div><button className="create-button" onClick={() => { setShowCreate((value) => !value); setGeneratedCodes([]); }}><Plus size={18} aria-hidden="true" /> إنشاء أكواد</button></header>

      <div className="admin-content">
        <section id="overview" aria-labelledby="overview-title">
          <div className="section-heading"><div><span className="eyebrow">ملخص النظام</span><h2 id="overview-title">حالة الاشتراكات</h2></div><span className="live-indicator"><span /> بيانات مباشرة</span></div>
          {overview.isLoading ? <div className="stats-grid stats-loading"><div /><div /><div /><div /></div> : <div className="stats-grid">
            <StatCard label="إجمالي الأكواد" value={overview.data?.total ?? 0} icon={KeyRound} tone="neutral" />
            <StatCard label="صالحة للاستخدام" value={overview.data?.active ?? 0} icon={CheckCircle2} tone="green" />
            <StatCard label="اشتراكات منتهية" value={overview.data?.expired ?? 0} icon={Clock3} tone="amber" />
            <StatCard label="أكواد موقوفة" value={overview.data?.blocked ?? 0} icon={Ban} tone="red" />
          </div>}
        </section>

        {showCreate && <section className="create-panel" aria-labelledby="create-title">
          <div className="panel-title-row"><div><span className="eyebrow">إصدار جديد</span><h2 id="create-title">إنشاء أكواد تفعيل</h2></div><button className="icon-button" aria-label="إغلاق نموذج إنشاء الأكواد" onClick={() => setShowCreate(false)}><X size={18} /></button></div>
          <form onSubmit={handleCreate} className="create-form">
            <label>عدد الأكواد<input type="number" min="1" max="100" value={batchSize} onChange={(e) => setBatchSize(e.target.value)} required /></label>
            <label>مدة الاشتراك<select value={plan} onChange={(e) => setPlan(e.target.value)}><option value="day">يوم واحد</option><option value="week">أسبوع</option><option value="month">شهر (30 يومًا)</option><option value="lifetime">دائم</option></select></label>
            <label>عدد الأجهزة المسموح بها<input type="number" min="1" max="20" value={maxDevices} onChange={(e) => setMaxDevices(e.target.value)} required /></label>
            <label className="note-field">ملاحظة داخلية <span className="optional-label">اختياري</span><input type="text" maxLength={255} placeholder="مثال: حملة ديسمبر" value={note} onChange={(e) => setNote(e.target.value)} /></label>
            <button className="create-button form-submit" type="submit" disabled={create.isPending}><Plus size={17} />{create.isPending ? "جارٍ الإصدار..." : "إصدار الأكواد"}</button>
          </form>
          {create.error && <p className="inline-error" role="alert">تعذر إنشاء الأكواد. تحقق من اتصال قاعدة البيانات.</p>}
          {generatedCodes.length > 0 && <div className="generated-result"><div className="generated-head"><span><Check size={16} /> تم إنشاء {generatedCodes.length.toLocaleString("ar")} كود — احفظها الآن، ستظهر كاملة مرة واحدة فقط.</span><button className="copy-button" onClick={() => void handleCopy()}><Copy size={15} />{copied ? "تم النسخ" : "نسخ الأكواد"}</button></div><pre dir="ltr">{generatedCodes.join("\n")}</pre></div>}
        </section>}

        <section id="codes" className="codes-section" aria-labelledby="codes-title">
          <div className="section-heading codes-heading"><div><span className="eyebrow">سجل الاشتراكات</span><h2 id="codes-title">أكواد التفعيل</h2></div><span className="row-count">{rows.length.toLocaleString("ar")} نتيجة</span></div>
          <div className="table-toolbar"><label className="search-box"><Search size={17} aria-hidden="true" /><span className="sr-only">ابحث عن كود أو آخر ستة أحرف</span><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحث عن كود أو آخر 6 أحرف" /></label><label className="filter-select"><span className="sr-only">تصفية الأكواد بحسب الحالة</span><select value={filter} onChange={(e) => setFilter(e.target.value as CodeFilter)}><option value="all">كل الحالات</option><option value="ready">جاهز للتفعيل</option><option value="active">نشط</option><option value="expired">منتهي</option><option value="suspended">موقوف</option></select></label></div>
          {errorMessage && <div className="table-alert" role="alert">تعذر تحديث البيانات. تحقق من الاتصال ثم أعد المحاولة.</div>}
          <div className="table-frame"><table className="codes-table"><thead><tr><th>الكود</th><th>الحالة</th><th>المدة</th><th>الأجهزة</th><th>تاريخ الإنشاء</th><th>ينتهي في</th><th><span className="sr-only">إجراءات</span></th></tr></thead><tbody>
            {codes.isLoading ? <tr><td colSpan={7} className="empty-cell"><LoaderCircle className="spin-icon" size={20} /> جارٍ تحميل الأكواد...</td></tr> : rows.length === 0 ? <tr><td colSpan={7} className="empty-cell"><div className="empty-icon"><KeyRound size={20} /></div><strong>لا توجد أكواد هنا بعد</strong><span>أنشئ أول كود تفعيل لبدء إدارة الاشتراكات.</span></td></tr> : rows.map((row) => <tr key={row.id}>
              <td><span className="masked-code" dir="ltr">••••••-{row.suffix}</span>{row.note && <small className="code-note">{row.note}</small>}</td>
              <td><span className={`status-pill status-${row.status}`}><span />{statusLabels[row.status]}</span></td>
              <td>{planLabels[row.plan]}</td>
              <td><span className="device-count"><Users size={14} aria-hidden="true" /> {row.deviceCount}/{row.maxDevices}</span></td>
              <td>{formatDate(row.createdAt)}</td><td>{formatDate(row.expiresAt)}</td>
              <td><div className="row-actions">{row.status !== "suspended" && row.status !== "expired" ? <button className="icon-button action-danger" aria-label={`إيقاف الكود المنتهي بـ ${row.suffix}`} title="إيقاف الكود" onClick={() => void handleSuspend(row.id, true)}><Ban size={16} /></button> : row.status === "suspended" ? <button className="icon-button action-enable" aria-label={`إعادة تفعيل الكود المنتهي بـ ${row.suffix}`} title="إعادة تفعيل الكود" onClick={() => void handleSuspend(row.id, false)}><CheckCircle2 size={16} /></button> : null}<button className="icon-button" aria-label={`إعادة ضبط الأجهزة للكود المنتهي بـ ${row.suffix}`} title="إعادة ضبط الأجهزة" onClick={() => void handleReset(row.id)}><RotateCcw size={16} /></button></div></td>
            </tr>)}
          </tbody></table></div>
          <div className="table-footnote"><ShieldCheck size={14} aria-hidden="true" /> تُعرض الأكواد مخفية؛ القيمة الكاملة لا تُحفظ في قاعدة البيانات وتُكشف مرة واحدة عند الإصدار.</div>
        </section>
      </div>
      <footer className="admin-footer"><span>عزازيز · نظام إدارة الاشتراكات</span><Link href="/">العودة إلى واجهة التفعيل <ArrowLeft size={14} /></Link></footer>
    </section>
  </main>;
}
