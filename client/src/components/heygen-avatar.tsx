import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Square, Play, Volume2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
// Using a placeholder image URL for C.V. Raman - replace with actual hosted image
const ramanImageUrl = "/attached_assets/Sir_CV_Raman_1753502998374.JPG";

interface HeyGenAvatarProps {
  isListening: boolean;
  isProcessing: boolean;
  isSpeaking: boolean;
  status: string;
  onStopSpeaking?: () => void;
  detectedAgeGroup?: 'child' | 'teenager' | 'adult' | null;
  detectedAge?: number | null;
  isBackground?: boolean;
  currentAIResponse?: string;
}

interface VideoGenerationState {
  isGenerating: boolean;
  videoUrl: string | null;
  error: string | null;
  audioBuffer: string | null;
}

export function HeyGenAvatar({ 
  isListening, 
  isProcessing, 
  isSpeaking, 
  status, 
  onStopSpeaking, 
  detectedAgeGroup, 
  detectedAge, 
  isBackground = false,
  currentAIResponse 
}: HeyGenAvatarProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [videoState, setVideoState] = useState<VideoGenerationState>({
    isGenerating: false,
    videoUrl: null,
    error: null,
    audioBuffer: null,
  });
  const [avatarSetup, setAvatarSetup] = useState(false);
  const { toast } = useToast();

  // Generate video when AI response is available and we're speaking
  useEffect(() => {
    if (currentAIResponse && isSpeaking && !videoState.isGenerating && !videoState.videoUrl) {
      generateAvatarVideo(currentAIResponse);
    }
  }, [currentAIResponse, isSpeaking]);

  // Reset video state when not speaking
  useEffect(() => {
    if (!isSpeaking && !isProcessing) {
      setVideoState(prev => ({ ...prev, videoUrl: null, error: null }));
    }
  }, [isSpeaking, isProcessing]);

  const generateAvatarVideo = async (text: string) => {
    setVideoState(prev => ({ ...prev, isGenerating: true, error: null }));

    try {
      // Always try voice synthesis first as fallback
      const audioResponse = await fetch('/api/voice/synthesize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text }),
      });

      if (audioResponse.ok) {
        const audioBlob = await audioResponse.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        
        setVideoState({
          isGenerating: false,
          videoUrl: null,
          error: null,
          audioBuffer: null,
        });
        
        playAudioFallback(audioUrl);
      } else {
        throw new Error('Voice synthesis failed');
      }

      // Optionally try HeyGen video generation in the background
      // This is disabled for now due to API limitations
      /*
      const videoResponse = await fetch('/api/avatar/generate-video', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text }),
      });

      if (videoResponse.ok) {
        const data = await videoResponse.json();
        if (data.success && data.videoUrl) {
          setVideoState(prev => ({ ...prev, videoUrl: data.videoUrl }));
          playVideo(data.videoUrl);
        }
      }
      */
      
    } catch (error) {
      console.error('Error generating avatar audio:', error);
      setVideoState({
        isGenerating: false,
        videoUrl: null,
        error: `Voice generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        audioBuffer: null,
      });
      
      toast({
        title: "Voice Generation Failed",
        description: "Unable to generate audio for the response",
        variant: "destructive",
      });
    }
  };

  const playVideo = async (videoUrl: string) => {
    const video = videoRef.current;
    if (!video) return;

    try {
      video.src = videoUrl;
      video.load();
      await video.play();
      
      video.onended = () => {
        setVideoState(prev => ({ ...prev, videoUrl: null }));
        onStopSpeaking?.();
      };
    } catch (error) {
      console.error('Error playing video:', error);
      // Fallback to audio if video fails to play
      if (videoState.audioBuffer) {
        const audioBlob = new Blob([Buffer.from(videoState.audioBuffer, 'base64')], { type: 'audio/mpeg' });
        const audioUrl = URL.createObjectURL(audioBlob);
        playAudioFallback(audioUrl);
      }
    }
  };

  const playAudioFallback = async (audioUrl: string) => {
    const audio = audioRef.current;
    if (!audio) return;

    try {
      audio.src = audioUrl;
      await audio.play();
      
      audio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        onStopSpeaking?.();
      };
    } catch (error) {
      console.error('Error playing audio:', error);
      onStopSpeaking?.();
    }
  };

  const setupAvatar = async () => {
    try {
      const response = await fetch('/api/avatar/setup', {
        method: 'POST',
      });

      const data = await response.json();
      
      if (data.success) {
        setAvatarSetup(true);
        toast({
          title: "Avatar Setup Complete",
          description: "C.V. Raman avatar is ready for video generation",
        });
      } else {
        throw new Error(data.error || 'Setup failed');
      }
    } catch (error) {
      console.error('Error setting up avatar:', error);
      toast({
        title: "Avatar Setup Failed",
        description: "Unable to setup avatar. Using fallback audio mode.",
        variant: "destructive",
      });
    }
  };

  const getStatusColor = () => {
    if (videoState.error) return "bg-red-500";
    if (videoState.isGenerating || isProcessing) return "bg-yellow-500";
    if (isSpeaking || videoState.videoUrl) return "bg-green-500";
    if (isListening) return "bg-blue-500";
    return "bg-gray-400";
  };

  const getStatusText = () => {
    if (videoState.error) return "Error";
    if (videoState.isGenerating) return "Generating Video...";
    if (isProcessing) return "Processing...";
    if (isSpeaking || videoState.videoUrl) return "Speaking";
    if (isListening) return "Listening";
    return "Ready";
  };

  return (
    <div className="flex flex-col items-center space-y-4">
      {/* Avatar Container */}
      <div className="relative">
        <div className="w-64 h-64 md:w-80 md:h-80 rounded-full overflow-hidden bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900 dark:to-purple-900 shadow-2xl border-4 border-white dark:border-gray-800">
          {videoState.videoUrl ? (
            <video
              ref={videoRef}
              className="w-full h-full object-cover"
              playsInline
              muted={false}
              onError={(e) => {
                console.error('Video playback error:', e);
                setVideoState(prev => ({ ...prev, error: 'Video playback failed' }));
              }}
            />
          ) : (
            <img
              src={ramanImageUrl}
              alt="Professor C.V. Raman"
              className="w-full h-full object-cover"
            />
          )}
          
          {/* Loading overlay */}
          {videoState.isGenerating && (
            <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
              <div className="text-center text-white">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
                <p className="text-sm">Generating Video...</p>
              </div>
            </div>
          )}
        </div>

        {/* Status indicator */}
        <div className={`absolute top-2 right-2 w-4 h-4 rounded-full ${getStatusColor()} animate-pulse`} />
      </div>

      {/* Hidden audio element for fallback */}
      <audio ref={audioRef} />

      {/* Controls and Status */}
      <div className="flex flex-col items-center space-y-2">
        <Badge variant="outline" className="px-3 py-1">
          {getStatusText()}
        </Badge>

        {videoState.error && (
          <p className="text-sm text-red-500 text-center max-w-xs">
            {videoState.error}
          </p>
        )}

        {!avatarSetup && !videoState.isGenerating && (
          <Button onClick={setupAvatar} variant="outline" size="sm">
            <Play className="h-4 w-4 mr-2" />
            Setup Avatar
          </Button>
        )}

        {(isSpeaking || videoState.videoUrl) && onStopSpeaking && (
          <Button 
            onClick={() => {
              videoRef.current?.pause();
              audioRef.current?.pause();
              setVideoState(prev => ({ ...prev, videoUrl: null }));
              onStopSpeaking();
            }} 
            variant="outline" 
            size="sm"
          >
            <Square className="h-4 w-4 mr-2" />
            Stop
          </Button>
        )}

        {/* Age detection display */}
        {detectedAgeGroup && !isBackground && (
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <Badge variant="secondary">
              {detectedAgeGroup}
              {detectedAge && ` (${Math.round(detectedAge)})`}
            </Badge>
          </div>
        )}
      </div>
    </div>
  );
}