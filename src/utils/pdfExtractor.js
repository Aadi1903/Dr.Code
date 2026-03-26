const pdfParse = require('pdf-parse');

/**
 * Extracts text from a PDF buffer.
 * @param {Buffer} pdfBuffer - The buffer containing the PDF file.
 * @returns {Promise<string>} - The extracted text.
 */
async function extractTextFromPDF(pdfBuffer) {
  try {
    const data = await pdfParse(pdfBuffer);
    return data.text;
  } catch (error) {
    console.error('Error extracting text from PDF:', error);
    throw new Error('Failed to extract text from the provided PDF.');
  }
}

module.exports = { extractTextFromPDF };
