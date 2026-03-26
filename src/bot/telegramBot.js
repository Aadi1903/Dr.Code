const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

const { getUserState, updateUserState, clearUserState } = require('../state/userState');
const { extractTextFromPDF } = require('../utils/pdfExtractor');
const { generateAnalysisOnly, generateLatexResume } = require('../ai/gemini');

function setupBot(bot) {
  bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    updateUserState(chatId, { step: 'AWAITING_JD', jobDescription: null, resumeText: null, analysis: null });
    
    const welcomeText = `Welcome to the **AI Resume Analyzer & Formatting Bot!** 📄✨
First, please send me the **Job Description** you are targeting.`;
    
    bot.sendMessage(chatId, welcomeText, { parse_mode: 'Markdown' });
  });

  bot.on('message', async (msg) => {
    const chatId = msg.chat.id;
    const text = msg.text;
    const document = msg.document;
    
    if (text === '/start') return;

    const state = getUserState(chatId);

    if (state.step === 'AWAITING_JD') {
      if (!text) return bot.sendMessage(chatId, "Please send the Job Description as text.");
      
      updateUserState(chatId, { step: 'AWAITING_RESUME', jobDescription: text });
      return bot.sendMessage(chatId, "Great! Now please **upload your existing resume** in **PDF** format.", { parse_mode: 'Markdown' });
    } 
    
    else if (state.step === 'AWAITING_RESUME') {
      if (!document || document.mime_type !== 'application/pdf') {
        return bot.sendMessage(chatId, "Please upload your resume as a valid PDF document.");
      }

      try {
        const processingMsg = await bot.sendMessage(chatId, "⏳ Downloading and analyzing. This might take a minute...");

        // Download and Extract
        const fileLink = await bot.getFileLink(document.file_id);
        const response = await fetch(fileLink);
        if (!response.ok) throw new Error("Failed to download PDF from Telegram.");
        
        const arrayBuffer = await response.arrayBuffer();
        const pdfBuffer = Buffer.from(arrayBuffer);
        const resumeText = await extractTextFromPDF(pdfBuffer);
        if (!resumeText.trim()) return bot.sendMessage(chatId, "Could not extract text from the PDF.");

        bot.editMessageText("🤖 AI is analyzing your resume against the Job Description...", { chat_id: chatId, message_id: processingMsg.message_id });

        // Analyze
        const analysis = await generateAnalysisOnly(state.jobDescription, resumeText);
        updateUserState(chatId, { step: 'AWAITING_CHOICE', resumeText, analysis });

        // Send Analysis
        const summaryText = `✅ **Analysis Complete!**
**Match Score:** ${analysis.score}/10
**Missing Skills:** ${analysis.missing_skills.length > 0 ? analysis.missing_skills.join(', ') : 'None!'}
**Top Strengths:** ${analysis.strengths.length > 0 ? analysis.strengths.join(', ') : 'N/A'}`;

        await bot.sendMessage(chatId, summaryText, { parse_mode: 'Markdown' });

        // Ask for Template Choice
        const choicePrompt = `✨ **I can now generate a beautifully formatted resume based on premium LaTeX templates!**

Please choose a format by replying with **1**, **2**, or **3**:
- **1**: Classic Academic / Minimalist (temp1)
- **2**: Executive Professional (temp2)
- **3**: Modern Standard (temp3)`;

        await bot.sendMessage(chatId, choicePrompt, { parse_mode: 'Markdown' });

      } catch (error) {
        console.error("Error processing resume:", error);
        bot.sendMessage(chatId, "Sorry, an error occurred while processing your request. Type /start to try again.");
        clearUserState(chatId);
      }
    } 
    
    else if (state.step === 'AWAITING_CHOICE') {
      if (!text) return bot.sendMessage(chatId, "Please reply with 1, 2, or 3.");

      const choice = text.trim();
      const validChoices = ['1', '2', '3'];

      if (!validChoices.includes(choice)) {
        return bot.sendMessage(chatId, "Invalid choice. Please reply with exactly 1, 2, or 3.");
      }

      try {
        await bot.sendMessage(chatId, `📄 Generating your flawless LaTeX resume tailored to Template **${choice}**... This will take a moment so I can write and compile the code!`, { parse_mode: 'Markdown' });

        // Read Template
        const templatePath = path.join(__dirname, '..', 'templates', `temp${choice}.tex`);
        const templateContent = fs.readFileSync(templatePath, 'utf8');

        // AI Injection
        const filledLatex = await generateLatexResume(state.jobDescription, state.resumeText, templateContent);

        // Compile LaTeX
        const tempFilename = `resume_${chatId}_${Date.now()}`;
        const texPath = path.join('/tmp', `${tempFilename}.tex`);
        const pdfPath = path.join('/tmp', `${tempFilename}.pdf`);
        
        fs.writeFileSync(texPath, filledLatex);

        // Compile with tectonic
        await execPromise(`./tectonic ${texPath}`, { cwd: path.join(__dirname, '..', '..') });

        // Send PDF
        await bot.sendDocument(chatId, fs.createReadStream(pdfPath), {
          caption: `✅ Here is your beautifully rewritten resume using **Template ${choice}**! 🎉\n\nYou can reply with **1, 2, or 3** to try a different layout, or type /start to analyze another job.`,
          parse_mode: 'Markdown'
        }, {
          filename: `Professional_Resume_${choice}.pdf`,
          contentType: 'application/pdf'
        });

      } catch (error) {
        console.error("Error generating LaTeX PDF:", error);
        bot.sendMessage(chatId, "Sorry, my LaTeX compiler ran into an error generating that specific template format. Please try another number (1, 2, 3).");
      }
    }
  });
}

module.exports = { setupBot };
