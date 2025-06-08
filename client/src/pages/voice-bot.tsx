import { useState, useEffect, useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AvatarSection } from "@/components/avatar-section";
import { ConversationArea } from "@/components/conversation-area";
import { SettingsPanel } from "@/components/settings-panel";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { useSpeechSynthesis } from "@/hooks/use-speech-synthesis";
import { sendMessage, getConversationMessages, createConversation, clearConversation } from "@/lib/voice-api";
import { Button } from "@/components/ui/button";
import { Settings } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface VoiceSettings {
  speechRate: number;
  voicePitch: number;
  voiceAccent: string;
  autoPlay: boolean;
  memoryEnabled: boolean;
}

const defaultSettings: VoiceSettings = {
  speechRate: 1.0,
  voicePitch: 1.0,
  voiceAccent: 'en-IN',
  autoPlay: true,
  memoryEnabled: true,
};

export default function VoiceBot() {
  const [sessionId] = useState(() => `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
  const [settings, setSettings] = useState<VoiceSettings>(defaultSettings);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Speech synthesis
  const { speak, isSpeaking, stop: stopSpeaking } = useSpeechSynthesis();

  // Error handler
  const handleError = useCallback((error: string) => {
    toast({
      title: "Error",
      description: error,
      variant: "destructive",
    });
  }, [toast]);

  // Speech recognition
  const handleSpeechResult = useCallback(async (transcript: string) => {
    if (!transcript.trim()) return;
    
    setIsProcessing(true);
    try {
      await sendMessageMutation.mutateAsync({
        message: transcript,
        inputType: 'voice',
      });
    } catch (error) {
      handleError('Failed to process your message. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const { isListening, toggleListening, isSupported } = useSpeechRecognition({
    onResult: handleSpeechResult,
    onError: handleError,
    language: settings.voiceAccent,
  });

  // Conversation queries and mutations
  const { data: messages = [] } = useQuery({
    queryKey: ['/api/conversations', sessionId, 'messages'],
    queryFn: () => getConversationMessages(sessionId),
    refetchInterval: false,
  });

  const sendMessageMutation = useMutation({
    mutationFn: ({ message, inputType }: { message: string; inputType: 'voice' | 'text' }) =>
      sendMessage(sessionId, message, inputType),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ['/api/conversations', sessionId, 'messages'],
      });
      
      // Auto-play AI response if enabled
      if (settings.autoPlay && data.aiMessage.content) {
        speak(data.aiMessage.content, {
          rate: settings.speechRate,
          pitch: settings.voicePitch,
          language: settings.voiceAccent,
        });
      }
    },
    onError: () => {
      handleError('Failed to send message. Please try again.');
    },
  });

  const clearConversationMutation = useMutation({
    mutationFn: () => clearConversation(sessionId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['/api/conversations', sessionId, 'messages'],
      });
      toast({
        title: "Conversation cleared",
        description: "The conversation has been reset.",
      });
    },
  });

  // Initialize conversation on mount
  useEffect(() => {
    createConversation(sessionId).catch(() => {
      // Conversation might already exist, ignore error
    });
  }, [sessionId]);

  // Status text
  const getVoiceStatusText = () => {
    if (!isSupported) return 'Speech recognition not supported in this browser';
    if (isListening) return 'Listening... Speak now';
    if (isProcessing) return 'Processing your question...';
    return 'Click the microphone to start speaking';
  };

  const getAvatarStatus = () => {
    if (isListening) return 'Listening to your question';
    if (isProcessing) return 'Thinking about your question';
    if (isSpeaking) return 'Speaking...';
    return 'Ready to discuss science';
  };

  // Settings handlers
  const handleSettingsChange = (newSettings: Partial<VoiceSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  const handleResetSettings = () => {
    setSettings(defaultSettings);
    toast({
      title: "Settings reset",
      description: "Voice settings have been reset to defaults.",
    });
  };

  const handleToggleVoiceOutput = () => {
    if (isSpeaking) {
      stopSpeaking();
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-[hsl(207,90%,54%)] rounded-full flex items-center justify-center">
                <i className="fas fa-atom text-white text-lg"></i>
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">C.V. Raman Voice Avatar</h1>
                <p className="text-sm text-gray-600">Interactive AI Conversation</p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setIsSettingsOpen(true)}
              className="text-gray-500 hover:text-gray-700"
            >
              <Settings className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        <div className="max-w-4xl mx-auto w-full px-4 py-6 flex-1 flex flex-col">
          
          {/* Avatar Section */}
          <AvatarSection 
            isListening={isListening}
            isProcessing={isProcessing || sendMessageMutation.isPending}
            isSpeaking={isSpeaking}
            status={getAvatarStatus()}
          />

          {/* Conversation Area */}
          <ConversationArea 
            messages={messages}
            isListening={isListening}
            isProcessing={isProcessing || sendMessageMutation.isPending}
            voiceStatusText={getVoiceStatusText()}
            onVoiceToggle={toggleListening}
            onClearConversation={() => clearConversationMutation.mutate()}
            onToggleVoiceOutput={handleToggleVoiceOutput}
            showVoiceVisualizer={isListening}
          />
        </div>
      </main>

      {/* Settings Panel */}
      <SettingsPanel 
        isOpen={isSettingsOpen}
        settings={settings}
        onClose={() => setIsSettingsOpen(false)}
        onSettingsChange={handleSettingsChange}
        onReset={handleResetSettings}
      />
    </div>
  );
}
