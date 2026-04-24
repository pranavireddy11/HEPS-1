import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
const openaiApiKey = import.meta.env.VITE_OPENAI_API_KEY;

let genAI = null;
if (apiKey) {
  genAI = new GoogleGenerativeAI(apiKey);
}

const MODEL_NAME = 'gemini-2.0-flash';
const OPENAI_MODEL = 'gpt-4o-mini';

const getModel = () => {
  if (!genAI) throw new Error('VITE_GEMINI_API_KEY is not set.');
  return genAI.getGenerativeModel({ model: MODEL_NAME });
};

const parseJsonResponse = async (result) => {
  const response = await result.response;
  const text = response.text();
  let cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();

  if (!cleaned.startsWith('{') && cleaned.includes('{')) {
    cleaned = cleaned.substring(cleaned.indexOf('{'), cleaned.lastIndexOf('}') + 1);
  }
  if (!cleaned.startsWith('[') && cleaned.includes('[') && !cleaned.startsWith('{')) {
    cleaned = cleaned.substring(cleaned.indexOf('['), cleaned.lastIndexOf(']') + 1);
  }

  try {
    return JSON.parse(cleaned);
  } catch (err) {
    console.error('Failed to parse response:', text);
    throw new Error('Invalid response format from AI.');
  }
};

const safeGenerate = async (fn, prompt) => {
  try {
    if (!apiKey && !openaiApiKey) {
      throw new Error('No AI API keys set. Please add VITE_GEMINI_API_KEY or VITE_OPENAI_API_KEY to your .env file.');
    }
    return await fn();
  } catch (err) {
    const msg = err?.message || '';

    // Fallback to OpenAI if Gemini fails (due to quota or configuration)
    const isConfigError = msg.includes('not set');
    const isQuotaError = msg.includes('429') || msg.includes('quota') || msg.includes('limit');

    if (openaiApiKey && (isConfigError || isQuotaError)) {
      console.log('Gemini error/missing, trying OpenAI fallback...');
      try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${openaiApiKey}`
          },
          body: JSON.stringify({
            model: OPENAI_MODEL,
            messages: [{ role: 'user', content: prompt }],
            response_format: { type: "json_object" }
          })
        });
        const data = await response.json();
        if (data.choices?.[0]?.message?.content) {
          return JSON.parse(data.choices[0].message.content);
        }
      } catch (openAiErr) {
        console.error('OpenAI fallback also failed:', openAiErr);
      }
    }

    if (msg.includes('429') || msg.includes('quota') || msg.includes('RESOURCE_EXHAUSTED')) {
      throw new Error('QUOTA_EXCEEDED: AI limit reached. Please wait 60s or update your API key.');
    }
    throw err;
  }
};

export const generateMealPlan = async (childProfile, preferences, allergies) => {
  const prompt = `You are an expert pediatric nutritionist.
Generate a 7-day weekly meal plan for a child:
- Age: ${childProfile.age}
- Weight: ${childProfile.weight || 'unknown'} kg
- Dietary Preferences: ${preferences.join(', ')}
- Allergies: ${allergies.join(', ')}

Return ONLY valid JSON. Output a JSON object with key "meals" as an array. Each item must have:
"day" (Monday-Sunday), "mealType" (Breakfast, Lunch, Dinner, or Snack), "suggestedFood" (string), "nutritionTags" (array of 2 strings).`;

  return safeGenerate(async () => {
    const model = getModel();
    const result = await model.generateContent(prompt);
    return parseJsonResponse(result);
  }, prompt);
};

export const generateHealthInsights = async (childProfile, foodLogs, history) => {
  const prompt = `Analyze this child's health data (Age: ${childProfile.age}, Weight: ${childProfile.weight}kg).
Food Logs: ${JSON.stringify(foodLogs).substring(0, 400)}
Return ONLY valid JSON: { "score": 0-100, "growth": { "title": "str", "description": "str" }, "immunity": { "title": "str", "description": "str" }, "brain": { "title": "str", "description": "str" } }`;

  return safeGenerate(async () => {
    const model = getModel();
    const result = await model.generateContent(prompt);
    return parseJsonResponse(result);
  }, prompt);
};

export const checkDeficiencies = async (foodLogs, age, weight) => {
  const prompt = `Analyze food logs for a child (Age: ${age}, Weight: ${weight}kg).
Logs: ${JSON.stringify(foodLogs).substring(0, 300)}
Return ONLY valid JSON: { "alerts": ["str"], "riskLevel": "Low/Med/High", "suggestions": ["str"] }`;

  return safeGenerate(async () => {
    const model = getModel();
    const result = await model.generateContent(prompt);
    return parseJsonResponse(result);
  }, prompt);
};

export const runGrowthAnalysis = async (history) => {
  const prompt = `Analyze growth history: ${JSON.stringify(history)}
Return ONLY valid JSON: { "growthStatus": "str", "predictions": "str", "alerts": ["str"] }`;

  return safeGenerate(async () => {
    const model = getModel();
    const result = await model.generateContent(prompt);
    return parseJsonResponse(result);
  }, prompt);
};

export const chatWithNutritionist = async (message, childProfile, chatHistory) => {
  const prompt = `You are a helpful and friendly pediatric nutritionist AI assistant.
Child Profile: Age ${childProfile.age}, Weight ${childProfile.weight || 'unknown'}kg, Allergies: ${childProfile.allergies || 'none'}.
Chat History: ${JSON.stringify(chatHistory.slice(-4))}
User Message: ${message}

Provide a short, conversational, and helpful response. Do not use JSON. Answer in plain text.`;

  try {
    if (!apiKey && !openaiApiKey) {
      return "I'm currently offline because no API key is configured. Please add one!";
    }
    
    let responseText = "";
    
    try {
      if (apiKey) {
        const model = getModel();
        const result = await model.generateContent(prompt);
        const response = await result.response;
        responseText = response.text();
        return responseText;
      }
    } catch (geminiErr) {
      console.log('Gemini chat failed, trying OpenAI...', geminiErr.message);
      if (!openaiApiKey) throw geminiErr;
    }

    if (openaiApiKey) {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${openaiApiKey}`
        },
        body: JSON.stringify({
          model: OPENAI_MODEL,
          messages: [{ role: 'user', content: prompt }]
        })
      });
      const data = await response.json();
      if (data.choices && data.choices[0]) {
        return data.choices[0].message.content;
      }
    }
    
    throw new Error("All AI providers failed.");
  } catch (err) {
    console.error("Chat AI error:", err);
    return "I'm currently at my limit for complex analysis! As a general rule for this age, ensure a balance of proteins, whole grains, and fresh vegetables. If you have specific medical concerns, please consult your pediatrician!";
  }
};

