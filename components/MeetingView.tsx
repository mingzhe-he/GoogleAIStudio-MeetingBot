
import React, { useState, useEffect, useRef, useCallback } from 'react';
// Fix: Removed incorrect import for LiveSession and added Blob for the local interface.
import type { LiveServerMessage, Blob } from '@google/genai';
import type { TranscriptEntry, ChatMessage } from '../types';
import { geminiService } from '../services/geminiService';
import { createBlob, decode, decodeAudioData } from '../utils/audioUtils';
import TranscriptPanel from './TranscriptPanel';
import ChatPanel from './ChatPanel';
import { MicrophoneIcon, EndCallIcon } from './Icons';

// Fix: Define LiveSession interface as it's not exported from @google/genai
interface LiveSession {
  sendRealtimeInput(input: { media: Blob }): void;
  close(): void;
}

interface MeetingViewProps {
  onEndMeeting: (transcript: TranscriptEntry[]) => void;
  customVocabulary: string;
  meetingAgenda: string;
}

const MeetingView: React.FC<MeetingViewProps> = ({ onEndMeeting, customVocabulary, meetingAgenda }) => {
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isConnecting, setIsConnecting] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const sessionRef = useRef<LiveSession | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);

  const currentInputTranscriptionRef = useRef('');
  const currentOutputTranscriptionRef = useRef('');

  const handleEndMeetingClick = () => {
    if (sessionRef.current) {
        sessionRef.current.close();
    }
    if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
    }
    if (audioContextRef.current) {
        audioContextRef.current.close();
    }
    if (scriptProcessorRef.current) {
        scriptProcessorRef.current.disconnect();
    }
    onEndMeeting(transcript);
  };
  
  const setupAudioProcessing = useCallback((sessionPromise: Promise<LiveSession>) => {
    const processAudio = (audioProcessingEvent: AudioProcessingEvent) => {
        const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
        const pcmBlob = createBlob(inputData);
        sessionPromise.then((session) => {
            session.sendRealtimeInput({ media: pcmBlob });
        });
    };
    
    navigator.mediaDevices.getUserMedia({ audio: true })
      .then(stream => {
        mediaStreamRef.current = stream;
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        const source = audioContextRef.current.createMediaStreamSource(stream);
        scriptProcessorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);
        scriptProcessorRef.current.onaudioprocess = processAudio;
        source.connect(scriptProcessorRef.current);
        scriptProcessorRef.current.connect(audioContextRef.current.destination);
      })
      .catch(err => {
        console.error("Error getting user media", err);
        setError("Microphone access denied. Please allow microphone access to continue.");
        setIsConnecting(false);
      });
  }, []);

  const onMessage = async (message: LiveServerMessage) => {
    if (message.serverContent?.outputTranscription) {
      currentOutputTranscriptionRef.current += message.serverContent.outputTranscription.text;
    } else if (message.serverContent?.inputTranscription) {
      currentInputTranscriptionRef.current += message.serverContent.inputTranscription.text;
    }

    if (message.serverContent?.turnComplete) {
      if (currentInputTranscriptionRef.current.trim()) {
        const fullInput = currentInputTranscriptionRef.current;
        setTranscript(prev => [...prev, { id: Date.now(), speaker: 'user', text: fullInput }]);
      }
      if (currentOutputTranscriptionRef.current.trim()) {
        const fullOutput = currentOutputTranscriptionRef.current;
        setTranscript(prev => [...prev, { id: Date.now() + 1, speaker: 'model', text: fullOutput }]);
      }
      currentInputTranscriptionRef.current = '';
      currentOutputTranscriptionRef.current = '';
    }
  };

  useEffect(() => {
    const sessionPromise = geminiService.connectToLiveSession({
      onMessage,
      onError: (e) => {
        console.error("Session error:", e);
        setError("A connection error occurred. Please try again.");
        setIsConnecting(false);
      },
      onClose: () => {
        console.log("Session closed.");
      },
      onOpen: () => {
        setIsConnecting(false);
      }
    }, customVocabulary, meetingAgenda);

    sessionPromise.then(session => {
        sessionRef.current = session;
    }).catch(err => {
        console.error("Failed to connect to session:", err);
        setError("Failed to connect to the AI service. Please check your API key and connection.");
        setIsConnecting(false);
    });

    setupAudioProcessing(sessionPromise);
    
    return () => {
      handleEndMeetingClick();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setupAudioProcessing, customVocabulary, meetingAgenda]);
  
  if (error) {
    return (
        <div className="flex flex-col items-center justify-center h-[calc(100vh-150px)] text-center">
            <div className="bg-red-900/50 p-8 rounded-lg">
                <h2 className="text-2xl font-bold text-red-300 mb-4">Connection Failed</h2>
                <p className="text-red-200">{error}</p>
            </div>
        </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-110px)] gap-4">
      <div className="flex-grow lg:w-2/3 flex flex-col bg-[#2d2d2d] rounded-lg shadow-lg p-4">
        <h2 className="text-xl font-bold mb-4 border-b border-gray-600 pb-2">Live Meeting Transcript</h2>
        <TranscriptPanel transcript={transcript} />
        <div className="mt-auto pt-4 border-t border-gray-600">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-green-400">
              <MicrophoneIcon />
              <span>{isConnecting ? 'Connecting...' : 'Live'}</span>
            </div>
            <button
              onClick={handleEndMeetingClick}
              className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
            >
              <EndCallIcon />
              End Meeting
            </button>
          </div>
        </div>
      </div>
      <div className="lg:w-1/3 flex flex-col bg-[#2d2d2d] rounded-lg shadow-lg p-4 h-full">
        <ChatPanel 
            chatMessages={chatMessages} 
            setChatMessages={setChatMessages} 
            transcript={transcript}
            meetingAgenda={meetingAgenda}
        />
      </div>
    </div>
  );
};

export default MeetingView;
