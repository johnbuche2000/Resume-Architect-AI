import React, { useRef, useState, useEffect } from 'react';
import { Upload, FileText, X, Briefcase, Linkedin, ArrowRight, Loader2, Link, FileType, AlertCircle, LayoutTemplate } from 'lucide-react';
import { FileAttachment, ResumeInputData, ResumeTemplate } from '../types';
import * as mammoth from 'mammoth';

interface InputSectionProps {
  onGenerate: (data: ResumeInputData) => void;
  isGenerating: boolean;
  defaultExperience?: string;
}

type InputMode = 'text' | 'url';

const InputSection: React.FC<InputSectionProps> = ({ onGenerate, isGenerating, defaultExperience }) => {
  // Experience State
  const [expMode, setExpMode] = useState<InputMode>('text');
  const [linkedInText, setLinkedInText] = useState('');
  const [linkedInUrl, setLinkedInUrl] = useState('');
  
  // Job State
  const [jobMode, setJobMode] = useState<InputMode>('url');
  const [jobDescription, setJobDescription] = useState('');
  const [jobUrl, setJobUrl] = useState('');
  
  // Template State
  const [template, setTemplate] = useState<ResumeTemplate>('modern');

  // File State
  const [files, setFiles] = useState<FileAttachment[]>([]);
  const [extractedDocText, setExtractedDocText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  // Load default experience
  useEffect(() => {
    if (defaultExperience && !linkedInText) {
      setLinkedInText(defaultExperience);
    }
  }, [defaultExperience]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    if (e.target.files) {
      const newFiles = Array.from(e.target.files) as File[];
      
      for (const file of newFiles) {
        // Handle Images and PDFs (Native Gemini Support)
        if (file.type.startsWith('image/') || file.type === 'application/pdf') {
          const reader = new FileReader();
          reader.onloadend = () => {
            setFiles(prev => [...prev, {
              name: file.name,
              type: file.type,
              data: reader.result as string
            }]);
          };
          reader.readAsDataURL(file);
        } 
        // Handle Word Docs (Client-side extraction)
        else if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
          try {
             const arrayBuffer = await file.arrayBuffer();
             const result = await mammoth.extractRawText({ arrayBuffer });
             setExtractedDocText(prev => prev + `\n\n--- Content from ${file.name} ---\n${result.value}`);
             // Add a placeholder file just for UI display
             setFiles(prev => [...prev, {
               name: file.name,
               type: 'text/plain', // Mime type for UI logic
               data: '' // No base64 needed, text is extracted
             }]);
          } catch (err) {
             console.error("Error parsing word doc", err);
             setFileError(`Failed to read ${file.name}. Please ensure it is a valid .docx file.`);
          }
        } else {
          setFileError(`Unsupported file type: ${file.name}. Please upload PDF, Word (.docx), or Images.`);
        }
      }
    }
  };

  const removeFile = (index: number) => {
    const fileToRemove = files[index];
    setFiles(files.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate({ 
      linkedInText, 
      linkedInUrl: expMode === 'url' ? linkedInUrl : undefined,
      jobDescription, 
      jobUrl: jobMode === 'url' ? jobUrl : undefined,
      files: files.filter(f => f.type !== 'text/plain'), // Send only supported binary files to Gemini
      extractedDocText, // Send extracted text separately
      template
    });
  };

  const simulateLinkedInFetch = () => {
    setLinkedInText(`EXPERIENCE
Senior Software Engineer | TechCorp
2019 - Present
- Led a team of 5 developers.
- Reduced API latency by 40%.

SKILLS
JavaScript, TypeScript, React, Node.js, AWS.`);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-xl shadow-lg border border-gray-100">
      <form onSubmit={handleSubmit} className="space-y-8">
        
        {/* SECTION 0: TEMPLATE SELECTION */}
        <div>
           <label className="flex items-center text-sm font-semibold text-gray-700 mb-4">
              <LayoutTemplate className="w-4 h-4 mr-2 text-purple-600" />
              Choose Resume Format
            </label>
           <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { id: 'modern', label: 'Modern & Clean', desc: 'Concise, bullet points, impact-focused.' },
                { id: 'classic', label: 'Classic Standard', desc: 'Traditional structure, balanced tone.' },
                { id: 'executive', label: 'Executive Leadership', desc: 'Formal, strategy & leadership focused.' }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTemplate(t.id as ResumeTemplate)}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    template === t.id 
                    ? 'border-purple-500 bg-purple-50 ring-1 ring-purple-500' 
                    : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="font-bold text-gray-900 mb-1">{t.label}</div>
                  <div className="text-xs text-gray-500">{t.desc}</div>
                </button>
              ))}
           </div>
        </div>
        
        <div className="w-full h-px bg-gray-100"></div>

        {/* SECTION 1: CANDIDATE EXPERIENCE */}
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-2">
            <label className="flex items-center text-sm font-semibold text-gray-700">
              <Linkedin className="w-4 h-4 mr-2 text-blue-600" />
              Your Experience
            </label>
            <div className="flex bg-gray-100 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setExpMode('url')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${expMode === 'url' ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
              >
                LinkedIn URL
              </button>
              <button
                type="button"
                onClick={() => setExpMode('text')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${expMode === 'text' ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Paste Text
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Input Area */}
            <div className="space-y-4">
              {expMode === 'url' ? (
                <div className="h-64 flex flex-col justify-center space-y-2">
                  <p className="text-sm text-gray-500">Paste your public LinkedIn profile URL. We'll attempt to read it.</p>
                  <div className="relative">
                     <Link className="absolute left-3 top-3.5 w-5 h-5 text-gray-400" />
                     <input
                       type="url"
                       className="w-full p-3 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                       placeholder="https://www.linkedin.com/in/username"
                       value={linkedInUrl}
                       onChange={(e) => setLinkedInUrl(e.target.value)}
                     />
                  </div>
                  <p className="text-xs text-amber-600 bg-amber-50 p-2 rounded border border-amber-100 flex items-start gap-1">
                    <AlertCircle className="w-3 h-3 mt-0.5" />
                    Note: Some LinkedIn profiles are private. If this fails, please paste your details manually.
                  </p>
                </div>
              ) : (
                <div className="relative">
                   <textarea
                    className="w-full h-64 p-4 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none bg-gray-50 hover:bg-white"
                    placeholder="Paste your 'About', 'Experience', and 'Skills' sections here..."
                    value={linkedInText}
                    onChange={(e) => setLinkedInText(e.target.value)}
                  />
                  <button 
                    type="button" 
                    onClick={simulateLinkedInFetch}
                    className="absolute bottom-4 right-4 text-xs bg-white border border-gray-200 px-2 py-1 rounded hover:bg-gray-50 text-blue-600"
                  >
                    Auto-fill Sample
                  </button>
                </div>
              )}
            </div>

            {/* Document Upload */}
            <div className="space-y-2">
               {/* Label removed here as requested */}
               <div 
                className={`w-full h-64 border-2 border-dashed rounded-lg flex flex-col items-center justify-center p-6 transition-all cursor-pointer group relative
                  ${fileError ? 'border-red-300 bg-red-50' : 'border-gray-300 bg-gray-50 hover:bg-purple-50 hover:border-purple-300'}
                `}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept="image/png, image/jpeg, image/jpg, application/pdf, application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  multiple
                  onChange={handleFileChange}
                />
                
                <div className="bg-white p-3 rounded-full shadow-sm mb-3 group-hover:scale-110 transition-transform">
                  <Upload className={`w-6 h-6 ${fileError ? 'text-red-500' : 'text-purple-500'}`} />
                </div>
                <p className={`text-sm font-medium group-hover:text-purple-600 ${fileError ? 'text-red-600' : 'text-gray-500'}`}>
                  {fileError ? 'Upload Failed' : 'Upload Resume / Cover Letter'}
                </p>
                <p className="text-xs text-gray-400 mt-1">PDF, Word (.docx), Images</p>
                {fileError && <p className="text-xs text-red-500 mt-2 text-center px-4">{fileError}</p>}
              </div>

              {files.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {files.map((file, idx) => (
                    <div key={idx} className="flex items-center bg-purple-50 px-3 py-1 rounded-full border border-purple-100">
                      <FileType className="w-3 h-3 text-purple-500 mr-1" />
                      <span className="text-xs text-purple-700 truncate max-w-[150px]">{file.name}</span>
                      <button type="button" onClick={(e) => { e.stopPropagation(); removeFile(idx); }} className="ml-2 text-purple-400 hover:text-red-500">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* SECTION 2: TARGET ROLE */}
        <div className="space-y-4">
           <div className="flex items-center justify-between mb-2">
            <label className="flex items-center text-sm font-semibold text-gray-700">
              <Briefcase className="w-4 h-4 mr-2 text-green-600" />
              Target Role
            </label>
            <div className="flex bg-gray-100 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setJobMode('url')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${jobMode === 'url' ? 'bg-white shadow text-green-600' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Job Post URL
              </button>
              <button
                type="button"
                onClick={() => setJobMode('text')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${jobMode === 'text' ? 'bg-white shadow text-green-600' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Paste Text
              </button>
            </div>
          </div>

          {jobMode === 'url' ? (
            <div className="relative">
               <Link className="absolute left-3 top-3.5 w-5 h-5 text-gray-400" />
               <input
                 type="url"
                 className="w-full p-3 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                 placeholder="https://company.com/careers/job-id"
                 value={jobUrl}
                 onChange={(e) => setJobUrl(e.target.value)}
               />
            </div>
          ) : (
            <textarea
              className="w-full h-40 p-4 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none transition-all bg-gray-50 hover:bg-white"
              placeholder="Paste the Job Description (JD) here..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
            />
          )}
        </div>

        {/* Action */}
        <div className="pt-4 flex justify-end">
          <button
            type="submit"
            disabled={isGenerating || (!linkedInText && !linkedInUrl && files.length === 0) || (!jobDescription && !jobUrl)}
            className={`
              flex items-center px-8 py-4 rounded-xl font-bold text-white shadow-lg transform transition-all
              ${isGenerating || (!linkedInText && !linkedInUrl && files.length === 0) || (!jobDescription && !jobUrl)
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:scale-[1.02] hover:shadow-xl active:scale-95'}
            `}
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                Generate Optimized Resume
                <ArrowRight className="w-5 h-5 ml-2" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default InputSection;