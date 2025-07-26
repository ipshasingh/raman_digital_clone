import type { Express } from "express";
import { createServer, type Server } from "http";
import express from "express";
import path from "path";
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import { storage } from "./storage";
import { generateCVRamanResponse } from "./openai";
import { generateCVRamanVoice, ElevenLabsVoiceSynthesis } from "./voice-synthesis";
import { setupCVRamanVoice, testCVRamanVoice } from "./voice-setup";
import { WordDocumentGenerator } from "./word-generator";
import { heygenService } from "./heygen-api";
import multer from "multer";
import { insertConversationSchema, insertMessageSchema } from "@shared/schema";
import { z } from "zod";

const messageRequestSchema = z.object({
  message: z.string(),
  inputType: z.enum(['voice', 'text']),
  ageGroup: z.enum(['child', 'teenager', 'adult']).optional(),
  estimatedAge: z.number().optional(),
});

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /\.(mp3|wav|m4a|flac)$/i;
    if (allowedTypes.test(file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error('Only audio files (mp3, wav, m4a, flac) are allowed'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Serve attached assets statically
  app.use('/attached_assets', express.static(path.join(__dirname, '../attached_assets')));
  
  // Create or get conversation
  app.post("/api/conversations", async (req, res) => {
    try {
      const { sessionId } = req.body;
      
      if (!sessionId) {
        return res.status(400).json({ error: "Session ID is required" });
      }

      let conversation = await storage.getConversation(sessionId);
      
      if (!conversation) {
        const conversationData = insertConversationSchema.parse({
          sessionId,
          messages: [],
        });
        conversation = await storage.createConversation(conversationData);
      }

      res.json(conversation);
    } catch (error) {
      console.error("Error creating/getting conversation:", error);
      res.status(500).json({ error: "Failed to handle conversation" });
    }
  });

  // Get conversation messages
  app.get("/api/conversations/:sessionId/messages", async (req, res) => {
    try {
      const { sessionId } = req.params;
      
      const conversation = await storage.getConversation(sessionId);
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }

      const messages = await storage.getMessagesByConversation(conversation.id);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  // Send message and get AI response
  app.post("/api/conversations/:sessionId/message", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const { message, inputType, ageGroup, estimatedAge } = messageRequestSchema.parse(req.body);

      // Get or create conversation
      let conversation = await storage.getConversation(sessionId);
      if (!conversation) {
        const conversationData = insertConversationSchema.parse({
          sessionId,
          messages: [],
        });
        conversation = await storage.createConversation(conversationData);
      }

      // Add user message
      const userMessage = insertMessageSchema.parse({
        conversationId: conversation.id,
        sender: 'user',
        content: message,
        inputType,
      });
      await storage.addMessage(userMessage);

      // Get conversation history for context
      const allMessages = await storage.getMessagesByConversation(conversation.id);
      const conversationHistory = allMessages
        .slice(-10) // Keep last 10 messages for context
        .map(msg => ({
          role: msg.sender === 'user' ? 'user' as const : 'assistant' as const,
          content: msg.content,
        }));

      // Generate AI response with age information
      const aiResponse = await generateCVRamanResponse(message, conversationHistory, ageGroup, estimatedAge);

      // Add AI message
      const aiMessage = insertMessageSchema.parse({
        conversationId: conversation.id,
        sender: 'ai',
        content: aiResponse,
        inputType: 'text',
      });
      const savedAiMessage = await storage.addMessage(aiMessage);

      res.json({
        userMessage: await storage.addMessage(userMessage),
        aiMessage: savedAiMessage,
      });

    } catch (error) {
      console.error("Error processing message:", error);
      res.status(500).json({ error: "Failed to process message" });
    }
  });

  // Upload audio files for voice cloning
  app.post("/api/voice/upload", upload.array('audioFiles', 10), async (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ error: "No audio files uploaded" });
      }

      const files = req.files as Express.Multer.File[];
      res.json({ 
        message: `Uploaded ${files.length} audio files successfully`,
        files: files.map((file: Express.Multer.File) => file.originalname)
      });
    } catch (error) {
      console.error("Error uploading files:", error);
      res.status(500).json({ error: "Failed to upload audio files" });
    }
  });

  // Setup CV Raman voice clone
  app.post("/api/voice/setup", async (req, res) => {
    try {
      const voiceId = await setupCVRamanVoice();
      
      // Store the voice ID in environment for future use
      process.env.CV_RAMAN_VOICE_ID = voiceId;
      
      res.json({ 
        message: "CV Raman voice clone created successfully",
        voiceId: voiceId
      });
    } catch (error) {
      console.error("Error setting up voice:", error);
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // List available voices
  app.get("/api/voice/list", async (req, res) => {
    try {
      const apiKey = process.env.ELEVENLABS_API_KEY;
      if (!apiKey) {
        return res.status(400).json({ error: "ElevenLabs API key not configured" });
      }

      const voiceService = new ElevenLabsVoiceSynthesis(apiKey);
      const voices = await voiceService.getVoices();
      
      res.json({ voices });
    } catch (error) {
      console.error("Error listing voices:", error);
      res.status(500).json({ error: "Failed to list voices" });
    }
  });

  // Test CV Raman voice
  app.post("/api/voice/test", async (req, res) => {
    try {
      const { text = "Namaste. I am Professor C.V. Raman." } = req.body;
      
      // Try to generate voice using the main function (which handles fallbacks)
      const audioBuffer = await generateCVRamanVoice(text);
      
      res.set({
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBuffer.length,
      });
      
      res.send(audioBuffer);
    } catch (error) {
      console.error("Error testing voice:", error);
      res.status(500).json({ error: "Failed to test voice" });
    }
  });

  // Generate voice audio for AI response
  app.post("/api/voice/synthesize", async (req, res) => {
    try {
      const { text } = req.body;
      if (!text) {
        return res.status(400).json({ error: "Text is required" });
      }

      const audioBuffer = await generateCVRamanVoice(text);
      
      res.set({
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBuffer.length,
        'Cache-Control': 'public, max-age=300' // Cache for 5 minutes
      });
      
      res.send(audioBuffer);
    } catch (error) {
      console.error("Error generating voice:", error);
      res.status(500).json({ error: "Failed to generate voice audio" });
    }
  });

  // Generate HeyGen avatar video with lip-sync
  app.post("/api/avatar/generate-video", async (req, res) => {
    try {
      const { text } = req.body;
      if (!text) {
        return res.status(400).json({ error: "Text is required" });
      }

      // First generate the audio
      const audioBuffer = await generateCVRamanVoice(text);
      
      // Then generate the HeyGen video with lip-sync
      const videoUrl = await heygenService.generateAndWaitForVideo(audioBuffer, text);
      
      if (!videoUrl) {
        // Fallback to audio-only response if video generation fails
        res.set({
          'Content-Type': 'audio/mpeg',
          'Content-Length': audioBuffer.length,
        });
        return res.send(audioBuffer);
      }

      res.json({
        success: true,
        videoUrl: videoUrl,
        audioBuffer: audioBuffer.toString('base64'), // Include audio as base64 for backup
        message: "Avatar video generated successfully"
      });
    } catch (error) {
      console.error("Error generating avatar video:", error);
      res.status(500).json({ error: "Failed to generate avatar video" });
    }
  });

  // Check HeyGen video generation status
  app.get("/api/avatar/status/:videoId", async (req, res) => {
    try {
      const { videoId } = req.params;
      const status = await heygenService.getVideoStatus(videoId);
      
      if (!status) {
        return res.status(404).json({ error: "Video not found" });
      }

      res.json(status);
    } catch (error) {
      console.error("Error checking video status:", error);
      res.status(500).json({ error: "Failed to check video status" });
    }
  });

  // Initialize HeyGen avatar (one-time setup)
  app.post("/api/avatar/setup", async (req, res) => {
    try {
      const avatarId = await heygenService.createAvatarFromImage();
      
      if (!avatarId) {
        return res.status(500).json({ error: "Failed to create avatar from image" });
      }

      res.json({
        success: true,
        avatarId: avatarId,
        message: "Avatar created successfully"
      });
    } catch (error) {
      console.error("Error setting up avatar:", error);
      res.status(500).json({ error: "Failed to setup avatar" });
    }
  });

  // Clear conversation
  app.delete("/api/conversations/:sessionId", async (req, res) => {
    try {
      const { sessionId } = req.params;
      
      // In a real implementation, we would delete the conversation and messages
      // For now, we'll just create a new conversation with the same sessionId
      const conversationData = insertConversationSchema.parse({
        sessionId,
        messages: [],
      });
      const newConversation = await storage.createConversation(conversationData);
      
      res.json({ message: "Conversation cleared", conversation: newConversation });
    } catch (error) {
      console.error("Error clearing conversation:", error);
      res.status(500).json({ error: "Failed to clear conversation" });
    }
  });

  // Download project report as Word document
  app.get("/api/download/report", async (req, res) => {
    try {
      const { SimpleWordGenerator } = await import('./simple-word-generator');
      const wordGenerator = new SimpleWordGenerator();
      const documentBuffer = await wordGenerator.generateReport();
      
      const fileName = `CV_Raman_Voice_Bot_Report_${new Date().toISOString().split('T')[0]}.docx`;
      
      res.set({
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Content-Length': documentBuffer.length,
      });
      
      res.send(documentBuffer);
    } catch (error) {
      console.error("Error generating Word document:", error);
      res.status(500).json({ error: "Failed to generate report document" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
