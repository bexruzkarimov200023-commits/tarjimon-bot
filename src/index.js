import 'dotenv/config';
import express from 'express';
import { Telegraf } from 'telegraf';
import { translate } from '@vitalets/google-translate-api';

const token = process.env.BOT_TOKEN;
if (!token) {
  throw new Error("BOT_TOKEN topilmadi. PowerShell’da `Copy-Item .env.example .env` buyrug‘ini bajaring, " +
      "so‘ng .env faylidagi BOT_TOKEN qiymatini BotFather tokeniga almashtiring.");
}

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT 1 dan 65535 gacha bo‘lgan butun son bo‘lishi kerak.');
}

const bot = new Telegraf(token);
const app = express();
const userLanguages = new Map();
const DEFAULT_LANGUAGE = 'uz';
const MAX_TEXT_LENGTH = 5000;

function getTargetLanguage(ctx) {
  return userLanguages.get(ctx.from.id) ?? DEFAULT_LANGUAGE;
}

bot.start((ctx) => {
  ctx.reply(
    'Salom! Men tarjimon botman.\n\n' +
      'Yuborgan matningizni avtomatik aniqlab, o‘zbek tiliga tarjima qilaman.\n' +
      'Boshqa tilga tarjima qilish uchun /to en yoki /to ru kabi buyruq yuboring.\n' +
      'O‘zbek tiliga qaytish uchun /uz buyrug‘ini yuboring.\n' +
      'Yordam: /help',
  );
});

bot.help((ctx) => {
  ctx.reply(
    'Matn yuboring — bot uni tanlangan tilga tarjima qiladi.\n\n' +
      '/to <til_kodi> — tarjima tilini tanlash (masalan: /to en, /to ru, /to tr)\n' +
      '/uz — tarjima tilini o‘zbekchaga qaytarish\n' +
      '/language — hozirgi tarjima tilini ko‘rish\n' +
      '/help — yordam\n\n' +
      'Dastlabki tarjima tili: o‘zbekcha (uz). Til kodlari Google Translate qo‘llaydigan kodlar bo‘lishi kerak.',
  );
});

bot.command('to', (ctx) => {
  const languageCode = ctx.message.text.trim().split(/\s+/)[1];
  if (!languageCode || !/^[a-z]{2,3}(?:-[a-z]{2,4})?$/i.test(languageCode)) {
    return ctx.reply('Til kodini kiriting. Masalan: /to en yoki /to zh-CN');
  }

  const normalizedCode = languageCode
    .split('-')
    .map((part, index) => (index === 0 ? part.toLowerCase() : part.toUpperCase()))
    .join('-');
  userLanguages.set(ctx.from.id, normalizedCode);
  return ctx.reply(`Tayyor! Endi yuborgan matnlaringiz ${normalizedCode} tiliga tarjima qilinadi.`);
});

bot.command('uz', (ctx) => {
  userLanguages.set(ctx.from.id, DEFAULT_LANGUAGE);
  return ctx.reply('Tarjima tili o‘zbekchaga o‘rnatildi.');
});

bot.command('language', (ctx) => {
  return ctx.reply(`Hozirgi tarjima tili: ${getTargetLanguage(ctx)}`);
});

bot.on('text', async (ctx) => {
  const sourceText = ctx.message.text.trim();
  if (!sourceText) {
    return;
  }

  if (sourceText.length > MAX_TEXT_LENGTH) {
    return ctx.reply(`Matn juda uzun. Iltimos, ${MAX_TEXT_LENGTH} belgidan qisqa matn yuboring.`);
  }

  try {
    const result = await translate(sourceText, { to: getTargetLanguage(ctx) });
    if (!result.text) {
      throw new Error('Tarjima xizmati bo‘sh javob qaytardi.');
    }

    return ctx.reply(result.text, { reply_to_message_id: ctx.message.message_id });
  } catch (error) {
    console.error('Tarjima xatosi:', error);
    return ctx.reply(
      'Tarjima amalga oshmadi. Til kodini tekshiring yoki birozdan keyin qayta urinib ko‘ring.',
      { reply_to_message_id: ctx.message.message_id },
    );
  }
});

bot.catch((error, ctx) => {
  console.error(`Bot xatosi (${ctx.updateType}):`, error);
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

const server = app.listen(port, () => {
  console.log(`Health endpoint http://localhost:${port}/health manzilida ishlayapti.`);
});

bot.launch().catch((error) => {
  console.error('Telegram botni ishga tushirib bo‘lmadi:', error);
  server.close(() => {
    process.exitCode = 1;
  });
});

function shutdown(signal) {
  console.log(`${signal} qabul qilindi, bot to‘xtatilmoqda...`);
  bot.stop(signal);
  server.close();
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
