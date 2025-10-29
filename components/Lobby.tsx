
import React from 'react';

interface LobbyProps {
  onJoinMeeting: () => void;
  customVocabulary: string;
  setCustomVocabulary: (vocab: string) => void;
  meetingAgenda: string;
  setMeetingAgenda: (agenda: string) => void;
}

const Lobby: React.FC<LobbyProps> = ({ onJoinMeeting, customVocabulary, setCustomVocabulary, meetingAgenda, setMeetingAgenda }) => {
  return (
    <div className="flex flex-col items-center justify-center h-[calc(100vh-150px)]">
      <div className="bg-[#2d2d2d] p-8 rounded-lg shadow-xl text-center max-w-2xl w-full">
        <img src="https://picsum.photos/400/200" alt="Meeting graphic" className="rounded-md mb-6 mx-auto"/>
        <h2 className="text-3xl font-bold mb-2 text-white">Ready to start?</h2>
        <p className="text-gray-300 mb-6">
          The AI Assistant is standing by to transcribe, analyze, and summarize your meeting.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 text-left">
          <div>
            <label htmlFor="meeting-agenda" className="block text-sm font-medium text-gray-300 mb-2">
              Meeting Agenda / Criteria (Optional)
            </label>
            <textarea
              id="meeting-agenda"
              rows={5}
              className="w-full bg-[#3b3a3a] border border-gray-600 rounded-lg p-2 focus:ring-2 focus:ring-[#6264a7] focus:outline-none text-gray-200"
              placeholder="Paste meeting agenda, topics, or technical criteria here..."
              value={meetingAgenda}
              onChange={(e) => setMeetingAgenda(e.target.value)}
            />
            <p className="text-xs text-gray-400 mt-1">
              Provide context for the AI to benchmark against during the meeting.
            </p>
          </div>
          <div>
            <label htmlFor="custom-vocab" className="block text-sm font-medium text-gray-300 mb-2">
              Custom Vocabulary (Optional)
            </label>
            <textarea
              id="custom-vocab"
              rows={5}
              className="w-full bg-[#3b3a3a] border border-gray-600 rounded-lg p-2 focus:ring-2 focus:ring-[#6264a7] focus:outline-none text-gray-200"
              placeholder="e.g., Project Phoenix, Contoso, O'Malley, technical jargon..."
              value={customVocabulary}
              onChange={(e) => setCustomVocabulary(e.target.value)}
            />
            <p className="text-xs text-gray-400 mt-1">
              Enter comma-separated words for better transcription accuracy.
            </p>
          </div>
        </div>
        
        <button
          onClick={onJoinMeeting}
          className="bg-[#6264a7] hover:bg-[#53548b] text-white font-bold py-3 px-8 rounded-lg transition-colors duration-300 text-lg shadow-lg transform hover:scale-105"
        >
          Join Meeting
        </button>
      </div>
    </div>
  );
};

export default Lobby;
