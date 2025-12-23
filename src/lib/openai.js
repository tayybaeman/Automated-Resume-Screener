import OpenAI from 'openai';
import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';

// Configure PDF.js worker for Next.js
if (typeof window !== 'undefined') {
  try {
    // Use unpkg CDN for PDF.js worker (more reliable)
    const pdfjsVersion = pdfjsLib.version || '3.11.174';
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsVersion}/build/pdf.worker.min.mjs`;
    console.log('📄 [PDF.js] Worker configured:', pdfjsLib.GlobalWorkerOptions.workerSrc);
  } catch (error) {
    console.error('❌ [PDF.js] Error configuring worker:', error);
    // Fallback to jsdelivr CDN
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version || '3.11.174'}/build/pdf.worker.min.mjs`;
  }
}

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  dangerouslyAllowBrowser: true, // Note: In production, use API routes for security
});

export async function extractCvDetails(file, fileName) {
  try {
    console.log('📄 [CV Extraction] Starting extraction for file:', fileName);
    console.log('📄 [CV Extraction] File size:', (file.size / 1024).toFixed(2), 'KB');
    console.log('📄 [CV Extraction] File type:', file.type);
    
    const fileType = fileName.toLowerCase();
    const isImage = fileType.match(/\.(jpg|jpeg|png|gif|webp)$/);
    const isPdf = fileType.includes('.pdf');
    const isDoc = fileType.match(/\.(doc|docx)$/);
    
    let prompt;
    let fileContent = null;
    
    // Read file content based on type
    if (isImage) {
      console.log('🖼️ [CV Extraction] Processing as IMAGE file');
      
      // Determine image MIME type
      let imageMimeType = 'jpeg';
      if (fileType.match(/\.png$/i)) imageMimeType = 'png';
      else if (fileType.match(/\.gif$/i)) imageMimeType = 'gif';
      else if (fileType.match(/\.webp$/i)) imageMimeType = 'webp';
      else if (fileType.match(/\.(jpg|jpeg)$/i)) imageMimeType = 'jpeg';
      
      // Convert image to base64 string for OpenAI Vision API
      const base64String = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          // Remove data URL prefix (e.g., "data:image/png;base64,")
          const dataUrl = reader.result;
          const base64 = dataUrl.split(',')[1];
          resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      
      console.log('🖼️ [CV Extraction] Image converted to base64');
      console.log('🖼️ [CV Extraction] Image MIME type:', imageMimeType);
      console.log('🖼️ [CV Extraction] Base64 preview (first 100 chars):', base64String.substring(0, 100) + '...');
      console.log('🖼️ [CV Extraction] Sending to OpenAI Vision API...');
      
      // Use OpenAI vision API for images with base64 encoding
      // Format: data:image/{mime_type};base64,{base64_string}
      const imageDataUrl = `data:image/${imageMimeType};base64,${base64String}`;
      
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are an expert at extracting information from CVs and resumes. Always respond with valid JSON only. Extract key information like experience, skills, education, and professional summary.',
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Extract the following information from this CV/resume image in JSON format:
{
  "experience": "years of experience or experience summary",
  "skills": ["skill1", "skill2", "skill3"],
  "education": "education level or degree",
  "summary": "brief professional summary"
}`,
              },
              {
                type: 'image_url',
                image_url: {
                  url: imageDataUrl,
                },
              },
            ],
          },
        ],
        response_format: { type: 'json_object' },
      });
      
      console.log('✅ [CV Extraction] Received response from OpenAI (Image)');
      const rawResponse = completion.choices[0].message.content;
      console.log('📥 [CV Extraction] Raw OpenAI response (Image):', rawResponse);
      
      const extractedData = JSON.parse(rawResponse);
      console.log('📥 [CV Extraction] Parsed extracted data (Image):', extractedData);
      
      return {
        experience: extractedData.experience || 'Not specified',
        skills: Array.isArray(extractedData.skills) ? extractedData.skills : [],
        education: extractedData.education || 'Not specified',
        summary: extractedData.summary || 'No summary available',
      };
    } else if (isDoc) {
      console.log('📝 [CV Extraction] Processing as DOC/DOCX file');
      
      // Use Mammoth library for DOCX extraction
      let extractedText = '';
      try {
        if (fileName.toLowerCase().endsWith('.docx')) {
          console.log('📝 [CV Extraction] Using Mammoth library for DOCX extraction');
          
          // Convert file to ArrayBuffer for mammoth
          const arrayBuffer = await file.arrayBuffer();
          
          // Extract text using mammoth
          const result = await mammoth.extractRawText({ arrayBuffer });
          extractedText = result.value.trim();
          
          console.log('📝 [CV Extraction] DOCX - Mammoth extraction successful');
          console.log('📝 [CV Extraction] DOCX - Extracted text length:', extractedText.length);
          console.log('📝 [CV Extraction] DOCX - Text preview (first 500 chars):', extractedText.substring(0, 500));
          
          if (result.messages && result.messages.length > 0) {
            console.log('📝 [CV Extraction] DOCX - Mammoth messages:', result.messages);
          }
        } else {
          // For .doc files (older binary format), try to extract readable text
          console.log('📝 [CV Extraction] Processing legacy .DOC file (manual extraction)');
          const arrayBuffer = await file.arrayBuffer();
          const uint8Array = new Uint8Array(arrayBuffer);
          const fileString = new TextDecoder('utf-8', { fatal: false }).decode(uint8Array);
          
          // Look for readable text sequences (longer sequences are more likely to be actual content)
          const readablePattern = /[A-Za-z][A-Za-z0-9\s.,;:!?\-()\/]{30,}/g;
          const readableMatches = fileString.match(readablePattern);
          if (readableMatches && readableMatches.length > 0) {
            extractedText = readableMatches
              .filter(text => {
                const wordCount = text.split(/\s+/).length;
                return wordCount >= 3 && text.length > 20;
              })
              .slice(0, 200)
              .join(' ')
              .replace(/\s+/g, ' ')
              .trim()
              .substring(0, 20000);
          }
          
          console.log('📝 [CV Extraction] DOC - Manual extraction completed');
          console.log('📝 [CV Extraction] DOC - Extracted text length:', extractedText.length);
        }
      } catch (error) {
        console.error('❌ [CV Extraction] Error extracting text from Word file:', error);
      }
      
      // Use extracted text if available and meaningful, otherwise return default values
      if (extractedText && extractedText.length > 100) {
        // Validate that extracted text has meaningful content (not just binary/encoded data)
        const wordCount = extractedText.split(/\s+/).length;
        if (wordCount < 10) {
          // Not enough meaningful text, return defaults
          console.warn('Extracted text from Word file is too short or not meaningful:', {
            fileName,
            textLength: extractedText.length,
            wordCount,
            preview: extractedText.substring(0, 200)
          });
          return {
            experience: 'Not specified',
            skills: [],
            education: 'Not specified',
            summary: 'Unable to extract details - file content could not be read properly',
          };
        }
        
        // Log extracted text for debugging (first 500 chars)
        console.log('Extracted text from Word file:', {
          fileName,
          textLength: extractedText.length,
          wordCount,
          preview: extractedText.substring(0, 500)
        });
        
        prompt = `You are extracting information from a CV/resume Word document. 

CRITICAL INSTRUCTIONS:
- ONLY extract information that is ACTUALLY PRESENT in the text below
- DO NOT make up, guess, or generate fake information
- If information is NOT in the text, return "Not specified" for that field
- If skills are NOT mentioned, return an empty array []
- Be extremely careful - only extract what you can see in the actual text

File name: ${fileName}
Extracted text content from the document:
${extractedText}

Extract ONLY the information that is ACTUALLY PRESENT in the text above. Return in JSON format:
{
  "experience": "ONLY if experience is mentioned in the text, otherwise 'Not specified'",
  "skills": ["ONLY skills that are explicitly mentioned in the text, empty array if none"],
  "education": "ONLY if education is mentioned in the text, otherwise 'Not specified'",
  "summary": "ONLY if summary/objective is mentioned in the text, otherwise 'No summary available'"
}

REMEMBER: If you cannot find specific information in the text, use "Not specified" or empty arrays. DO NOT generate fake data.

Provide the extracted information in valid JSON format only.`;
        
        console.log('📝 [CV Extraction] DOC/DOCX - Extracted text length:', extractedText.length);
        console.log('📝 [CV Extraction] DOC/DOCX - Full extracted text:', extractedText);
        console.log('📝 [CV Extraction] DOC/DOCX - Prompt to be sent to OpenAI:');
        console.log('─'.repeat(80));
        console.log(prompt);
        console.log('─'.repeat(80));
      } else {
        // If text extraction failed or insufficient, return default values
        console.warn('Could not extract meaningful text from Word file:', {
          fileName,
          extractedTextLength: extractedText?.length || 0,
          reason: extractedText ? 'Text too short' : 'No text extracted'
        });
        return {
          experience: 'Not specified',
          skills: [],
          education: 'Not specified',
          summary: 'Unable to extract details - file content could not be read properly',
        };
      }
    } else if (isPdf) {
      console.log('📄 [CV Extraction] Processing as PDF file');
      console.log('📄 [CV Extraction] File size:', (file.size / 1024).toFixed(2), 'KB');
      
      // Use PDF.js library for PDF extraction
      let extractedText = '';
      try {
        console.log('📄 [CV Extraction] Using PDF.js library for text extraction');
        console.log('📄 [CV Extraction] PDF.js worker:', pdfjsLib.GlobalWorkerOptions.workerSrc);
        
        const arrayBuffer = await file.arrayBuffer();
        console.log('📄 [CV Extraction] PDF arrayBuffer loaded, size:', arrayBuffer.byteLength, 'bytes');
        
        // Load the PDF document with error handling
        const loadingTask = pdfjsLib.getDocument({ 
          data: arrayBuffer,
          useSystemFonts: true,
          verbosity: 0 // Suppress warnings
        });
        
        const pdf = await loadingTask.promise;
        
        console.log('✅ [CV Extraction] PDF loaded successfully');
        console.log('📄 [CV Extraction] PDF - Number of pages:', pdf.numPages);
        
        // Extract text from all pages (limit to first 10 pages for performance)
        const maxPages = Math.min(pdf.numPages, 10);
        const textPages = [];
        
        for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
          try {
            const page = await pdf.getPage(pageNum);
            const textContent = await page.getTextContent();
            const pageText = textContent.items
              .map(item => item.str)
              .filter(str => str && str.trim().length > 0)
              .join(' ')
              .trim();
            
            if (pageText) {
              textPages.push(pageText);
              console.log(`📄 [CV Extraction] PDF - Page ${pageNum} extracted (${pageText.length} chars)`);
            }
          } catch (pageError) {
            console.warn(`⚠️ [CV Extraction] Error extracting page ${pageNum}:`, pageError);
          }
        }
        
        extractedText = textPages.join('\n\n').trim();
        
        console.log('📄 [CV Extraction] PDF - Total extracted text length:', extractedText.length);
        console.log('📄 [CV Extraction] PDF - Full extracted text:', extractedText);
        
        if (extractedText && extractedText.length > 50) {
          prompt = `Extract information from this CV/resume PDF document:

File name: ${fileName}
Extracted text content:
${extractedText.substring(0, 15000)}${extractedText.length > 15000 ? '\n... (truncated)' : ''}

Extract the following information in JSON format:
{
  "experience": "years of experience or experience summary",
  "skills": ["skill1", "skill2", "skill3"],
  "education": "education level or degree",
  "summary": "brief professional summary"
}

Provide the extracted information in valid JSON format only.`;
        } else {
          console.warn('📄 [CV Extraction] PDF - No meaningful text extracted');
          console.warn('📄 [CV Extraction] PDF - Extracted length:', extractedText.length);
          prompt = `Extract information from CV/resume PDF file: ${fileName}. 
          The file could not be read properly. Based on the file name:
          {
            "experience": "Not specified",
            "skills": [],
            "education": "Not specified",
            "summary": "Unable to extract details - file content could not be read properly"
          }`;
        }
        
        console.log('📄 [CV Extraction] PDF - Prompt to be sent to OpenAI:');
        console.log('─'.repeat(80));
        console.log(prompt.substring(0, 500) + (prompt.length > 500 ? '...' : ''));
        console.log('─'.repeat(80));
      } catch (error) {
        console.error('❌ [CV Extraction] Error processing PDF:', error);
        console.error('❌ [CV Extraction] Error details:', {
          message: error.message,
          stack: error.stack,
          name: error.name
        });
        
        // If processing fails, try to return error details
        prompt = `Extract information from CV/resume PDF file: ${fileName}. 
        The file could not be read due to an error: ${error.message || 'Unknown error'}
        {
          "experience": "Not specified",
          "skills": [],
          "education": "Not specified",
          "summary": "Unable to extract details - PDF processing error: ${error.message || 'Unknown error'}"
        }`;
      }
    } else {
      console.log('📄 [CV Extraction] Processing as OTHER file type');
      // For other file types, try reading as text
      try {
        fileContent = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsText(file);
        });
        
        console.log('📄 [CV Extraction] Other file - File content length:', fileContent.length);
        console.log('📄 [CV Extraction] Other file - Full file content:', fileContent);
        
        prompt = `Extract information from this CV/resume file:

File name: ${fileName}
File content:
${fileContent.substring(0, 10000)} ${fileContent.length > 10000 ? '... (truncated)' : ''}

Extract the following information in JSON format:
{
  "experience": "years of experience or experience summary",
  "skills": ["skill1", "skill2", "skill3"],
  "education": "education level or degree",
  "summary": "brief professional summary"
}

Provide the extracted information in valid JSON format only.`;
        
        console.log('📄 [CV Extraction] Other file - Prompt to be sent to OpenAI:');
        console.log('─'.repeat(80));
        console.log(prompt);
        console.log('─'.repeat(80));
      } catch (error) {
        console.error('📄 [CV Extraction] Error reading file as text:', error);
        prompt = `Extract information from CV/resume file: ${fileName}`;
      }
    }

    console.log('🚀 [CV Extraction] Sending request to OpenAI API...');
    console.log('🚀 [CV Extraction] Model: gpt-4o-mini');
    console.log('🚀 [CV Extraction] Temperature: 0.1');
    
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are an expert at extracting information from CVs and resumes. CRITICAL: Only extract information that is ACTUALLY PRESENT in the provided text. DO NOT make up, guess, or generate fake information. If information is not present, return "Not specified" or empty arrays. Always respond with valid JSON only.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.1, // Lower temperature to reduce hallucinations
    });
    
    console.log('✅ [CV Extraction] Received response from OpenAI');

    const rawResponse = completion.choices[0].message.content;
    console.log('📥 [CV Extraction] Raw OpenAI response:', rawResponse);
    
    const extractedData = JSON.parse(rawResponse);
    console.log('📥 [CV Extraction] Parsed extracted data:', extractedData);
    
    // Validate extracted data - check if it looks like fake/hallucinated data
    // If all fields have generic/common values that might be hallucinated, be suspicious
    const hasGenericData = (
      extractedData.experience && 
      extractedData.experience !== 'Not specified' &&
      extractedData.experience.length > 20 &&
      !extractedData.experience.toLowerCase().includes('not specified')
    ) || (
      extractedData.skills && 
      Array.isArray(extractedData.skills) && 
      extractedData.skills.length > 0
    ) || (
      extractedData.education && 
      extractedData.education !== 'Not specified' &&
      extractedData.education.length > 10
    ) || (
      extractedData.summary && 
      extractedData.summary !== 'No summary available' &&
      extractedData.summary.length > 20
    );
    
    // If we have extracted text but model returned generic data, log warning
    if (prompt.includes('Extracted text content') && hasGenericData) {
      console.log('Extracted data from model:', extractedData);
    }
    
    return {
      experience: extractedData.experience || 'Not specified',
      skills: Array.isArray(extractedData.skills) ? extractedData.skills : [],
      education: extractedData.education || 'Not specified',
      summary: extractedData.summary || 'No summary available',
    };
  } catch (error) {
    console.error('Error extracting CV details:', error);
    // Return default values if extraction fails
    return {
      experience: 'Not specified',
      skills: [],
      education: 'Not specified',
      summary: 'Unable to extract details - please ensure file is readable',
    };
  }
}

export async function calculateCvScore(cvDetails, jobRequirements) {
  try {
    const requirementsText = Array.isArray(jobRequirements)
      ? jobRequirements.join('\n')
      : jobRequirements || '';

    // Format experience for display
    let experienceText = '';
    if (typeof cvDetails.experience === 'string') {
      experienceText = cvDetails.experience;
    } else if (Array.isArray(cvDetails.experience)) {
      experienceText = cvDetails.experience.map(exp => {
        if (typeof exp === 'string') return exp;
        if (typeof exp === 'object') {
          const parts = [];
          if (exp.job_title) parts.push(exp.job_title);
          if (exp.company) parts.push(`at ${exp.company}`);
          if (exp.duration) parts.push(`(${exp.duration})`);
          return parts.join(' ');
        }
        return JSON.stringify(exp);
      }).join('; ');
    } else if (typeof cvDetails.experience === 'object') {
      const parts = [];
      if (cvDetails.experience.job_title) parts.push(cvDetails.experience.job_title);
      if (cvDetails.experience.company) parts.push(`at ${cvDetails.experience.company}`);
      if (cvDetails.experience.duration) parts.push(`(${cvDetails.experience.duration})`);
      experienceText = parts.length > 0 ? parts.join(' ') : JSON.stringify(cvDetails.experience);
    } else {
      experienceText = String(cvDetails.experience || 'Not specified');
    }

    // Format education for display
    let educationText = '';
    if (typeof cvDetails.education === 'string') {
      educationText = cvDetails.education;
    } else if (Array.isArray(cvDetails.education)) {
      educationText = cvDetails.education.join(', ');
    } else if (typeof cvDetails.education === 'object') {
      const parts = [];
      if (cvDetails.education.degree) parts.push(cvDetails.education.degree);
      if (cvDetails.education.institution) parts.push(`from ${cvDetails.education.institution}`);
      educationText = parts.length > 0 ? parts.join(' ') : JSON.stringify(cvDetails.education);
    } else {
      educationText = String(cvDetails.education || 'Not specified');
    }

    // Format skills
    const skillsText = Array.isArray(cvDetails.skills) 
      ? cvDetails.skills.join(', ') 
      : (cvDetails.skills || 'Not specified');

    // Check if CV is empty or has no meaningful data
    const isEmpty = (
      (experienceText === 'Not specified' || experienceText.trim() === '') &&
      (educationText === 'Not specified' || educationText.trim() === '') &&
      (skillsText === 'Not specified' || skillsText.trim() === '' || (Array.isArray(cvDetails.skills) && cvDetails.skills.length === 0)) &&
      (!cvDetails.summary || cvDetails.summary === 'No summary available' || cvDetails.summary === 'Unable to extract details - please ensure file is readable' || cvDetails.summary.trim() === '')
    );

    // If CV is completely empty, return low score immediately
    if (isEmpty) {
      return {
        score: 0,
        reasoning: 'CV contains no extractable information. No experience, skills, education, or summary found. This CV cannot be evaluated against job requirements.',
      };
    }

    const prompt = `You are an expert recruiter. Evaluate this CV against the job requirements and provide a score from 0-100.

IMPORTANT SCORING GUIDELINES:
- If CV has NO experience, NO skills, NO education, and NO summary: Score should be 0-10
- If CV has minimal information (only 1-2 fields filled): Score should be 10-30
- If CV has some relevant information: Score should be 30-60
- If CV matches most requirements: Score should be 60-80
- If CV is an excellent match: Score should be 80-100
- DO NOT give a default score of 50. Be strict and accurate based on actual CV content.

CV Details:
- Experience: ${experienceText}
- Skills: ${skillsText}
- Education: ${educationText}
- Summary: ${cvDetails.summary || 'Not provided'}

Job Requirements:
${requirementsText || 'No specific requirements provided'}

Provide your evaluation in JSON format:
{
  "score": <number between 0-100, be strict and accurate>,
  "reasoning": "<brief explanation of the score, explaining why this score was given>"
}`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a strict and objective recruiter. Evaluate CVs accurately based on actual content. If a CV has no information, give it a score of 0-10. Do not default to 50. Always respond with valid JSON only.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      response_format: { type: 'json_object' },
    });

    const result = JSON.parse(completion.choices[0].message.content);
    const calculatedScore = parseInt(result.score);
    
    // Validate the score
    if (isNaN(calculatedScore)) {
      // If score is invalid, check if CV is empty and return appropriate score
      if (isEmpty) {
        return {
          score: 0,
          reasoning: 'CV contains no extractable information. Unable to calculate valid score.',
        };
      }
      return {
        score: 0,
        reasoning: 'Invalid score received. CV evaluation failed.',
      };
    }

    return {
      score: Math.min(100, Math.max(0, calculatedScore)),
      reasoning: result.reasoning || 'Score calculated based on CV analysis',
    };
  } catch (error) {
    console.error('Error calculating CV score:', error);
    
    // Check if CV is empty before returning default score
    const isEmpty = (
      (!cvDetails.experience || cvDetails.experience === 'Not specified') &&
      (!cvDetails.education || cvDetails.education === 'Not specified') &&
      (!cvDetails.skills || (Array.isArray(cvDetails.skills) && cvDetails.skills.length === 0) || cvDetails.skills === 'Not specified') &&
      (!cvDetails.summary || cvDetails.summary === 'No summary available' || cvDetails.summary === 'Unable to extract details - please ensure file is readable')
    );
    
    return {
      score: isEmpty ? 0 : 0, // Return 0 for errors too, not 50
      reasoning: isEmpty 
        ? 'CV contains no extractable information. Unable to calculate score due to error.'
        : 'Unable to calculate score due to an error. Please try again.',
    };
  }
}

export async function generateEmail(type, candidateName, candidateEmail, jobTitle, customContent) {
  try {
    const emailType = type === 'interview' ? 'interview invitation' : 'rejection';
    
    const prompt = `Generate a professional ${emailType} email for a job application.

Candidate Name: ${candidateName}
Candidate Email: ${candidateEmail}
Job Title: ${jobTitle}
Custom Content/Notes: ${customContent || 'None'}

Generate a professional, courteous email. Include:
- Appropriate greeting
- Clear message about the ${emailType}
- Professional closing
- Contact information if needed

Return the email in JSON format:
{
  "subject": "<email subject>",
  "body": "<email body in plain text>"
}`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a professional HR representative. Generate professional, courteous emails for job applications.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      response_format: { type: 'json_object' },
    });

    const result = JSON.parse(completion.choices[0].message.content);
    return {
      subject: result.subject || `${emailType === 'interview invitation' ? 'Interview Invitation' : 'Application Update'}`,
      body: result.body || '',
    };
  } catch (error) {
    console.error('Error generating email:', error);
    return {
      subject: type === 'interview' ? 'Interview Invitation' : 'Application Update',
      body: `Dear ${candidateName},\n\n${customContent || 'Thank you for your interest in the position.'}\n\nBest regards,\nHR Team`,
    };
  }
}

