
import { GoogleGenAI, Chat, Modality } from '@google/genai';
// Fix: Removed incorrect imports for generateContent, generateContentStream, live, LiveSession, and ChatMessage. Added Blob for LiveSession interface.
import type { GenerateContentResponse, LiveServerMessage, Blob } from '@google/genai';
import type { TranscriptEntry, ChatMessage } from '../types';

// Fix: Define LiveSession interface as it's not exported from @google/genai
interface LiveSession {
  sendRealtimeInput(input: { media: Blob }): void;
  close(): void;
}

let ai: GoogleGenAI | null = null;

function getAi() {
    if (!ai) {
        if (!process.env.API_KEY) {
            throw new Error("API_KEY environment variable not set");
        }
        ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    }
    return ai;
}

export const geminiService = {
  connectToLiveSession: (
    callbacks: {
      onMessage: (message: LiveServerMessage) => Promise<void>;
      onError: (error: ErrorEvent) => void;
      onClose: (event: CloseEvent) => void;
      onOpen: () => void;
    },
    customVocabulary: string,
    meetingAgenda: string,
  ): Promise<LiveSession> => {
    const aiInstance = getAi();

    let systemInstruction = `You are a silent meeting assistant. Your primary role is to transcribe the conversation accurately. Do not speak or respond unless you hear the trigger phrase 'Hey Assistant'. If you hear 'Hey Assistant', you should then respond to the user's query that follows. After responding, return to silent transcription mode.`;
    
    if (meetingAgenda.trim()) {
        systemInstruction += `\n\nThe meeting should follow this agenda/criteria:\n\n${meetingAgenda}\n\nUse this context when responding to questions.`;
    }
    
    const config: any = {
        responseModalities: [Modality.AUDIO],
        outputAudioTranscription: {},
        inputAudioTranscription: {},
        systemInstruction: systemInstruction
    };

    if (customVocabulary && customVocabulary.trim()) {
      const phrases = customVocabulary.split(',').map(p => p.trim()).filter(Boolean);
      if (phrases.length > 0) {
        config.context = { phrases };
      }
    }

    return aiInstance.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
            onopen: callbacks.onOpen,
            onmessage: callbacks.onMessage,
            onerror: callbacks.onError,
            onclose: callbacks.onClose,
        },
        config: config
    });
  },

  generateStandardAnalysis: async (transcript: TranscriptEntry[], chatHistory: ChatMessage[], question: string, meetingAgenda: string): Promise<string> => {
    const aiInstance = getAi();
    const fullTranscript = transcript.map(t => `${t.speaker === 'user' ? 'Speaker' : 'Assistant'}: ${t.text}`).join('\n');
    
    const history = [
        {
            role: "user" as const,
            parts: [{ text: `You are a helpful meeting assistant. Your task is to answer questions based on the provided meeting transcript and agenda.\n\n# Meeting Agenda / Criteria:\n${meetingAgenda || 'No agenda was provided.'}\n\n# Live Transcript:\n${fullTranscript || '(The transcript is currently empty.)'}` }],
        },
        {
            role: "model" as const,
            parts: [{ text: "Understood. I have the context of the meeting agenda and transcript. How can I help you analyze it?" }],
        },
        ...chatHistory.map(msg => ({
            role: msg.sender === 'user' ? 'user' as const : 'model' as const,
            parts: [{ text: msg.text }]
        }))
    ];

    try {
        const chat = aiInstance.chats.create({ model: 'gemini-2.5-flash', history });
        const result = await chat.sendMessage({ message: question });
        return result.text;
    } catch (error) {
        console.error("Error generating standard analysis:", error);
        return "Failed to get an answer.";
    }
  },

  generateSummary: async (transcript: TranscriptEntry[], meetingAgenda: string): Promise<string> => {
    const aiInstance = getAi();
    const fullTranscript = transcript.map(t => `${t.speaker === 'user' ? 'Speaker' : 'Assistant'}: ${t.text}`).join('\n');
    const prompt = `Based on the following meeting transcript and agenda, please provide a concise summary, a list of key discussion points, and a list of action items with suggested owners. Compare the discussion against the agenda if provided.\n\n# Meeting Agenda / Criteria:\n${meetingAgenda || 'No agenda was provided.'}\n\n# Transcript:\n${fullTranscript}`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });
      return response.text;
    } catch (error) {
      console.error("Error generating summary:", error);
      return "Failed to generate summary.";
    }
  },

  generateDeepAnalysis: async (transcript: TranscriptEntry[], question: string, meetingAgenda: string): Promise<string> => {
    const aiInstance = getAi();
    const fullTranscript = transcript.map(t => `${t.speaker === 'user' ? 'Speaker' : 'Assistant'}: ${t.text}`).join('\n');
    const prompt = `You are an expert technical analyst. Based on the following meeting transcript and agenda, provide a deep and detailed answer to the user's question. Identify gaps, complexities, and potential risks. Reference the agenda where relevant.\n\n# Meeting Agenda / Criteria:\n${meetingAgenda || 'No agenda was provided.'}\n\n# Transcript:\n${fullTranscript}\n\n# Question: ${question}`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingBudget: 32768 },
        },
      });
      return response.text;
    } catch (error) {
        console.error("Error generating deep analysis:", error);
        return "Failed to generate deep analysis.";
    }
  }
};
