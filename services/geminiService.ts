import { GoogleGenAI, Type, Schema } from "@google/genai";
import { EXPECTED_DOCUMENTS, UNKNOWN_DOC_TYPE } from '../constants';

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing. Please set the API_KEY environment variable.");
  }
  return new GoogleGenAI({ apiKey });
};

// Helper for delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Helper for retry logic with exponential backoff
// Free tier has 15 RPM. If we hit a limit, we must stop and wait significantly.
// Strategies:
// 1. Base delay 10s.
// 2. If 429 (Quota), wait 20s + exponential backoff.
async function generateContentWithRetry(ai: GoogleGenAI, params: any, retries = 5) {
  for (let i = 0; i < retries; i++) {
    try {
      return await ai.models.generateContent(params);
    } catch (error: any) {
      const isQuotaError = 
        error.status === 429 || 
        error.code === 429 || 
        (error.message && error.message.includes('429')) ||
        (error.message && error.message.includes('RESOURCE_EXHAUSTED'));
      
      const isServerOverload = error.status === 503 || (error.message && error.message.includes('503'));

      if ((isQuotaError || isServerOverload) && i < retries - 1) {
        // If it is a Quota error, we need a LONG break. Start with 20 seconds.
        const baseWait = isQuotaError ? 20000 : 5000;
        const waitTime = baseWait * Math.pow(1.5, i) + (Math.random() * 2000); // 20s, 30s, 45s...
        
        console.warn(`Gemini API Quota/Error (${error.status || error.code}). Waiting ${Math.round(waitTime/1000)}s before retry... (Attempt ${i + 1}/${retries})`);
        await delay(waitTime);
        continue;
      }
      throw error;
    }
  }
  throw new Error("Max retries exceeded");
}

export const analyzeDocumentPage = async (base64Image: string): Promise<{ detectedType: string, originalHeader: string }> => {
  try {
    const ai = getClient();
    
    // Create a list of valid document names for the model to choose from
    const validNames = EXPECTED_DOCUMENTS.map(d => d.name).join(", ");
    
    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        documentType: {
          type: Type.STRING,
          description: `The specific document type name. Must be one of: [${validNames}], or "Unknown" if not a match.`,
        },
        headerText: {
          type: Type.STRING,
          description: "The exact text found in the header or title area of the document.",
        },
      },
      required: ["documentType", "headerText"],
    };

    const response = await generateContentWithRetry(ai, {
      model: 'gemini-2.5-flash', // Good for vision
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          },
          {
            text: `Analyze the header or title of this administrative document image.
            The header is usually located at the top center or top left.
            
            Strictly identify if the document matches one of the following types:
            ${validNames}
            
            If it is a cover page/title page, map it to "공문 표지".
            If the text closely matches one of the provided types (ignoring minor spacing or special characters), use the provided type name.
            If it is not a match, return "Unknown".
            
            Return the result in JSON.`
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
        temperature: 0.1, // Low temperature for deterministic classification
      }
    });

    const resultText = response.text;
    if (!resultText) return { detectedType: UNKNOWN_DOC_TYPE, originalHeader: "" };

    const parsed = JSON.parse(resultText);
    
    // Fallback logic if AI returns "Unknown" but we want to be safe
    let finalType = parsed.documentType;
    if (finalType === "Unknown") {
      finalType = UNKNOWN_DOC_TYPE;
    }

    return {
      detectedType: finalType,
      originalHeader: parsed.headerText || ""
    };

  } catch (error) {
    console.error("Gemini analysis error:", error);
    return { detectedType: UNKNOWN_DOC_TYPE, originalHeader: "Error analyzing" };
  }
};

// New function for deep data extraction
export const extractDataFromPage = async (base64Image: string, docType: string): Promise<any> => {
  try {
    const ai = getClient();

    // We ask Gemini to extract data as an ARRAY of objects to handle both single forms and lists uniformly.
    // If it's a single form, it will be an array of length 1.
    // If it's a list (table), it will be an array of length N.
    
    const response = await generateContentWithRetry(ai, {
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          },
          {
            text: `Extract the data from this document image which is classified as "${docType}".
            
            Instructions:
            1. If the document contains a table (e.g., a list of people, scores), extract each row as an object.
            2. If the document is a form for a single person (e.g., Rating Scale for one teacher), extract the fields as a single object.
            3. Use the visual headers/labels as JSON keys. Keep keys consistent for similar documents.
            4. Do not nest objects deeply. Try to keep it flat (Key-Value pairs).
            5. Return the result strictly as a JSON ARRAY of Objects.
            
            Example output format:
            [
              { "name": "John Doe", "score": "95", "remark": "Excellent" },
              { "name": "Jane Smith", "score": "98", "remark": "Good" }
            ]`
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        // We don't use strict schema here because fields vary wildy between document types.
        // We rely on the prompt to get an Array of Objects.
      }
    });

    const resultText = response.text;
    if (!resultText) return [];

    const parsed = JSON.parse(resultText);
    
    // Ensure it's an array
    if (Array.isArray(parsed)) {
      return parsed;
    } else if (typeof parsed === 'object') {
      return [parsed];
    }
    return [];

  } catch (error) {
    console.error("Gemini extraction error:", error);
    return [];
  }
};