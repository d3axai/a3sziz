# نشر عزازيز على Vercel مع Neon

1. اربط مستودع GitHub في Vercel من جذر المشروع، واستخدم Node.js 22.x. أوامر البناء موجودة في `vercel.json` و`package.json`.

2. اربط مشروع Neon بقاعدة Vercel أو استخدم اتصال Neon موجودًا. يحتاج الخادم إلى متغير اتصال PostgreSQL سري واحد على الأقل: `AZIZ_PROJECT_DATABASE_URL` أو `AZIZ_PROJECT_POSTGRES_URL` أو `DATABASE_URL`. يجب أن تكون السلسلة بصيغة PostgreSQL مع `sslmode=require`. لا ترفع ملف `.env` إلى Git.

3. يحتاج Neon Auth إلى `AZIZ_PROJECT_NEON_AUTH_BASE_URL` أو `AZIZ_PROJECT_VITE_NEON_AUTH_URL` للواجهة، وإلى `AZIZ_PROJECT_NEON_AUTH_JWKS_URL` للتحقق الخادمي من JWT. قيمة URL العامة فقط تصل إلى المتصفح؛ لا تضع JWKS أو اتصالات قاعدة البيانات في إعدادات الواجهة.

4. حدّد المدير صراحةً عبر `AZIZ_PROJECT_OWNER_OPEN_ID` أو `AZIZ_PROJECT_OWNER_EMAIL` (أو الأسماء القديمة `OWNER_OPEN_ID` و`OWNER_EMAIL`). لا يجعل التطبيق أول مستخدم مديرًا تلقائيًا.

5. فعّل Google OAuth في Neon Auth إذا كان زر الدخول يستخدم Google، وأضف نطاقات `a3sziz.xyz` وبيئة Vercel إلى النطاقات المسموحة في Neon Auth. إذا لم يكن Google مفعّلًا، فعّل مزودًا آخر في Neon Auth وعدّل `provider` في `client/src/const.ts` بدل ترك زر لا يعمل.

6. محليًا نفذ `pnpm install --frozen-lockfile` ثم `pnpm check` و`pnpm test` و`pnpm run build:static` و`pnpm run build`. بعد ضبط اتصال قاعدة البيانات نفذ `pnpm db:migrate` لإنشاء الجداول الجديدة.

7. القاعدة الجديدة لا تنقل بيانات القاعدة القديمة تلقائيًا. خذ نسخة احتياطية واستوردها فقط إذا كانت هناك بيانات يجب الحفاظ عليها.

8. متغيرات `MANUS_*` تخص مسار Manus القديم أو تكاملات اختيارية، وليست بدائل لمتغيرات Neon. اتركها فقط إذا كان جزء آخر من التطبيق يحتاجها، ولا تضع قيمًا وهمية لها.

9. بعد النشر تحقق من `/api/health` و`/api/platform/config.js` والصفحة الرئيسية، ثم اختبر تسجيل الدخول في `/admin` بحساب المالك المصرح به. لا تعرض قيم متغيرات البيئة في السجلات أو تقارير الفحص.
