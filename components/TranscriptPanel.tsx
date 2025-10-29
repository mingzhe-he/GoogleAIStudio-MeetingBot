
import React, { useRef, useEffect } from 'react';
import type { TranscriptEntry } from '../types';

interface TranscriptPanelProps {
  transcript: TranscriptEntry[];
}

const TranscriptPanel: React.FC<TranscriptPanelProps> = ({ transcript }) => {
  const endOfTranscriptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endOfTranscriptRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  return (
    <div className="flex-grow overflow-y-auto pr-2 space-y-4">
      {transcript.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-400">
            <p>Start speaking to see the transcript here...</p>
          </div>
      ) : (
        transcript.map((entry) => (
          <div key={entry.id} className={`flex flex-col ${entry.speaker === 'user' ? 'items-start' : 'items-end'}`}>
            <div className={`rounded-lg p-3 max-w-xl ${entry.speaker === 'user' ? 'bg-[#3b3a3a] text-gray-200' : 'bg-[#6264a7] text-white'}`}>
              <span className="font-bold capitalize text-sm mb-1 block">{entry.speaker === 'user' ? 'Speaker' : 'AI Assistant'}</span>
              <p>{entry.text}</p>
            </div>
          </div>
        ))
      )}
      <div ref={endOfTranscriptRef} />
    </div>
  );
};

export default TranscriptPanel;
