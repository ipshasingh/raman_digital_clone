import { Badge } from "@/components/ui/badge";

interface AvatarSectionProps {
  isListening: boolean;
  status: string;
}

export function AvatarSection({ isListening, status }: AvatarSectionProps) {
  return (
    <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
      <div className="text-center">
        <div className="relative inline-block mb-6">
          <img 
            src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=400&h=400" 
            alt="C.V. Raman Avatar" 
            className="w-32 h-32 rounded-full object-cover border-4 border-[hsl(207,90%,54%)] shadow-lg"
          />
          <div className={`absolute -bottom-2 -right-2 w-8 h-8 rounded-full border-4 border-white flex items-center justify-center ${
            isListening ? 'bg-red-500' : 'bg-[hsl(123,47%,51%)]'
          }`}>
            <i className={`fas ${isListening ? 'fa-microphone-slash' : 'fa-microphone'} text-white text-xs`}></i>
          </div>
        </div>
        
        <h2 className="text-2xl font-semibold text-gray-900 mb-2 font-serif">Professor C.V. Raman</h2>
        <p className="text-gray-600 mb-4">Nobel Laureate in Physics (1930)</p>
        
        <Badge variant="secondary" className="bg-gray-100 text-gray-700">
          <div className="w-2 h-2 bg-[hsl(123,47%,51%)] rounded-full mr-2 animate-pulse"></div>
          {status}
        </Badge>
      </div>
    </div>
  );
}
