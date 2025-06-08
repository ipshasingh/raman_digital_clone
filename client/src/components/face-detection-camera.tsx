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
    detectionInterval: 2000
  });

  useEffect(() => {
    if (isEnabled) {
      initializeModel();
    }
  }, [isEnabled, initializeModel]);

  const toggleDetection = async () => {
    if (isDetecting) {
      stopDetection();
      setIsActive(false);
      setDetectedAge(null);
    } else {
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
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 mb-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">
          Age-Aware Learning
        </h3>
        <Button
          onClick={toggleDetection}
          disabled={!isInitialized}
          variant={isActive ? "destructive" : "default"}
          size="sm"
          className="px-3 py-1"
        >
          {isActive ? (
            <>
              <CameraOff className="h-4 w-4 mr-1" />
              Stop
            </>
          ) : (
            <>
              <Camera className="h-4 w-4 mr-1" />
              Start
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
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${isDetecting ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}></div>
            <span className="text-xs text-gray-600 dark:text-gray-400">
              {isDetecting ? 'Detecting faces...' : 'Camera inactive'}
            </span>
          </div>

          {detectedAge && (
            <div className="space-y-2">
              <div className="flex items-center justify-center">
                {(() => {
                  const display = getAgeGroupDisplay(detectedAge.group);
                  const IconComponent = display.icon;
                  return (
                    <Badge 
                      variant="default" 
                      className={`${display.color} text-white px-4 py-2 text-sm font-medium ${
                        justDetected ? 'animate-bounce' : ''
                      }`}
                    >
                      <IconComponent className="h-4 w-4 mr-2" />
                      {display.label} (~{detectedAge.age} years)
                    </Badge>
                  );
                })()}
              </div>
              <div className="text-xs text-center text-green-600 dark:text-green-400 font-medium">
                Age-adapted learning active ✓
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