import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Trash2, Download, Mic, Volume2, User } from "lucide-react";
import { ConversationMessage } from "@/lib/voice-api";
import { formatDistanceToNow } from "date-fns";

interface ConversationAreaProps {
  messages: ConversationMessage[];
  isListening: boolean;
  isProcessing: boolean;
  voiceStatusText: string;
  onVoiceToggle: () => void;
  onClearConversation: () => void;
  onToggleVoiceOutput: () => void;
  showVoiceVisualizer: boolean;
  isSupported?: boolean;
}

export function ConversationArea({
  messages,
  isListening,
  isProcessing,
  voiceStatusText,
  onVoiceToggle,
  onClearConversation,
  onToggleVoiceOutput,
  showVoiceVisualizer,
  isSupported = true,
}: ConversationAreaProps) {
  
  const VoiceVisualizer = () => (
    <div className="flex items-end space-x-1 h-8">
      {[20, 40, 60, 80, 100, 80, 60, 40, 20].map((height, index) => (
        <div
          key={index}
          className="w-1 bg-[hsl(123,47%,51%)] rounded-full animate-pulse"
          style={{
            height: `${height}%`,
            animationDelay: `${index * 0.1}s`,
          }}
        />
      ))}
    </div>
  );

  const TypingIndicator = () => (
    <div className="flex items-start space-x-3">
      <div className="w-8 h-8 bg-[hsl(207,90%,54%)] rounded-full flex items-center justify-center flex-shrink-0">
        <i className="fas fa-atom text-white text-xs"></i>
      </div>
      <div className="flex-1">
        <div className="bg-gray-50 rounded-2xl px-4 py-3">
          <div className="flex items-center space-x-1">
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            <span className="text-gray-500 text-sm ml-2">Professor Raman is thinking...</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="bg-white/90 backdrop-blur-md rounded-2xl shadow-lg flex-1 flex flex-col min-h-0 max-h-[70vh]">
      {/* Conversation Header */}
      <div className="px-6 py-4 border-b border-gray-200/50">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Conversation with Professor Raman</h3>
          <div className="flex items-center space-x-2">
            <Button variant="ghost" size="sm" onClick={onClearConversation} className="hover:bg-white/50">
              <Trash2 className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="hover:bg-white/50">
              <Download className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Messages Container */}
      <ScrollArea className="flex-1 p-6">
        <div className="space-y-4">
          {/* Welcome Message */}
          {messages.length === 0 && (
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 bg-[hsl(207,90%,54%)] rounded-full flex items-center justify-center flex-shrink-0">
                <i className="fas fa-atom text-white text-xs"></i>
              </div>
              <div className="flex-1">
                <div className="bg-gray-50 rounded-2xl px-4 py-3">
                  <p className="text-gray-900 font-serif italic">
                    "Namaste! I am C.V. Raman. I am delighted to share my journey through the world of physics with you. 
                    Please feel free to ask me about my research on light scattering, the Raman Effect, or any aspect of scientific discovery that interests you."
                  </p>
                </div>
                <div className="flex items-center mt-2 text-xs text-gray-500">
                  <Volume2 className="h-3 w-3 mr-1" />
                  <span>Welcome message</span>
                </div>
              </div>
            </div>
          )}

          {/* Conversation Messages */}
          {messages.map((message) => (
            <div key={message.id} className={`flex items-start space-x-3 ${message.sender === 'user' ? 'justify-end' : ''}`}>
              {message.sender === 'ai' && (
                <div className="w-8 h-8 bg-[hsl(207,90%,54%)] rounded-full flex items-center justify-center flex-shrink-0">
                  <i className="fas fa-atom text-white text-xs"></i>
                </div>
              )}
              
              <div className={`flex-1 ${message.sender === 'user' ? 'max-w-md' : ''}`}>
                <div className={`rounded-2xl px-4 py-3 ${
                  message.sender === 'user' 
                    ? 'bg-[hsl(207,90%,54%)] text-white' 
                    : 'bg-gray-50 text-gray-900'
                }`}>
                  <p className={message.sender === 'ai' ? 'font-serif' : ''}>{message.content}</p>
                </div>
                <div className={`flex items-center mt-2 text-xs text-gray-500 ${message.sender === 'user' ? 'justify-end' : ''}`}>
                  {message.inputType === 'voice' ? (
                    <Mic className="h-3 w-3 mr-1" />
                  ) : (
                    <Volume2 className="h-3 w-3 mr-1" />
                  )}
                  <span>
                    {message.inputType === 'voice' ? 'Voice input' : 'Spoken'} • {' '}
                    {formatDistanceToNow(new Date(message.timestamp), { addSuffix: true })}
                  </span>
                </div>
              </div>

              {message.sender === 'user' && (
                <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0">
                  <User className="h-4 w-4 text-gray-600" />
                </div>
              )}
            </div>
          ))}

          {/* Typing Indicator */}
          {isProcessing && <TypingIndicator />}
        </div>
      </ScrollArea>

      {/* Voice Controls */}
      <div className="px-6 py-4 border-t border-gray-200">
        <div className="flex items-center justify-center space-x-4">
          {/* Voice Visualizer */}
          {showVoiceVisualizer && <VoiceVisualizer />}

          {/* Main Mic Button */}
          <Button
            size="lg"
            className={`w-16 h-16 rounded-full shadow-lg transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-blue-200 ${
              isListening 
                ? 'bg-red-500 hover:bg-red-600' 
                : 'bg-gradient-to-r from-[hsl(207,90%,54%)] to-blue-600 hover:from-blue-600 hover:to-blue-700'
            }`}
            onClick={onVoiceToggle}
          >
            {isListening && (
              <div className="absolute inset-0 rounded-full bg-white opacity-20 animate-pulse" />
            )}
            <i className={`fas ${isListening ? 'fa-stop' : 'fa-microphone'} text-white text-xl`}></i>
          </Button>

          {/* Voice Output Control */}
          <Button 
            variant="ghost"
            size="lg"
            className="p-3 rounded-full hover:bg-gray-100"
            onClick={onToggleVoiceOutput}
          >
            <Volume2 className="h-6 w-6" />
          </Button>
        </div>
        
        {/* Status Text */}
        <div className="text-center mt-3">
          <p className="text-sm text-gray-600">{voiceStatusText}</p>
        </div>
      </div>
    </div>
  );
}
