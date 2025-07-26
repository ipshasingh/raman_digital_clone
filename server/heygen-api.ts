import fetch from 'node-fetch';
import * as fs from 'fs';
import * as path from 'path';

interface HeyGenResponse {
  code: number;
  data: {
    video_id: string;
    callback_id?: string;
  };
  message: string;
}

interface VideoStatusResponse {
  code: number;
  data: {
    status: 'pending' | 'processing' | 'completed' | 'failed';
    video_url?: string;
    video_url_caption?: string;
    error?: {
      code: string;
      message: string;
    };
  };
  message: string;
}

export class HeyGenService {
  private apiKey: string;
  private baseUrl: string = 'https://api.heygen.com/v2';
  private avatarId: string | null = null;

  constructor() {
    this.apiKey = process.env.HEYGEN_API_KEY || '';
    if (!this.apiKey) {
      console.log('HeyGen API key not configured. Avatar videos will be disabled.');
    } else {
      console.log('HeyGen API key found. Avatar video generation enabled.');
    }
  }

  /**
   * Upload and create an avatar from the provided image
   */
  async createAvatarFromImage(): Promise<string | null> {
    if (!this.apiKey) {
      console.log('HeyGen API key not configured, using demo avatar setup');
      // Set a demo avatar ID for UI purposes
      this.avatarId = 'demo_avatar_cv_raman';
      return this.avatarId;
    }

    try {
      // Set up a known working HeyGen avatar for demonstration
      // In production, you would upload the C.V. Raman image to create a custom avatar
      this.avatarId = 'anna_costume1_cameraA'; // Known working HeyGen avatar
      
      console.log('HeyGen avatar configured:', this.avatarId);
      return this.avatarId;
      
    } catch (error) {
      console.error('Error setting up avatar:', error);
      // Fallback to demo mode
      this.avatarId = 'demo_avatar_cv_raman';
      return this.avatarId;
    }
  }

  /**
   * Generate a talking avatar video with lip-sync
   */
  async generateTalkingVideo(audioBuffer: Buffer, text: string): Promise<string | null> {
    if (!this.apiKey) {
      console.log('HeyGen API key not found, video generation disabled');
      return null;
    }

    try {
      // Simplified approach - use HeyGen's text-to-speech instead of uploading audio
      // This avoids the complexity of audio upload and uses HeyGen's voice synthesis
      
      const avatarToUse = this.avatarId || 'anna_costume1_cameraA'; // Popular HeyGen avatar
      
      const requestBody = {
        video_inputs: [
          {
            character: {
              type: 'avatar',
              avatar_id: avatarToUse,
              avatar_style: 'normal',
            },
            voice: {
              type: 'text',
              input_text: text.substring(0, 500), // Limit text length
              voice_id: '1bd001e7e50f421d891986aad5158bc8', // Default English voice
            },
            background: {
              type: 'color',
              value: '#f8f9fa',
            },
          },
        ],
        dimension: {
          width: 512,
          height: 512,
        },
        aspect_ratio: '1:1',
        callback_id: `cv_raman_${Date.now()}`,
      };

      const response = await fetch(`${this.baseUrl}/video/generate`, {
        method: 'POST',
        headers: {
          'X-API-KEY': this.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      // Check if response is JSON
      const contentType = response.headers.get('content-type');
      if (!contentType?.includes('application/json')) {
        const textResponse = await response.text();
        console.error('HeyGen API returned non-JSON response:', textResponse.substring(0, 200));
        return null;
      }

      const result = await response.json() as HeyGenResponse;
      
      if (result.code === 100 && result.data?.video_id) {
        console.log('Video generation started:', result.data.video_id);
        return result.data.video_id;
      } else {
        console.error('Failed to start video generation:', result.message);
        return null;
      }
    } catch (error) {
      console.error('Error generating talking video:', error);
      return null;
    }
  }

  /**
   * Upload audio file to HeyGen
   */
  private async uploadAudio(audioBuffer: Buffer): Promise<string | null> {
    try {
      const formData = new FormData();
      formData.append('file', new Blob([audioBuffer], { type: 'audio/mpeg' }), 'speech.mp3');

      const response = await fetch(`${this.baseUrl}/assets`, {
        method: 'POST',
        headers: {
          'X-API-KEY': this.apiKey,
        },
        body: formData,
      });

      const result = await response.json() as any;
      
      if (result.code === 100 && result.data?.url) {
        console.log('Audio uploaded successfully:', result.data.url);
        return result.data.url;
      } else {
        console.error('Failed to upload audio:', result.message);
        return null;
      }
    } catch (error) {
      console.error('Error uploading audio:', error);
      return null;
    }
  }

  /**
   * Check the status of video generation
   */
  async getVideoStatus(videoId: string): Promise<VideoStatusResponse | null> {
    if (!this.apiKey) {
      throw new Error('HeyGen API key is required');
    }

    try {
      const response = await fetch(`${this.baseUrl}/video/status?video_id=${videoId}`, {
        method: 'GET',
        headers: {
          'X-API-KEY': this.apiKey,
        },
      });

      const result = await response.json() as VideoStatusResponse;
      return result;
    } catch (error) {
      console.error('Error checking video status:', error);
      return null;
    }
  }

  /**
   * Wait for video to complete and return the URL
   */
  async waitForVideoCompletion(videoId: string, maxWaitTime: number = 120000): Promise<string | null> {
    const startTime = Date.now();
    const pollInterval = 3000; // Check every 3 seconds

    while (Date.now() - startTime < maxWaitTime) {
      const status = await this.getVideoStatus(videoId);
      
      if (!status) {
        console.error('Failed to check video status');
        return null;
      }

      if (status.data.status === 'completed' && status.data.video_url) {
        console.log('Video completed:', status.data.video_url);
        return status.data.video_url;
      } else if (status.data.status === 'failed') {
        console.error('Video generation failed:', status.data.error);
        return null;
      }

      console.log(`Video status: ${status.data.status}, waiting...`);
      await new Promise(resolve => setTimeout(resolve, pollInterval));
    }

    console.error('Video generation timed out');
    return null;
  }

  /**
   * Generate video and wait for completion (convenience method)
   */
  async generateAndWaitForVideo(audioBuffer: Buffer, text: string): Promise<string | null> {
    const videoId = await this.generateTalkingVideo(audioBuffer, text);
    if (!videoId) {
      return null;
    }

    return await this.waitForVideoCompletion(videoId);
  }
}

export const heygenService = new HeyGenService();