import fetch from 'node-fetch';

interface VoiceSynthesisOptions {
  text: string;
  voiceId: string;
  stability?: number;
  similarityBoost?: number;
  style?: number;
  useSpeakerBoost?: boolean;
}

export class ElevenLabsVoiceSynthesis {
  private apiKey: string;
  private baseUrl = 'https://api.elevenlabs.io/v1';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async synthesizeVoice(options: VoiceSynthesisOptions): Promise<Buffer> {
    const url = `${this.baseUrl}/text-to-speech/${options.voiceId}`;
    
    const requestBody = {
      text: options.text,
      model_id: 'eleven_multilingual_v2',
      voice_settings: {
        stability: options.stability || 0.5,
        similarity_boost: options.similarityBoost || 0.75,
        style: options.style || 0.0,
        use_speaker_boost: options.useSpeakerBoost || true
      }
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Accept': 'audio/mpeg',
        'Content-Type': 'application/json',
        'xi-api-key': this.apiKey
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      throw new Error(`ElevenLabs API error: ${response.status} ${response.statusText}`);
    }

    return Buffer.from(await response.arrayBuffer());
  }

  async createVoice(name: string, description: string, audioFiles: Buffer[]): Promise<string> {
    const url = `${this.baseUrl}/voices/add`;
    
    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description);
    
    // Add audio files
    audioFiles.forEach((audioBuffer, index) => {
      formData.append('files', new Blob([audioBuffer], { type: 'audio/mpeg' }), `sample_${index}.mp3`);
    });

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'xi-api-key': this.apiKey
      },
      body: formData
    });

    if (!response.ok) {
      throw new Error(`Failed to create voice: ${response.status} ${response.statusText}`);
    }

    const result = await response.json() as { voice_id: string };
    return result.voice_id;
  }

  async getVoices(): Promise<Array<{ voice_id: string; name: string; description: string }>> {
    const url = `${this.baseUrl}/voices`;
    
    const response = await fetch(url, {
      headers: {
        'xi-api-key': this.apiKey
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to get voices: ${response.status} ${response.statusText}`);
    }

    const result = await response.json() as { voices: Array<{ voice_id: string; name: string; description: string }> };
    return result.voices;
  }
}

export async function generateCVRamanVoice(text: string): Promise<Buffer> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    throw new Error('ElevenLabs API key not found');
  }

  const voiceService = new ElevenLabsVoiceSynthesis(apiKey);
  
  // Check if we have a custom CV Raman voice, otherwise use a default Indian accent voice
  let cvRamanVoiceId = process.env.CV_RAMAN_VOICE_ID;
  
  if (!cvRamanVoiceId) {
    // Try to find a suitable Indian accent voice from available voices
    try {
      const voices = await voiceService.getVoices();
      const indianVoice = voices.find(voice => 
        voice.name.toLowerCase().includes('indian') ||
        voice.name.toLowerCase().includes('accent') ||
        voice.description?.toLowerCase().includes('indian')
      );
      
      // Fall back to a default voice ID if no Indian voice found
      cvRamanVoiceId = indianVoice?.voice_id || 'pNInz6obpgDQGcFmaJgB'; // Default Adam voice
    } catch (error) {
      // Use default voice if API call fails
      cvRamanVoiceId = 'pNInz6obpgDQGcFmaJgB';
    }
  }
  
  return await voiceService.synthesizeVoice({
    text,
    voiceId: cvRamanVoiceId,
    stability: 0.6,
    similarityBoost: 0.8,
    style: 0.2,
    useSpeakerBoost: true
  });
}