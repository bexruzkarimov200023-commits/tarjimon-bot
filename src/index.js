import 'dotenv/config';
import express from 'express';
import { Markup, Telegraf } from 'telegraf';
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
const LANGUAGE_NAMES = {
  uz: 'O‘zbekcha',
  en: 'Inglizcha',
  ru: 'Ruscha',
  tr: 'Turkcha',
  ar: 'Arabcha',
  de: 'Nemischa',
  fr: 'Fransuzcha',
  es: 'Ispancha',
  'zh-CN': 'Xitoycha',
};
const mainKeyboard = Markup.keyboard([
  ['🇺🇿 O‘zbekchaga', '🌐 Boshqa tilga'],
  ['ℹ️ Yordam'],
]).resize();
const languageKeyboard = Markup.inlineKeyboard([
  [
    Markup.button.callback('🇬🇧 Inglizcha', 'language:en'),
    Markup.button.callback('🇷🇺 Ruscha', 'language:ru'),
  ],
  [
    Markup.button.callback('🇹🇷 Turkcha', 'language:tr'),
    Markup.button.callback('🇸🇦 Arabcha', 'language:ar'),
  ],
  [
    Markup.button.callback('🇩🇪 Nemischa', 'language:de'),
    Markup.button.callback('🇫🇷 Fransuzcha', 'language:fr'),
  ],
  [
    Markup.button.callback('🇪🇸 Ispancha', 'language:es'),
    Markup.button.callback('🇨🇳 Xitoycha', 'language:zh-CN'),
  ],
]);

function getTargetLanguage(ctx) {
  return userLanguages.get(ctx.from.id) ?? DEFAULT_LANGUAGE;
}

bot.start((ctx) => {
  ctx.reply(
    'Salom! Men tarjimon botman.\n\n' +
      '1. Pastdagi tugmalardan tarjima qilinadigan tilni tanlang.\n' +
      '2. Tarjima qilinadigan matnni yuboring.\n\n' +
      'Bot matn tilini o‘zi aniqlaydi.',
    mainKeyboard,
  );
});

bot.help((ctx) => {
  ctx.reply(
    'Qanday ishlatish:\n' +
      '1. “🇺🇿 O‘zbekchaga” yoki “🌐 Boshqa tilga” tugmasini bosing.\n' +
      '2. Boshqa tilni tanlasangiz, ro‘yxatdan tilni bosing.\n' +
      '3. Matnni yuboring — bot uni tanlangan tilga tarjima qiladi.\n\n' +
      '/to en kabi buyruq bilan ham til tanlash mumkin.\n' +
      '/language — hozirgi tarjima tilini ko‘rsatadi.',
    mainKeyboard,
  );
});

bot.hears('🇺🇿 O‘zbekchaga', (ctx) => {
  userLanguages.set(ctx.from.id, DEFAULT_LANGUAGE);
  return ctx.reply('✅ O‘zbekchaga tarjima tanlandi. Endi matnni yuboring.', mainKeyboard);
});

bot.hears('🌐 Boshqa tilga', (ctx) => {
  return ctx.reply('Qaysi tilga tarjima qilay? Quyidagi tugmalardan birini tanlang:', languageKeyboard);
});

bot.hears('ℹ️ Yordam', (ctx) => {
  return ctx.reply(
    'Tilni tugmalar orqali tanlang, keyin tarjima qilinadigan matnni yuboring.',
    mainKeyboard,
  );
});

bot.action(/^language:(.+)$/, async (ctx) => {
  const languageCode = ctx.match[1];
  const languageName = LANGUAGE_NAMES[languageCode];
  if (!languageName) {
    await ctx.answerCbQuery('Bu til tanlovi mavjud emas.', { show_alert: true });
    return;
  }

  userLanguages.set(ctx.from.id, languageCode);
  await ctx.answerCbQuery(`${languageName} tanlandi`);
  return ctx.reply(`✅ ${languageName} tanlandi. Endi matnni yuboring.`, mainKeyboard);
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
  const languageName = LANGUAGE_NAMES[normalizedCode] ?? normalizedCode;
  return ctx.reply(`✅ ${languageName} tanlandi. Endi matnni yuboring.`, mainKeyboard);
});

bot.command('uz', (ctx) => {
  userLanguages.set(ctx.from.id, DEFAULT_LANGUAGE);
  return ctx.reply('✅ O‘zbekchaga tarjima tanlandi. Endi matnni yuboring.', mainKeyboard);
});

bot.command('language', (ctx) => {
  const languageCode = getTargetLanguage(ctx);
  return ctx.reply(`Hozirgi tarjima tili: ${LANGUAGE_NAMES[languageCode] ?? languageCode}`, mainKeyboard);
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
