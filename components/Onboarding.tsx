import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types';
import { Check, User, MapPin, Briefcase, DollarSign, Target, LogIn, Ghost, ArrowRight, Linkedin, Loader2 } from 'lucide-react';

interface OnboardingProps {
  onComplete: (profile: UserProfile) => void;
  initialLoginMode?: boolean;
}

const Onboarding: React.FC<OnboardingProps> = ({ onComplete, initialLoginMode = false }) => {
  const [step, setStep] = useState(1);
  const [isLoginMode, setIsLoginMode] = useState(initialLoginMode);
  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [isProcessing, setIsProcessing] = useState(false);

  const [formData, setFormData] = useState<Partial<UserProfile>>({
    name: '',
    email: '',
    phone: '',
    location: '',
    currentRole: '',
    targetRoles: '',
    salaryRange: '',
    experienceSummary: '',
  });

  // Salary Slider State
  const [salaryMin, setSalaryMin] = useState(80);
  const [salaryMax, setSalaryMax] = useState(150);

  useEffect(() => {
    // Update formData string whenever sliders move
    updateField('salaryRange', `$${salaryMin}k - $${salaryMax}k`);
  }, [salaryMin, salaryMax]);

  const updateField = (field: keyof UserProfile, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    setStep(prev => prev + 1);
  };

  const handleComplete = () => {
    onComplete({
      ...formData as UserProfile,
      isOnboarded: true,
      isGuest: false,
    });
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginData.email && loginData.password) {
        // Simulates a login by providing a dummy existing user
        onComplete({
          name: 'Alex Morgan',
          email: loginData.email,
          phone: '(555) 012-3456',
          location: 'San Francisco, CA',
          currentRole: 'Product Designer',
          targetRoles: 'Senior Product Designer, UX Lead',
          salaryRange: '$140k - $180k',
          experienceSummary: '7 years of experience in product design, focusing on SaaS applications and design systems.',
          isOnboarded: true,
          isGuest: false,
        });
    }
  };

  // Simulated Social Login Handlers
  const handleSocialLogin = (provider: 'linkedin' | 'google') => {
      setIsProcessing(true);
      
      // Simulate API call delay
      setTimeout(() => {
          setIsProcessing(false);
          if (provider === 'linkedin') {
              // Simulate pulling data from LinkedIn Profile
              onComplete({
                  name: 'Alex Morgan',
                  email: 'alex.morgan@linkedin-linked.com',
                  phone: '',
                  location: 'San Francisco, CA',
                  currentRole: 'Senior Product Manager',
                  targetRoles: 'Director of Product, VP of Product',
                  salaryRange: '$180k - $220k',
                  // Rich simulated experience data
                  experienceSummary: `EXPERIENCE IMPORTED FROM LINKEDIN
                  
Current: Senior Product Manager at TechFlow (2020 - Present)
- Led cross-functional team of 15 engineers and designers to launch the flagship "Flow" dashboard.
- Increased daily active users by 35% within 6 months.

Previous: Product Manager at DataSync (2017 - 2020)
- Managed roadmap for enterprise data integration tools.
- Reduced customer churn by 12% through targeted feature improvements.

Education: MBA, Stanford University`,
                  isOnboarded: true,
                  isGuest: false,
              });
          } else {
              // Google Login (Basic Profile)
              onComplete({
                  name: 'Alex Morgan',
                  email: 'alex.morgan@gmail.com',
                  phone: '',
                  location: '',
                  currentRole: 'Job Seeker',
                  targetRoles: '',
                  salaryRange: '',
                  experienceSummary: '',
                  isOnboarded: true,
                  isGuest: false,
              });
          }
      }, 1200);
  };

  const handleGuestAccess = () => {
    onComplete({
      name: 'Guest User',
      email: '',
      phone: '',
      location: 'Remote',
      currentRole: 'Job Seeker',
      targetRoles: 'General',
      salaryRange: '',
      experienceSummary: '',
      isOnboarded: true,
      isGuest: true,
    });
  };

  if (isLoginMode) {
    return (
      <div className="fixed inset-0 bg-gray-50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 animate-fade-in">
           <div className="text-center mb-8">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <LogIn className="w-6 h-6 text-blue-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Welcome Back</h2>
              <p className="text-gray-500 mt-2">Sign in to access your career dashboard.</p>
           </div>
           
           <div className="space-y-3 mb-6">
                <button 
                  onClick={() => handleSocialLogin('linkedin')}
                  disabled={isProcessing}
                  className="w-full bg-[#0077b5] text-white py-3 rounded-lg font-bold hover:bg-[#006097] transition-all flex items-center justify-center gap-3 disabled:opacity-70 shadow-sm"
                >
                  {isProcessing ? <Loader2 className="w-5 h-5 animate-spin"/> : <Linkedin className="w-5 h-5" />}
                  Sign in with LinkedIn
                </button>
                <button 
                  onClick={() => handleSocialLogin('google')}
                  disabled={isProcessing}
                  className="w-full bg-white text-gray-700 border border-gray-300 py-3 rounded-lg font-bold hover:bg-gray-50 transition-all flex items-center justify-center gap-3 disabled:opacity-70 shadow-sm"
                >
                   {/* Google Icon SVG */}
                   <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                   </svg>
                  Sign in with Google
                </button>
           </div>

           <div className="relative mb-6">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200"></div></div>
                <div className="relative flex justify-center text-sm"><span className="px-2 bg-white text-gray-500">Or continue with email</span></div>
           </div>
           
           <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                <input 
                  type="email" 
                  required
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  value={loginData.email}
                  onChange={e => setLoginData({...loginData, email: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input 
                  type="password" 
                  required
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  value={loginData.password}
                  onChange={e => setLoginData({...loginData, password: e.target.value})}
                />
              </div>
              
              <button 
                type="submit"
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
              >
                Log In
                <ArrowRight className="w-4 h-4" />
              </button>
           </form>

           <button 
             onClick={() => setIsLoginMode(false)}
             className="w-full text-center mt-6 text-sm text-gray-500 hover:text-gray-900"
           >
             Don't have an account? Sign up
           </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header Actions for Step 1 */}
        {step === 1 && (
          <div className="bg-gray-50 p-4 flex justify-between items-center border-b border-gray-100">
             <button onClick={handleGuestAccess} className="text-gray-500 hover:text-gray-700 text-sm font-medium flex items-center">
               <Ghost className="w-4 h-4 mr-1" />
               Skip & Continue as Guest
             </button>
             <button onClick={() => setIsLoginMode(true)} className="text-blue-600 hover:text-blue-800 text-sm font-bold flex items-center">
               <LogIn className="w-4 h-4 mr-1" />
               Log In
             </button>
          </div>
        )}

        {/* Progress Bar (Only show if not guest/login) */}
        <div className="h-2 bg-gray-100 w-full">
          <div 
            className="h-full bg-blue-600 transition-all duration-500 ease-out"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        <div className="p-8 md:p-12 overflow-y-auto">
          {step === 1 && (
            <div className="animate-fade-in space-y-6">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <User className="w-8 h-8 text-blue-600" />
                </div>
                <h2 className="text-3xl font-bold text-gray-900">Let's get to know you</h2>
                <p className="text-gray-500 mt-2">New here? Create your profile to get started.</p>
              </div>
              
              <div className="space-y-3 mb-6">
                  <button 
                    onClick={() => handleSocialLogin('linkedin')}
                    disabled={isProcessing}
                    className="w-full bg-[#0077b5] text-white py-3 rounded-lg font-bold hover:bg-[#006097] transition-all flex items-center justify-center gap-3 disabled:opacity-70 shadow-sm"
                  >
                    {isProcessing ? <Loader2 className="w-5 h-5 animate-spin"/> : <Linkedin className="w-5 h-5" />}
                    Import Profile from LinkedIn
                  </button>
                  <button 
                    onClick={() => handleSocialLogin('google')}
                    disabled={isProcessing}
                    className="w-full bg-white text-gray-700 border border-gray-300 py-3 rounded-lg font-bold hover:bg-gray-50 transition-all flex items-center justify-center gap-3 disabled:opacity-70 shadow-sm"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                    Sign up with Google
                  </button>
              </div>

              <div className="relative mb-6">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200"></div></div>
                  <div className="relative flex justify-center text-sm"><span className="px-2 bg-white text-gray-500">Or continue manually</span></div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                   <label className="text-sm font-semibold text-gray-700">Full Name</label>
                   <input 
                     type="text" 
                     className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                     placeholder="Jane Doe"
                     value={formData.name}
                     onChange={e => updateField('name', e.target.value)}
                   />
                </div>
                <div className="space-y-2">
                   <label className="text-sm font-semibold text-gray-700">Current Role</label>
                   <input 
                     type="text" 
                     className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                     placeholder="Software Engineer"
                     value={formData.currentRole}
                     onChange={e => updateField('currentRole', e.target.value)}
                   />
                </div>
              </div>

              <div className="space-y-2">
                 <label className="text-sm font-semibold text-gray-700">Location</label>
                 <div className="relative">
                   <MapPin className="absolute left-3 top-3.5 w-5 h-5 text-gray-400" />
                   <input 
                     type="text" 
                     className="w-full p-3 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                     placeholder="New York, NY (or Remote)"
                     value={formData.location}
                     onChange={e => updateField('location', e.target.value)}
                   />
                 </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="space-y-2">
                   <label className="text-sm font-semibold text-gray-700">Email</label>
                   <input type="email" className="w-full p-3 border border-gray-300 rounded-lg" placeholder="jane@example.com" value={formData.email} onChange={e => updateField('email', e.target.value)} />
                 </div>
                 <div className="space-y-2">
                   <label className="text-sm font-semibold text-gray-700">Phone</label>
                   <input type="tel" className="w-full p-3 border border-gray-300 rounded-lg" placeholder="(555) 123-4567" value={formData.phone} onChange={e => updateField('phone', e.target.value)} />
                 </div>
              </div>

              <button 
                onClick={handleNext}
                disabled={!formData.name}
                className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold mt-4 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                Continue
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="animate-fade-in space-y-6">
               <div className="text-center mb-8">
                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Target className="w-8 h-8 text-purple-600" />
                </div>
                <h2 className="text-3xl font-bold text-gray-900">Your Career Goals</h2>
                <p className="text-gray-500 mt-2">What kind of opportunities are you looking for?</p>
              </div>

              <div className="space-y-2">
                 <label className="text-sm font-semibold text-gray-700">Target Job Titles</label>
                 <div className="relative">
                    <Briefcase className="absolute left-3 top-3.5 w-5 h-5 text-gray-400" />
                    <input 
                      type="text" 
                      className="w-full p-3 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                      placeholder="e.g. Senior Product Manager, Technical Lead"
                      value={formData.targetRoles}
                      onChange={e => updateField('targetRoles', e.target.value)}
                    />
                 </div>
              </div>

              {/* Salary Slider Section */}
              <div className="space-y-6 pt-2">
                 <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-gray-400" />
                    Desired Salary Range
                 </label>
                 
                 <div className="bg-gray-50 p-6 rounded-xl border border-gray-100">
                     <div className="text-center mb-6">
                        <span className="text-3xl font-bold text-purple-600">${salaryMin}k</span>
                        <span className="text-gray-400 mx-3 font-medium">-</span>
                        <span className="text-3xl font-bold text-purple-600">${salaryMax}k+</span>
                     </div>
                     
                     <div className="space-y-6">
                        <div>
                           <div className="flex justify-between text-xs text-gray-500 mb-2">
                              <span>Min: ${salaryMin}k</span>
                           </div>
                           <input 
                              type="range" 
                              min="30" 
                              max="300" 
                              step="5"
                              value={salaryMin}
                              onChange={(e) => {
                                 const val = parseInt(e.target.value);
                                 if (val < salaryMax) setSalaryMin(val);
                              }}
                              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
                           />
                        </div>
                        
                        <div>
                           <div className="flex justify-between text-xs text-gray-500 mb-2">
                              <span>Max: ${salaryMax}k</span>
                           </div>
                           <input 
                              type="range" 
                              min="30" 
                              max="300"
                              step="5" 
                              value={salaryMax}
                              onChange={(e) => {
                                 const val = parseInt(e.target.value);
                                 if (val > salaryMin) setSalaryMax(val);
                              }}
                              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
                           />
                        </div>
                     </div>
                 </div>
              </div>

              <div className="flex gap-4 mt-4">
                <button 
                  onClick={() => setStep(prev => prev - 1)}
                  className="w-1/3 bg-gray-100 text-gray-700 py-4 rounded-xl font-bold hover:bg-gray-200 transition-all"
                >
                  Back
                </button>
                <button 
                  onClick={handleNext}
                  className="w-2/3 bg-purple-600 text-white py-4 rounded-xl font-bold hover:bg-purple-700 transition-all"
                >
                  Next Step
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="animate-fade-in space-y-6">
               <div className="text-center mb-8">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Check className="w-8 h-8 text-green-600" />
                </div>
                <h2 className="text-3xl font-bold text-gray-900">Experience Overview</h2>
                <p className="text-gray-500 mt-2">Paste your LinkedIn 'About' or a summary of your experience. We'll use this to build your resume.</p>
              </div>

              <textarea 
                className="w-full h-48 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none resize-none"
                placeholder="I am a seasoned professional with 10+ years of experience in..."
                value={formData.experienceSummary}
                onChange={e => updateField('experienceSummary', e.target.value)}
              />

              <div className="flex gap-4 mt-4">
                <button 
                  onClick={() => setStep(prev => prev - 1)}
                  className="w-1/3 bg-gray-100 text-gray-700 py-4 rounded-xl font-bold hover:bg-gray-200 transition-all"
                >
                  Back
                </button>
                <button 
                  onClick={handleComplete}
                  className="w-2/3 bg-green-600 text-white py-4 rounded-xl font-bold hover:bg-green-700 transition-all shadow-lg hover:shadow-xl"
                >
                  Complete Profile
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Onboarding;