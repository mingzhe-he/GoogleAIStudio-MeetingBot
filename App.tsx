
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { app, pages, FrameContexts, meeting } from '@microsoft/teams-js';

import type { TranscriptEntry, LlmProvider } from './types';
import Lobby from './components/Lobby';
import MeetingView from './components/MeetingView';
import ReportView from './components/ReportView';
import { llmService } from './services/llmService';

interface AppSettings {
  customVocabulary: string;
  meetingAgenda: string;
  llmProvider: LlmProvider;
  openAiKey: string;
  anthropicKey: string;
  localLlmEndpoint: string;
  localLlmModel: string;
}

const App: React.FC = () => {
  const [context, setContext] = useState<FrameContexts | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [finalTranscript, setFinalTranscript] = useState<TranscriptEntry[]>([]);
  const settingsRef = useRef(settings);

  // Keep a ref to the latest settings to avoid stale closures in the save handler
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  // Effect to initialize the Teams app and handle context
  useEffect(() => {
    const initialize = async () => {
      try {
        await app.initialize();
        const frameContext = await app.getFrameContext();
        setContext(frameContext);

        // This is the configuration page
        if (frameContext === FrameContexts.content) {
          pages.config.registerOnSaveHandler(async (saveEvent) => {
            const currentSettings = settingsRef.current;
            if (currentSettings) {
                const encodedSettings = encodeURIComponent(JSON.stringify(currentSettings));
                await pages.config.setConfig({
                    contentUrl: `${window.location.origin}?inTeams=true&settings=${encodedSettings}`,
                    websiteUrl: window.location.origin,
                    suggestedDisplayName: 'AI Assistant',
                    entityId: 'teams-ai-assistant',
                });
                saveEvent.notifySuccess();
            } else {
                saveEvent.notifyFailure("Settings were not available to save.");
            }
          });
          pages.config.setValidityState(true); // Enable the save button immediately
        } else { // In-meeting or post-meeting
            const urlParams = new URLSearchParams(window.location.search);
            const settingsParam = urlParams.get('settings');
            if (settingsParam) {
                try {
                    const savedSettings = JSON.parse(decodeURIComponent(settingsParam));
                    setSettings(savedSettings);
                } catch (error) {
                    console.error("Failed to parse settings from URL", error);
                }
            }
        }
      } catch (error) {
        console.error("Error initializing Teams app:", error);
      }
    };
    initialize();
  }, []);

  // Effect to configure the LLM service whenever settings change
  useEffect(() => {
    if (settings) {
        let apiKey: string | undefined;
        if (settings.llmProvider === 'gemini') apiKey = process.env.API_KEY;
        if (settings.llmProvider === 'openai') apiKey = settings.openAiKey;
        if (settings.llmProvider === 'anthropic') apiKey = settings.anthropicKey;

        llmService.setConfig({
          provider: settings.llmProvider,
          apiKey: apiKey,
          baseUrl: settings.llmProvider === 'local' ? settings.localLlmEndpoint : undefined,
          model: settings.llmProvider === 'local' ? settings.localLlmModel : undefined,
        });
    }
  }, [settings]);
  
  const handleEndMeeting = useCallback((transcript: TranscriptEntry[]) => {
    // In a real app, you'd save this transcript to a persistent store.
    // Here we just pass it to the report view state.
    setFinalTranscript(transcript);
    // In Teams, the view changes based on context, so we don't need to set a state like 'POST_MEETING'
  }, []);

  const handleSettingsChange = useCallback((newSettings: Partial<AppSettings>) => {
      setSettings(prev => ({ ...(prev || {
        customVocabulary: '',
        meetingAgenda: '',
        llmProvider: 'gemini',
        openAiKey: '',
        anthropicKey: '',
        localLlmEndpoint: 'http://localhost:11434',
        localLlmModel: ''
      }), ...newSettings }));
  }, []);
  
  const renderContent = () => {
    if (!context) {
      return <div className="flex items-center justify-center h-screen"><p>Loading Teams Context...</p></div>;
    }

    // Pre-meeting configuration view
    if (context === FrameContexts.content) {
      return <Lobby onSettingsChange={handleSettingsChange} />;
    }

    // In-meeting side panel view
    if (context === FrameContexts.sidePanel) {
      return settings ? <MeetingView onEndMeeting={handleEndMeeting} settings={settings} /> : <div className="flex items-center justify-center h-screen"><p>Loading settings...</p></div>;
    }
    
    // Post-meeting tab view (or if transcript is available)
    if (context === FrameContexts.meetingStage || context === FrameContexts.contentUrl) {
        // A real app would fetch the final transcript from a backend.
        // We use the state-held one post-meeting simulation.
        // If finalTranscript is empty, it means the meeting hasn't ended or no transcript was captured.
        // We could show a different view or the meeting view again. For simplicity, we show report.
        return settings ? <ReportView transcript={finalTranscript} settings={settings} /> : <div className="flex items-center justify-center h-screen"><p>Loading settings...</p></div>
    }

    return (
        <div className="p-8">
            <h2 className="text-xl font-bold">Teams AI Assistant</h2>
            <p className="mt-2 text-gray-400">This view is not supported. Current context: {context}</p>
        </div>
    );
  };

  return (
    <div className="bg-[#1f1f1f] text-gray-100 min-h-screen font-sans">
      <main>
        {renderContent()}
      </main>
    </div>
  );
};

export default App;
