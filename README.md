# عقودي (Uqoodi)

نظام إدارة ومراجعة العقود بالذكاء الاصطناعي — يحلل عقود البنوك ويتحقق من امتثالها للوائح ساما (SAMA).

## الرابط المباشر

**التطبيق الكامل (تسجيل دخول + تحليل عقود بالذكاء الاصطناعي):**
https://uqoodi-api.onrender.com

## البنية التقنية

- `artifacts/contract-analyzer` — الواجهة الأمامية (React + Vite + TailwindCSS)
- `artifacts/api-server` — الخادم الخلفي (Node/Express + Google Gemini AI)
- `lib/db` — طبقة قاعدة البيانات (Drizzle ORM + PostgreSQL)
- `lib/api-zod` / `lib/api-client-react` — التحقق من صحة البيانات وعميل API مشترك

منشور مجاناً عبر Render (الخادم) و Neon (قاعدة البيانات PostgreSQL).
