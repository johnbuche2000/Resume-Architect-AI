import React from 'react';
import { LayoutDashboard, FileText, UserCircle, Sparkles, LogOut, UserPlus, Video, Zap, Lock, X } from 'lucide-react';
import { NavTab } from '../types';

interface SidebarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onLogout?: () => void;
  isGuest?: boolean;
  isOpen?: boolean;
  onClose?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange, onLogout, isGuest, isOpen = false, onClose }) => {
  const menuItems = [
    { id: NavTab.DASHBOARD, label: 'Dashboard', icon: LayoutDashboard, restricted: false },
    { id: NavTab.BUILDER, label: 'Resume Builder', icon: FileText, restricted: false },
    { id: NavTab.MOCK_INTERVIEW, label: 'Mock Interview', icon: Video, restricted: true },
    { id: NavTab.INTERVIEW_COPILOT, label: 'Interview Copilot', icon: Zap, restricted: true },
  ];

  if (!isGuest) {
      menuItems.push({ id: NavTab.PROFILE, label: 'My Profile', icon: UserCircle, restricted: false });
  }

  const handleTabClick = (item: typeof menuItems[0]) => {
    if (isGuest && item.restricted) {
      // Trigger logout/signup flow if guest tries to access restricted area
      if (onLogout) onLogout(); 
      return;
    }
    onTabChange(item.id);
    if (onClose) onClose(); // Close sidebar on mobile after selection
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 md:hidden backdrop-blur-sm transition-opacity" 
          onClick={onClose}
        />
      )}

      <div className={`fixed left-0 top-0 h-screen w-64 bg-gray-900 text-white flex flex-col shadow-2xl z-30 transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
        <div className="p-6 flex items-center justify-between border-b border-gray-800">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-blue-500 to-purple-500 p-2 rounded-lg">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight">Resume<span className="text-gray-400">AI</span></h1>
              <p className="text-xs text-gray-500">Career Architect</p>
            </div>
          </div>
          <button onClick={onClose} className="md:hidden text-gray-400 hover:text-white">
            <X className="w-6 h-6" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2 mt-4 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const isLocked = isGuest && item.restricted;
            
            return (
              <button
                key={item.id}
                onClick={() => handleTabClick(item)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 group
                  ${isActive 
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20 translate-x-1' 
                    : isLocked 
                      ? 'text-gray-600 cursor-not-allowed hover:bg-gray-800/50' 
                      : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-5 h-5 ${isActive ? 'text-white' : isLocked ? 'text-gray-600' : 'text-gray-500'}`} />
                  {item.label}
                </div>
                {isLocked && <Lock className="w-3 h-3 text-gray-600 group-hover:text-gray-500" />}
              </button>
            );
          })}
        </nav>

        {isGuest && (
          <div className="px-4 pb-2">
             <div className="bg-gray-800 rounded-lg p-3 text-xs text-gray-400 border border-gray-700">
                <p>Sign up to unlock AI Mock Interviews and Live Copilot.</p>
             </div>
          </div>
        )}

        <div className="p-4 border-t border-gray-800">
          <button 
             onClick={onLogout}
             className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
               isGuest 
                ? 'bg-blue-600 text-white hover:bg-blue-700' 
                : 'text-gray-400 hover:bg-gray-800 hover:text-red-400'
             }`}
          >
            {isGuest ? (
               <>
                 <UserPlus className="w-5 h-5" />
                 Sign Up / Save
               </>
            ) : (
               <>
                 <LogOut className="w-5 h-5" />
                 Reset / Logout
               </>
            )}
          </button>
        </div>
      </div>
    </>
  );
};

export default Sidebar;