import React, { useRef, useState, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Type } from '@google/genai';
import { Video, Mic, StopCircle, Play, User, Building2, Briefcase, Award, Loader2, AlertCircle, Volume2, VolumeX, FileText, Download, MessageSquare } from 'lucide-react';
import { createBlob, decode, decodeAudioData, blobToBase64 } from '../utils/audioUtils';

const AVATARS = [
  { id: 'professional', name: 'Professional Recruiter', color: 'bg-blue-600', img: 'https://ui-avatars.com/api/?name=Professional+Recruiter&background=2563eb&color=fff&size=200' },
  { id: 'friendly', name: 'Friendly HR', color: 'bg-green-600', img: 'https://ui-avatars.com/api/?name=Friendly+HR&background=16a34a&color=fff&size=200' },
  { id: 'tech', name: 'Hiring Manager', color: 'bg-purple-600', img: 'https://ui-avatars.com/api/?name=Hiring+Manager&background=9333ea&color=fff&size=200' },
];

interface MockInterviewProps {
    onInterviewComplete?: () => void;
}

const MockInterview: React.FC<MockInterviewProps> = ({ onInterviewComplete }) => {
  const [config, setConfig] = useState({
    jobRole: '',
    company: '',
    jobUrl: '',
    avatarId: 'professional'
  });
  const [isActive, setIsActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);

  // Scoring & Transcript State
  const [transcript, setTranscript] = useState<{role: 'user' | 'ai', text: string}[]>([]);
  const [showScore, setShowScore] = useState(false);
  const [isScoring, setIsScoring] = useState(false);
  const [scoreData, setScoreData] = useState<{score: number, feedback: string} | null>(null);

  // Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(document.createElement('canvas'));
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const sessionRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const frameIntervalRef = useRef<number | null>(null);
  
  // Scroll Refs
  const aiTranscriptRef = useRef<HTMLDivElement>(null);
  const userTranscriptRef = useRef<HTMLDivElement>(null);

  const selectedAvatar = AVATARS.find(a => a.id === config.avatarId) || AVATARS[0];

  useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = isMuted ? 0 : 1;
    }
  }, [isMuted]);

  useEffect(() => {
    if (aiTranscriptRef.current) {
      aiTranscriptRef.current.scrollTop = aiTranscriptRef.current.scrollHeight;
    }
    if (userTranscriptRef.current) {
      userTranscriptRef.current.scrollTop = userTranscriptRef.current.scrollHeight;
    }
  }, [transcript]);

  const cleanupAudio = () => {
    if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
      inputAudioContextRef.current.close();
    }
    if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
      outputAudioContextRef.current.close();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    if (frameIntervalRef.current) {
        clearInterval(frameIntervalRef.current);
        frameIntervalRef.current = null;
    }
  };

  const handleStart = async () => {
    if (!config.jobRole || !config.company) {
      setError("Please enter a Job Role and Company.");
      return;
    }
    setError(null);
    setIsConnecting(true);
    setTranscript([]);
    setShowScore(false);
    setScoreData(null);
    cleanupAudio();

    try {
      const apiKey = process.env.API_KEY;
      if (!apiKey) throw new Error("API Key missing");
      const ai = new GoogleGenAI({ apiKey });

      // Init Audio Contexts
      // Input must be 16kHz to match the PCM format expected by Gemini Live
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      const gainNode = outputCtx.createGain();
      gainNode.gain.value = isMuted ? 0 : 1;
      gainNode.connect(outputCtx.destination);
      gainNodeRef.current = gainNode;

      inputAudioContextRef.current = inputCtx;
      outputAudioContextRef.current = outputCtx;
      nextStartTimeRef.current = 0;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(e => console.error("Video play error:", e));
      }

      const systemInstruction = `
      You are ${selectedAvatar.name}, a professional hiring manager at ${config.company}.
      You are interviewing a candidate for the position of ${config.jobRole}.

      INTERVIEW PROTOCOL:
      1. **Introduction Phase**:
         - Greet the candidate warmly.
         - State your name and role.
         - Provide a brief, professional overview of ${config.company} and the specific ${config.jobRole} to set context.
         - Ask: "Are you ready to begin?" and wait for confirmation.

      2. **Questioning Phase (Exactly 3 Main Questions)**:
         - Ask Main Question 1 (Behavioral/Technical). Wait for answer. -> Ask one relevant follow-up question based on their answer.
         - Ask Main Question 2. Wait for answer. -> Ask one relevant follow-up question based on their answer.
         - Ask Main Question 3. Wait for answer. -> Ask one relevant follow-up question based on their answer.

      3. **Closing Phase**:
         - After the 3rd question sequence, transition to the end.
         - Ask: "Do you have any questions for me about the company, the job, or the role?"

      GUIDELINES:
      - Listen carefully to the candidate's audio.
      - Keep your responses concise (1-3 sentences) to maintain a conversational flow, unless explaining the company overview which can be slightly longer.
      - Be professional yet encouraging.
      `;

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
          systemInstruction: systemInstruction,
          inputAudioTranscription: {}, 
          outputAudioTranscription: {},
          tools: [{ googleSearch: {} }]
        },
        callbacks: {
          onopen: () => {
            console.log("Gemini Live Connected");
            setIsActive(true);
            setIsConnecting(false);
            
            // Audio Input Setup
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const blob = createBlob(inputData);
              sessionPromise.then(session => {
                  session.sendRealtimeInput({ media: blob });
              }).catch(err => {
                   // Suppress network errors from closed sessions
                   console.debug("Audio send failed", err);
              });
            };
            source.connect(processor);
            processor.connect(inputCtx.destination);

            // Video Frames Setup (for vision capabilities)
            frameIntervalRef.current = window.setInterval(() => {
              if (videoRef.current && canvasRef.current) {
                const canvas = canvasRef.current;
                const video = videoRef.current;
                if (video.videoWidth > 0 && video.videoHeight > 0) {
                    canvas.width = video.videoWidth * 0.5;
                    canvas.height = video.videoHeight * 0.5;
                    const ctx = canvas.getContext('2d');
                    if (ctx) {
                       ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                       canvas.toBlob(async (blob) => {
                          if (blob) {
                             const base64Data = await blobToBase64(blob as any);
                             sessionPromise.then(session => {
                                 session.sendRealtimeInput({
                                    media: { mimeType: 'image/jpeg', data: base64Data }
                                 });
                             }).catch(err => {
                                 // Suppress network errors from closed sessions
                                 console.debug("Video send failed", err);
                             });
                          }
                       }, 'image/jpeg', 0.6);
                    }
                }
              }
            }, 1000); 
          },
          onmessage: async (msg: LiveServerMessage) => {
             // Handle Text
            const updateTranscript = (role: 'user' | 'ai', text: string) => {
                setTranscript(prev => {
                    const last = prev[prev.length - 1];
                    if (last && last.role === role) {
                        // Append to last message if same role
                        return [...prev.slice(0, -1), { ...last, text: last.text + text }];
                    }
                    return [...prev, { role, text }];
                });
            };

            if (msg.serverContent?.inputTranscription?.text) {
               updateTranscript('user', msg.serverContent.inputTranscription.text);
            }
            if (msg.serverContent?.outputTranscription?.text) {
               updateTranscript('ai', msg.serverContent.outputTranscription.text);
            }

            // Handle Audio Output
            const base64Audio = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio) {
              const ctx = outputAudioContextRef.current;
              if (ctx) {
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                const buffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
                const source = ctx.createBufferSource();
                source.buffer = buffer;
                if (gainNodeRef.current) {
                    source.connect(gainNodeRef.current);
                } else {
                    source.connect(ctx.destination);
                }
                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += buffer.duration;
              }
            }
          },
          onclose: () => {
            console.log("Session closed");
            setIsActive(false);
          },
          onerror: (e) => {
            console.error("Session error:", e);
            setError("Connection disrupted. Please check your internet.");
            handleStop(false); // Stop but don't try to generate a score since connection failed
          }
        }
      });
      sessionRef.current = sessionPromise;

    } catch (err: any) {
      console.error(err);
      let msg = "Failed to start interview.";
      if (err.message?.includes('429') || err.message?.includes('quota')) {
          msg = "High traffic volume. Please try again in a moment.";
      } else if (err.message?.includes('permission')) {
          msg = "Please allow camera/microphone access.";
      }
      setError(msg);
      setIsConnecting(false);
      cleanupAudio();
    }
  };

  const handleStop = (generateScore = true) => {
    setIsActive(false);
    setIsConnecting(false);
    cleanupAudio();
    
    if (sessionRef.current) {
       sessionRef.current.then((s: any) => s.close && s.close());
    }

    if (generateScore && transcript.length > 0) {
       generateScoreReport();
       // Increment counter if interview was substantive
       if (onInterviewComplete) onInterviewComplete();
    }
  };

  const generateScoreReport = async () => {
    if (transcript.length < 2) return;
    setIsScoring(true);
    setShowScore(true);

    try {
        const apiKey = process.env.API_KEY;
        if (!apiKey) throw new Error("API Key missing");
        const ai = new GoogleGenAI({ apiKey });
        const conversationLog = transcript.map(t => `${t.role.toUpperCase()}: ${t.text}`).join('\n');
        
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: `You are an expert Interview Coach. Analyze this interview transcript for a ${config.jobRole} role at ${config.company}.
            
            TRANSCRIPT:
            ${conversationLog}
            
            Task:
            1. Evaluate the candidate's answers based on clarity, relevance, and STAR method usage.
            2. Provide a score out of 100.
            3. Provide constructive feedback.
            
            Return JSON.`,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        score: { type: Type.NUMBER },
                        feedback: { type: Type.STRING }
                    }
                }
            }
        });
        
        const result = JSON.parse(response.text || '{}');
        setScoreData(result);
    } catch (e) {
        console.error("Scoring error", e);
        setScoreData({ score: 0, feedback: "Could not generate score. Please try again or check the transcript length." });
    } finally {
        setIsScoring(false);
    }
  };

  const handleDownloadTranscript = () => {
    const text = transcript.map(t => `${t.role.toUpperCase()}: ${t.text}`).join('\n\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `interview-transcript-${new Date().toISOString()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Filtered transcripts for split view
  const aiTranscript = transcript.filter(t => t.role === 'ai');
  const userTranscript = transcript.filter(t => t.role === 'user');

  return (
    <div className="max-w-[1400px] mx-auto p-4 md:p-6 animate-fade-in h-full flex flex-col">
      <div className="mb-4 flex justify-between items-center">
        <div>
           <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
             <Video className="w-6 h-6 text-blue-600" />
             Mock Interview
           </h2>
           <p className="text-gray-500 text-sm">Practice with a real-time AI hiring manager.</p>
        </div>
      </div>

      {showScore && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
              <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-8 relative">
                   <button onClick={() => setShowScore(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">✖</button>
                   <div className="text-center mb-6">
                       <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                           <Award className="w-8 h-8 text-yellow-600" />
                       </div>
                       <h2 className="text-2xl font-bold text-gray-900">Interview Analysis</h2>
                   </div>
                   {isScoring ? (
                       <div className="flex flex-col items-center justify-center py-8">
                           <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-4" />
                           <p className="text-gray-500">Analyzing your performance...</p>
                       </div>
                   ) : (
                       <div className="space-y-6">
                           <div className="flex justify-center">
                               <div className="text-center">
                                   <div className="text-5xl font-extrabold text-blue-600 mb-2">{scoreData?.score}</div>
                                   <div className="text-sm font-medium text-gray-400 uppercase tracking-wider">Overall Score</div>
                               </div>
                           </div>
                           <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 text-gray-700 leading-relaxed text-sm max-h-60 overflow-y-auto">{scoreData?.feedback}</div>
                           <div className="flex gap-2">
                               <button onClick={() => setShowScore(false)} className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-lg font-bold hover:bg-gray-200 transition-all">Close</button>
                               <button onClick={handleDownloadTranscript} className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition-all flex items-center justify-center gap-2"><Download className="w-4 h-4" /> Save Transcript</button>
                           </div>
                       </div>
                   )}
              </div>
          </div>
      )}

      {!isActive && !isConnecting ? (
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-8 max-w-2xl mx-auto w-full mt-8">
           <h3 className="text-lg font-bold text-gray-800 mb-6">Interview Configuration</h3>
           <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Target Role</label>
                    <div className="relative">
                       <Briefcase className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                       <input type="text" className="w-full p-2.5 pl-9 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. Product Manager" value={config.jobRole} onChange={e => setConfig({...config, jobRole: e.target.value})} />
                    </div>
                 </div>
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
                    <div className="relative">
                       <Building2 className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                       <input type="text" className="w-full p-2.5 pl-9 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. Google" value={config.company} onChange={e => setConfig({...config, company: e.target.value})} />
                    </div>
                 </div>
              </div>
              <div>
                 <label className="block text-sm font-medium text-gray-700 mb-1">Job Post URL (Optional)</label>
                 <input type="text" className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="https://..." value={config.jobUrl} onChange={e => setConfig({...config, jobUrl: e.target.value})} />
              </div>
              <div>
                 <label className="block text-sm font-medium text-gray-700 mb-2">Select Interviewer</label>
                 <div className="grid grid-cols-3 gap-4">
                    {AVATARS.map(avatar => (
                      <button key={avatar.id} onClick={() => setConfig({...config, avatarId: avatar.id})} className={`p-2 rounded-lg border transition-all flex flex-col items-center gap-2 ${config.avatarId === avatar.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}>
                         <img src={avatar.img} alt={avatar.name} className="w-12 h-12 rounded-full object-cover" />
                         <span className="text-xs font-medium text-center">{avatar.name}</span>
                      </button>
                    ))}
                 </div>
              </div>
              {error && <div className="text-red-500 text-sm bg-red-50 p-2 rounded flex items-center gap-2"><AlertCircle className="w-4 h-4"/> {error}</div>}
              <button onClick={handleStart} className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition-all flex items-center justify-center gap-2 mt-4">
                <Play className="w-5 h-5" /> Start Video Interview
              </button>
           </div>
        </div>
      ) : (
        <div className="flex flex-col h-[800px] gap-4">
            {/* Header Controls */}
            <div className="flex justify-between items-center bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                <div className="flex items-center gap-3">
                   {/* Error Overlay for Active Session */}
                   {error && (
                        <div className="absolute top-20 left-1/2 transform -translate-x-1/2 bg-red-100 border border-red-200 text-red-700 px-4 py-2 rounded-lg shadow-lg z-50 flex items-center gap-2 animate-bounce">
                            <AlertCircle className="w-4 h-4" />
                            <span className="text-sm font-bold">{error}</span>
                        </div>
                   )}
                   <div className="relative">
                       <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                       <div className="absolute top-0 left-0 w-3 h-3 bg-red-500 rounded-full animate-ping opacity-75"></div>
                   </div>
                   <span className="font-bold text-gray-800">Live Interview Session</span>
                   <span className="hidden md:inline text-gray-400 text-sm">| {config.jobRole} @ {config.company}</span>
                </div>
                <div className="flex items-center gap-3">
                   <button 
                        onClick={() => setIsMuted(!isMuted)}
                        className={`p-2 rounded-lg transition-all border ${isMuted ? 'bg-red-50 border-red-200 text-red-500' : 'bg-gray-50 border-gray-200 text-gray-600'}`}
                        title={isMuted ? "Unmute AI" : "Mute AI"}
                     >
                        {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                   </button>
                   <button onClick={() => handleStop(true)} className="bg-red-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-red-700 transition-all flex items-center gap-2 shadow-sm">
                       <StopCircle className="w-4 h-4" /> End Interview
                   </button>
                </div>
             </div>

             {/* Split View Container */}
             <div className="flex-1 grid grid-rows-2 gap-4 min-h-0">
                
                {/* Row 1: Interviewer */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 min-h-0">
                    <div className="relative bg-gray-900 rounded-2xl overflow-hidden shadow-lg border border-gray-800 group">
                        <img src={selectedAvatar.img} className="w-full h-full object-cover opacity-90 transition-opacity group-hover:opacity-100" alt="Interviewer" />
                        <div className="absolute inset-0 bg-gradient-to-t from-gray-900/90 to-transparent"></div>
                        <div className="absolute bottom-4 left-4 text-white">
                           <p className="font-bold text-lg">{selectedAvatar.name}</p>
                           <p className="text-xs text-blue-300 font-medium">Hiring Manager</p>
                        </div>
                    </div>
                    <div className="md:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col overflow-hidden">
                        <div className="p-3 bg-gray-50 border-b border-gray-100 font-semibold text-gray-600 flex items-center gap-2 text-sm">
                           <MessageSquare className="w-4 h-4 text-purple-500" /> Interviewer Transcript (AI)
                        </div>
                        <div className="flex-1 overflow-y-auto p-6 space-y-4" ref={aiTranscriptRef}>
                            {aiTranscript.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-gray-300">
                                     <Loader2 className="w-6 h-6 animate-spin mb-2 opacity-50" />
                                     <p className="text-sm italic">Interviewer is preparing...</p>
                                </div>
                            ) : (
                                aiTranscript.map((t, i) => (
                                   <div key={i} className="animate-fade-in-up">
                                      <div className="bg-gray-100 p-4 rounded-2xl rounded-tl-none text-gray-800 text-base leading-relaxed border border-gray-200 shadow-sm">
                                         {t.text}
                                      </div>
                                   </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                {/* Row 2: Applicant */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 min-h-0">
                    <div className="relative bg-black rounded-2xl overflow-hidden shadow-lg border border-gray-800 group">
                        <video ref={videoRef} className="w-full h-full object-cover mirror-mode opacity-90 group-hover:opacity-100 transition-opacity" autoPlay muted playsInline />
                         <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
                         <div className="absolute bottom-4 left-4 text-white">
                           <p className="font-bold text-lg">You</p>
                           <p className="text-xs text-green-400 font-medium flex items-center gap-1">
                               <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div> Candidate
                           </p>
                        </div>
                    </div>
                    <div className="md:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col overflow-hidden">
                        <div className="p-3 bg-blue-50 border-b border-blue-100 font-semibold text-blue-800 flex items-center gap-2 text-sm">
                           <Mic className="w-4 h-4 text-blue-600" /> Your Transcript
                        </div>
                        <div className="flex-1 overflow-y-auto p-6 space-y-4" ref={userTranscriptRef}>
                             {userTranscript.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-gray-300">
                                    <p className="text-sm italic">Listening to your answers...</p>
                                </div>
                            ) : (
                                userTranscript.map((t, i) => (
                                   <div key={i} className="animate-fade-in-up flex justify-end">
                                      <div className="bg-blue-600 text-white p-4 rounded-2xl rounded-tr-none text-base leading-relaxed shadow-md max-w-[90%]">
                                         {t.text}
                                      </div>
                                   </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

             </div>
        </div>
      )}
      {isConnecting && (
         <div className="fixed inset-0 bg-white/90 backdrop-blur-md z-50 flex items-center justify-center flex-col animate-fade-in">
            <div className="relative">
                <div className="w-20 h-20 border-4 border-blue-200 rounded-full animate-spin"></div>
                <div className="absolute top-0 left-0 w-20 h-20 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
            <p className="text-gray-800 font-bold text-lg mt-6">Setting up Interview Room...</p>
            <p className="text-gray-500 text-sm mt-2">Connecting to {selectedAvatar.name}</p>
         </div>
      )}
    </div>
  );
};

export default MockInterview;