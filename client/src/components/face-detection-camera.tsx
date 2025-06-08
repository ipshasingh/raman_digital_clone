import { useEffect, useState } from 'react';
import { useFaceDetection, DetectedFace } from '@/hooks/use-face-detection';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Camera, CameraOff, User, Users } from 'lucide-react';

interface FaceDetectionCameraProps {
  onAgeGroupDetected?: (ageGroup: 'child' | 'teenager' | 'adult', estimatedAge: number) => void;
  isEnabled?: boolean;
}

export function FaceDetectionCamera({ onAgeGroupDetected, isEnabled = true }: FaceDetectionCameraProps) {
  const [isActive, setIsActive] = useState(false);
  const [detectedAge, setDetectedAge] = useState<{ group: string; age: number } | null>(null);
  const [justDetected, setJustDetected] = useState(false);
  
  const handleFaceDetected = (face: DetectedFace) => {
    const wasEmpty = !detectedAge;
    console.log('📸 Face Detection Camera - Age detected:', {
      ageGroup: face.ageGroup,
      estimatedAge: face.estimatedAge,
      confidence: face.confidence,
      timestamp: new Date().toLocaleTimeString()
    });
    
    setDetectedAge({ group: face.ageGroup, age: face.estimatedAge });
    onAgeGroupDetected?.(face.ageGroup, face.estimatedAge);
    
    // Trigger animation effect for first detection
    if (wasEmpty) {
      setJustDetected(true);
      setTimeout(() => setJustDetected(false), 2000);
    }
  };

  const {
    isInitialized,
    isDetecting,
    lastDetectedFace,
    error,
    initializeModel,
    startDetection,
    stopDetection
  } = useFaceDetection({
    onFaceDetected: handleFaceDetected,
    detectionInterval: 1000
  });

  useEffect(() => {
    if (isEnabled) {
      initializeModel();
    }
  }, [isEnabled, initializeModel]);

  const toggleDetection = async () => {
    if (isDetecting) {
      console.log('🛑 Stopping face detection...');
      stopDetection();
      setIsActive(false);
      setDetectedAge(null);
    } else {
      console.log('🚀 Starting face detection...');
      await startDetection();
      setIsActive(true);
    }
  };

  const getAgeGroupDisplay = (group: string) => {
    switch (group) {
      case 'child': return { label: 'Child', icon: User, color: 'bg-green-500' };
      case 'teenager': return { label: 'Teenager', icon: Users, color: 'bg-blue-500' };
      case 'adult': return { label: 'Adult', icon: Users, color: 'bg-purple-500' };
      default: return { label: 'Unknown', icon: User, color: 'bg-gray-500' };
    }
  };

  if (!isEnabled) return null;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 mb-4 border-2 border-blue-200 dark:border-blue-700">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          🎯 Age Detection System
        </h3>
        <Button
          onClick={toggleDetection}
          disabled={!isInitialized}
          variant={isActive ? "destructive" : "default"}
          size="default"
          className="px-4 py-2"
        >
          {isActive ? (
            <>
              <CameraOff className="h-4 w-4 mr-2" />
              Stop Camera
            </>
          ) : (
            <>
              <Camera className="h-4 w-4 mr-2" />
              Start Camera
            </>
          )}
        </Button>
      </div>

      {error && (
        <div className="text-sm text-red-600 dark:text-red-400 mb-2">
          {error}
        </div>
      )}

      {!isInitialized && !error && (
        <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
          Initializing face detection...
        </div>
      )}

      {isActive && !error && (
        <div className="space-y-3">
          {/* Camera Status */}
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-lg p-3 border border-green-200 dark:border-green-700">
            <div className="flex items-center justify-center space-x-3">
              <div className={`w-4 h-4 rounded-full ${isDetecting ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}></div>
              <span className="text-sm font-medium text-green-700 dark:text-green-300">
                {isDetecting ? '🎥 Camera Active - Looking for faces...' : '📱 Camera inactive'}
              </span>
            </div>
          </div>

          {!detectedAge && isDetecting && (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-4 border border-yellow-200 dark:border-yellow-600">
              <div className="text-center">
                <div className="text-sm font-medium text-yellow-700 dark:text-yellow-300 mb-2">
                  Position your face in front of the camera
                </div>
                <div className="text-xs text-yellow-600 dark:text-yellow-400">
                  Make sure you're well-lit and looking directly at the camera. Age detection will appear here once a face is detected.
                </div>
              </div>
            </div>
          )}

          {detectedAge && (
            <div className="space-y-4">
              {/* Large Age Display */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/30 dark:to-indigo-900/30 rounded-xl p-6 border-2 border-blue-200 dark:border-blue-600">
                <div className="text-center">
                  <div className="text-4xl font-bold text-blue-600 dark:text-blue-400 mb-2">
                    {detectedAge.age}
                  </div>
                  <div className="text-xl font-semibold text-gray-700 dark:text-gray-200 mb-2">
                    Years Old
                  </div>
                  {(() => {
                    const display = getAgeGroupDisplay(detectedAge.group);
                    const IconComponent = display.icon;
                    return (
                      <Badge 
                        variant="default" 
                        className={`${display.color} text-white px-6 py-3 text-lg font-bold ${
                          justDetected ? 'animate-pulse' : ''
                        }`}
                      >
                        <IconComponent className="h-5 w-5 mr-2" />
                        {display.label.toUpperCase()} MODE
                      </Badge>
                    );
                  })()}
                </div>
              </div>
              
              {/* Status Indicator */}
              <div className="text-center">
                <div className="inline-flex items-center px-4 py-2 bg-green-100 dark:bg-green-900/30 rounded-full">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse mr-2"></div>
                  <span className="text-sm font-medium text-green-700 dark:text-green-300">
                    Professor Raman will adapt explanations for this age group
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
        Professor Raman adapts his explanations based on your age
      </div>
    </div>
  );
}