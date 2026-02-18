import { GoogleGenAI, Type } from "@google/genai";
import { DSKPTopic } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function parseStudentListFromPDF(base64Pdf: string): Promise<string[]> {
  // Upgraded to gemini-3-pro-preview for complex structured data extraction from PDF
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: [
      {
        parts: [
          {
            inlineData: {
              mimeType: 'application/pdf',
              data: base64Pdf,
            },
          },
          {
            text: "Extract a clean list of student names from this PDF document. Return ONLY a JSON array of strings. No extra text.",
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: { type: Type.STRING }
      }
    }
  });

  try {
    return JSON.parse(response.text || '[]');
  } catch (e) {
    console.error("Failed to parse student names", e);
    return [];
  }
}

export async function parseDSKPFromPDF(base64Pdf: string, subjectName: string): Promise<DSKPTopic[]> {
  // Upgraded to gemini-3-pro-preview for complex reasoning and extraction from educational documents
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: [
      {
        parts: [
          {
            inlineData: {
              mimeType: 'application/pdf',
              data: base64Pdf,
            },
          },
          {
            text: `This is a DSKP (Dokumen Standard Kurikulum dan Pentaksiran) for ${subjectName}. Extract all unique "Standard Kandungan" and "Standard Pembelajaran" pairs. "Standard Kandungan" usually refers to the main topic or content standard (e.g., 1.1), and "Standard Pembelajaran" is the specific learning standard (e.g., 1.1.1). Return a JSON array of objects with keys 'standardKandungan' and 'standardPembelajaran'. Include the descriptive text for each standard, not just the code.`,
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            standardKandungan: { type: Type.STRING },
            standardPembelajaran: { type: Type.STRING }
          },
          required: ['standardKandungan', 'standardPembelajaran']
        }
      }
    }
  });

  try {
    return JSON.parse(response.text || '[]');
  } catch (e) {
    console.error("Failed to parse DSKP data", e);
    return [];
  }
}