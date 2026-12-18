# TrendAds

منصة إعلانات للناشرين — تسجيل ناشر، إضافة موقع بتحقق ملكية، لوحة أرباح، طلب سحب، ولوحة إدارة.

## التشغيل

```bash
npm install
DATABASE_URL=postgres://... \
SESSION_SECRET=... \
ADMIN_EMAIL=... ADMIN_PASSWORD=... \
npm start
```

- `GET /` الصفحة الرئيسية (عربي RTL)
- `POST /register` و `GET/POST /login` تسجيل ودخول الناشرين (bcrypt)
- `/dashboard` لوحة الناشر: نظرة عامة، مواقعي، الأرباح، السحب
- `/admin` لوحة الإدارة: الناشرين، المواقع، طلبات السحب
- `GET /healthz` للمتابعة (keep-alive)

## متغيرات البيئة

| المتغير | الوصف |
| --- | --- |
| `DATABASE_URL` | رابط Postgres (Supabase session pooler) |
| `SESSION_SECRET` | مفتاح توقيع الكوكيز |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | حساب الإدارة اللي بيتم إنشاؤه/تحديثه عند التشغيل |

الجداول بتتعمل تلقائيًا عند أول تشغيل (`users`, `sites`, `earnings_daily`, `withdrawals`).

## الاستضافة

Render free web service + Supabase free Postgres. `.github/workflows/keepalive.yml` بيعمل ping كل 7 دقايق عشان الخدمة ما تنامش.
