
import { GoogleGenAI } from '@google/genai';
import type { TranscriptEntry, ChatMessage, LlmProvider } from '../types';

interface LlmConfig {
  provider: LlmProvider;
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}

// Interfaces for API-specific message formats
interface OpenAIChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}
interface AnthropicMessage {
    role: 'user' | 'assistant';
    content: string | { type: 'text', text: string }[];
}


let config: LlmConfig = { provider: 'gemini' };
let geminiAi: GoogleGenAI | null = null;

function getGeminiAi() {
    if (!geminiAi) {
        if (!config.apiKey) {
            throw new Error("Gemini API_KEY not set in configuration");
        }
        geminiAi = new GoogleGenAI({ apiKey: config.apiKey });
    }
    return geminiAi;
}

// --- Prompt Formatting Helpers ---

function buildFullContext(transcript: TranscriptEntry[], meetingAgenda: string): string {
    const fullTranscript = transcript.map(t => `${t.speaker === 'user' ? 'Speaker' : 'Assistant'}: ${t.text}`).join('\n');
    return `You are a helpful meeting assistant. Your task is to act on the provided meeting transcript and agenda.\n\n# Meeting Agenda / Criteria:\n${meetingAgenda || 'No agenda was provided.'}\n\n# Live Transcript:\n${fullTranscript || '(The transcript is currently empty.)'}`;
}

// --- Provider-Specific Implementations ---

async function generateGeminiResponse(prompt: string | any[], model: 'gemini-2.5-flash' | 'gemini-2.5-pro', isChat: boolean = false): Promise<string> {
    const aiInstance = getGeminiAi();
    try {
        if (isChat) {
            const chat = aiInstance.chats.create({ model, history: prompt.slice(0,-1) });
            const result = await chat.sendMessage({ message: prompt[prompt.length - 1].parts[0].text });
            return result.text;
        } else {
            const modelConfig: any = {};
            if (model === 'gemini-2.5-pro') {
                modelConfig.thinkingConfig = { thinkingBudget: 32768 };
            }
            // FIX: The 'contents' property for generateContent was causing a type error. A raw string is valid according to docs, but the environment seems to require a Content[] array. Wrapping the string prompt in the Content[] structure for a single message resolves this.
            const response = await aiInstance.models.generateContent({ model, contents: [{ parts: [{ text: prompt as string }] }], config: modelConfig });
            return response.text;
        }
    } catch (error) {
        console.error(`Error with Gemini API:`, error);
        throw new Error('Failed to get response from Gemini.');
    }
}


async function generateOpenAIResponse(systemPrompt: string, messages: OpenAIChatMessage[], model?: string): Promise<string> {
    if (!config.apiKey) throw new Error('OpenAI API key not provided.');
    const endpoint = 'https://api.openai.com/v1/chat/completions';
    
    const body = {
        model: model || 'gpt-4o', // Default to a strong model
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
    };

    const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${config.apiKey}` },
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        const errorData = await response.json();
        console.error('OpenAI API Error:', errorData);
        throw new Error(`OpenAI API request failed: ${errorData.error?.message}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
}

async function generateAnthropicResponse(systemPrompt: string, messages: AnthropicMessage[], model?: string): Promise<string> {
    if (!config.apiKey) throw new Error('Anthropic API key not provided.');
    const endpoint = 'https://api.anthropic.com/v1/messages';
    
    const body = {
        model: model || 'claude-3-5-sonnet-20240620',
        max_tokens: 4096,
        system: systemPrompt,
        messages: messages,
    };

    const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json', 
            'x-api-key': config.apiKey,
            'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        const errorData = await response.json();
        console.error('Anthropic API Error:', errorData);
        throw new Error(`Anthropic API request failed: ${errorData.error?.message}`);
    }
    
    const data = await response.json();
    return data.content[0].text;
}


async function generateLocalResponse(systemPrompt: string, messages: OpenAIChatMessage[], model?: string): Promise<string> {
    if (!config.baseUrl || !config.model) throw new Error('Local LLM endpoint or model name not provided.');
    const endpoint = `${config.baseUrl.replace(/\/$/, '')}/v1/chat/completions`;

    const body = {
        model: model || config.model,
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
        stream: false
    };

    const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
    
    if (!response.ok) {
        const errorData = await response.text();
        console.error('Local LLM API Error:', errorData);
        throw new Error(`Local LLM API request failed.`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
}


export const llmService = {
  setConfig: (newConfig: LlmConfig) => {
    config = newConfig;
    // Reset memoized AI instance if config changes
    if (newConfig.provider !== 'gemini' || newConfig.apiKey !== config.apiKey) {
      geminiAi = null;
    }
  },

  generateStandardAnalysis: async (transcript: TranscriptEntry[], chatHistory: ChatMessage[], question: string, meetingAgenda: string): Promise<string> => {
    const context = buildFullContext(transcript, meetingAgenda);
    const standardModel = config.provider === 'anthropic' ? 'claude-3-haiku-20240307' : (config.provider === 'openai' ? 'gpt-4o-mini' : undefined);

    switch (config.provider) {
      case 'gemini':
        const geminiHistory = [
            { role: "user", parts: [{ text: context }] },
            { role: "model", parts: [{ text: "Understood. I have the context. How can I help?" }] },
            ...chatHistory.map(msg => ({ role: msg.sender === 'user' ? 'user' : 'model', parts: [{ text: msg.text }] })),
            { role: "user", parts: [{ text: question }] }
        ];
        return generateGeminiResponse(geminiHistory, 'gemini-2.5-flash', true);
      
      case 'openai':
      case 'local':
        const openAiMessages: OpenAIChatMessage[] = [
            // FIX: Add type assertion to prevent role from being widened to 'string'.
            ...chatHistory.map(msg => ({ role: (msg.sender === 'user' ? 'user' : 'assistant') as 'user' | 'assistant', content: msg.text })),
            { role: 'user', content: question }
        ];
        const apiCall = config.provider === 'openai' ? generateOpenAIResponse : generateLocalResponse;
        return apiCall(context, openAiMessages, standardModel);

      case 'anthropic':
        const anthropicMessages: AnthropicMessage[] = [
            // FIX: Add type assertion to prevent role from being widened to 'string'.
            ...chatHistory.map(msg => ({ role: (msg.sender === 'user' ? 'user' : 'assistant') as 'user' | 'assistant', content: msg.text })),
            { role: 'user', content: question }
        ];
        return generateAnthropicResponse(context, anthropicMessages, standardModel);
        
      default:
        throw new Error(`Unsupported provider: ${config.provider}`);
    }
  },

  generateDeepAnalysis: async (transcript: TranscriptEntry[], question: string, meetingAgenda: string): Promise<string> => {
    const context = buildFullContext(transcript, meetingAgenda);
    const prompt = `${context}\n\nBased on the above, provide a deep and detailed answer to the following question. Identify gaps, complexities, and potential risks.\n\n# Question: ${question}`;
    const deepModel = config.provider === 'anthropic' ? 'claude-3-opus-20240229' : (config.provider === 'openai' ? 'gpt-4o' : undefined);

    switch (config.provider) {
        case 'gemini':
            return generateGeminiResponse(prompt, 'gemini-2.5-pro');
        case 'openai':
        case 'local':
            const apiCall = config.provider === 'openai' ? generateOpenAIResponse : generateLocalResponse;
            return apiCall(context, [{ role: 'user', content: `Provide a deep and detailed answer to the following question. Identify gaps, complexities, and potential risks.\n\n# Question: ${question}`}], deepModel);
        case 'anthropic':
            return generateAnthropicResponse(context, [{ role: 'user', content: `Provide a deep and detailed answer to the following question. Identify gaps, complexities, and potential risks.\n\n# Question: ${question}`}], deepModel);
        default:
            throw new Error(`Unsupported provider: ${config.provider}`);
    }
  },

  generateSummary: async (transcript: TranscriptEntry[], meetingAgenda: string): Promise<string> => {
    const context = buildFullContext(transcript, meetingAgenda);
    const prompt = `${context}\n\nBased on the provided transcript and agenda, please provide a concise summary, a list of key discussion points, and a list of action items with suggested owners. Compare the discussion against the agenda if provided.`;
    const summaryModel = config.provider === 'anthropic' ? 'claude-3-5-sonnet-20240620' : (config.provider === 'openai' ? 'gpt-4o' : undefined);

     switch (config.provider) {
        case 'gemini':
            return generateGeminiResponse(prompt, 'gemini-2.5-flash');
        case 'openai':
        case 'local':
             const apiCall = config.provider === 'openai' ? generateOpenAIResponse : generateLocalResponse;
            return apiCall(context, [{ role: 'user', content: `Please provide a concise summary, a list of key discussion points, and a list of action items with suggested owners. Compare the discussion against the agenda if provided.`}], summaryModel);
        case 'anthropic':
            return generateAnthropicResponse(context, [{ role: 'user', content: `Please provide a concise summary, a list of key discussion points, and a list of action items with suggested owners. Compare the discussion against the agenda if provided.`}], summaryModel);
        default:
            throw new Error(`Unsupported provider: ${config.provider}`);
    }
  }
};
