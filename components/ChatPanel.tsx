
import React, { useState, useRef, useEffect } from 'react';
import type { Chat } from '@google/genai';
import type { ChatMessage, TranscriptEntry } from '../types';
import { geminiService } from '../services/geminiService';
import { ChatIcon, SendIcon, BrainIcon } from './Icons';

interface ChatPanelProps {
  chatMessages: ChatMessage[];
  setChatMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  transcript: TranscriptEntry[];
}

const ChatPanel: React.FC<ChatPanelProps> = ({ chatMessages, setChatMessages, transcript }) => {
  const [userInput, setUserInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [useDeepAnalysis, setUseDeepAnalysis] = useState(false);
  const chatRef = useRef<Chat | null>(null);
  const endOfMessagesRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
      if(!chatRef.current) {
        const fullTranscript = transcript.map(t => `${t.speaker === 'user' ? 'Speaker' : 'Assistant'}: ${t.text}`).join('\n');
        const history = [
          {
            role: "user",
            parts: [{ text: `Here is the meeting transcript so far:\n${fullTranscript}` }],
          },
          {
            role: "model",
            parts: [{ text: "Understood. I have the context of the meeting. How can I help you analyze it?" }],
          },
        ];
        chatRef.current = geminiService.createChat();
        chatRef.current.history = history;
      }
  }, [transcript]);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || isThinking) return;

    const newUserMessage: ChatMessage = {
      id: Date.now(),
      sender: 'user',
      text: userInput,
      isThinking: useDeepAnalysis,
    };
    setChatMessages(prev => [...prev, newUserMessage]);
    setUserInput('');
    setIsThinking(true);
    
    let responseText = '';
    if (useDeepAnalysis) {
        responseText = await geminiService.generateDeepAnalysis(transcript, userInput);
    } else {
        if (chatRef.current) {
            const result = await chatRef.current.sendMessage({ message: userInput });
            responseText = result.text;
        } else {
            responseText = "Chat session not initialized.";
        }
    }

    const newAiMessage: ChatMessage = {
      id: Date.now() + 1,
      sender: 'ai',
      text: responseText,
    };
    setChatMessages(prev => [...prev, newAiMessage]);
    setIsThinking(false);
  };
  
  return (
    <div className="h-full flex flex-col">
      <h2 className="text-xl font-bold mb-4 border-b border-gray-600 pb-2 flex items-center gap-2"><ChatIcon /> Meeting Analysis</h2>
      <div className="flex-grow overflow-y-auto pr-2 space-y-4 mb-4">
        {chatMessages.map(msg => (
          <div key={msg.id} className={`flex items-start gap-2.5 ${msg.sender === 'user' ? 'justify-end' : ''}`}>
            {msg.sender === 'ai' && <div className="w-8 h-8 rounded-full bg-[#6264a7] flex-shrink-0"></div>}
            <div className={`p-3 rounded-lg max-w-xs ${msg.sender === 'user' ? 'bg-[#6264a7] text-white' : 'bg-[#3b3a3a] text-gray-200'}`}>
              <p className="text-sm">{msg.text}</p>
              {msg.isThinking && <p className="text-xs text-purple-300 mt-1 flex items-center gap-1"><BrainIcon className="w-4 h-4" /> Deep Analysis...</p>}
            </div>
          </div>
        ))}
         {isThinking && (
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#6264a7] flex-shrink-0"></div>
            <div className="p-3 rounded-lg max-w-xs bg-[#3b3a3a] text-gray-200">
                <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse [animation-delay:0.2s]"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse [animation-delay:0.4s]"></div>
                </div>
            </div>
          </div>
        )}
        <div ref={endOfMessagesRef} />
      </div>
      <form onSubmit={handleSendMessage} className="mt-auto">
         <div className="flex items-center justify-center p-1 rounded-full bg-[#3b3a3a] mb-2">
            <button type="button" onClick={() => setUseDeepAnalysis(false)} className={`px-4 py-1.5 text-xs font-medium rounded-full transition-colors ${!useDeepAnalysis ? 'bg-[#6264a7] text-white' : 'text-gray-300 hover:bg-gray-600'}`}>
              Standard Q&A
            </button>
            <button type="button" onClick={() => setUseDeepAnalysis(true)} className={`px-4 py-1.5 text-xs font-medium rounded-full transition-colors flex items-center gap-1 ${useDeepAnalysis ? 'bg-[#8a4a99] text-white' : 'text-gray-300 hover:bg-gray-600'}`}>
              <BrainIcon /> Deep Analysis
            </button>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            placeholder="Ask about the meeting..."
            className="w-full bg-[#3b3a3a] border border-gray-600 rounded-lg p-2 focus:ring-2 focus:ring-[#6264a7] focus:outline-none"
            disabled={isThinking}
          />
          <button type="submit" disabled={isThinking || !userInput.trim()} className="bg-[#6264a7] text-white p-2 rounded-lg disabled:bg-gray-500 disabled:cursor-not-allowed hover:bg-[#53548b]">
            <SendIcon />
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatPanel;
