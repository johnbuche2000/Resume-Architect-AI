import React, { useState, useEffect } from 'react';
import { UserProfile, NavTab } from '../types';
import { PlusCircle, FileText, TrendingUp, MapPin, UserPlus, Edit2, Check, X, Video, Zap, ExternalLink, Briefcase, Lightbulb, GraduationCap, Loader2, AlertCircle } from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";

interface DashboardProps {
  userProfile: UserProfile;
  onNavigate: (tab: NavTab) => void;
  onSignup: () => void;
  onProfileUpdate: (updatedFields: Partial<UserProfile>) => void;
}

interface InsightsState {
    skills: string[];
    tips: string[];
    jobLinks: Array<{title: string, url: string, source: string}>;
    loading: boolean;
    fetched: boolean;
    error?: string;
}

const Dashboard: React.FC<DashboardProps> = ({ userProfile, onNavigate, onSignup, onProfileUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    targetRoles: userProfile.targetRoles || '',
    salaryRange: userProfile.salaryRange || '',
    location: userProfile.location || '',
    resumeStatus: userProfile.resumeStatus || 'Ready to Build'
  });

  const [insights, setInsights] = useState<InsightsState>({
      skills: [],
      tips: [],
      jobLinks: [],
      loading: false,
      fetched: false
  });

  // Effect to fetch insights when profile target roles/location changes or on mount
  useEffect(() => {
    if (userProfile.targetRoles && !insights.fetched) {
        fetchInsights();
    }
  }, [userProfile.targetRoles, userProfile.location]);

  const fetchInsights = async () => {
    setInsights(prev => ({...prev, loading: true, error: undefined}));
    try {
        const apiKey = process.env.API_KEY;
        if (!apiKey) throw new Error("API Key missing");
        const ai = new GoogleGenAI({ apiKey });

        const prompt = `
        I am a career coach. My client is targeting the role: "${userProfile.targetRoles}" in "${userProfile.location || 'Remote'}".
        
        Please provide:
        1. 5 Technical/Soft Skills required for this role.
        2. 3 Specific "Pro Tips" for getting hired in this role.
        3. Search specifically for 4 active job postings on LinkedIn (linkedin.com/jobs) for this role in this location. If LinkedIn results are not available, fall back to major job boards.
        
        Format the response in JSON with this schema:
        {
            "skills": ["skill1", "skill2"],
            "tips": ["tip1", "tip2"],
            "jobs": [{"title": "Job Title", "url": "URL", "source": "Source Name"}]
        }
        `;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                tools: [{ googleSearch: {} }],
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        skills: { type: Type.ARRAY, items: { type: Type.STRING } },
                        tips: { type: Type.ARRAY, items: { type: Type.STRING } },
                        jobs: { 
                            type: Type.ARRAY, 
                            items: { 
                                type: Type.OBJECT, 
                                properties: {
                                    title: { type: Type.STRING },
                                    url: { type: Type.STRING },
                                    source: { type: Type.STRING }
                                } 
                            } 
                        }
                    }
                }
            }
        });

        const data = JSON.parse(response.text || '{}');
        
        // Enhance job links with grounding metadata if JSON is empty but search happened
        let jobs = data.jobs || [];
        if (jobs.length === 0 && response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
             response.candidates[0].groundingMetadata.groundingChunks.forEach((chunk: any) => {
                 if (chunk.web?.uri) {
                     jobs.push({
                         title: chunk.web.title || "Job Listing",
                         url: chunk.web.uri,
                         source: "Web Search"
                     });
                 }
             });
        }

        setInsights({
            skills: data.skills || [],
            tips: data.tips || [],
            jobLinks: jobs.slice(0, 4),
            loading: false,
            fetched: true,
            error: undefined
        });

    } catch (e: any) {
        console.error("Failed to fetch insights", e);
        let errorMessage = "Failed to load insights. Please try again later.";
        
        // Handle 429 Quota Exceeded specifically
        if (e.message?.includes('429') || e.status === 429 || e.message?.includes('quota')) {
            errorMessage = "AI Usage Limit Reached. Please wait a moment before trying again.";
        }
        
        setInsights(prev => ({...prev, loading: false, error: errorMessage}));
    }
  };

  const handleSave = () => {
    onProfileUpdate(editForm);
    setIsEditing(false);
    // Trigger re-fetch if role changed
    if (editForm.targetRoles !== userProfile.targetRoles) {
        setInsights(prev => ({...prev, fetched: false}));
    }
  };

  const handleCancel = () => {
    setEditForm({
      targetRoles: userProfile.targetRoles || '',
      salaryRange: userProfile.salaryRange || '',
      location: userProfile.location || '',
      resumeStatus: userProfile.resumeStatus || 'Ready to Build'
    });
    setIsEditing(false);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in pb-12">
      {/* Header */}
      <div className="bg-gradient-to-r from-gray-900 to-gray-800 rounded-2xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex justify-between items-start">
             <div>
                <h1 className="text-3xl font-bold mb-2">
                    Welcome back, {userProfile.name.split(' ')[0]} {userProfile.isGuest ? '(Guest)' : '👋'}
                </h1>
                
                {isEditing ? (
                  <div className="mt-2 flex items-center gap-2 bg-white/10 p-2 rounded-lg">
                    <span className="text-sm font-medium whitespace-nowrap">Targeting:</span>
                    <input 
                      type="text" 
                      value={editForm.targetRoles}
                      onChange={(e) => setEditForm({...editForm, targetRoles: e.target.value})}
                      className="bg-transparent border-b border-white/30 focus:border-white outline-none text-white w-full font-semibold placeholder-white/50"
                      placeholder="e.g. Product Manager"
                    />
                  </div>
                ) : (
                  <p className="text-gray-300 max-w-xl">
                    You are currently targeting <span className="font-semibold text-white">{userProfile.targetRoles || 'roles'}</span> positions 
                    {userProfile.location ? ` in ${userProfile.location}` : ''}. Let's get you hired.
                  </p>
                )}
             </div>

             <div className="flex gap-2">
                {isEditing ? (
                  <>
                    <button onClick={handleSave} className="bg-green-500 p-2 rounded-lg hover:bg-green-600 transition-all text-white" title="Save Changes">
                       <Check className="w-5 h-5" />
                    </button>
                    <button onClick={handleCancel} className="bg-white/10 p-2 rounded-lg hover:bg-white/20 transition-all text-white" title="Cancel">
                       <X className="w-5 h-5" />
                    </button>
                  </>
                ) : (
                  <button onClick={() => setIsEditing(true)} className="bg-white/10 p-2 rounded-lg hover:bg-white/20 transition-all text-white" title="Edit Profile">
                     <Edit2 className="w-5 h-5" />
                  </button>
                )}
             </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
             {/* Resume Builder */}
             <button onClick={() => onNavigate(NavTab.BUILDER)} className="text-left bg-white/10 hover:bg-white/20 border border-white/10 p-4 rounded-xl transition-all group">
                <div className="flex items-center gap-3 mb-2">
                   <div className="bg-blue-500/20 p-2 rounded-lg">
                      <FileText className="w-5 h-5 text-blue-300" />
                   </div>
                   <span className="font-bold text-white text-lg">Resume Builder</span>
                </div>
                <p className="text-sm text-gray-300 group-hover:text-white transition-colors">Create ATS-ready resumes tailored to job descriptions.</p>
             </button>

             {/* Mock Interview */}
             <button onClick={() => onNavigate(NavTab.MOCK_INTERVIEW)} className="text-left bg-white/10 hover:bg-white/20 border border-white/10 p-4 rounded-xl transition-all group">
                <div className="flex items-center gap-3 mb-2">
                   <div className="bg-purple-500/20 p-2 rounded-lg">
                      <Video className="w-5 h-5 text-purple-300" />
                   </div>
                   <span className="font-bold text-white text-lg">Mock Interview</span>
                </div>
                <p className="text-sm text-gray-300 group-hover:text-white transition-colors">Practice voice interviews with AI hiring managers.</p>
             </button>

             {/* Interview Copilot */}
             <button onClick={() => onNavigate(NavTab.INTERVIEW_COPILOT)} className="text-left bg-white/10 hover:bg-white/20 border border-white/10 p-4 rounded-xl transition-all group">
                <div className="flex items-center gap-3 mb-2">
                   <div className="bg-yellow-500/20 p-2 rounded-lg">
                      <Zap className="w-5 h-5 text-yellow-300" />
                   </div>
                   <span className="font-bold text-white text-lg">Interview Copilot</span>
                </div>
                <p className="text-sm text-gray-300 group-hover:text-white transition-colors">Get real-time answers and tips during live calls.</p>
             </button>
          </div>

          {userProfile.isGuest && (
             <div className="mt-6 flex justify-end">
                <button 
                  onClick={onSignup}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-blue-700 transition-colors shadow-lg shadow-blue-900/50 text-sm"
                >
                  <UserPlus className="w-4 h-4" />
                  Sign Up to Save Progress
                </button>
             </div>
          )}
        </div>
        
        {/* Decorative blobs */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500 rounded-full mix-blend-overlay filter blur-3xl opacity-20 translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500 rounded-full mix-blend-overlay filter blur-3xl opacity-20 -translate-x-1/2 translate-y-1/2"></div>
      </div>

      {/* Stats / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
             <FileText className="w-5 h-5 text-blue-600" />
          </div>
          <h3 className="text-gray-500 text-sm font-medium">Resume Status</h3>
          {isEditing ? (
             <select 
                value={editForm.resumeStatus} 
                onChange={e => setEditForm({...editForm, resumeStatus: e.target.value})}
                className="mt-1 w-full border border-gray-300 rounded p-1 text-sm outline-none focus:border-blue-500 font-bold text-gray-900"
             >
                <option value="Not Started">Not Started</option>
                <option value="Ready to Build">Ready to Build</option>
                <option value="Drafting">Drafting</option>
                <option value="Polishing">Polishing</option>
                <option value="Completed">Completed</option>
             </select>
          ) : (
            <p className="text-xl font-bold text-gray-900 mt-1">{userProfile.resumeStatus || 'Ready to Build'}</p>
          )}
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mb-4">
             <TrendingUp className="w-5 h-5 text-green-600" />
          </div>
          <h3 className="text-gray-500 text-sm font-medium">Target Salary</h3>
          {isEditing ? (
            <input 
               type="text" 
               value={editForm.salaryRange}
               onChange={e => setEditForm({...editForm, salaryRange: e.target.value})}
               className="mt-1 w-full border border-gray-300 rounded p-1 text-sm outline-none focus:border-green-500 font-bold text-gray-900"
            />
          ) : (
            <p className="text-xl font-bold text-gray-900 mt-1 truncate">{userProfile.salaryRange || 'Not set'}</p>
          )}
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
             <Video className="w-5 h-5 text-orange-600" />
          </div>
          <div className="flex justify-between items-end">
             <div>
                <h3 className="text-gray-500 text-sm font-medium">Mock Interviews</h3>
                <p className="text-2xl font-bold text-gray-900 mt-1">{userProfile.mockInterviewCount || 0}</p>
             </div>
             <div className="text-right">
                <h3 className="text-gray-500 text-sm font-medium">Live Sessions</h3>
                <p className="text-2xl font-bold text-gray-900 mt-1">{userProfile.liveInterviewCount || 0}</p>
             </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
             <MapPin className="w-5 h-5 text-purple-600" />
          </div>
          <h3 className="text-gray-500 text-sm font-medium">Location</h3>
          {isEditing ? (
            <input 
               type="text" 
               value={editForm.location}
               onChange={e => setEditForm({...editForm, location: e.target.value})}
               className="mt-1 w-full border border-gray-300 rounded p-1 text-sm outline-none focus:border-purple-500 font-bold text-gray-900"
            />
          ) : (
             <p className="text-xl font-bold text-gray-900 mt-1 truncate">{userProfile.location || 'Remote'}</p>
          )}
        </div>
      </div>

      {/* AI Insights Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Column 1: Skills & Tips */}
          <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 relative overflow-hidden">
                  <div className="flex justify-between items-center mb-6">
                      <h3 className="font-bold text-gray-900 flex items-center gap-2">
                        <Zap className="w-5 h-5 text-yellow-500" /> 
                        AI Career Insights for <span className="text-blue-600">{userProfile.targetRoles}</span>
                      </h3>
                      {!insights.loading && !insights.fetched && !insights.error && (
                          <button onClick={fetchInsights} className="text-xs bg-gray-100 px-3 py-1 rounded-full hover:bg-gray-200 font-medium">
                              Load Suggestions
                          </button>
                      )}
                  </div>

                  {insights.error ? (
                     <div className="flex flex-col items-center justify-center py-8 text-center bg-red-50 rounded-lg border border-red-100 border-dashed">
                        <AlertCircle className="w-8 h-8 text-red-500 mb-2" />
                        <p className="text-sm font-medium text-gray-800">{insights.error}</p>
                        <button 
                            onClick={fetchInsights}
                            className="mt-3 px-4 py-2 bg-white border border-red-200 text-red-600 rounded-lg text-sm hover:bg-red-50 font-medium shadow-sm"
                        >
                            Retry Loading
                        </button>
                     </div>
                  ) : insights.loading ? (
                      <div className="flex flex-col items-center justify-center py-12">
                          <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-2" />
                          <p className="text-sm text-gray-500">Analyzing market trends & gathering jobs...</p>
                      </div>
                  ) : insights.fetched ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div>
                              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-1">
                                  <GraduationCap className="w-4 h-4" /> Required Skills
                              </h4>
                              <div className="flex flex-wrap gap-2">
                                  {insights.skills.map((skill, i) => (
                                      <span key={i} className="px-3 py-1 bg-blue-50 text-blue-700 text-sm rounded-lg border border-blue-100 font-medium">
                                          {skill}
                                      </span>
                                  ))}
                              </div>
                          </div>
                          <div>
                              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-1">
                                  <Lightbulb className="w-4 h-4" /> Pro Tips
                              </h4>
                              <ul className="space-y-3">
                                  {insights.tips.map((tip, i) => (
                                      <li key={i} className="flex gap-2 text-sm text-gray-700 leading-relaxed">
                                          <div className="min-w-[6px] h-[6px] rounded-full bg-yellow-500 mt-2"></div>
                                          {tip}
                                      </li>
                                  ))}
                              </ul>
                          </div>
                      </div>
                  ) : (
                      <div className="text-center py-8 text-gray-400">
                          <p>Define your target role to see AI-powered skills and tips.</p>
                      </div>
                  )}
              </div>
              
              {/* Job Listings */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                  <h3 className="font-bold text-gray-900 flex items-center gap-2 mb-6">
                      <Briefcase className="w-5 h-5 text-purple-500" /> 
                      Active Job Listings
                  </h3>
                  
                  {insights.loading ? (
                      <div className="space-y-3">
                          {[1,2,3].map(i => <div key={i} className="h-16 bg-gray-50 rounded-lg animate-pulse"></div>)}
                      </div>
                  ) : insights.jobLinks.length > 0 ? (
                      <div className="grid grid-cols-1 gap-3">
                          {insights.jobLinks.map((job, i) => (
                              <a 
                                  key={i} 
                                  href={job.url} 
                                  target="_blank" 
                                  rel="noreferrer"
                                  className="flex justify-between items-center p-4 rounded-xl border border-gray-100 hover:border-purple-200 hover:bg-purple-50 transition-all group"
                              >
                                  <div className="flex-1">
                                      <h4 className="font-bold text-gray-800 group-hover:text-purple-700">{job.title}</h4>
                                      <p className="text-xs text-gray-500 mt-1 flex items-center gap-2">
                                          {job.source} • {userProfile.location || 'Remote'}
                                      </p>
                                  </div>
                                  <ExternalLink className="w-4 h-4 text-gray-300 group-hover:text-purple-500" />
                              </a>
                          ))}
                      </div>
                  ) : (
                      <p className="text-sm text-gray-500 italic">No specific listings found. Try updating your location.</p>
                  )}
              </div>
          </div>

          {/* Column 2: Saved Resumes */}
          <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                 <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                    <h3 className="font-bold text-gray-900 flex items-center gap-2">
                        <FileText className="w-5 h-5 text-blue-500" /> Saved Resumes
                    </h3>
                    <span className="text-xs font-semibold bg-gray-100 px-2 py-1 rounded-full text-gray-600">
                        {userProfile.savedResumes?.length || 0}
                    </span>
                 </div>
                 <div className="max-h-[300px] overflow-y-auto">
                    {!userProfile.savedResumes || userProfile.savedResumes.length === 0 ? (
                        <div className="p-8 text-center text-gray-400">
                            <p className="text-sm">No saved resumes yet.</p>
                            <button onClick={() => onNavigate(NavTab.BUILDER)} className="text-blue-600 text-sm font-bold mt-2 hover:underline">
                                Create your first resume
                            </button>
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-100">
                            {userProfile.savedResumes.map((resume) => (
                                <div key={resume.id} className="p-4 hover:bg-gray-50 flex justify-between items-center transition-colors">
                                    <div>
                                        <h4 className="font-bold text-gray-800 text-sm">{resume.title}</h4>
                                        <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                                            {resume.template}
                                        </p>
                                    </div>
                                    <button className="text-blue-600 text-xs font-bold border border-blue-200 px-3 py-1 rounded hover:bg-blue-50">
                                        View
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                 </div>
              </div>
          </div>
      </div>
    </div>
  );
};

export default Dashboard;