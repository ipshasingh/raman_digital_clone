import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Upload, Play, CheckCircle, AlertCircle } from "lucide-react";

export default function VoiceSetup() {
  const [files, setFiles] = useState<FileList | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [setupProgress, setSetupProgress] = useState(0);
  const [voiceId, setVoiceId] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const { toast } = useToast();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFiles(e.target.files);
  };

  const uploadFiles = async () => {
    if (!files || files.length === 0) {
      toast({
        title: "No files selected",
        description: "Please select C.V. Raman audio files to upload",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      for (let i = 0; i < files.length; i++) {
        formData.append('audioFiles', files[i]);
      }

      const response = await fetch('/api/voice/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const result = await response.json();
      setUploadProgress(100);
      
      toast({
        title: "Upload successful",
        description: result.message,
      });

      // Auto-start voice setup
      setTimeout(() => setupVoice(), 1000);

    } catch (error) {
      toast({
        title: "Upload failed",
        description: "Failed to upload audio files. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const setupVoice = async () => {
    setSetupProgress(0);
    
    try {
      const response = await fetch('/api/voice/setup', {
        method: 'POST',
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Setup failed');
      }

      const result = await response.json();
      setVoiceId(result.voiceId);
      setSetupProgress(100);
      
      toast({
        title: "Voice clone created",
        description: "C.V. Raman voice is ready to use!",
      });

    } catch (error) {
      toast({
        title: "Setup failed",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const testVoice = async () => {
    if (!voiceId) return;

    setTesting(true);
    
    try {
      const response = await fetch('/api/voice/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          text: "Namaste. I am Professor Chandrasekhara Venkata Raman. The Raman Effect demonstrates how light changes color when it interacts with matter." 
        }),
      });

      if (!response.ok) {
        throw new Error('Test failed');
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      
      audio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        setTesting(false);
      };
      
      await audio.play();

    } catch (error) {
      setTesting(false);
      toast({
        title: "Test failed",
        description: "Failed to test voice. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">C.V. Raman Voice Setup</h1>
          <p className="text-gray-600">Upload audio files to create an authentic voice clone</p>
        </div>

        <div className="space-y-6">
          {/* File Upload */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Upload className="w-5 h-5 mr-2" />
                Upload Audio Files
              </CardTitle>
              <CardDescription>
                Select high-quality audio files of C.V. Raman speaking (MP3, WAV, M4A, FLAC)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <input
                  type="file"
                  multiple
                  accept=".mp3,.wav,.m4a,.flac"
                  onChange={handleFileSelect}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
                
                {files && files.length > 0 && (
                  <div className="text-sm text-gray-600">
                    Selected {files.length} file(s): {Array.from(files).map(f => f.name).join(', ')}
                  </div>
                )}

                <Button 
                  onClick={uploadFiles} 
                  disabled={!files || uploading}
                  className="w-full"
                >
                  {uploading ? 'Uploading...' : 'Upload Files'}
                </Button>

                {uploading && (
                  <Progress value={uploadProgress} className="w-full" />
                )}
              </div>
            </CardContent>
          </Card>

          {/* Voice Setup Progress */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                {setupProgress === 100 ? (
                  <CheckCircle className="w-5 h-5 mr-2 text-green-500" />
                ) : (
                  <AlertCircle className="w-5 h-5 mr-2 text-yellow-500" />
                )}
                Voice Clone Setup
              </CardTitle>
              <CardDescription>
                Creating C.V. Raman voice clone using uploaded audio
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Progress value={setupProgress} className="w-full" />
                
                {setupProgress === 100 && voiceId && (
                  <div className="text-sm text-green-600">
                    Voice clone created successfully! Voice ID: {voiceId.substring(0, 8)}...
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Voice Test */}
          {voiceId && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Play className="w-5 h-5 mr-2" />
                  Test Voice
                </CardTitle>
                <CardDescription>
                  Listen to a sample of the cloned C.V. Raman voice
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button 
                  onClick={testVoice} 
                  disabled={testing}
                  className="w-full"
                >
                  {testing ? 'Playing...' : 'Test C.V. Raman Voice'}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Next Steps */}
          {voiceId && (
            <Card className="border-green-200 bg-green-50">
              <CardContent className="pt-6">
                <div className="text-center">
                  <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-green-800 mb-2">Setup Complete!</h3>
                  <p className="text-green-700 mb-4">
                    C.V. Raman's voice is now ready. Return to the voice bot to experience authentic conversations.
                  </p>
                  <Button asChild>
                    <a href="/">Go to Voice Bot</a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}