export interface FileAttachment {
  name: string;
  type: string;
  data: string; // base64
}

export interface SavedResume {
  id: string;
  title: string;
  date: string;
  template: ResumeTemplate;
}

export interface UserProfile {
  name: string;
  currentRole: string;
  location: string;
  email: string;
  phone: string;
  targetRoles: string;
  salaryRange: string;
  experienceSummary: string;
  isOnboarded: boolean;
  isGuest?: boolean;
  resumeStatus?: string;
  mockInterviewCount?: number;
  liveInterviewCount?: number; // Added for Interview Copilot stats
  savedResumes?: SavedResume[];
  company?: string; // Added for context in dashboard suggestions
}

export type ResumeTemplate = 'modern' | 'classic' | 'executive';

export interface ResumeInputData {
  linkedInText: string;
  linkedInUrl?: string;
  jobDescription: string;
  jobUrl?: string;
  files: FileAttachment[];
  extractedDocText?: string;
  template: ResumeTemplate;
}

export enum AppStep {
  INPUT = 'INPUT',
  PROCESSING = 'PROCESSING',
  RESULT = 'RESULT',
}

export enum NavTab {
  DASHBOARD = 'DASHBOARD',
  PROFILE = 'PROFILE',
  BUILDER = 'BUILDER',
  MOCK_INTERVIEW = 'MOCK_INTERVIEW',
  INTERVIEW_COPILOT = 'INTERVIEW_COPILOT',
}

export type MarkdownContent = string;