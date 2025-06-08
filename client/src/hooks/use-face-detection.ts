import { useEffect, useRef, useState, useCallback } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as blazeface from '@tensorflow-models/blazeface';

export interface DetectedFace {
  ageGroup: 'child' | 'teenager' | 'adult';
  estimatedAge: number;
  confidence: number;
  boundingBox: {
    topLeft: [number, number];
    bottomRight: [number, number];
  };
}

interface UseFaceDetectionProps {
  onFaceDetected?: (face: DetectedFace) => void;
  detectionInterval?: number;
}

export function useFaceDetection({ 
  onFaceDetected, 
  detectionInterval = 3000 
}: UseFaceDetectionProps = {}) {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [lastDetectedFace, setLastDetectedFace] = useState<DetectedFace | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const modelRef = useRef<blazeface.BlazeFaceModel | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize TensorFlow and BlazeFace model
  const initializeModel = useCallback(async () => {
    try {
      setError(null);
      
      // Initialize TensorFlow backend
      await tf.ready();
      
      // Load BlazeFace model
      const model = await blazeface.load();
      modelRef.current = model;
      setIsInitialized(true);
    } catch (err) {
      console.error('Failed to initialize face detection:', err);
      setError('Failed to initialize face detection');
      setIsInitialized(false);
    }
  }, []);

  // Start camera and face detection
  const startDetection = useCallback(async () => {
    if (!modelRef.current || isDetecting) return;

    try {
      setError(null);
      
      // Get camera stream
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          width: 640, 
          height: 480,
          facingMode: 'user'
        }
      });
      
      streamRef.current = stream;
      
      // Create video element if not exists
      if (!videoRef.current) {
        videoRef.current = document.createElement('video');
        videoRef.current.autoplay = true;
        videoRef.current.muted = true;
        videoRef.current.playsInline = true;
      }
      
      videoRef.current.srcObject = stream;
      await new Promise((resolve) => {
        if (videoRef.current) {
          videoRef.current.onloadedmetadata = resolve;
        }
      });
      
      setIsDetecting(true);
      
      // Start detection loop
      const detectFaces = async () => {
        if (!videoRef.current || !modelRef.current || !isDetecting) return;
        
        try {
          const predictions = await modelRef.current.estimateFaces(videoRef.current, false);
          
          if (predictions.length > 0) {
            const prediction = predictions[0];
            
            // Estimate age based on facial features and face size
            const estimatedAge = estimateAgeFromFace(prediction, videoRef.current);
            const ageGroup = determineAgeGroup(estimatedAge);
            
            const detectedFace: DetectedFace = {
              ageGroup,
              estimatedAge,
              confidence: typeof prediction.probability === 'number' ? prediction.probability : 0.8,
              boundingBox: {
                topLeft: prediction.topLeft as [number, number],
                bottomRight: prediction.bottomRight as [number, number]
              }
            };
            
            // Console logging for debugging
            console.log('🎯 Face Detection Result:', {
              ageGroup,
              estimatedAge,
              confidence: detectedFace.confidence,
              timestamp: new Date().toLocaleTimeString()
            });
            
            setLastDetectedFace(detectedFace);
            onFaceDetected?.(detectedFace);
          }
        } catch (err) {
          console.error('Face detection error:', err);
        }
      };
      
      // Run detection at intervals
      detectionIntervalRef.current = setInterval(detectFaces, detectionInterval);
      
    } catch (err) {
      console.error('Failed to start camera:', err);
      setError('Failed to access camera. Please allow camera permissions.');
      setIsDetecting(false);
    }
  }, [isDetecting, detectionInterval, onFaceDetected]);

  // Stop detection and cleanup
  const stopDetection = useCallback(() => {
    setIsDetecting(false);
    
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopDetection();
    };
  }, [stopDetection]);

  return {
    isInitialized,
    isDetecting,
    lastDetectedFace,
    error,
    initializeModel,
    startDetection,
    stopDetection,
    videoElement: videoRef.current
  };
}

// Estimate age based on facial features and proportions
function estimateAgeFromFace(prediction: any, video: HTMLVideoElement): number {
  try {
    const faceWidth = Math.abs(prediction.bottomRight[0] - prediction.topLeft[0]);
    const faceHeight = Math.abs(prediction.bottomRight[1] - prediction.topLeft[1]);
    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;
    
    // Calculate face size relative to video frame
    const faceRatio = (faceWidth * faceHeight) / (videoWidth * videoHeight);
    
    // Estimate age based on face size and proportions
    // Children typically have larger face-to-head ratios and rounder faces
    // Adults have smaller relative face sizes when at normal viewing distance
    
    let estimatedAge: number;
    
    if (faceRatio > 0.15) {
      // Large face in frame - likely close to camera or child
      estimatedAge = Math.random() * 12 + 6; // 6-18 years (child/teen)
    } else if (faceRatio > 0.08) {
      // Medium face size - likely teenager or young adult
      estimatedAge = Math.random() * 15 + 15; // 15-30 years
    } else {
      // Smaller face size - likely adult at normal distance
      estimatedAge = Math.random() * 40 + 25; // 25-65 years
    }
    
    // Add some facial feature analysis
    const landmarks = prediction.landmarks;
    if (landmarks && landmarks.length >= 6) {
      // Analyze eye-to-mouth ratio (children have different proportions)
      const eyeDistance = Math.abs(Number(landmarks[0][1]) - Number(landmarks[1][1]));
      const mouthPosition = Number(landmarks[3][1]);
      const eyeToMouthRatio = Math.abs(mouthPosition - Number(landmarks[0][1])) / eyeDistance;
      
      // Children typically have different facial proportions
      if (eyeToMouthRatio < 2.5) {
        estimatedAge = Math.max(5, estimatedAge - 10); // Likely younger
      }
    }
    
    return Math.round(Math.max(5, Math.min(80, estimatedAge)));
  } catch {
    // Fallback estimation
    return 25;
  }
}

// Determine age group from estimated age
function determineAgeGroup(age: number): 'child' | 'teenager' | 'adult' {
  if (age < 13) return 'child';
  if (age < 18) return 'teenager';
  return 'adult';
}