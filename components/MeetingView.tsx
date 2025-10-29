import React, { useState, useEffect } from 'react';
import type { TranscriptEntry, ChatMessage, AppSettings } from '../types';
import TranscriptPanel from './TranscriptPanel';
import ChatPanel from './ChatPanel';
import { EndCallIcon } from './Icons';

interface MeetingViewProps {
  onEndMeeting: (transcript: TranscriptEntry[]) => void;
  settings: AppSettings;
}

const mockTranscript = [
    "Hello everyone, thanks for joining.",
    "Today we're discussing the Q3 roadmap.",
    "First up is Project Phoenix, what's the status?",
    "We're on track, but there's a dependency on the Contoso team.",
    "Okay, I'll follow up with them. Any blockers?",
    "No major blockers, just that dependency.",
    "Great. Next, let's talk about the marketing campaign.",
    "The initial results are very promising.",
    "We've seen a 20% increase in engagement.",
    "Excellent work. Let's keep that momentum going."
];

const MeetingView: React.FC<MeetingViewProps> = ({ onEndMeeting, settings }) => {
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  
  // SIMULATION of live transcript from a bot
  useEffect(() => {
    setTranscript([]); // Clear previous transcript on mount
    let index = 0;
    const interval = setInterval(() => {
      if (index < mockTranscript.length) {
        setTranscript(prev => [...prev, {
          id: Date.now(),
          speaker: 'user',
          text: mockTranscript[index]
        }]);
        index++;
      } else {
        clearInterval(interval);
      }
    }, 4000); // Add a new line every 4 seconds

    return () => clearInterval(interval);
  }, []);

  const handleEndMeetingClick = () => {
    // In a real Teams app, you might not have an explicit end button.
    // The meeting ending would be the trigger.
    // This is here for simulation purposes.
    onEndMeeting(transcript);
    alert("Meeting ended and transcript saved for the post-meeting report view.");
  };

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-2rem)] gap-4 p-4">
      <div className="flex-grow lg:w-2/3 flex flex-col bg-[#2d2d2d] rounded-lg shadow-lg p-4">
        
        {/* BOT REQUIREMENT NOTIFICATION */}
        <div className="p-3 mb-4 bg-yellow-900/50 border border-yellow-700 rounded-lg text-yellow-200 text-sm">
            <p><span className="font-bold">Developer Note:</span> Live transcription in Teams requires a server-side Bot to access meeting audio. This is a **simulated transcript feed** to demonstrate the UI.</p>
        </div>

        <h2 className="text-xl font-bold mb-4 border-b border-gray-600 pb-2">Live Meeting Transcript</h2>
        <TranscriptPanel transcript={transcript} />
        <div className="mt-auto pt-4 border-t border-gray-600">
          <div className="flex items-center justify-end">
            <button
              onClick={handleEndMeetingClick}
              className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
            >
              <EndCallIcon />
              Simulate End Meeting
            </button>
          </div>
        </div>
      </div>
      <div className="lg:w-1/3 flex flex-col bg-[#2d2d2d] rounded-lg shadow-lg p-4 h-full">
        <ChatPanel 
            chatMessages={chatMessages} 
            setChatMessages={setChatMessages} 
            transcript={transcript}
            meetingAgenda={settings.meetingAgenda}
        />
      </div>
    </div>
  );
};

export default MeetingView;
