export type LlmProvider = 'gemini' | 'openai' | 'anthropic' | 'local';

export type MeetingState = 'LOBBY' | 'IN_MEETING' | 'POST_MEETING';

export interface TranscriptEntry {
  id: number;
  speaker: 'user' | 'model';
  text: string;
}

export interface ChatMessage {
  id: number;
  sender: 'user' | 'ai';
  text: string;
  isThinking?: boolean;
}

export interface AppSettings {
  customVocabulary: string;
  meetingAgenda: string;
  llmProvider: LlmProvider;
  openAiKey: string;
  anthropicKey: string;
  localLlmEndpoint: string;
  localLlmModel: string;
}
