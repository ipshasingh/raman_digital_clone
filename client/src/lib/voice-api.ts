import { apiRequest } from "./queryClient";

export interface ConversationMessage {
  id: number;
  conversationId: number | null;
  sender: 'user' | 'ai';
  content: string;
  inputType: 'voice' | 'text';
  timestamp: Date;
}

export interface ConversationResponse {
  userMessage: ConversationMessage;
  aiMessage: ConversationMessage;
}

export async function sendMessage(
  sessionId: string, 
  message: string, 
  inputType: 'voice' | 'text',
  ageGroup?: 'child' | 'teenager' | 'adult',
  estimatedAge?: number
): Promise<ConversationResponse> {
  const response = await apiRequest('POST', `/api/conversations/${sessionId}/message`, {
    message,
    inputType,
    ageGroup,
    estimatedAge,
  });
  
  return response.json();
}

export async function getConversationMessages(sessionId: string): Promise<ConversationMessage[]> {
  const response = await apiRequest('GET', `/api/conversations/${sessionId}/messages`);
  return response.json();
}

export async function createConversation(sessionId: string): Promise<void> {
  await apiRequest('POST', '/api/conversations', { sessionId });
}

export async function clearConversation(sessionId: string): Promise<void> {
  await apiRequest('DELETE', `/api/conversations/${sessionId}`);
}
