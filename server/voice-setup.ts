import { ElevenLabsVoiceSynthesis } from './voice-synthesis';
import fs from 'fs';
import path from 'path';

export async function setupCVRamanVoice(): Promise<string> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    throw new Error('ELEVENLABS_API_KEY not found in environment variables');
  }

  const voiceService = new ElevenLabsVoiceSynthesis(apiKey);

  // Check if we already have a CV Raman voice
  const existingVoices = await voiceService.getVoices();
  const cvRamanVoice = existingVoices.find(voice => 
    voice.name.toLowerCase().includes('raman') || 
    voice.name.toLowerCase().includes('cv')
  );

  if (cvRamanVoice) {
    console.log(`Found existing CV Raman voice: ${cvRamanVoice.voice_id}`);
    return cvRamanVoice.voice_id;
  }

  // Look for audio files in uploads directory
  const uploadsDir = path.join(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const audioFiles = fs.readdirSync(uploadsDir)
    .filter(file => file.match(/\.(mp3|wav|m4a|flac)$/i))
    .map(file => fs.readFileSync(path.join(uploadsDir, file)));

  if (audioFiles.length === 0) {
    throw new Error('No audio files found in uploads directory. Please upload CV Raman audio files to /uploads/');
  }

  console.log(`Found ${audioFiles.length} audio files for voice cloning`);

  // Create the voice
  const voiceId = await voiceService.createVoice(
    'CV Raman',
    'Nobel Prize-winning physicist Chandrasekhara Venkata Raman',
    audioFiles
  );

  console.log(`Created CV Raman voice with ID: ${voiceId}`);
  return voiceId;
}

export async function testCVRamanVoice(voiceId: string, testText: string = "Namaste. I am Professor C.V. Raman, and I discovered the Raman Effect."): Promise<Buffer> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    throw new Error('ELEVENLABS_API_KEY not found');
  }

  const voiceService = new ElevenLabsVoiceSynthesis(apiKey);
  return await voiceService.synthesizeVoice({
    text: testText,
    voiceId: voiceId,
    stability: 0.6,
    similarityBoost: 0.8,
    style: 0.2,
    useSpeakerBoost: true
  });
}