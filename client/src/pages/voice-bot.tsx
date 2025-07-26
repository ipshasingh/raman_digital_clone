import { useState, useEffect, useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AvatarSection } from "@/components/avatar-section";
import { HeyGenAvatar } from "@/components/heygen-avatar";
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
  const [currentAIResponse, setCurrentAIResponse] = useState<string>('');
  const [useHeyGenAvatar, setUseHeyGenAvatar] = useState(true);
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
      
      // Set current AI response for HeyGen avatar
      setCurrentAIResponse(data.aiMessage.content);
      
      // Auto-play AI response if enabled
      if (settings.autoPlay && data.aiMessage.content) {
        if (useHeyGenAvatar) {
          // HeyGen avatar will handle the speech synthesis
          // The HeyGenAvatar component will detect the response change and generate video
        } else {
          // Fall back to regular speech synthesis
          speak(data.aiMessage.content, {
            rate: settings.speechRate,
            pitch: settings.voicePitch,
            language: settings.voiceAccent,
            useAIVoice: true,
          });
        }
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
    <div className="min-h-screen relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 z-0 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950">
      </div>

      {/* Overlay Content */}
      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Top Bar */}
        <div className="p-4 bg-black/20 backdrop-blur-sm">
          <div className="flex items-center justify-between max-w-7xl mx-auto">
            <div className="text-white">
              <h1 className="text-xl font-bold font-serif">Professor C.V. Raman</h1>
              <p className="text-sm text-white/80">Nobel Laureate in Physics (1930)</p>
            </div>
            <div className="flex items-center space-x-3">
              {/* Age Detection Display */}
              {detectedAgeGroup && detectedAge && (
                <div className="bg-white/10 backdrop-blur-sm rounded-lg px-3 py-2 border border-white/20">
                  <div className="flex items-center space-x-2">
                    <div className={`w-2 h-2 rounded-full ${
                      detectedAgeGroup === 'child' ? 'bg-green-400' :
                      detectedAgeGroup === 'teenager' ? 'bg-blue-400' : 'bg-purple-400'
                    } animate-pulse`}></div>
                    <span className="text-xs font-medium text-white">
                      {detectedAgeGroup === 'child' ? 'Child Mode' :
                       detectedAgeGroup === 'teenager' ? 'Teen Mode' : 'Adult Mode'}
                    </span>
                    <span className="text-xs text-white/60">
                      (~{detectedAge}y)
                    </span>
                  </div>
                </div>
              )}
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setIsSettingsOpen(true)}
                className="text-white hover:bg-white/10 backdrop-blur-sm"
              >
                <Settings className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Central Avatar Display */}
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            {useHeyGenAvatar ? (
              <HeyGenAvatar
                isListening={isListening}
                isProcessing={isProcessing || sendMessageMutation.isPending}
                isSpeaking={isSpeaking}
                status={getAvatarStatus()}
                onStopSpeaking={() => {
                  stopSpeaking();
                  setCurrentAIResponse('');
                }}
                detectedAgeGroup={detectedAgeGroup}
                detectedAge={detectedAge}
                currentAIResponse={currentAIResponse}
              />
            ) : (
              <AvatarSection 
                isListening={isListening}
                isProcessing={isProcessing || sendMessageMutation.isPending}
                isSpeaking={isSpeaking}
                status={getAvatarStatus()}
                onStopSpeaking={stopSpeaking}
                detectedAgeGroup={detectedAgeGroup}
                detectedAge={detectedAge}
                isBackground={false}
              />
            )}
            
            {/* Avatar Toggle */}
            <div className="mt-4">
              <Button
                onClick={() => setUseHeyGenAvatar(!useHeyGenAvatar)}
                variant="outline"
                size="sm"
                className="bg-white/80 backdrop-blur-sm"
              >
                {useHeyGenAvatar ? 'Switch to Basic Avatar' : 'Switch to AI Avatar'}
              </Button>
            </div>
          </div>
        </div>

        {/* Chat Area - Bottom positioned */}
        <div className="p-4 max-w-4xl mx-auto w-full">
          <ConversationArea 
            messages={messages}
            isListening={isListening}
            isProcessing={isProcessing || sendMessageMutation.isPending}
            voiceStatusText={getVoiceStatusText()}
            onVoiceToggle={toggleListening}
            onClearConversation={() => clearConversationMutation.mutate()}
            onToggleVoiceOutput={handleToggleVoiceOutput}
            showVoiceVisualizer={isListening}
            isSupported={isSupported}
          />
        </div>

        {/* Bottom Control Bar */}
        <div className="p-4 bg-black/20 backdrop-blur-sm">
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center justify-center space-x-4">
              {/* Voice Control Button */}
              <Button
                onClick={toggleListening}
                disabled={!isSupported || isProcessing || sendMessageMutation.isPending}
                size="lg"
                className={`${
                  isListening 
                    ? 'bg-red-500 hover:bg-red-600' 
                    : 'bg-blue-500 hover:bg-blue-600'
                } text-white px-8 py-4 text-lg font-medium backdrop-blur-sm`}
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

              {/* Stop Speaking Button - Only show when speaking */}
              {isSpeaking && (
                <Button
                  onClick={stopSpeaking}
                  variant="destructive"
                  size="lg"
                  className="bg-red-500 hover:bg-red-600 text-white px-6 py-4 backdrop-blur-sm"
                >
                  <i className="fas fa-square mr-2"></i>
                  Stop Speaking
                </Button>
              )}
            </div>

            {/* Voice Status */}
            <div className="text-center mt-3">
              <p className="text-white/90 font-medium">{getVoiceStatusText()}</p>
              {!isSupported && (
                <p className="text-red-300 text-sm mt-1">
                  Please use Chrome or Edge for voice recognition
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Hidden Face Detection Component */}
      <div className="absolute top-0 left-0 opacity-0 pointer-events-none">
        <FaceDetectionCamera 
          onAgeGroupDetected={handleAgeDetected}
          isEnabled={true}
        />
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
