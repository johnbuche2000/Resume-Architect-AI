import React, { useState } from 'react';
import InputSection from './InputSection';
import ResumePreview from './ResumePreview';
import { AppStep, ResumeInputData, MarkdownContent, UserProfile } from '../types';
import { generateResume } from '../services/geminiService';

interface ResumeBuilderProps {
  userProfile: UserProfile;
  onSignupRequired?: () => void;
  onResumeGenerated?: (content: MarkdownContent) => void;
}

const ResumeBuilder: React.FC<ResumeBuilderProps> = ({ userProfile, onSignupRequired, onResumeGenerated }) => {
  const [step, setStep] = useState<AppStep>(AppStep.INPUT);
  const [generatedContent, setGeneratedContent] = useState<MarkdownContent>('');
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async (data: ResumeInputData) => {
    setStep(AppStep.PROCESSING);
    setError(null);
    try {
      const markdown = await generateResume(
        data.linkedInText,
        data.jobDescription,
        data.files,
        data.template,
        userProfile,
        data.linkedInUrl,
        data.jobUrl,
        data.extractedDocText
      );
      setGeneratedContent(markdown);
      if (onResumeGenerated) {
          onResumeGenerated(markdown);
      }
      setStep(AppStep.RESULT);
    } catch (err: any) {
      setError(err.message || "Something went wrong during generation.");
      setStep(AppStep.INPUT);
    }
  };

  const handleBack = () => {
    setStep(AppStep.INPUT);
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Resume Builder</h2>
        <p className="text-gray-500">Tailor your resume for a specific job description.</p>
      </div>
      
      {error && (
        <div className="max-w-4xl mx-auto mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center">
          <span className="mr-2 font-bold">Error:</span> {error}
        </div>
      )}

      {step === AppStep.INPUT || step === AppStep.PROCESSING ? (
        <InputSection 
          onGenerate={handleGenerate} 
          isGenerating={step === AppStep.PROCESSING}
          defaultExperience={userProfile.experienceSummary} 
        />
      ) : (
        <ResumePreview 
          content={generatedContent} 
          onBack={handleBack} 
          isGuest={userProfile.isGuest}
          onSignupRequired={onSignupRequired}
        />
      )}
    </div>
  );
};

export default ResumeBuilder;