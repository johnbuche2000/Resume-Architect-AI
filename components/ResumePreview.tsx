import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Download, Copy, ArrowLeft, Check, FileText, Lock, FileType } from 'lucide-react';
import { MarkdownContent } from '../types';
import html2pdf from 'html2pdf.js';

interface ResumePreviewProps {
  content: MarkdownContent;
  onBack: () => void;
  isGuest?: boolean;
  onSignupRequired?: () => void;
}

const ResumePreview: React.FC<ResumePreviewProps> = ({ content, onBack, isGuest, onSignupRequired }) => {
  const [copied, setCopied] = React.useState(false);

  const handleExportPdf = () => {
    // If guest, show login prompt logic handled by button click in render, 
    // but safety check here just in case.
    if (isGuest && onSignupRequired) {
        onSignupRequired();
        return;
    }

    const element = document.getElementById('resume-content-article');
    if (!element) return;

    const opt = {
      margin: 0.5,
      filename: 'Optimized_Resume.pdf',
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
    };

    // @ts-ignore - html2pdf type definition might be missing in this context
    html2pdf().set(opt).from(element).save();
  };

  const handleExportWord = () => {
    if (isGuest && onSignupRequired) {
        onSignupRequired();
        return;
    }

    const element = document.getElementById('resume-content-article');
    if (!element) return;

    // Create a complete HTML document for the Word export
    // We add specific styles to ensure it looks decent in Word
    const htmlContent = `
      <!DOCTYPE html>
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset="utf-8">
        <title>Resume</title>
        <style>
          body { font-family: 'Calibri', 'Arial', sans-serif; font-size: 11pt; line-height: 1.15; color: #000; }
          h1 { font-size: 24pt; font-weight: bold; margin-bottom: 6pt; color: #000; text-transform: uppercase; border-bottom: 2px solid #000; padding-bottom: 4pt; }
          h2 { font-size: 14pt; font-weight: bold; margin-top: 12pt; margin-bottom: 6pt; text-transform: uppercase; color: #000; border-bottom: 1px solid #666; padding-bottom: 2pt; }
          h3 { font-size: 12pt; font-weight: bold; margin-top: 8pt; margin-bottom: 2pt; color: #000; }
          p { margin-bottom: 4pt; margin-top: 0; }
          ul { margin-bottom: 8pt; margin-top: 0; padding-left: 24px; }
          li { margin-bottom: 2pt; }
          strong { font-weight: bold; }
        </style>
      </head>
      <body>
        ${element.innerHTML}
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', htmlContent], {
      type: 'application/msword'
    });
    
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Optimized_Resume.doc';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full max-w-5xl mx-auto animate-fade-in-up">
      {/* Toolbar - Hidden when printing */}
      <div className="no-print sticky top-4 z-10 bg-white/80 backdrop-blur-md border border-white/20 shadow-sm rounded-xl p-4 mb-6 flex flex-wrap gap-3 justify-between items-center">
        <button 
          onClick={onBack}
          className="flex items-center text-gray-600 hover:text-gray-900 font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Edit Inputs
        </button>

        <div className="flex gap-3 flex-wrap">
          <button
            onClick={handleCopy}
            className="flex items-center px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 hover:border-gray-300 transition-all font-medium text-sm"
          >
            {copied ? <Check className="w-4 h-4 mr-2 text-green-500" /> : <Copy className="w-4 h-4 mr-2" />}
            {copied ? 'Copied' : 'Copy Text'}
          </button>
          
          {isGuest ? (
            <button
              onClick={onSignupRequired}
              className="flex items-center px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:shadow-lg transition-all shadow-md font-bold text-sm"
            >
              <Lock className="w-4 h-4 mr-2" />
              Sign Up to Download
            </button>
          ) : (
            <>
              <button
                onClick={handleExportWord}
                className="flex items-center px-4 py-2 bg-blue-50 text-blue-700 border border-blue-100 rounded-lg hover:bg-blue-100 transition-all font-medium text-sm"
              >
                <FileType className="w-4 h-4 mr-2" />
                Export Word
              </button>
              <button
                onClick={handleExportPdf}
                className="flex items-center px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-all shadow-md font-medium text-sm"
              >
                <Download className="w-4 h-4 mr-2" />
                Export PDF
              </button>
            </>
          )}
        </div>
      </div>

      {/* Resume Document */}
      <div className="resume-preview-container bg-white shadow-xl rounded-none md:rounded-lg min-h-[1100px] p-8 md:p-16 border border-gray-100 print:shadow-none print:border-none print:m-0 print:p-0">
        <article id="resume-content-article" className="prose prose-slate max-w-none prose-headings:font-bold prose-h1:text-4xl prose-h1:mb-2 prose-h2:text-2xl prose-h2:border-b prose-h2:border-gray-200 prose-h2:pb-2 prose-h2:mt-8 prose-p:text-gray-700 prose-li:text-gray-700 print:prose-sm">
          <ReactMarkdown
             components={{
                h1: ({node, ...props}) => <h1 className="text-gray-900 text-4xl uppercase tracking-wide mb-6" {...props} />,
                h2: ({node, ...props}) => <h2 className="text-gray-800 text-xl uppercase tracking-wider border-b-2 border-gray-800 pb-1 mt-8 mb-4 font-bold" {...props} />,
                h3: ({node, ...props}) => <h3 className="text-gray-800 text-lg font-bold mt-4 mb-1" {...props} />,
                p: ({node, ...props}) => <p className="text-gray-700 leading-relaxed mb-3 text-sm md:text-base" {...props} />,
                ul: ({node, ...props}) => <ul className="list-disc pl-5 mb-4 text-gray-700 space-y-1" {...props} />,
                li: ({node, ...props}) => <li className="pl-1 text-sm md:text-base" {...props} />,
                strong: ({node, ...props}) => <strong className="font-semibold text-gray-900" {...props} />,
             }}
          >
            {content}
          </ReactMarkdown>
        </article>
      </div>

      <div className="no-print mt-8 text-center text-gray-400 text-sm pb-8">
        <p className="flex items-center justify-center gap-2">
          <FileText className="w-4 h-4" />
          Generated by Resume Architect AI
        </p>
      </div>
    </div>
  );
};

export default ResumePreview;