# Telegram tarjimon bot

Bot yuborilgan matn tilini avtomatik aniqlaydi va uni o‘zbek tiliga yoki tugma orqali tanlangan tilga tarjima qiladi. Bot Telegraf, Express va Google Translate kutubxonasidan foydalanadi.

## Talablar

- Node.js 18 yoki undan yangi versiya
- Telegram'da [@BotFather](https://t.me/BotFather) orqali yaratilgan bot tokeni

## O‘rnatish va ishga tushirish

```bash
npm install
```

`.env.example` faylidan `.env` nusxa yarating va `BOT_TOKEN` qiymatiga BotFather bergan tokenni kiriting. Haqiqiy tokenni `.env.example` fayliga yoki repozitoriyga qo‘shmang. Windows PowerShell'da:

```powershell
Copy-Item .env.example .env
```

So‘ng `.env` faylini tahrirlang va botni ishga tushiring:

```bash
npm start
```

`PORT` o‘zgaruvchisi Express health endpoint portini belgilaydi; standart qiymati `3000`. Endpoint: `/health`.

## Bot buyruqlari

- `/start` — bot bilan tanishish
- `/help` — yordam
- `🇺🇿 O‘zbekchaga` tugmasi — tarjima tilini o‘zbekchaga tanlash
- `🌐 Boshqa tilga` tugmasi — tarjima tilini ro‘yxatdan tanlash
- `/to en` — tarjima tilini inglizchaga o‘rnatish
- `/to ru` — tarjima tilini ruschaga o‘rnatish
- `/to zh-CN` — misol tariqasida soddalashtirilgan xitoy tilini tanlash
- `/uz` — tarjima tilini o‘zbekchaga qaytarish
- `/language` — joriy tarjima tilini ko‘rish

Til kodi Google Translate qo‘llaydigan kodlardan bo‘lishi kerak. Tanlangan til bot qayta ishga tushguncha xotirada saqlanadi. Tarjima xizmati uchinchi tomon xizmatidir; uning so‘rov cheklovlari va mavjudligiga bog‘liq bo‘lishi mumkin.
