
import { GoogleGenAI, Modality } from '@google/genai';
// Fix: Removed incorrect imports for generateContent, generateContentStream, live, LiveSession, and ChatMessage. Added Blob for LiveSession interface.
import type { GenerateContentResponse, LiveServerMessage, Blob } from '@google/genai';

// Fix: Define LiveSession interface as it's not exported from @google/genai
interface LiveSession {
  sendRealtimeInput(input: { media: Blob }): void;
  close(): void;
}

let ai: GoogleGenAI | null = null;

function getAi() {
    if (!ai) {
        if (!process.env.API_KEY) {
            throw new Error("API_KEY environment variable not set for Gemini");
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
};