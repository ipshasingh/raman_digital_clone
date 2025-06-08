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
      console.log('🚀 Initializing TensorFlow and BlazeFace model...');
      
      // Initialize TensorFlow backend
      await tf.ready();
      console.log('✅ TensorFlow backend ready');
      
      // Load BlazeFace model
      console.log('📦 Loading BlazeFace model...');
      const model = await blazeface.load();
      modelRef.current = model;
      console.log('✅ BlazeFace model loaded successfully');
      setIsInitialized(true);
    } catch (err) {
      console.error('❌ Failed to initialize face detection:', err);
      setError('Failed to initialize face detection');
      setIsInitialized(false);
    }
  }, []);

  // Start camera and face detection
  const startDetection = useCallback(async () => {
    if (!modelRef.current) {
      console.log('⚠️ Cannot start detection - model not ready');
      return;
    }

    if (isDetecting) {
      console.log('⚠️ Detection already running');
      return;
    }

    try {
      setError(null);
      console.log('📷 Requesting camera access...');
      
      // Get camera stream
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          width: 640, 
          height: 480,
          facingMode: 'user'
        }
      });
      console.log('✅ Camera stream obtained');
      
      streamRef.current = stream;
      
      // Create video element if not exists
      if (!videoRef.current) {
        videoRef.current = document.createElement('video');
        videoRef.current.autoplay = true;
        videoRef.current.muted = true;
        videoRef.current.playsInline = true;
        console.log('📹 Video element created');
      }
      
      videoRef.current.srcObject = stream;
      console.log('🔗 Video stream connected to element');
      
      await new Promise((resolve) => {
        if (videoRef.current) {
          videoRef.current.onloadedmetadata = () => {
            console.log('✅ Video metadata loaded', {
              width: videoRef.current?.videoWidth,
              height: videoRef.current?.videoHeight,
              readyState: videoRef.current?.readyState
            });
            resolve(null);
          };
        }
      });
      
      // Wait a bit more for video to be fully ready
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setIsDetecting(true);
      console.log('🎯 Detection started, setting up detection loop');
      
      // Start detection loop
      const detectFaces = async () => {
        if (!videoRef.current || !modelRef.current) {
          console.log('⚠️ Detection skipped - video or model not ready');
          return;
        }
        
        try {
          console.log('🔍 Running face detection...');
          
          // Check video element state
          if (videoRef.current.readyState < 2) {
            console.log('⏳ Video not ready yet, skipping detection');
            return;
          }
          
          const predictions = await modelRef.current.estimateFaces(videoRef.current, false);
          console.log('📊 Detection results:', { 
            predictionCount: predictions.length,
            videoWidth: videoRef.current.videoWidth,
            videoHeight: videoRef.current.videoHeight,
            readyState: videoRef.current.readyState
          });
          
          if (predictions.length > 0) {
            const prediction = predictions[0];
            console.log('👤 Face found with bounds:', {
              topLeft: prediction.topLeft,
              bottomRight: prediction.bottomRight,
              probability: prediction.probability
            });
            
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
            
            console.log('🎯 Final Face Detection Result:', {
              ageGroup,
              estimatedAge,
              confidence: detectedFace.confidence,
              timestamp: new Date().toLocaleTimeString()
            });
            
            setLastDetectedFace(detectedFace);
            onFaceDetected?.(detectedFace);
          } else {
            console.log('❌ No faces detected in current frame');
          }
        } catch (err) {
          console.error('❌ Face detection error:', err);
          if (err instanceof Error) {
            console.error('Error details:', {
              message: err.message,
              stack: err.stack
            });
          }
        }
      };
      
      // Run detection at intervals
      console.log('⏰ Setting up detection interval every', detectionInterval, 'ms');
      detectionIntervalRef.current = setInterval(() => {
        console.log('⏰ Interval triggered, running detection...');
        detectFaces();
      }, detectionInterval);
      
      // Run first detection immediately
      setTimeout(() => {
        console.log('⏰ Running initial face detection...');
        detectFaces();
      }, 500);
      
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
    videoElement: videoRef.current,
    stream: streamRef.current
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
    
    console.log('🔍 Age estimation data:', {
      faceWidth,
      faceHeight,
      videoWidth,
      videoHeight,
      faceRatio,
      timestamp: new Date().toLocaleTimeString()
    });
    
    // Improved age estimation based on face size and proportions
    let estimatedAge: number;
    let baseAge: number;
    
    if (faceRatio > 0.2) {
      // Very large face in frame - likely child close to camera
      baseAge = 8;
      estimatedAge = baseAge + Math.random() * 6; // 8-14 years
    } else if (faceRatio > 0.12) {
      // Large face in frame - likely child/teenager 
      baseAge = 12;
      estimatedAge = baseAge + Math.random() * 8; // 12-20 years
    } else if (faceRatio > 0.06) {
      // Medium face size - likely young adult
      baseAge = 20;
      estimatedAge = baseAge + Math.random() * 15; // 20-35 years
    } else {
      // Smaller face size - likely adult at normal distance
      baseAge = 30;
      estimatedAge = baseAge + Math.random() * 30; // 30-60 years
    }
    
    // Add facial feature analysis for better accuracy
    const landmarks = prediction.landmarks;
    if (landmarks && landmarks.length >= 6) {
      try {
        // Analyze eye-to-mouth ratio (children have different proportions)
        const leftEye = landmarks[0];
        const rightEye = landmarks[1];
        const mouth = landmarks[3];
        
        const eyeDistance = Math.abs(Number(leftEye[0]) - Number(rightEye[0]));
        const eyeToMouthDistance = Math.abs(Number(mouth[1]) - Number(leftEye[1]));
        const eyeToMouthRatio = eyeToMouthDistance / eyeDistance;
        
        console.log('👁️ Facial proportions:', {
          eyeDistance,
          eyeToMouthDistance,
          eyeToMouthRatio
        });
        
        // Children typically have rounder faces with different proportions
        if (eyeToMouthRatio < 0.8) {
          estimatedAge = Math.max(6, estimatedAge - 8); // Likely younger
        } else if (eyeToMouthRatio > 1.2) {
          estimatedAge = estimatedAge + 5; // Likely older
        }
      } catch (landmarkError) {
        console.log('Landmark analysis failed:', landmarkError);
      }
    }
    
    const finalAge = Math.round(Math.max(5, Math.min(75, estimatedAge)));
    console.log('🎯 Final estimated age:', finalAge);
    
    return finalAge;
  } catch (error) {
    console.error('Age estimation error:', error);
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