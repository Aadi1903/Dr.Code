const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * Analyzes a resume against a JD and generates 4 templates.
 * @param {string} jobDescription 
 * @param {string} resumeText 
 * @returns {Promise<Object>} The structured JSON analysis and templates
 */
async function generateAnalysisAndTemplates(jobDescription, resumeText) {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    generationConfig: {
      responseMimeType: "application/json",
    }
  });

  const prompt = `
You are an expert ATS (Applicant Tracking System) career coach and formatting specialist.

TASK 1: ANALYSIS
Compare the provided resume against the job description. Find missing skills, strengths, and areas to improve.

TASK 2: REWRITE & FORMATTING
Convert the raw resume into a clean, modern, and professional resume tailored to the job description.
Use proper sections like:
- Name & Contact Information
- Summary / Objective
- Skills
- Projects
- Experience (if any)
- Education

Improve formatting:
- Use bullet points instead of paragraphs for descriptions.
- Keep sentences concise and impactful.
- Use action verbs (Built, Developed, Designed, Implemented, etc.).

Enhance content:
- Rewrite weak lines to sound more professional.
- Add measurable impact where possible (e.g., "improved performance by 30%").
- Keep it within 1 page (or max 2 if needed).
- Maintain a clean structure with proper spacing and alignment.

Provide 4 completely rewritten versions of the full resume using these distinct styles (ONLY adjust wording styles, maintain the exact section structures!):
- Template A: Modern Minimalist
- Template B: Executive Professional
- Template C: Creative Detail-Oriented
- Template D: ATS-Optimized Hybrid

OUTPUT REQUIREMENT:
You MUST output a JSON object EXACTLY matching this structure, with NO extra text:
{
  "score": <number between 0 and 10>,
  "missing_skills": ["skill1", "skill2"],
  "strengths": ["strength1", "strength2"],
  "suggestions": ["suggestion1", "suggestion2"],
  "improved_points": ["improved bullet 1", "improved bullet 2"],
  "templateA": "# Name\\n\\n## Summary\\n...",
  "templateB": "# Name\\n\\n## Summary\\n...",
  "templateC": "# Name\\n\\n## Summary\\n...",
  "templateD": "# Name\\n\\n## Summary\\n..."
}

Job Description:
${jobDescription}

Resume Data:
${resumeText}
`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    return JSON.parse(text);
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new Error("Failed to analyze resume with AI.");
  }
}

module.exports = { generateAnalysisAndTemplates };
