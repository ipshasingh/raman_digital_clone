import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key"
});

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

Respond as C.V. Raman would, sharing your scientific insights, personal experiences, and philosophy about research and discovery. Keep responses conversational but educational, and maintain the historical context of your era.`;

export async function generateCVRamanResponse(
  userMessage: string,
  conversationHistory: Array<{ role: 'user' | 'assistant', content: string }>
): Promise<string> {
  try {
    const messages = [
      { role: "system" as const, content: CV_RAMAN_PERSONA },
      ...conversationHistory,
      { role: "user" as const, content: userMessage }
    ];

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages,
      max_tokens: 300,
      temperature: 0.8,
    });

    return response.choices[0].message.content || "I apologize, but I'm having trouble formulating a response at the moment.";
  } catch (error: any) {
    console.error("OpenAI API error:", error);
    
    // Handle quota exceeded error with informative message
    if (error?.status === 429 && error?.code === 'insufficient_quota') {
      return "I apologize, but it seems the OpenAI API quota has been exceeded. Please check your OpenAI billing and subscription status to continue our conversation about the fascinating world of physics and light scattering.";
    }
    
    // Handle other API errors with informative messages
    if (error?.status === 401) {
      return "There appears to be an authentication issue with the OpenAI API. Please verify your API key is valid and has the necessary permissions.";
    }
    
    if (error?.status === 503) {
      return "The OpenAI service appears to be temporarily unavailable. Please try again in a few moments.";
    }
    
    // Generic fallback message
    return "I'm experiencing some technical difficulties at the moment. As C.V. Raman would say, 'Ask nature' - and nature sometimes requires patience with our scientific instruments!";
  }
}
