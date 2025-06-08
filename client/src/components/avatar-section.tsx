import { Badge } from "@/components/ui/badge";
import { useEffect, useRef, useState } from "react";
import idleVideo from "@assets/idle_1749346700554.mp4";
import listeningVideo from "@assets/thinking_1749346700618.mp4";
import answeringVideo from "@assets/answering_1749346700553.mp4";

interface AvatarSectionProps {
  isListening: boolean;
  isProcessing: boolean;
  isSpeaking: boolean;
  status: string;
}

export function AvatarSection({ isListening, isProcessing, isSpeaking, status }: AvatarSectionProps) {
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

  // Update video source when state changes
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const newState = getVideoState();
    
    // Only change source if state is different
    if (currentVideoState !== newState) {
      setCurrentVideoState(newState);
      const newSource = getVideoSource(newState);
      
      // Pause current video before changing source
      video.pause();
      video.src = newSource;
      video.load();
      
      // Force play the video
      const playVideo = async () => {
        try {
          video.currentTime = 0;
          await video.play();
        } catch (error) {
          // If autoplay fails, force play on next user interaction
          console.log("Video autoplay prevented, will play on user interaction");
          
          const playOnInteraction = async () => {
            try {
              video.currentTime = 0;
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
      
      // Small delay to ensure video is loaded
      setTimeout(playVideo, 100);
    }
  }, [isListening, isProcessing, isSpeaking, currentVideoState]);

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
          
          {/* Debug indicator */}
          <div className="absolute top-0 left-0 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">
            {currentVideoState} {!videoReady && '(loading)'}
          </div>
          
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
        
        <Badge variant="secondary" className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
          <div className={`w-2 h-2 rounded-full mr-2 ${
            isListening ? 'bg-red-500 animate-pulse' :
            isSpeaking ? 'bg-blue-500 animate-pulse' :
            'bg-[hsl(123,47%,51%)] animate-pulse'
          }`}></div>
          {status}
        </Badge>
      </div>
    </div>
  );
}
