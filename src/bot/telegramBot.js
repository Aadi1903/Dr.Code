const { getUserState, updateUserState, clearUserState } = require('../state/userState');
const { extractTextFromPDF } = require('../utils/pdfExtractor');
const { generateResumePDF } = require('../utils/pdfGenerator');
const { generateAnalysisAndTemplates } = require('../ai/gemini');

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

        // 1. Download PDF
        const fileLink = await bot.getFileLink(document.file_id);
        const response = await fetch(fileLink);
        if (!response.ok) throw new Error("Failed to download PDF from Telegram.");
        
        const arrayBuffer = await response.arrayBuffer();
        const pdfBuffer = Buffer.from(arrayBuffer);

        // 2. Extract Text
        const resumeText = await extractTextFromPDF(pdfBuffer);
        if (!resumeText.trim()) {
          return bot.sendMessage(chatId, "Could not extract text from the PDF. Please ensure it contains selectable text.");
        }

        bot.editMessageText("🤖 AI is analyzing your resume against the Job Description and writing 4 tailored templates...", { chat_id: chatId, message_id: processingMsg.message_id });

        // 3. AI Analysis & Template Generation
        const analysis = await generateAnalysisAndTemplates(state.jobDescription, resumeText);
        updateUserState(chatId, { step: 'AWAITING_CHOICE', resumeText, analysis });

        // 4. Send Analysis Summary
        const summaryText = `✅ **Analysis Complete!**
**Match Score:** ${analysis.score}/10

**Missing Skills Needed:**
${analysis.missing_skills && analysis.missing_skills.length > 0 ? analysis.missing_skills.slice(0, 3).map(s => '• ' + s).join('\n') : 'None!'}

**Top Strengths:**
${analysis.strengths && analysis.strengths.length > 0 ? analysis.strengths.slice(0, 2).map(s => '• ' + s).join('\n') : 'N/A'}`;

        await bot.sendMessage(chatId, summaryText, { parse_mode: 'Markdown' });

        // 5. Ask for Template Choice
        const choicePrompt = `✨ **I've also rewritten your resume into 4 distinct templates tailored for this role!**

**Template A:** Modern Minimalist
**Template B:** Executive Professional
**Template C:** Creative Detail-Oriented
**Template D:** ATS-Optimized Hybrid

➡️ **Which template do you choose?**
Please reply with exactly **A**, **B**, **C**, or **D** to generate your final ATS-friendly PDF.`;

        await bot.sendMessage(chatId, choicePrompt, { parse_mode: 'Markdown' });

      } catch (error) {
        console.error("Error processing resume:", error);
        bot.sendMessage(chatId, "Sorry, an error occurred while processing your request. Type /start to try again.");
        clearUserState(chatId);
      }
    } 
    
    else if (state.step === 'AWAITING_CHOICE') {
      if (!text) return bot.sendMessage(chatId, "Please reply with A, B, C, or D.");

      const choice = text.trim().toUpperCase();
      const validChoices = ['A', 'B', 'C', 'D'];

      if (!validChoices.includes(choice)) {
        return bot.sendMessage(chatId, "Invalid choice. Please reply with exactly A, B, C, or D.");
      }

      try {
        await bot.sendMessage(chatId, `📄 Generating your final customized PDF for **Template ${choice}**...`, { parse_mode: 'Markdown' });

        const templateKey = `template${choice}`;
        const chosenTemplateText = state.analysis[templateKey];

        // Generate Final PDF
        const reportBuffer = await generateResumePDF(chosenTemplateText, choice);

        await bot.sendDocument(chatId, reportBuffer, {
          caption: `Here is your beautifully rewritten resume using **Template ${choice}**! 🎉\n\nYou can reply with another letter (A, B, C, D) to get another template format, or type /start to analyze another job.`,
          parse_mode: 'Markdown'
        }, {
          filename: `Tailored_Resume_Template_${choice}.pdf`,
          contentType: 'application/pdf'
        });

        // Do not clear state here, so the user can choose another template!

      } catch (error) {
        console.error("Error generating chosen PDF:", error);
        bot.sendMessage(chatId, "Sorry, an error occurred while generating your template. Type /start to try again.");
        clearUserState(chatId);
      }
    }
  });
}

module.exports = { setupBot };
