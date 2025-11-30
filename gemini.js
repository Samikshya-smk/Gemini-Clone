import {
  GoogleGenerativeAI,
  HarmCategory,
  HarmBlockThreshold,
} from "@google/generative-ai";

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

async function getAvailableModels() {
  try {
    const genAI = new GoogleGenerativeAI(API_KEY);
    const models = await genAI.listModels();
    console.log("Available models:", models);
    
    const availableModels = [];
    for await (const model of models) {
      console.log("Model:", model.name);
      if (model.name.includes("generateContent")) {
        availableModels.push(model.name);
      }
    }
    return availableModels;
  } catch (error) {
    console.error("Error listing models:", error);
    return [];
  }
}

async function runChat(prompt) {
  if (!API_KEY) {
    const error = "API_KEY is not set. Please add VITE_GEMINI_API_KEY to your .env.local file.";
    console.error(error);
    throw new Error(error);
  }

  try {
    console.log("Sending prompt to Gemini:", prompt);
    const genAI = new GoogleGenerativeAI(API_KEY);

    const generationConfig = {
      temperature: 0.9,
      topK: 1,
      topP: 1,
      maxOutputTokens: 2048,
    };

    const safetySettings = [
      {
        category: HarmCategory.HARM_CATEGORY_HARASSMENT,
        threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
      },
      {
        category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
        threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
      },
      {
        category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
        threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
      },
      {
        category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
        threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
      },
    ];

    const MODELS_TO_TRY = [
      "gemini-2.0-flash",
      "gemini-1.5-flash",
      "gemini-1.5-pro",
      "gemini-pro",
    ];

    let lastError;
    for (const modelName of MODELS_TO_TRY) {
      try {
        console.log(`Trying model: ${modelName}`);
        const model = genAI.getGenerativeModel({ model: modelName });

        const chat = model.startChat({
          generationConfig,
          safetySettings,
          history: [],
        });

        const result = await chat.sendMessage(prompt);
        const response = result.response;
        const text = response.text();
        console.log(`Success with ${modelName}. Response:`, text);
        return text;
      } catch (error) {
        console.log(`Model ${modelName} failed:`, error.message);
        lastError = error;
        continue;
      }
    }

    throw lastError;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
}

export default runChat;