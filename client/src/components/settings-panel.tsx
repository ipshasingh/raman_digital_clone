import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { X, RotateCcw } from "lucide-react";

interface VoiceSettings {
  speechRate: number;
  voicePitch: number;
  voiceAccent: string;
  autoPlay: boolean;
  memoryEnabled: boolean;
}

interface SettingsPanelProps {
  isOpen: boolean;
  settings: VoiceSettings;
  onClose: () => void;
  onSettingsChange: (settings: Partial<VoiceSettings>) => void;
  onReset: () => void;
}

export function SettingsPanel({ 
  isOpen, 
  settings, 
  onClose, 
  onSettingsChange, 
  onReset 
}: SettingsPanelProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50" onClick={onClose}>
      <div 
        className="absolute right-0 top-0 h-full w-80 bg-white shadow-xl transform transition-transform duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Voice Settings</h3>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="space-y-6">
            {/* Speech Rate */}
            <div>
              <Label className="block text-sm font-medium text-gray-700 mb-2">
                Speech Rate: {settings.speechRate.toFixed(1)}x
              </Label>
              <Slider
                value={[settings.speechRate]}
                onValueChange={([value]) => onSettingsChange({ speechRate: value })}
                min={0.5}
                max={2}
                step={0.1}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Slow</span>
                <span>Normal</span>
                <span>Fast</span>
              </div>
            </div>

            {/* Voice Pitch */}
            <div>
              <Label className="block text-sm font-medium text-gray-700 mb-2">
                Voice Pitch: {settings.voicePitch.toFixed(1)}
              </Label>
              <Slider
                value={[settings.voicePitch]}
                onValueChange={([value]) => onSettingsChange({ voicePitch: value })}
                min={0.1}
                max={2}
                step={0.1}
                className="w-full"
              />
            </div>

            {/* Language/Accent */}
            <div>
              <Label className="block text-sm font-medium text-gray-700 mb-2">Voice Accent</Label>
              <Select 
                value={settings.voiceAccent} 
                onValueChange={(value) => onSettingsChange({ voiceAccent: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en-IN">Indian English</SelectItem>
                  <SelectItem value="en-GB">British English</SelectItem>
                  <SelectItem value="en-US">American English</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Auto-play responses */}
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium text-gray-700">Auto-play responses</Label>
              <Switch
                checked={settings.autoPlay}
                onCheckedChange={(checked) => onSettingsChange({ autoPlay: checked })}
              />
            </div>

            {/* Conversation Memory */}
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium text-gray-700">Remember conversation</Label>
              <Switch
                checked={settings.memoryEnabled}
                onCheckedChange={(checked) => onSettingsChange({ memoryEnabled: checked })}
              />
            </div>
          </div>

          {/* Reset Button */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <Button 
              variant="outline" 
              className="w-full text-red-600 border-red-300 hover:bg-red-50"
              onClick={onReset}
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset to Defaults
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
