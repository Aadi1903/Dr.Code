const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * Parses the resume against JD just to provide feedback.
 */
async function generateAnalysisOnly(jobDescription, resumeText) {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    // Enforce JSON output format
    generationConfig: { responseMimeType: "application/json" }
  });

  const prompt = `
You are an expert ATS career coach. Compare the provided resume against the job description. Find missing skills, strengths, and areas to improve.
OUTPUT REQUIREMENT: Output a JSON object EXACTLY matching this structure:
{
  "score": <number between 0 and 10>,
  "missing_skills": ["skill1", "skill2"],
  "strengths": ["strength1", "strength2"],
  "suggestions": ["suggestion1", "suggestion2"]
}

Job Description:
${jobDescription}

Resume Data:
${resumeText}
`;
  const result = await model.generateContent(prompt);
  return JSON.parse(result.response.text());
}

/**
 * Injects resume tailored data into the provided LaTeX template.
 */
async function generateLatexResume(jobDescription, resumeText, latexTemplate) {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
  });

  const prompt = `
You are an expert LaTeX developer and professional Resume formatting specialist.

TASK:
I will provide you with a raw LaTeX Resume Template, a Job Description, and a User's Resume. 
Your job is to COMPLETELY FILL OUT the LaTeX template with the user's information, beautifully tailored to the Job Description.

FORMATTING RULES:
1. ONLY USE the structure and macros provided in the provided LaTeX template. Do not invent new packages or commands.
2. Ensure the resulting LaTeX is 100% syntactically correct and will compile without errors.
3. Escape any special LaTeX characters (like %, &, $, #, _) present in the user's text!
4. Write concise, achievement-driven bullet points with strong action verbs.
5. Keep the length appropriate (usually 1 page).

OUTPUT:
Return ONLY the raw, perfectly valid LaTeX code. DO NOT wrap it in markdown block quotes (e.g. \`\`\`latex). Start immediately with \`\\documentclass\` or the first line of the given template, and end exactly with \`\\end{document}\`.

===== Job Description =====
${jobDescription}

===== User Resume =====
${resumeText}

===== The LaTeX Template to Fill In =====
${latexTemplate}
`;
  const result = await model.generateContent(prompt);
  let text = result.response.text();
  // Clean potential markdown blocks just in case
  if (text.startsWith('\`\`\`')) {
    text = text.replace(/^\`\`\`(latex|tex)?\\n/, '').replace(/\\n\`\`\`$/, '');
  }
  return text.trim();
}

module.exports = { generateAnalysisOnly, generateLatexResume };
