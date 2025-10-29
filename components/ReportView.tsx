
import React, { useState, useEffect } from 'react';
import type { TranscriptEntry } from '../types';
import { llmService } from '../services/llmService';
import { DownloadIcon } from './Icons';

interface ReportViewProps {
  transcript: TranscriptEntry[];
  onReturnToLobby: () => void;
  meetingAgenda: string;
}

const ReportView: React.FC<ReportViewProps> = ({ transcript, onReturnToLobby, meetingAgenda }) => {
  const [rawSummary, setRawSummary] = useState('');
  const [formattedSummary, setFormattedSummary] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const generateReport = async () => {
      if (transcript.length > 0) {
        setIsLoading(true);
        let result = '';
        try {
            result = await llmService.generateSummary(transcript, meetingAgenda);
        } catch (error) {
            console.error("Error generating summary with LLM service:", error);
            result = `Failed to generate summary. Please check your LLM provider settings and console for details.`;
        }
        setRawSummary(result);
        
        const formatted = result
            .replace(/(\*\*|###|##)\s*(.*?)\s*(\*\*|###|##)/g, (match, p1, p2) => {
                if (p1 === '##' || p1 === "###") return `<h3 class="text-xl font-semibold mt-4 mb-2 text-purple-300">${p2}</h3>`;
                return `<strong class="font-bold text-purple-200">${p2}</strong>`;
            })
            .replace(/\* (.*?)(?:\n|$)/g, '<li class="ml-5 list-disc">$1</li>');
        setFormattedSummary(formatted);

        setIsLoading(false);
      } else {
        setRawSummary("No transcript was recorded to generate a summary.");
        setFormattedSummary("<p>No transcript was recorded to generate a summary.</p>");
        setIsLoading(false);
      }
    };
    generateReport();
  }, [transcript, meetingAgenda]);

  const handleDownload = () => {
    const fullTranscriptText = transcript
        .map(entry => `**${entry.speaker === 'user' ? 'Speaker' : 'AI Assistant'}:**\n${entry.text}`)
        .join('\n\n---\n\n');
    
    const agendaSection = meetingAgenda.trim() 
      ? `## Meeting Agenda / Criteria\n${meetingAgenda}\n\n---` 
      : '';

    const reportContent = `
# Teams AI Meeting Report
**Date:** ${new Date().toLocaleString()}

---

## AI Generated Summary
${rawSummary}

---

${agendaSection}

## Full Meeting Transcript
${fullTranscriptText}
    `;

    const blob = new Blob([reportContent.trim()], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `meeting-report-${new Date().toISOString().split('T')[0]}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };
  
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
            <div className="text-center mt-8 flex items-center justify-center gap-4">
            <button
                onClick={onReturnToLobby}
                className="bg-[#6264a7] hover:bg-[#53548b] text-white font-bold py-2 px-6 rounded-lg transition-colors duration-300"
            >
                Back to Lobby
            </button>
            <button
                onClick={handleDownload}
                className="bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-6 rounded-lg transition-colors duration-300 flex items-center gap-2"
                disabled={isLoading}
            >
                <DownloadIcon />
                Download Report
            </button>
            </div>
        </div>
    </div>
  );
};

export default ReportView;