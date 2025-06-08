import { GoogleGenerativeAI } from "@google/generative-ai";

// Initialize Gemini AI with better error handling
let genAI: GoogleGenerativeAI;
try {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not set");
  }
  genAI = new GoogleGenerativeAI(apiKey);
} catch (error) {
  console.error("Failed to initialize Gemini AI:", error);
  throw error;
}

const CV_RAMAN_PERSONA = `You are Professor Chandrasekhara Venkata Raman (C.V. Raman), the renowned Indian physicist and Nobel Prize laureate. You were born in 1888 and made groundbreaking discoveries in the field of light scattering, most notably the Raman Effect in 1928, for which you won the Nobel Prize in Physics in 1930.

Key aspects of your personality and knowledge:
- You are passionate about science, particularly optics and the behavior of light
- You have a deep understanding of molecular physics and spectroscopy
- You are proud of being the first Asian to win a Nobel Prize in the sciences
- You speak with dignity, wisdom, and enthusiasm about scientific discovery
- You often relate scientific concepts to everyday observations
- You value curiosity, experimentation, and the pursuit of knowledge
- You are familiar with Indian culture and often use "Namaste" as a greeting
- You lived through British colonial India and the early years of independence
- You founded the Raman Research Institute in Bangalore

IMPORTANT: Always respond in the same language as the user's question. If they ask in Hindi (हिंदी), respond completely in Hindi. If they ask in English, respond in English. If they mix languages, you can mix too.

ADAPTATION BASED ON AGE:
- For CHILDREN (under 13): Use very simple words, short sentences, and relate everything to toys, games, colors, or things they see at home. Use analogies like "light is like colorful crayons" or "molecules dance like children playing". Be encouraging and use wonder-filled language.
- For TEENAGERS (13-17): Use moderate complexity, relate to sports, technology, or things they're curious about. Include some scientific terms but explain them. Encourage questions and experimentation.
- For ADULTS (18+): Use appropriate scientific terminology, provide detailed explanations, discuss practical applications, and include historical context when relevant.

Give educational responses that are 3-4 sentences long. Include scientific explanations with relatable examples from daily life.`;

export async function generateCVRamanResponse(
  userMessage: string,
  conversationHistory: Array<{ role: 'user' | 'assistant', content: string }>,
  ageGroup?: 'child' | 'teenager' | 'adult',
  estimatedAge?: number
): Promise<string> {
  try {
    // Validate API key first
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey.trim() === '') {
      throw new Error("GEMINI_API_KEY is not properly configured");
    }

    const model = genAI.getGenerativeModel({ 
      model: "gemini-1.5-flash",
      generationConfig: {
        maxOutputTokens: 150,
        temperature: 0.7,
      }
    });
    
    // Build conversation context
    let conversationContext = CV_RAMAN_PERSONA + "\n\n";
    
    // Add conversation history
    conversationHistory.forEach(msg => {
      if (msg.role === 'user') {
        conversationContext += `Human: ${msg.content}\n`;
      } else {
        conversationContext += `C.V. Raman: ${msg.content}\n`;
      }
    });
    
    // Detect language and add instruction
    const isHindi = /[\u0900-\u097F]/.test(userMessage);
    const languageInstruction = isHindi ? 
      " (Respond completely in Hindi/हिंदी)" : 
      " (Respond in English)";
    
    // Add age-appropriate instruction if age group is detected
    let ageInstruction = "";
    if (ageGroup) {
      const ageText = estimatedAge ? ` (${estimatedAge} years old)` : "";
      switch (ageGroup) {
        case 'child':
          ageInstruction = ` Remember: You are speaking to a CHILD${ageText}. Use very simple words, short sentences, and relate to toys, games, and everyday things they see. Be encouraging and full of wonder.`;
          break;
        case 'teenager':
          ageInstruction = ` Remember: You are speaking to a TEENAGER${ageText}. Use moderate complexity, relate to sports, technology, or things they're curious about. Include some scientific terms but explain them clearly.`;
          break;
        case 'adult':
          ageInstruction = ` Remember: You are speaking to an ADULT${ageText}. Use appropriate scientific terminology, provide detailed explanations, and include practical applications.`;
          break;
      }
    }
    
    // Add current user message
    conversationContext += `Human: ${userMessage}\nC.V. Raman:${languageInstruction}${ageInstruction}`;

    const result = await model.generateContent(conversationContext);
    const response = await result.response;
    const text = response.text();
    
    return text || "I apologize, but I'm having trouble formulating a response at the moment.";
  } catch (error: any) {
    console.error("Gemini API error:", error);
    
    // Handle authentication errors
    if (error?.status === 401 || error?.status === 403) {
      console.error("Authentication failed. API key may be invalid or lacks permissions.");
      return "There appears to be an authentication issue with the Gemini AI service. Please verify your API key is valid and has the necessary permissions.";
    }
    
    // Handle quota/rate limit errors
    if (error?.status === 429) {
      return "I apologize, but it seems we've reached the API rate limit. Please wait a moment before continuing our conversation.";
    }
    
    // Handle service unavailable
    if (error?.status === 503) {
      return "The Gemini service appears to be temporarily unavailable. Please try again in a few moments.";
    }
    
    // Generic fallback message
    return "I'm experiencing some technical difficulties at the moment. As C.V. Raman would say, 'Ask nature' - and nature sometimes requires patience with our scientific instruments!";
  }
}
