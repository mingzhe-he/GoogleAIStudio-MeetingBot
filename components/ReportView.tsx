
import React, { useState, useEffect } from 'react';
import type { TranscriptEntry } from '../types';
import { geminiService } from '../services/geminiService';

interface ReportViewProps {
  transcript: TranscriptEntry[];
  onReturnToLobby: () => void;
}

const ReportView: React.FC<ReportViewProps> = ({ transcript, onReturnToLobby }) => {
  const [summary, setSummary] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const generateReport = async () => {
      if (transcript.length > 0) {
        setIsLoading(true);
        const result = await geminiService.generateSummary(transcript);
        setSummary(result);
        setIsLoading(false);
      }
    };
    generateReport();
  }, [transcript]);
  
  const formattedSummary = summary
    .replace(/(\*\*|###|##)\s*(.*?)\s*(\*\*|###|##)/g, (match, p1, p2) => {
        if (p1 === '##' || p1 === "###") return `<h3 class="text-xl font-semibold mt-4 mb-2 text-purple-300">${p2}</h3>`;
        return `<strong class="font-bold text-purple-200">${p2}</strong>`;
    })
    .replace(/\* (.*?)(?:\n|$)/g, '<li class="ml-5 list-disc">$1</li>');

  return (
    <div className="max-w-4xl mx-auto">
        <div className="bg-[#2d2d2d] p-8 rounded-lg shadow-xl">
            <h2 className="text-3xl font-bold mb-4 text-center text-white">Meeting Report</h2>
            {isLoading ? (
            <div className="flex flex-col items-center justify-center p-8">
                <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-purple-400"></div>
                <p className="mt-4 text-gray-300">Generating your summary...</p>
            </div>
            ) : (
            <div className="prose prose-invert max-w-none text-gray-300" dangerouslySetInnerHTML={{ __html: formattedSummary }} />
            )}
            <div className="text-center mt-8">
            <button
                onClick={onReturnToLobby}
                className="bg-[#6264a7] hover:bg-[#53548b] text-white font-bold py-2 px-6 rounded-lg transition-colors duration-300"
            >
                Back to Lobby
            </button>
            </div>
        </div>
    </div>
  );
};

export default ReportView;
