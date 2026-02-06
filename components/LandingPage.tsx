import React from 'react';
import { FileText, Video, Zap, Check, Star, ArrowRight, Lock, LayoutTemplate } from 'lucide-react';

interface LandingPageProps {
  onStartGuest: () => void;
  onLogin: () => void;
  onSignup: () => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onStartGuest, onLogin, onSignup }) => {
  return (
    <div className="min-h-screen bg-white flex flex-col font-sans animate-fade-in">
      {/* Navbar */}
      <nav className="max-w-7xl mx-auto w-full px-6 py-4 flex justify-between items-center border-b border-gray-50">
        <div className="flex items-center gap-2">
           <div className="bg-gradient-to-tr from-blue-600 to-purple-600 p-2 rounded-lg">
              <LayoutTemplate className="w-5 h-5 text-white" />
           </div>
           <span className="text-xl font-bold tracking-tight text-gray-900">Resume<span className="text-blue-600">AI</span></span>
        </div>
        <div className="flex items-center gap-4">
           <button onClick={onLogin} className="text-gray-600 hover:text-gray-900 font-medium hidden sm:block text-sm">Log in</button>
           <button onClick={onSignup} className="bg-gray-900 text-white px-4 py-2 rounded-lg font-bold hover:bg-gray-800 transition-all text-sm">Sign up</button>
        </div>
      </nav>

      {/* Hero */}
      <header className="max-w-7xl mx-auto px-6 py-12 md:py-20 text-center relative overflow-hidden">
         <div className="relative z-10 max-w-4xl mx-auto">
             <div className="inline-block mb-4 px-3 py-1 rounded-full bg-blue-50 text-blue-700 font-semibold text-xs border border-blue-100 animate-fade-in-up">
               ✨ AI-Powered Career Architect
             </div>
             <h1 className="text-4xl md:text-6xl font-extrabold text-gray-900 tracking-tight mb-6 leading-tight animate-fade-in-up delay-100">
                Land your dream job with <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">Intelligent Tools</span>
             </h1>
             <p className="text-lg text-gray-500 mb-8 max-w-2xl mx-auto leading-relaxed animate-fade-in-up delay-200">
                Build ATS-optimized resumes, practice with AI interviewers, and get real-time answers during live calls. All in one platform.
             </p>
             <div className="flex flex-col sm:flex-row items-center justify-center gap-3 animate-fade-in-up delay-300">
                <button onClick={onStartGuest} className="w-full sm:w-auto px-6 py-3 bg-blue-600 text-white rounded-xl font-bold text-base hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 flex items-center justify-center gap-2">
                   <FileText className="w-4 h-4" />
                   Build Resume (Free)
                </button>
                <button onClick={onLogin} className="w-full sm:w-auto px-6 py-3 bg-white text-gray-700 border border-gray-200 rounded-xl font-bold text-base hover:bg-gray-50 transition-all flex items-center justify-center gap-2">
                   Get Full Access
                   <ArrowRight className="w-4 h-4" />
                </button>
             </div>
         </div>
         
         {/* Background decoration */}
         <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-tr from-blue-100 to-purple-100 rounded-full blur-3xl opacity-50 -z-10"></div>
      </header>

      {/* Features Grid */}
      <section className="bg-gray-50 py-12 border-y border-gray-100">
         <div className="max-w-7xl mx-auto px-6">
             <div className="text-center mb-10">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Everything you need to get hired</h2>
                <p className="text-gray-500 max-w-2xl mx-auto text-sm">Stop guessing. Use data-driven tools to optimize every step of your application process.</p>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Feature 1 */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all relative overflow-hidden group">
                   <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-4 text-blue-600 group-hover:scale-110 transition-transform">
                      <FileText className="w-5 h-5" />
                   </div>
                   <h3 className="text-lg font-bold text-gray-900 mb-2">Resume Builder</h3>
                   <p className="text-gray-500 mb-4 text-sm leading-relaxed">Tailor your resume to any job description instantly. We extract keywords and format for ATS systems.</p>
                   <button onClick={onStartGuest} className="text-blue-600 font-bold flex items-center gap-2 text-sm hover:gap-3 transition-all group-hover:text-blue-700">
                      Try for free <ArrowRight className="w-3 h-3" />
                   </button>
                </div>

                {/* Feature 2 */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all relative overflow-hidden group">
                   <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center mb-4 text-purple-600 group-hover:scale-110 transition-transform">
                      <Video className="w-5 h-5" />
                   </div>
                   <h3 className="text-lg font-bold text-gray-900 mb-2">AI Mock Interviews</h3>
                   <p className="text-gray-500 mb-4 text-sm leading-relaxed">Practice with realistic AI hiring managers. Get instant feedback on your tone, content, and delivery.</p>
                   <button onClick={onSignup} className="text-purple-600 font-bold flex items-center gap-2 text-sm hover:gap-3 transition-all">
                      <Lock className="w-3 h-3" /> Sign up to access
                   </button>
                </div>

                {/* Feature 3 */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all relative overflow-hidden group">
                   <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center mb-4 text-yellow-600 group-hover:scale-110 transition-transform">
                      <Zap className="w-5 h-5" />
                   </div>
                   <h3 className="text-lg font-bold text-gray-900 mb-2">Interview Copilot</h3>
                   <p className="text-gray-500 mb-4 text-sm leading-relaxed">Live assistance during your real interviews. We listen to questions and suggest answers in real-time.</p>
                   <button onClick={onSignup} className="text-yellow-600 font-bold flex items-center gap-2 text-sm hover:gap-3 transition-all">
                      <Lock className="w-3 h-3" /> Sign up to access
                   </button>
                </div>
             </div>
         </div>
      </section>

      {/* Testimonials */}
      <section className="py-12 bg-white">
          <div className="max-w-7xl mx-auto px-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">Loved by Job Seekers</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                    { 
                      name: "Sarah J.", 
                      role: "Product Manager", 
                      text: "The Resume Builder is a game changer. I tailored my resume for 5 jobs in 10 minutes and got 3 interviews.", 
                      img: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150&h=150" 
                    },
                    { 
                      name: "Michael T.", 
                      role: "Software Engineer", 
                      text: "Mock Interviews felt so real. The feedback on my STAR method answers helped me crack the FAANG interview.", 
                      img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150&h=150" 
                    },
                    { 
                      name: "Jessica R.", 
                      role: "Marketing Director", 
                      text: "I was skeptical about the Copilot, but it saved me when I blanked on a strategy question. Worth every penny.", 
                      img: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=150&h=150" 
                    }
                  ].map((t, i) => (
                      <div key={i} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all">
                          <div className="flex gap-1 mb-3">
                             {[1,2,3,4,5].map(s => <Star key={s} className="w-3 h-3 text-yellow-400 fill-yellow-400" />)}
                          </div>
                          <p className="text-gray-700 mb-4 leading-relaxed italic text-sm">"{t.text}"</p>
                          <div className="flex items-center gap-3">
                              <img 
                                src={t.img} 
                                alt={t.name}
                                className="w-10 h-10 rounded-full object-cover border border-gray-200"
                              />
                              <div>
                                  <div className="font-bold text-gray-900 text-sm">{t.name}</div>
                                  <div className="text-gray-500 text-xs">{t.role}</div>
                              </div>
                          </div>
                      </div>
                  ))}
              </div>
          </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-8 mt-auto">
          <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="flex items-center gap-2">
                 <LayoutTemplate className="w-5 h-5 text-white" />
                 <span className="text-lg font-bold text-white">ResumeAI</span>
              </div>
              <p className="text-xs">© 2024 Resume Architect AI. All rights reserved.</p>
              <div className="flex gap-6 text-xs">
                  <a href="#" className="hover:text-white transition-colors">Privacy</a>
                  <a href="#" className="hover:text-white transition-colors">Terms</a>
                  <a href="#" className="hover:text-white transition-colors">Contact</a>
              </div>
          </div>
      </footer>
    </div>
  );
};

export default LandingPage;