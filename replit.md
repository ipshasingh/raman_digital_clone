# C.V. Raman Voice Bot - System Architecture

## Overview

This is a full-stack web application that creates an interactive voice-enabled AI avatar of Nobel laureate C.V. Raman. The system allows users to have natural conversations with an AI representation of the famous physicist through voice or text input, with responses delivered via both text and synthesized speech.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for client-side routing
- **State Management**: React Query (TanStack Query) for server state management
- **UI Framework**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **Build Tool**: Vite for development and production builds

### Backend Architecture
- **Runtime**: Node.js 20 with TypeScript
- **Framework**: Express.js for REST API endpoints
- **AI Integration**: Google Gemini AI for conversation generation
- **Voice Synthesis**: ElevenLabs API for realistic voice cloning
- **Avatar Generation**: HeyGen API for lip-synced video avatars
- **File Upload**: Multer for audio file handling
- **Development**: TSX for TypeScript execution

### Data Flow
1. **User Input**: Voice input captured via Web Speech API or text input
2. **Face Detection**: Optional TensorFlow.js BlazeFace model for age group detection
3. **AI Processing**: User messages sent to Gemini AI with C.V. Raman persona
4. **Voice Synthesis**: AI responses converted to speech via ElevenLabs API
5. **Avatar Generation**: HeyGen creates lip-synced videos using C.V. Raman's image
6. **Avatar Display**: Dynamic lip-synced videos or fallback to static avatar based on interaction

## Key Components

### Voice Processing System
- **Speech Recognition**: Web Speech API for voice-to-text conversion
- **Speech Synthesis**: Dual approach with native Web Speech API and ElevenLabs AI voice
- **Voice Cloning**: ElevenLabs integration for creating C.V. Raman's voice from audio samples

### AI Conversation Engine
- **Persona System**: Detailed C.V. Raman character prompt with scientific knowledge
- **Age Adaptation**: Responses tailored to detected age groups (child/teenager/adult)
- **Multilingual Support**: Responds in the same language as user input
- **Context Awareness**: Maintains conversation history for coherent dialogue

### Face Detection & Age Estimation
- **Computer Vision**: TensorFlow.js with BlazeFace model for face detection
- **Age Classification**: Custom age group estimation (child/teenager/adult)
- **Adaptive Responses**: Content complexity adjusted based on detected age

### Avatar System
- **Video States**: Three avatar states (idle, thinking, speaking) with smooth transitions
- **Visual Feedback**: Real-time status indicators and voice visualizers
- **Responsive Design**: Optimized for both desktop and mobile interfaces

## External Dependencies

### AI Services
- **Google Gemini AI**: Primary language model for conversation generation
- **ElevenLabs**: Voice synthesis and cloning service

### Computer Vision
- **TensorFlow.js**: Client-side machine learning framework
- **BlazeFace Model**: Face detection for age estimation

### Audio Processing
- **Web Speech API**: Browser-native speech recognition and synthesis
- **MediaStream API**: Camera and microphone access for face detection

### UI Framework
- **Radix UI**: Headless component primitives
- **Lucide React**: Icon library
- **React Query**: Server state management and caching

## Deployment Strategy

### Development Environment
- **Replit Integration**: Configured for Replit development environment
- **Hot Reload**: Vite HMR for fast development iteration
- **Error Handling**: Runtime error overlay for debugging

### Production Build
- **Client Build**: Vite bundles React app to `dist/public`
- **Server Build**: ESBuild bundles Express server to `dist/index.js`
- **Static Assets**: Served via Express static middleware

### Environment Configuration
- **Database**: Configured for PostgreSQL with Drizzle ORM (currently using in-memory storage)
- **API Keys**: Environment variables for Gemini AI and ElevenLabs
- **Port Configuration**: Port 5000 for development, configurable for production

## Changelog

Changelog:
- June 25, 2025. Initial setup

## User Preferences

Preferred communication style: Simple, everyday language.