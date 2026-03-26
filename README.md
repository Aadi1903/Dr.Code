# AI Resume Analyzer Telegram Bot

A production-ready Telegram bot built with Node.js that performs AI-based resume analysis and optimization against a provided Job Description.

## Features

- **Conversational Flow:** Easy step-by-step process starting with `/start`.
- **Job Description & Resume Matching:** Uses Gemini 2.5 Flash to analyze keyword matching, skill gaps, role relevance, and experience alignment.
- **Automated PDF Extraction:** Extracts text seamlessly from uploaded resume PDFs.
- **Detailed PDF Reports:** Generates a clean, professional PDF report containing:
  - Match Score (0-10)
  - Missing Skills
  - Strengths
  - Suggestions for Improvement
  - Improved Resume Bullet Points
- **Robust Error Handling:** Handles invalid file types and API failures gracefully.

## Tech Stack

- **Node.js**
- **node-telegram-bot-api** (Telegram Bot interaction)
- **@google/generative-ai** (AI Analysis with Structured JSON Output)
- **pdf-parse** (PDF text extraction)
- **pdfkit** (PDF generation)
- **dotenv** (Environment variable management)

## Setup Instructions

### Prerequisites
- Node.js installed (v16 or higher recommended).
- A Telegram Bot Token from [@BotFather](https://t.me/botfather).
- A Gemini API Key from [Google AI Studio](https://aistudio.google.com/).

### Installation

1. Clone or download this repository.
2. Navigate to the project directory:
   \`\`\`bash
   cd Rumer_3B_bot
   \`\`\`
3. Install the dependencies:
   \`\`\`bash
   npm install
   \`\`\`

### Configuration

1. Copy the example environment file to create your own configuration:
   \`\`\`bash
   cp .env.example .env
   \`\`\`
2. Open the `.env` file and add your API keys:
   ```env
   TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

### Running the Bot Locally

To start the bot, run:
\`\`\`bash
node src/index.js
\`\`\`

You should see:
\`\`\`
🤖 AI Resume Analyzer Bot is running...
\`\`\`

Now you can message your bot on Telegram and send \`/start\`!

## Project Structure

- \`src/index.js\`: Entry point and bot initialization.
- \`src/bot/telegramBot.js\`: Main bot logic and message handlers.
- \`src/state/userState.js\`: In-memory state management for user sessions.
- \`src/ai/openai.js\`: OpenAI service integration for structured resume analysis.
- \`src/utils/pdfExtractor.js\`: Helper file for extracting text from PDF buffers.
- \`src/utils/pdfGenerator.js\`: Helper file for generating the final analysis PDF report.
