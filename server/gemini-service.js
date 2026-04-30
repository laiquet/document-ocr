import { GoogleGenerativeAI } from '@google/generative-ai';

const EXTRACTION_PROMPT = `You are an expert document analyst specializing in extracting tabular data from financial and business documents. 

Analyze the provided document carefully and extract ALL tables present in it. For each table found:

1. Identify the table title/heading (if visible near the table)
2. Extract all column headers exactly as they appear
3. Extract every row of data, preserving the exact values (numbers, dates, text)
4. If a table spans multiple sections, merge them logically
5. Preserve currency symbols, percentage signs, and number formatting
6. For merged/spanning cells, repeat the value in each relevant row

Return your response as a JSON object with this exact structure:
{
  "document_type": "string describing the document type (e.g., Invoice, Bank Statement, Balance Sheet, Receipt, Tax Form, etc.)",
  "document_summary": "Brief one-line summary of the document content",
  "tables": [
    {
      "table_index": 0,
      "title": "Table title or description if identifiable, otherwise 'Table 1'",
      "headers": ["Column1", "Column2", "Column3"],
      "rows": [
        ["value1", "value2", "value3"],
        ["value4", "value5", "value6"]
      ],
      "row_count": 2,
      "column_count": 3,
      "notes": "Any relevant observations about this table (e.g., contains totals row, has subtotals, etc.)"
    }
  ],
  "page_number": null,
  "additional_text": "Any important non-tabular text found (e.g., document number, dates, addresses) — keep brief"
}

Rules:
- Extract ALL tables, even small ones (2+ rows with structured columns)
- If no tables are found, return an empty "tables" array with a note in "additional_text"
- Numbers should be extracted as strings preserving their original formatting
- Do NOT infer or calculate values not present in the document
- If a cell is empty, use an empty string ""
- Be thorough — missing data is worse than extra data`;

export class GeminiService {
  constructor(apiKey) {
    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
      throw new Error(
        'GEMINI_API_KEY is not configured. Please add your API key to the .env file.\n' +
        'Get one at: https://aistudio.google.com/apikey'
      );
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    });
  }

  /**
   * Extract tables from a single document page/image
   * @param {Buffer} fileBuffer - The file content
   * @param {string} mimeType - MIME type of the file
   * @param {number|null} pageNumber - Page number for multi-page docs
   * @returns {Promise<object>} Extracted table data
   */
  async extractFromImage(fileBuffer, mimeType, pageNumber = null) {
    const base64Data = fileBuffer.toString('base64');

    const prompt = pageNumber !== null
      ? `${EXTRACTION_PROMPT}\n\nThis is page ${pageNumber} of a multi-page document. Set "page_number" to ${pageNumber}.`
      : EXTRACTION_PROMPT;

    const result = await this.model.generateContent([
      { text: prompt },
      {
        inlineData: {
          mimeType: mimeType,
          data: base64Data,
        },
      },
    ]);

    const response = result.response;
    const text = response.text();

    try {
      return JSON.parse(text);
    } catch (e) {
      // Try to extract JSON from the response if it's wrapped in markdown
      const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[1]);
      }
      throw new Error('Failed to parse Gemini response as JSON');
    }
  }

  /**
   * Extract tables from a PDF (sent as the full file)
   * @param {Buffer} pdfBuffer - The PDF file content
   * @returns {Promise<object>} Extracted table data with all pages
   */
  async extractFromPDF(pdfBuffer) {
    const base64Data = pdfBuffer.toString('base64');

    const pdfPrompt = `${EXTRACTION_PROMPT}

IMPORTANT: This is a multi-page PDF document. You must analyze EVERY page. 
For each table you find, set the "page_number" field to indicate which page it was found on (1-indexed).
Return ALL tables from ALL pages in a single "tables" array.

Return your response as:
{
  "document_type": "...",
  "document_summary": "...",
  "total_pages_analyzed": <number>,
  "tables": [
    {
      "table_index": 0,
      "page_number": 1,
      "title": "...",
      "headers": [...],
      "rows": [[...]],
      "row_count": ...,
      "column_count": ...,
      "notes": "..."
    }
  ],
  "additional_text": "..."
}`;

    const result = await this.model.generateContent([
      { text: pdfPrompt },
      {
        inlineData: {
          mimeType: 'application/pdf',
          data: base64Data,
        },
      },
    ]);

    const response = result.response;
    const text = response.text();

    try {
      return JSON.parse(text);
    } catch (e) {
      const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[1]);
      }
      throw new Error('Failed to parse Gemini response as JSON');
    }
  }
}
