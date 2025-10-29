
import { GoogleGenAI, Chat, generateContent, generateContentStream, live } from '@google/genai';
import type { GenerateContentResponse, LiveSession, LiveServerMessage } from '@google/genai';
import type { TranscriptEntry } from '../types';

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
  ): Promise<LiveSession> => {
    const aiInstance = getAi();
    
    const config: any = {
        responseModalities: ['AUDIO'],
        outputAudioTranscription: {},
        inputAudioTranscription: {},
        systemInstruction: 'You are a helpful meeting assistant. Keep your responses concise and to the point.'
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

  createChat: (): Chat => {
    const aiInstance = getAi();
    return aiInstance.chats.create({ model: 'gemini-2.5-flash' });
  },

  generateSummary: async (transcript: TranscriptEntry[]): Promise<string> => {
    const aiInstance = getAi();
    const fullTranscript = transcript.map(t => `${t.speaker === 'user' ? 'Speaker' : 'Assistant'}: ${t.text}`).join('\n');
    const prompt = `Based on the following meeting transcript, please provide a concise summary, a list of key discussion points, and a list of action items with suggested owners based on context. Format the output clearly with headings for each section (e.g., ### Summary, ### Key Points, ### Action Items). \n\nTranscript:\n${fullTranscript}`;

    try {
      const response = await aiInstance.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });
      return response.text;
    } catch (error) {
      console.error("Error generating summary:", error);
      return "Failed to generate summary.";
    }
  },

  generateDeepAnalysis: async (transcript: TranscriptEntry[], question: string): Promise<string> => {
    const aiInstance = getAi();
    const fullTranscript = transcript.map(t => `${t.speaker === 'user' ? 'Speaker' : 'Assistant'}: ${t.text}`).join('\n');
    const prompt = `You are an expert technical analyst. Based on the following meeting transcript, provide a deep and detailed answer to the user's question. Identify gaps, complexities, and potential risks.\n\nTranscript:\n${fullTranscript}\n\nQuestion: ${question}`;

    try {
      const response = await aiInstance.models.generateContent({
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
