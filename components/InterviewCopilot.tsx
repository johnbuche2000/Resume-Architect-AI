import React, { useRef, useState, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { Mic, StopCircle, Play, MessageSquare, Zap, Settings, Briefcase, Building2, Link as LinkIcon, Upload, FileText, Loader2, Download, Monitor, Volume2, VolumeX } from 'lucide-react';
import { createBlob, decode, decodeAudioData } from '../utils/audioUtils';
import { UserProfile, MarkdownContent } from '../types';
import * as mammoth from 'mammoth';

interface InterviewCopilotProps {
  userProfile: UserProfile | null;
  resumeContent: MarkdownContent | null;
  onSessionComplete?: () => void;
}

type AudioSource = 'microphone' | 'tab_audio';

const InterviewCopilot: React.FC<InterviewCopilotProps> = ({ userProfile, resumeContent, onSessionComplete }) => {
  const [config, setConfig] = useState({
    jobRole: '',
    company: '',
    jobUrl: ''
  });
  const [isActive, setIsActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [hasSessionEnded, setHasSessionEnded] = useState(false);
  const [transcriptLog, setTranscriptLog] = useState<{sender: 'user'|'ai', text: string}[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState('');
  
  // Audio Config State
  const [audioSource, setAudioSource] = useState<AudioSource>('microphone');
  const [isInputMuted, setIsInputMuted] = useState(false);
  
  // File Upload State
  const [uploadedResumeText, setUploadedResumeText] = useState<string>('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const sessionRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Helper: Convert File to Base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const result = reader.result as string;
            resolve(result.split(',')[1]);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
  };

  // Helper: Extract Text using Gemini Flash for PDF/Images
  const extractTextWithAI = async (file: File): Promise<string> => {
    try {
        const apiKey = process.env.API_KEY;
        if (!apiKey) throw new Error("API Key missing");
        const ai = new GoogleGenAI({ apiKey });
        const base64 = await fileToBase64(file);
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: {
                parts: [
                    { inlineData: { mimeType: file.type, data: base64 } },
                    { text: "Extract all text from this resume document explicitly. Ignore layout, just give me the text content." }
                ]
            }
        });
        return response.text || "";
    } catch (e) {
        console.error("OCR Failed", e);
        return "";
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setFileName(file.name);
      setIsProcessingFile(true);
      
      try {
        if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
           const arrayBuffer = await file.arrayBuffer();
           const result = await mammoth.extractRawText({ arrayBuffer });
           setUploadedResumeText(result.value);
        } else if (file.type === 'text/plain') {
           const text = await file.text();
           setUploadedResumeText(text);
        } else if (file.type === 'application/pdf' || file.type.startsWith('image/')) {
           // Use AI to extract text from PDF/Images
           const text = await extractTextWithAI(file);
           setUploadedResumeText(text);
        } else {
           alert("Unsupported file type. Please upload DOCX, TXT, PDF, JPG, or PNG.");
           setFileName(null);
        }
      } catch (err) {
        console.error("File reading error", err);
        alert("Failed to process file.");
      } finally {
        setIsProcessingFile(false);
      }
    }
  };

  const handleStart = async () => {
    if (!config.jobRole || !config.company) {
        alert("Please provide the Role and Company first.");
        return;
    }

    setIsConnecting(true);
    setTranscriptLog([]);
    setHasSessionEnded(false);
    setCurrentQuestion('');
    setIsInputMuted(false);

    try {
      const apiKey = process.env.API_KEY;
      if (!apiKey) throw new Error("API Key missing");
      const ai = new GoogleGenAI({ apiKey });

      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      inputAudioContextRef.current = inputCtx;

      let stream: MediaStream;

      if (audioSource === 'microphone') {
          // Standard Microphone Capture
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } else {
          // System/Tab Audio Capture (Screen Share Audio)
          try {
            stream = await navigator.mediaDevices.getDisplayMedia({
                video: true, 
                audio: {
                    echoCancellation: false,
                    noiseSuppression: false,
                    autoGainControl: false,
                }
            });
          } catch (e: any) {
             console.error("getDisplayMedia error:", e);
             let msg = "Could not share system audio.";
             if (e.name === 'NotAllowedError' || e.message?.includes('permissions policy')) {
                 msg = "Permission denied. Your browser or environment may restrict screen sharing/audio capture. Please use Microphone mode instead.";
             } else {
                 msg = `System Audio Error: ${e.message}`;
             }
             alert(msg);
             setIsConnecting(false);
             inputCtx.close();
             return;
          }
      }
      
      // Check for audio tracks immediately
      if (stream.getAudioTracks().length === 0) {
        stream.getTracks().forEach(track => track.stop());
        inputCtx.close();
        setIsConnecting(false);
        alert("No audio track detected. If using System Audio, you MUST check the 'Share Audio' box in the browser dialog.");
        return;
      }
      
      streamRef.current = stream;

      const finalResumeText = uploadedResumeText || resumeContent || '';
      const resumeContext = finalResumeText ? `\n\nCANDIDATE RESUME:\n${finalResumeText}` : '';
      const profileContext = userProfile ? `\n\nCANDIDATE PROFILE:\nName: ${userProfile.name}\nCurrent Role: ${userProfile.currentRole}` : '';

      const systemInstruction = `You are an expert Interview Copilot and Career Coach assisting a candidate during a live interview for ${config.jobRole} at ${config.company}.
      ${config.jobUrl ? `Job Description URL: ${config.jobUrl}` : ''}
      ${profileContext}
      ${resumeContext}

      YOUR CORE OBJECTIVES:
      1. LISTEN to the interviewer's question via the audio stream.
      2. GENERATE A CONVERSATIONAL, NATURAL answer that the candidate can say immediately.
      3. **STRICTLY FOLLOW THE STAR METHOD** for all behavioral or experience-based questions:
         - **S (Situation)**: Briefly set the context (1 sentence).
         - **T (Task)**: State the challenge or objective (1 sentence).
         - **A (Action)**: Describe what YOU did specifically. Spend 70% of the answer here. Use active verbs.
         - **R (Result)**: Conclude with the outcome, impact, or metric.
      4. DO NOT just list resume bullets. Use first-person language (e.g., "I believe...", "In my experience...").
      5. USE YOUR GENERAL INTELLIGENCE to answer technical, situational, or general questions accurately, even if the answer is not in the resume.
      6. KEEP IT CONCISE (2-3 sentences max per section of STAR) so it can be read in real-time.
      `;

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO], // Must use AUDIO modality for Live API
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } },
          systemInstruction: systemInstruction,
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          tools: [{ googleSearch: {} }]
        },
        callbacks: {
          onopen: () => {
            console.log("Copilot Connected");
            setIsActive(true);
            setIsConnecting(false);
            
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            processor.onaudioprocess = (e) => {
              // Simple soft mute implementation
              if (streamRef.current && !streamRef.current.getAudioTracks()[0].enabled) return;

              const inputData = e.inputBuffer.getChannelData(0);
              const blob = createBlob(inputData);
              sessionPromise.then(session => {
                  session.sendRealtimeInput({ media: blob });
              }).catch(err => {
                  // Suppress network errors from closed sessions
                  console.debug("Send input failed:", err);
              });
            };
            source.connect(processor);
            processor.connect(inputCtx.destination);
          },
          onmessage: async (msg: LiveServerMessage) => {
            // 1. Capture Input Transcription (Interviewer/User)
            if (msg.serverContent?.inputTranscription?.text) {
                const text = msg.serverContent.inputTranscription.text;
                setCurrentQuestion(prev => prev + text);
            }
            if (msg.serverContent?.turnComplete && currentQuestion) {
                 setTranscriptLog(prev => [...prev, { sender: 'user', text: currentQuestion }]);
                 setCurrentQuestion('');
            }
            
            // 2. Capture AI Output Transcription (Suggested Answer)
            if (msg.serverContent?.outputTranscription?.text) {
               const text = msg.serverContent.outputTranscription.text;
               setTranscriptLog(prev => {
                   const last = prev[prev.length - 1];
                   if (last && last.sender === 'ai' && !msg.serverContent?.turnComplete) {
                       const newArr = [...prev];
                       newArr[newArr.length - 1].text += text;
                       return newArr;
                   }
                   return [...prev, { sender: 'ai', text: text }];
               });
            }
          },
          onclose: () => handleStop(),
          onerror: (e) => {
            console.error(e);
            alert("Connection disrupted. Please check your network or try again.");
            handleStop();
          }
        }
      });
      sessionRef.current = sessionPromise;

    } catch (err: any) {
      console.error(err);
      setIsConnecting(false);
      let msg = "Failed to connect.";
      if (err.message?.includes('429') || err.message?.includes('quota')) {
         msg = "System is busy (Quota Exceeded). Please try again later.";
      }
      alert(msg);
    }
  };

  const handleStop = () => {
    setIsActive(false);
    setIsConnecting(false);
    setHasSessionEnded(true);
    
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    
    if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
      inputAudioContextRef.current.close();
    }
    
    if (sessionRef.current) sessionRef.current.then((s: any) => s.close && s.close());

    if (transcriptLog.length > 0 && onSessionComplete) {
        onSessionComplete();
    }
  };

  const toggleMute = () => {
      if (streamRef.current) {
          const audioTrack = streamRef.current.getAudioTracks()[0];
          if (audioTrack) {
              audioTrack.enabled = !audioTrack.enabled;
              setIsInputMuted(!audioTrack.enabled);
          }
      }
  };

  const handleDownloadTranscript = () => {
      const text = transcriptLog.map(t => `${t.sender.toUpperCase()}: ${t.text}`).join('\n\n');
      const blob = new Blob([text], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `interview-copilot-transcript-${new Date().toISOString()}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
  };

  useEffect(() => {
    return () => handleStop();
  }, []);

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 animate-fade-in h-full flex flex-col">
       <div className="mb-6">
           <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
             <Zap className="w-6 h-6 text-yellow-500" />
             Live Interview Copilot
           </h2>
           <p className="text-gray-500">Enable this during your interview. We'll listen to the questions and suggest answers via text.</p>
       </div>

       {!isActive && !isConnecting && !hasSessionEnded && (
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-8 max-w-2xl mx-auto w-full">
            <h3 className="text-lg font-bold text-gray-800 mb-6 flex items-center gap-2">
                <Settings className="w-5 h-5" /> Copilot Configuration
            </h3>
            <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Target Role</label>
                        <div className="relative">
                            <Briefcase className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                            <input 
                                type="text" 
                                className="w-full p-2.5 pl-9 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
                                placeholder="e.g. Sales Director"
                                value={config.jobRole}
                                onChange={e => setConfig({...config, jobRole: e.target.value})}
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
                        <div className="relative">
                            <Building2 className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                            <input 
                                type="text" 
                                className="w-full p-2.5 pl-9 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
                                placeholder="e.g. Salesforce"
                                value={config.company}
                                onChange={e => setConfig({...config, company: e.target.value})}
                            />
                        </div>
                    </div>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Job Description URL (Optional)</label>
                    <div className="relative">
                        <LinkIcon className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                        <input 
                            type="text" 
                            className="w-full p-2.5 pl-9 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
                            placeholder="https://..."
                            value={config.jobUrl}
                            onChange={e => setConfig({...config, jobUrl: e.target.value})}
                        />
                    </div>
                </div>

                {/* Audio Source Selection */}
                <div className="pt-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Audio Input Source</label>
                    <div className="grid grid-cols-2 gap-4">
                        <button
                            onClick={() => setAudioSource('microphone')}
                            className={`p-4 rounded-lg border flex flex-col items-center gap-2 transition-all ${
                                audioSource === 'microphone' 
                                ? 'border-blue-500 bg-blue-50 text-blue-700' 
                                : 'border-gray-200 hover:border-gray-300 text-gray-600'
                            }`}
                        >
                            <Mic className="w-6 h-6" />
                            <span className="font-bold text-sm">Microphone</span>
                            <span className="text-xs text-center opacity-75">Best for speakers. Captures room audio.</span>
                        </button>
                        <button
                            onClick={() => setAudioSource('tab_audio')}
                            className={`p-4 rounded-lg border flex flex-col items-center gap-2 transition-all ${
                                audioSource === 'tab_audio' 
                                ? 'border-blue-500 bg-blue-50 text-blue-700' 
                                : 'border-gray-200 hover:border-gray-300 text-gray-600'
                            }`}
                        >
                            <Monitor className="w-6 h-6" />
                            <span className="font-bold text-sm">System / Tab Audio</span>
                            <span className="text-xs text-center opacity-75">Best for headphones. Captures browser audio.</span>
                        </button>
                    </div>
                </div>

                <div className="border-t border-gray-100 pt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Upload Resume (Optional)</label>
                    <div 
                        onClick={() => !isProcessingFile && fileInputRef.current?.click()}
                        className={`border-2 border-dashed border-gray-300 rounded-lg p-4 cursor-pointer hover:bg-gray-50 flex items-center justify-center gap-3 transition-colors ${isProcessingFile ? 'opacity-50' : ''}`}
                    >
                        {isProcessingFile ? (
                           <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
                        ) : (
                           <Upload className="w-5 h-5 text-gray-400" />
                        )}
                        <span className="text-gray-600 text-sm">
                            {isProcessingFile ? "Analyzing document..." : (fileName ? fileName : "Click to upload DOCX, PDF, JPG, PNG")}
                        </span>
                        <input 
                            type="file" 
                            ref={fileInputRef} 
                            className="hidden" 
                            accept=".docx,.txt,.pdf,image/*" 
                            onChange={handleFileChange}
                        />
                    </div>
                    {uploadedResumeText && !isProcessingFile && (
                        <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
                            <FileText className="w-3 h-3" /> Resume processed successfully
                        </p>
                    )}
                </div>

                <button 
                    onClick={handleStart}
                    disabled={isProcessingFile}
                    className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition-all flex items-center justify-center gap-2 mt-4 disabled:opacity-50"
                >
                    <Play className="w-5 h-5" />
                    Start Copilot
                </button>
            </div>
        </div>
       )}

       {(isActive || hasSessionEnded) && (
       <div className="flex-1 bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden flex flex-col h-[600px]">
          {/* Toolbar */}
          <div className="p-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
             <div className="flex items-center gap-4">
                {isActive ? (
                    <>
                        <button 
                            onClick={handleStop} 
                            className="bg-red-500 text-white px-4 py-2 rounded-lg font-bold hover:bg-red-600 transition-all flex items-center gap-2 text-sm"
                        >
                            <StopCircle className="w-4 h-4" /> Stop
                        </button>
                        
                        <div className="h-6 w-px bg-gray-300 mx-2"></div>

                        <button
                             onClick={toggleMute}
                             className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-2 text-sm border ${
                                 isInputMuted 
                                 ? 'bg-gray-100 text-gray-500 border-gray-300' 
                                 : 'bg-blue-50 text-blue-700 border-blue-200'
                             }`}
                        >
                            {isInputMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                            {isInputMuted ? 'Muted' : 'Listening'}
                        </button>

                        <span className="flex items-center gap-2 text-gray-500 font-medium text-xs ml-2">
                            Using: {audioSource === 'microphone' ? 'Microphone' : 'Tab Audio'}
                        </span>
                    </>
                ) : (
                    <button 
                        onClick={() => setHasSessionEnded(false)} 
                        className="text-gray-600 hover:text-gray-900 font-medium text-sm flex items-center gap-2"
                    >
                        Start New Session
                    </button>
                )}
             </div>

             <div className="flex items-center gap-2">
                <button 
                    onClick={handleDownloadTranscript}
                    className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
                >
                   <Download className="w-4 h-4" /> Save Transcript
                </button>
             </div>
          </div>

          {/* Copilot Feed */}
          <div className="flex-1 p-6 overflow-y-auto bg-slate-50 relative">
             <div className="space-y-6">
                {transcriptLog.map((item, i) => (
                    <div key={i} className={`flex gap-3 animate-fade-in-up ${item.sender === 'ai' ? '' : 'justify-end'}`}>
                        {item.sender === 'ai' && (
                            <div className="mt-1 w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center flex-shrink-0">
                                <Zap className="w-4 h-4 text-yellow-600" />
                            </div>
                        )}
                        
                        <div className={`p-4 rounded-xl shadow-sm border max-w-2xl
                            ${item.sender === 'ai' 
                                ? 'bg-white rounded-tl-none border-gray-100' 
                                : 'bg-blue-50 rounded-tr-none border-blue-100'
                            }`}
                        >
                            <p className="text-xs font-bold text-gray-400 mb-1 uppercase">
                                {item.sender === 'ai' ? 'Suggested Answer' : 'Heard'}
                            </p>
                            <p className="text-gray-800 font-medium leading-relaxed whitespace-pre-line">
                                {item.text}
                            </p>
                        </div>

                        {item.sender === 'user' && (
                            <div className="mt-1 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                                <Mic className="w-4 h-4 text-blue-600" />
                            </div>
                        )}
                    </div>
                ))}
                
                {/* Real-time Shim */}
                {currentQuestion && (
                    <div className="flex gap-3 opacity-60 justify-end">
                         <div className="bg-gray-100 p-2 rounded-lg">
                            <p className="text-xs font-bold text-gray-500 uppercase">Listening...</p>
                            <p className="text-gray-600 italic">"{currentQuestion}..."</p>
                         </div>
                    </div>
                )}
             </div>
             
             {transcriptLog.length === 0 && !currentQuestion && (
                 <div className="absolute inset-0 flex items-center justify-center text-gray-400">
                     <div className="text-center">
                        <MessageSquare className="w-12 h-12 mb-4 mx-auto opacity-20" />
                        <p>Waiting for conversation to start...</p>
                        {audioSource === 'tab_audio' && (
                            <p className="text-xs text-blue-500 mt-2 bg-blue-50 px-2 py-1 rounded">
                                Ensure you shared "Tab Audio"
                            </p>
                        )}
                     </div>
                 </div>
             )}
          </div>
       </div>
       )}
       
       {isConnecting && (
         <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex items-center justify-center flex-col">
            <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-gray-600 font-medium">Connecting Copilot...</p>
            {audioSource === 'tab_audio' && (
                <p className="text-xs text-gray-500 mt-2">Please select the browser tab to share...</p>
            )}
         </div>
      )}
    </div>
  );
};

export default InterviewCopilot;