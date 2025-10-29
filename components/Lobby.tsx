import React, { useState, useEffect } from 'react';
import { pages } from '@microsoft/teams-js';
import type { LlmProvider, AppSettings } from '../types';

interface LobbyProps {
  onSettingsChange: (settings: Partial<AppSettings>) => void;
}

const Lobby: React.FC<LobbyProps> = ({ onSettingsChange }) => {
  const [llmProvider, setLlmProvider] = useState<LlmProvider>('gemini');
  const [openAiKey, setOpenAiKey] = useState('');
  const [anthropicKey, setAnthropicKey] = useState('');
  const [localLlmEndpoint, setLocalLlmEndpoint] = useState('http://localhost:11434');
  const [localLlmModel, setLocalLlmModel] = useState('');
  const [customVocabulary, setCustomVocabulary] = useState('');
  const [meetingAgenda, setMeetingAgenda] = useState('');

  // Notify Teams host that settings are valid and can be saved
  useEffect(() => {
    pages.config.setValidityState(true);
    onSettingsChange({
      llmProvider, openAiKey, anthropicKey, localLlmEndpoint, localLlmModel, customVocabulary, meetingAgenda
    });
  }, [llmProvider, openAiKey, anthropicKey, localLlmEndpoint, localLlmModel, customVocabulary, meetingAgenda, onSettingsChange]);

  const renderProviderSettings = () => {
    switch(llmProvider) {
        case 'openai':
            return (
                <div className="animate-fade-in">
                    <label htmlFor="openai-key" className="block text-sm font-medium text-gray-300 mb-2">OpenAI API Key</label>
                    <input id="openai-key" type="password" value={openAiKey} onChange={e => setOpenAiKey(e.target.value)} className="w-full bg-[#3b3a3a] border border-gray-600 rounded-lg p-2 focus:ring-2 focus:ring-[#6264a7] focus:outline-none" placeholder="Enter your OpenAI API Key" />
                </div>
            );
        case 'anthropic':
            return (
                <div className="animate-fade-in">
                    <label htmlFor="anthropic-key" className="block text-sm font-medium text-gray-300 mb-2">Anthropic API Key</label>
                    <input id="anthropic-key" type="password" value={anthropicKey} onChange={e => setAnthropicKey(e.target.value)} className="w-full bg-[#3b3a3a] border border-gray-600 rounded-lg p-2 focus:ring-2 focus:ring-[#6264a7] focus:outline-none" placeholder="Enter your Anthropic API Key" />
                </div>
            );
        case 'local':
            return (
                <div className="space-y-4 animate-fade-in">
                    <div>
                        <label htmlFor="local-endpoint" className="block text-sm font-medium text-gray-300 mb-2">Server Endpoint</label>
                        <input id="local-endpoint" type="text" value={localLlmEndpoint} onChange={e => setLocalLlmEndpoint(e.target.value)} className="w-full bg-[#3b3a3a] border border-gray-600 rounded-lg p-2 focus:ring-2 focus:ring-[#6264a7] focus:outline-none" placeholder="e.g., http://localhost:11434" />
                        <p className="text-xs text-gray-400 mt-1">For Ollama or LM Studio OpenAI-compatible API.</p>
                    </div>
                    <div>
                        <label htmlFor="local-model" className="block text-sm font-medium text-gray-300 mb-2">Model Name</label>
                        <input id="local-model" type="text" value={localLlmModel} onChange={e => setLocalLlmModel(e.target.value)} className="w-full bg-[#3b3a3a] border border-gray-600 rounded-lg p-2 focus:ring-2 focus:ring-[#6264a7] focus:outline-none" placeholder="e.g., llama3" />
                        <p className="text-xs text-gray-400 mt-1">The exact model name to use.</p>
                    </div>
                </div>
            );
        case 'gemini':
        default:
            return <p className="text-sm text-gray-400 text-center p-4 bg-black/20 rounded-lg">Using the built-in Gemini API Key.</p>;
    }
  }

  return (
    <div className="p-4 md:p-8">
      <div className="bg-[#2d2d2d] p-8 rounded-lg shadow-xl w-full">
        <h2 className="text-2xl font-bold mb-2 text-white">AI Assistant Configuration</h2>
        <p className="text-gray-300 mb-6">These settings will be saved for your meeting. You can change them later by managing the app in the meeting details.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
          {/* Context Settings */}
          <div className="space-y-4">
              <h3 className="text-lg font-semibold text-purple-300 border-b border-purple-300/20 pb-2">1. Meeting Context</h3>
              <div>
                <label htmlFor="meeting-agenda" className="block text-sm font-medium text-gray-300 mb-2">Meeting Agenda / Criteria</label>
                <textarea id="meeting-agenda" rows={5} className="w-full bg-[#3b3a3a] border border-gray-600 rounded-lg p-2 focus:ring-2 focus:ring-[#6264a7] focus:outline-none text-gray-200" placeholder="Paste meeting agenda or technical criteria here..." value={meetingAgenda} onChange={(e) => setMeetingAgenda(e.target.value)} />
                <p className="text-xs text-gray-400 mt-1">Provide context for the AI to benchmark against.</p>
              </div>
              <div>
                <label htmlFor="custom-vocab" className="block text-sm font-medium text-gray-300 mb-2">Custom Vocabulary</label>
                <textarea id="custom-vocab" rows={5} className="w-full bg-[#3b3a3a] border border-gray-600 rounded-lg p-2 focus:ring-2 focus:ring-[#6264a7] focus:outline-none text-gray-200" placeholder="e.g., Project Phoenix, Contoso..." value={customVocabulary} onChange={(e) => setCustomVocabulary(e.target.value)} />
                <p className="text-xs text-gray-400 mt-1">Comma-separated words for better transcription accuracy.</p>
              </div>
          </div>
          {/* AI Provider Settings */}
          <div className="space-y-4">
              <h3 className="text-lg font-semibold text-purple-300 border-b border-purple-300/20 pb-2">2. LLM Provider for Analysis</h3>
               <div>
                  <label htmlFor="llm-provider" className="block text-sm font-medium text-gray-300 mb-2">Select Provider</label>
                  <select id="llm-provider" value={llmProvider} onChange={e => setLlmProvider(e.target.value as LlmProvider)} className="w-full bg-[#3b3a3a] border border-gray-600 rounded-lg p-2 focus:ring-2 focus:ring-[#6264a7] focus:outline-none">
                      <option value="gemini">Google Gemini (Default)</option>
                      <option value="openai">OpenAI (GPT)</option>
                      <option value="anthropic">Anthropic (Claude)</option>
                      <option value="local">Local (Ollama, LM Studio)</option>
                  </select>
                  <p className="text-xs text-gray-400 mt-1">Live transcription requires a bot. This choice affects chat analysis and final reports.</p>
               </div>
               <div className="min-h-[150px]">
                {renderProviderSettings()}
               </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Lobby;
