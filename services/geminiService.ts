import { GoogleGenAI } from "@google/genai";
import { FileAttachment, UserProfile, ResumeTemplate } from "../types";

const getTemplateInstruction = (template: ResumeTemplate) => {
  switch (template) {
    case 'modern':
      return "Format: Modern & Clean. Use concise bullet points, bold key metrics, and a skills section with category headers. Focus on impact and innovation.";
    case 'executive':
      return "Format: Executive & Formal. Use professional language, focus on leadership, strategic initiatives, and P&L responsibility. structured, traditional layout.";
    case 'classic':
    default:
      return "Format: Classic & Standard. Standard reverse-chronological order. Clear section headings (Experience, Education, Skills). Balanced professional tone.";
  }
};

export const generateResume = async (
  linkedInText: string,
  jobDescription: string,
  files: FileAttachment[],
  template: ResumeTemplate,
  userProfile?: UserProfile,
  linkedInUrl?: string,
  jobUrl?: string,
  extractedDocText?: string,
): Promise<string> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      throw new Error("API Key not found in environment variables");
    }

    const ai = new GoogleGenAI({ apiKey });

    // Prepare content parts
    const parts: any[] = [];

    // Add Profile Context
    let profileContext = "";
    if (userProfile) {
      profileContext = `
      --- CANDIDATE PROFILE ---
      Name: ${userProfile.name}
      Current Role: ${userProfile.currentRole}
      Location: ${userProfile.location}
      Contact: ${userProfile.email} | ${userProfile.phone}
      Target Roles: ${userProfile.targetRoles}
      Salary Expectations: ${userProfile.salaryRange}
      `;
    }

    // Add Experience Inputs (Text or URL)
    let experiencePart = `--- PRIMARY EXPERIENCE ---`;
    if (linkedInUrl) {
      experiencePart += `\nLinkedIn Profile URL: ${linkedInUrl}`;
    }
    if (linkedInText) {
      experiencePart += `\n\nManual Entry/Pasted Text:\n${linkedInText}`;
    }
    if (extractedDocText) {
      experiencePart += `\n\nExtracted Text from Uploaded Documents (Word/Text):\n${extractedDocText}`;
    }
    parts.push({ text: `${profileContext}\n\n${experiencePart}` });

    // Add Target Role Inputs (Text or URL)
    let jobPart = `--- TARGET ROLE (Job Description) ---`;
    if (jobUrl) {
      jobPart += `\nJob Posting URL: ${jobUrl}`;
    }
    if (jobDescription) {
      jobPart += `\n\nManual Entry/Pasted JD:\n${jobDescription}`;
    }
    parts.push({ text: jobPart });

    // Add File Inputs
    for (const file of files) {
      if (file.type.startsWith("image/") || file.type === "application/pdf") {
        try {
          const base64Data = file.data.includes(",") ? file.data.split(",")[1] : file.data;
          parts.push({
            inlineData: {
              mimeType: file.type,
              data: base64Data,
            },
          });
          parts.push({ text: `\n[Above is a supporting document: ${file.name}]` });
        } catch (e) {
          console.warn(`Failed to attach file ${file.name}`, e);
        }
      }
    }

    const templateInstr = getTemplateInstruction(template);

    const systemInstruction = `
    You are a Professional Career Consultant and Resume Architect. Your goal is to create a highly optimized, ATS-friendly resume.
    
    STYLE GUIDE: ${templateInstr}

    Instructions:
    1. Analyze & Cross-Reference: Compare the candidate's history against the Target Role.
    2. Strategic Alignment: Prioritize achievements relevant to the target role.
    3. ATS Optimization: Inject keywords from the JD naturally.
    4. Output: Return ONLY valid Markdown.
       - Header: Name, Location, Email, Phone.
       - Summary: Powerful 3-4 lines aligned to the job.
       - Experience: Reverse-chronological. Use "Action Verb + Task + Result".
       - Skills: Comma-separated or categorized lists.
       - Education.
    `;

    parts.push({ text: "\nGenerate the tailored Markdown resume now." });

    // Note: Removed tools to ensure stability and prevent timeouts.
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash", 
      contents: [
        {
          role: 'user',
          parts: parts,
        }
      ],
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.4,
      },
    });

    if (!response.text) {
        if (response.candidates && response.candidates.length > 0 && response.candidates[0].finishReason !== 'STOP') {
             throw new Error(`Generation stopped due to: ${response.candidates[0].finishReason}`);
        }
        throw new Error("No content generated.");
    }

    return response.text;
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    let msg = "Failed to generate resume. ";
    if (error.message.includes("400")) msg += "Invalid request (check inputs).";
    else if (error.message.includes("500")) msg += "Service temporary unavailable.";
    else msg += error.message || "Please check your inputs and try again.";
    
    throw new Error(msg);
  }
};