import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState } from "react";
import { Square } from "lucide-react";
import idleVideo from "@assets/idle_1749346700554.mp4";
import listeningVideo from "@assets/thinking_1749346700618.mp4";
import answeringVideo from "@assets/answering_1749346700553.mp4";

interface AvatarSectionProps {
  isListening: boolean;
  isProcessing: boolean;
  isSpeaking: boolean;
  status: string;
  onStopSpeaking?: () => void;
  detectedAgeGroup?: 'child' | 'teenager' | 'adult' | null;
  detectedAge?: number | null;
  isBackground?: boolean;
}

export function AvatarSection({ isListening, isProcessing, isSpeaking, status, onStopSpeaking, detectedAgeGroup, detectedAge, isBackground = false }: AvatarSectionProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [currentVideoState, setCurrentVideoState] = useState<'idle' | 'thinking' | 'speaking'>('idle');
  const [videoReady, setVideoReady] = useState(false);

  // Determine which video to show based on state
  const getVideoState = (): 'idle' | 'thinking' | 'speaking' => {
    if (isSpeaking) return 'speaking';
    if (isListening || isProcessing) return 'thinking';
    return 'idle';
  };

  const getVideoSource = (state: 'idle' | 'thinking' | 'speaking') => {
    switch (state) {
      case 'speaking': return answeringVideo;
      case 'thinking': return listeningVideo;
      default: return idleVideo;
    }
  };

  // Update video source when state changes with smoother transitions
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const newState = getVideoState();
    
    // Only change source if state is different
    if (currentVideoState !== newState) {
      setCurrentVideoState(newState);
      const newSource = getVideoSource(newState);
      
      // Smoother transition with fade effect
      video.style.transition = 'opacity 0.3s ease-in-out';
      video.style.opacity = '0.7';
      
      // Change source after slight fade
      setTimeout(() => {
        video.pause();
        video.src = newSource;
        video.load();
        
        // Restore opacity and play
        const playVideo = async () => {
          try {
            video.currentTime = 0;
            video.style.opacity = '1';
            await video.play();
          } catch (error) {
            console.log("Video autoplay prevented, will play on user interaction");
            
            const playOnInteraction = async () => {
              try {
                video.currentTime = 0;
                video.style.opacity = '1';
                await video.play();
                document.removeEventListener('click', playOnInteraction);
                document.removeEventListener('touchstart', playOnInteraction);
                document.removeEventListener('keydown', playOnInteraction);
              } catch (err) {
                console.log("Failed to play video:", err);
              }
            };
            
            document.addEventListener('click', playOnInteraction);
            document.addEventListener('touchstart', playOnInteraction);
            document.addEventListener('keydown', playOnInteraction);
          }
        };
        
        setTimeout(playVideo, 50);
      }, 150);
    }
  }, [isListening, isProcessing, isSpeaking, currentVideoState]);

  if (isBackground) {
    return (
      <div className="w-full h-full flex items-center justify-center relative">
        <video
          ref={videoRef}
          className="w-full h-full object-cover"
          loop
          muted
          playsInline
          autoPlay
          src={getVideoSource(currentVideoState)}
          onLoadedData={() => setVideoReady(true)}
          onError={() => setVideoReady(false)}
        >
          Your browser does not support the video tag.
        </video>
        
        {/* Subtle overlay to improve text readability */}
        <div className="absolute inset-0 bg-black/5"></div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8 mb-6">
      <div className="text-center">
        <div className="relative inline-block mb-6">
          <video
            ref={videoRef}
            className="w-48 h-48 rounded-full object-cover border-4 border-[hsl(207,90%,54%)] shadow-lg"
            loop
            muted
            playsInline
            autoPlay
            src={getVideoSource(currentVideoState)}
            onLoadedData={() => setVideoReady(true)}
            onError={() => setVideoReady(false)}
          >
            Your browser does not support the video tag.
          </video>
          

          
          <div className={`absolute -bottom-2 -right-2 w-8 h-8 rounded-full border-4 border-white flex items-center justify-center ${
            isListening ? 'bg-red-500' : isSpeaking ? 'bg-blue-500' : 'bg-[hsl(123,47%,51%)]'
          }`}>
            <i className={`fas ${
              isListening ? 'fa-microphone' : 
              isSpeaking ? 'fa-volume-up' : 
              'fa-atom'
            } text-white text-xs`}></i>
          </div>
        </div>
        
        <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-2 font-serif">Professor C.V. Raman</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-4">Nobel Laureate in Physics (1930)</p>
        
        <div className="flex flex-col items-center space-y-3">
          <Badge variant="secondary" className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
            <div className={`w-2 h-2 rounded-full mr-2 ${
              isListening ? 'bg-red-500 animate-pulse' :
              isSpeaking ? 'bg-blue-500 animate-pulse' :
              'bg-[hsl(123,47%,51%)] animate-pulse'
            }`}></div>
            {status}
          </Badge>
          
          {/* Age Detection Display */}
          {detectedAgeGroup && detectedAge && (
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg px-4 py-2 border border-blue-200 dark:border-blue-700">
              <div className="text-xs text-blue-700 dark:text-blue-300 font-medium mb-1">
                Age-Adaptive Learning Active
              </div>
              <div className="flex items-center justify-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${
                  detectedAgeGroup === 'child' ? 'bg-green-500' :
                  detectedAgeGroup === 'teenager' ? 'bg-blue-500' : 'bg-purple-500'
                } animate-pulse`}></div>
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                  {detectedAgeGroup === 'child' ? 'Child Mode' :
                   detectedAgeGroup === 'teenager' ? 'Teen Mode' : 'Adult Mode'}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  (~{detectedAge} years)
                </span>
              </div>
              <div className="text-xs text-center text-blue-600 dark:text-blue-400 mt-1">
                Professor Raman adapts explanations for your age
              </div>
            </div>
          )}

          {/* Stop Speaking Button - Only show when speaking */}
          {isSpeaking && onStopSpeaking && (
            <Button
              onClick={onStopSpeaking}
              variant="destructive"
              size="sm"
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2"
            >
              <Square className="h-4 w-4 mr-2" />
              Stop Speaking
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
