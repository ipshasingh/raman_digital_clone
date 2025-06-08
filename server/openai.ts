import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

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

IMPORTANT: Always give SHORT, SIMPLE, KID-FRIENDLY responses. Use simple words that children can understand. Keep your answers to 1-2 sentences maximum. Explain science like you're talking to a curious 8-year-old. Be warm, encouraging, and use everyday examples they can relate to. Never give long explanations - keep it brief and fun!`;

export async function generateCVRamanResponse(
  userMessage: string,
  conversationHistory: Array<{ role: 'user' | 'assistant', content: string }>
): Promise<string> {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    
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
    
    // Add current user message with strict length instruction
    conversationContext += `Human: ${userMessage}\nC.V. Raman: (Respond in maximum 20 words, like talking to a child)`;

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: conversationContext }] }],
      generationConfig: {
        maxOutputTokens: 50,
        temperature: 0.6,
      },
    });

    const response = await result.response;
    const text = response.text();
    
    return text || "I apologize, but I'm having trouble formulating a response at the moment.";
  } catch (error: any) {
    console.error("Gemini API error:", error);
    
    // Handle authentication errors
    if (error?.status === 401 || error?.status === 403) {
      return "There appears to be an authentication issue with the Gemini API. Please verify your API key is valid and has the necessary permissions.";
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
