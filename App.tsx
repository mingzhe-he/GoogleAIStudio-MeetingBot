
import React, { useState, useCallback } from 'react';
import type { MeetingState, TranscriptEntry } from './types';
import Lobby from './components/Lobby';
import MeetingView from './components/MeetingView';
import ReportView from './components/ReportView';

const App: React.FC = () => {
  const [meetingState, setMeetingState] = useState<MeetingState>('LOBBY');
  const [finalTranscript, setFinalTranscript] = useState<TranscriptEntry[]>([]);
  const [customVocabulary, setCustomVocabulary] = useState<string>('');
  const [meetingAgenda, setMeetingAgenda] = useState<string>('');

  const handleJoinMeeting = useCallback(() => {
    setMeetingState('IN_MEETING');
  }, []);

  const handleEndMeeting = useCallback((transcript: TranscriptEntry[]) => {
    setFinalTranscript(transcript);
    setMeetingState('POST_MEETING');
  }, []);

  const handleReturnToLobby = useCallback(() => {
    setFinalTranscript([]);
    setCustomVocabulary('');
    setMeetingAgenda('');
    setMeetingState('LOBBY');
  }, []);

  const renderContent = () => {
    switch (meetingState) {
      case 'IN_MEETING':
        return <MeetingView onEndMeeting={handleEndMeeting} customVocabulary={customVocabulary} meetingAgenda={meetingAgenda} />;
      case 'POST_MEETING':
        return <ReportView transcript={finalTranscript} onReturnToLobby={handleReturnToLobby} meetingAgenda={meetingAgenda} />;
      case 'LOBBY':
      default:
        return <Lobby 
                  onJoinMeeting={handleJoinMeeting} 
                  customVocabulary={customVocabulary} 
                  setCustomVocabulary={setCustomVocabulary}
                  meetingAgenda={meetingAgenda}
                  setMeetingAgenda={setMeetingAgenda}
                />;
    }
  };

  return (
    <div className="bg-[#1f1f1f] text-gray-100 min-h-screen font-sans">
      <header className="bg-[#2d2d2d] p-4 flex items-center shadow-md">
        <svg className="w-8 h-8 text-[#6264a7]" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z"/>
        </svg>
        <h1 className="text-xl font-bold ml-3">Teams AI Meeting Assistant</h1>
      </header>
      <main className="p-4 md:p-8">
        {renderContent()}
      </main>
    </div>
  );
};

export default App;
