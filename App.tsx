import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import ResumeBuilder from './components/ResumeBuilder';
import MockInterview from './components/MockInterview';
import InterviewCopilot from './components/InterviewCopilot';
import Onboarding from './components/Onboarding';
import LandingPage from './components/LandingPage';
import { NavTab, UserProfile, MarkdownContent } from './types';
import { User, X, Check, Menu, Linkedin, Loader2 } from 'lucide-react';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>(NavTab.DASHBOARD);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [generatedResume, setGeneratedResume] = useState<MarkdownContent | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  
  // Landing Page State
  const [showLanding, setShowLanding] = useState(true);
  const [initialLoginMode, setInitialLoginMode] = useState(false);

  // If we already have a profile (simulated persistence), skip landing
  useEffect(() => {
    if (userProfile?.isOnboarded) {
        setShowLanding(false);
    }
  }, [userProfile]);

  const handleOnboardingComplete = (profile: UserProfile) => {
    // Initialize default values for new fields if they don't exist
    const initializedProfile: UserProfile = {
      ...profile,
      resumeStatus: 'Ready to Build',
      mockInterviewCount: 0,
      liveInterviewCount: 0,
      savedResumes: [],
    };
    setUserProfile(initializedProfile);
    setActiveTab(NavTab.DASHBOARD);
    setShowLanding(false);
  };

  const handleProfileUpdate = (updatedFields: Partial<UserProfile>) => {
    if (userProfile) {
      setUserProfile({ ...userProfile, ...updatedFields });
    }
  };

  const handleIncrementMockCount = () => {
    if (userProfile) {
        setUserProfile(prev => prev ? ({
            ...prev,
            mockInterviewCount: (prev.mockInterviewCount || 0) + 1
        }) : null);
    }
  };

  const handleIncrementLiveCount = () => {
    if (userProfile) {
        setUserProfile(prev => prev ? ({
            ...prev,
            liveInterviewCount: (prev.liveInterviewCount || 0) + 1
        }) : null);
    }
  };

  const handleLogout = () => {
    if (userProfile?.isGuest) {
        setShowLoginModal(true);
    } else {
        setUserProfile(null);
        setGeneratedResume(null);
        setShowLanding(true); // Go back to landing page on logout
    }
  };

  const handleSignupFromBuilder = () => {
    setShowLoginModal(true);
  };

  const performLogin = (provider: 'email' | 'linkedin' | 'google' = 'email') => {
    setIsLoggingIn(true);
    
    // Simulate network delay for social logins
    setTimeout(() => {
        setIsLoggingIn(false);
        if (userProfile) {
            let updatedProfile = {
                ...userProfile,
                isGuest: false,
            };

            // If using LinkedIn, pull in rich data
            if (provider === 'linkedin') {
                updatedProfile = {
                    ...updatedProfile,
                    name: userProfile.name === 'Guest User' ? 'Alex Mercer' : userProfile.name,
                    email: 'alex.mercer@linkedin-user.com',
                    currentRole: 'Senior Product Manager',
                    experienceSummary: 'Experienced Product Manager with 8+ years in SaaS and Fintech. \n\nExperience:\n- Lead PM at TechFlow (2020-Present): Increased retention by 15%.\n- PM at FinStart (2017-2020): Launched mobile payments feature.',
                    targetRoles: 'Director of Product, VP of Product',
                    location: 'San Francisco, CA',
                    salaryRange: '$180k - $220k'
                };
            } else if (provider === 'google') {
                updatedProfile = {
                    ...updatedProfile,
                    name: userProfile.name === 'Guest User' ? 'Alex Mercer' : userProfile.name,
                    email: 'alex.mercer@gmail.com',
                };
            } else {
                updatedProfile.name = userProfile.name === 'Guest User' ? 'New User' : userProfile.name;
            }

            setUserProfile(updatedProfile);
        }
        setShowLoginModal(false);
    }, 1000);
  };
  
  // Landing Page Handlers
  const handleLandingStartGuest = () => {
      // Create guest profile immediately and skip onboarding
      const guestProfile: UserProfile = {
        name: 'Guest User',
        email: '',
        phone: '',
        location: 'Remote',
        currentRole: 'Job Seeker',
        targetRoles: '',
        salaryRange: '',
        experienceSummary: '',
        isOnboarded: true,
        isGuest: true,
        resumeStatus: 'Ready to Build',
        mockInterviewCount: 0,
        liveInterviewCount: 0,
        savedResumes: [],
      };
      setUserProfile(guestProfile);
      setShowLanding(false);
      setActiveTab(NavTab.BUILDER); // Go directly to Builder
  };

  const handleLandingLogin = () => {
      setInitialLoginMode(true);
      setShowLanding(false);
  };

  // Profile View Component
  const ProfileView = () => (
    <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-sm border border-gray-100 p-8 animate-fade-in">
       <div className="flex items-center gap-6 mb-8 pb-8 border-b border-gray-100">
         <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center">
            <User className="w-12 h-12 text-gray-400" />
         </div>
         <div>
           <h2 className="text-2xl font-bold text-gray-900">{userProfile?.name}</h2>
           <p className="text-gray-500">{userProfile?.currentRole}</p>
           <p className="text-gray-400 text-sm mt-1">{userProfile?.location}</p>
         </div>
       </div>

       <div className="grid grid-cols-1 gap-6">
         <div>
           <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Target Roles</h3>
           <p className="text-gray-800 bg-gray-50 p-3 rounded-lg border border-gray-100">{userProfile?.targetRoles}</p>
         </div>
         <div>
           <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Salary Expectations</h3>
           <p className="text-gray-800 bg-gray-50 p-3 rounded-lg border border-gray-100">{userProfile?.salaryRange}</p>
         </div>
         <div>
           <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Experience Summary</h3>
           <div className="text-gray-800 bg-gray-50 p-4 rounded-lg border border-gray-100 min-h-[100px] whitespace-pre-wrap">
             {userProfile?.experienceSummary}
           </div>
         </div>
       </div>
    </div>
  );

  // 1. Show Landing Page if not onboarded and flag is set
  if (showLanding && !userProfile?.isOnboarded) {
      return (
          <LandingPage 
             onStartGuest={handleLandingStartGuest}
             onLogin={handleLandingLogin}
             onSignup={handleLandingLogin} // reusing login mode for signup flow start
          />
      );
  }

  // 2. Show Onboarding if not onboarded (Landing page dismissed via buttons)
  if (!userProfile?.isOnboarded) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Onboarding 
            onComplete={handleOnboardingComplete} 
            initialLoginMode={initialLoginMode}
        />
      </div>
    );
  }

  // Wrapper for ResumeBuilder to capture the output
  const ResumeBuilderWrapper = () => {
      return (
          <ResumeBuilder 
            userProfile={userProfile} 
            onSignupRequired={handleSignupFromBuilder}
            onResumeGenerated={(content) => setGeneratedResume(content)}
          />
      );
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar 
        activeTab={activeTab} 
        onTabChange={setActiveTab} 
        onLogout={handleLogout}
        isGuest={userProfile.isGuest}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <main className="flex-1 md:ml-64 p-4 md:p-8 overflow-y-auto h-screen relative">
        <div className="md:hidden mb-6 flex items-center justify-between">
           <button 
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 -ml-2 text-gray-600 hover:text-gray-900"
           >
              <Menu className="w-6 h-6" />
           </button>
           <span className="font-bold text-gray-800">Resume Architect AI</span>
           <div className="w-6"></div> {/* Spacer for alignment */}
        </div>

        {activeTab === NavTab.DASHBOARD && (
          <Dashboard 
            userProfile={userProfile} 
            onNavigate={setActiveTab} 
            onSignup={() => setShowLoginModal(true)}
            onProfileUpdate={handleProfileUpdate}
          />
        )}
        
        {activeTab === NavTab.BUILDER && (
          <ResumeBuilderWrapper />
        )}

        {activeTab === NavTab.MOCK_INTERVIEW && (
          <MockInterview onInterviewComplete={handleIncrementMockCount} />
        )}

        {activeTab === NavTab.INTERVIEW_COPILOT && (
          <InterviewCopilot 
             userProfile={userProfile}
             resumeContent={generatedResume}
             onSessionComplete={handleIncrementLiveCount}
          />
        )}

        {activeTab === NavTab.PROFILE && (
          <ProfileView />
        )}
      </main>

      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 relative">
             <button 
                onClick={() => setShowLoginModal(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
             >
                <X className="w-5 h-5" />
             </button>
             
             <div className="text-center mb-6">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <User className="w-6 h-6 text-blue-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">Create an Account</h2>
                <p className="text-gray-500 mt-2">Sign up to save your progress and export your professional resume.</p>
             </div>

             <div className="space-y-4">
                {/* Social Login Buttons */}
                <button 
                  onClick={() => performLogin('linkedin')}
                  disabled={isLoggingIn}
                  className="w-full bg-[#0077b5] text-white py-3 rounded-lg font-bold hover:bg-[#006097] transition-all flex items-center justify-center gap-3 disabled:opacity-70"
                >
                  {isLoggingIn ? <Loader2 className="w-5 h-5 animate-spin"/> : <Linkedin className="w-5 h-5" />}
                  Sign in with LinkedIn
                </button>
                
                <button 
                  onClick={() => performLogin('google')}
                  disabled={isLoggingIn}
                  className="w-full bg-white text-gray-700 border border-gray-300 py-3 rounded-lg font-bold hover:bg-gray-50 transition-all flex items-center justify-center gap-3 disabled:opacity-70"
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

                <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200"></div></div>
                    <div className="relative flex justify-center text-sm"><span className="px-2 bg-white text-gray-500">Or continue with email</span></div>
                </div>

                <input type="email" placeholder="Email Address" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                <input type="password" placeholder="Password" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                
                <button 
                  onClick={() => performLogin('email')}
                  className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  Sign Up & Export
                </button>
             </div>
             
             <p className="text-xs text-gray-400 text-center mt-6">
               By signing up, you agree to our Terms of Service and Privacy Policy.
             </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;