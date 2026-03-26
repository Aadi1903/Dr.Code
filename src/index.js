require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const express = require('express');
const ngrok = require('@ngrok/ngrok');
const { setupBot } = require('./bot/telegramBot');

const token = process.env.TELEGRAM_BOT_TOKEN;
const port = process.env.PORT || 3000;

if (!token) {
  console.error("ERROR: TELEGRAM_BOT_TOKEN is missing in the environment variables.");
  process.exit(1);
}

if (!process.env.GEMINI_API_KEY) {
  console.error("ERROR: GEMINI_API_KEY is missing in the environment variables.");
  process.exit(1);
}

// Initialize the bot with webhook mode instead of polling
const bot = new TelegramBot(token, { webHook: true });
// Setup bot handlers
setupBot(bot);

const app = express();

// Parse JSON bodies
app.use(express.json());

// Telegram webhook route
app.post(`/bot${token}`, (req, res) => {
  bot.processUpdate(req.body);
  res.sendStatus(200);
});

async function startServer() {
  app.listen(port, async () => {
    console.log(`🚀 Express server is running on port ${port}`);

    try {
      console.log('🔄 Starting ngrok tunnel...');
      
      const listener = await ngrok.forward({
        addr: port,
        authtoken_from_env: true
      });
      
      const url = listener.url();
      console.log(`✅ Ngrok tunnel is active at: ${url}`);
      
      // Set the telegram bot webhook
      await bot.setWebHook(`${url}/bot${token}`);
      console.log(`🤖 AI Resume Analyzer Bot is now listening via Webhooks!`);
    } catch (error) {
      console.error('❌ Error starting ngrok or setting webhook:', error);
      process.exit(1);
    }
  });
}

startServer();

// Handle unhandled promise rejections gracefully
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
