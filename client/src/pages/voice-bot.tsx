import { useState, useEffect, useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AvatarSection } from "@/components/avatar-section";
import { ConversationArea } from "@/components/conversation-area";
import { SettingsPanel } from "@/components/settings-panel";
import { FaceDetectionCamera } from "@/components/face-detection-camera";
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
  const [detectedAgeGroup, setDetectedAgeGroup] = useState<'child' | 'teenager' | 'adult' | null>(null);
  const [detectedAge, setDetectedAge] = useState<number | null>(null);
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

  // Handle age detection
  const handleAgeDetected = useCallback((ageGroup: 'child' | 'teenager' | 'adult', estimatedAge: number) => {
    setDetectedAgeGroup(ageGroup);
    setDetectedAge(estimatedAge);
    
    // Show toast notification about age adaptation
    const ageGroupLabel = ageGroup === 'child' ? 'Child' : ageGroup === 'teenager' ? 'Teenager' : 'Adult';
    toast({
      title: "Age-Aware Learning Activated",
      description: `Professor Raman will adapt explanations for ${ageGroupLabel} (~${estimatedAge} years)`,
    });
  }, [toast]);

  // Speech recognition
  const handleSpeechResult = useCallback(async (transcript: string) => {
    if (!transcript.trim()) return;
    
    setIsProcessing(true);
    try {
      await sendMessageMutation.mutateAsync({
        message: transcript,
        inputType: 'voice' as const,
        ageGroup: detectedAgeGroup || undefined,
        estimatedAge: detectedAge || undefined,
      });
    } catch (error) {
      handleError('Failed to process your message. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [detectedAgeGroup, detectedAge]);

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
    mutationFn: ({ message, inputType, ageGroup, estimatedAge }: { 
      message: string; 
      inputType: 'voice' | 'text';
      ageGroup?: 'child' | 'teenager' | 'adult';
      estimatedAge?: number;
    }) =>
      sendMessage(sessionId, message, inputType, ageGroup, estimatedAge),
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
          useAIVoice: true,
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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Avatar Only Interface */}
      <div className="flex flex-col items-center space-y-6">
        {/* Face Detection Component */}
        <FaceDetectionCamera 
          onAgeGroupDetected={handleAgeDetected}
          isEnabled={true}
        />
        
        {/* Avatar Section */}
        <AvatarSection 
          isListening={isListening}
          isProcessing={isProcessing || sendMessageMutation.isPending}
          isSpeaking={isSpeaking}
          status={getAvatarStatus()}
          onStopSpeaking={stopSpeaking}
          detectedAgeGroup={detectedAgeGroup}
          detectedAge={detectedAge}
        />

        {/* Voice Control Button */}
        <div className="flex items-center space-x-4">
          <Button
            onClick={toggleListening}
            disabled={!isSupported || isProcessing || sendMessageMutation.isPending}
            size="lg"
            className={`${
              isListening 
                ? 'bg-red-500 hover:bg-red-600' 
                : 'bg-blue-500 hover:bg-blue-600'
            } text-white px-8 py-4 text-lg font-medium`}
          >
            {isListening ? (
              <>
                <i className="fas fa-stop mr-2"></i>
                Stop Listening
              </>
            ) : (
              <>
                <i className="fas fa-microphone mr-2"></i>
                Start Speaking
              </>
            )}
          </Button>

          {/* Settings Button */}
          <Button 
            variant="outline" 
            size="lg" 
            onClick={() => setIsSettingsOpen(true)}
            className="px-4 py-4"
          >
            <Settings className="h-5 w-5" />
          </Button>
        </div>

        {/* Voice Status */}
        <div className="text-center max-w-md">
          <p className="text-lg text-gray-700 font-medium">{getVoiceStatusText()}</p>
          {!isSupported && (
            <p className="text-sm text-red-600 mt-2">
              Please use Chrome or Edge for voice recognition
            </p>
          )}
        </div>
      </div>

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
