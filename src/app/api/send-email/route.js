import nodemailer from 'nodemailer';
import { NextResponse } from 'next/server';

// Function to clean email body and remove signature placeholders
function cleanEmailBody(body) {
  // Remove signature placeholders like [Your Name], [Your Job Title], etc.
  const signaturePatterns = [
    /\[Your Name\]/gi,
    /\[Your Job Title\]/gi,
    /\[Company Name\]/gi,
    /\[Contact Information\]/gi,
    /\[Company Website\]/gi,
    /\[Email\]/gi,
    /\[Phone\]/gi,
  ];

  let cleanedBody = body;
  signaturePatterns.forEach(pattern => {
    cleanedBody = cleanedBody.replace(pattern, '');
  });

  // Remove lines that contain only brackets or placeholders
  cleanedBody = cleanedBody.split('\n')
    .filter(line => {
      const trimmed = line.trim();
      // Remove lines that are just brackets, placeholders, or empty
      return trimmed && 
             !trimmed.match(/^\[.*\]$/) && 
             !trimmed.match(/^Thank you and best regards/i) &&
             trimmed.length > 0;
    })
    .join('\n');

  return cleanedBody.trim();
}

// Create transporter with Gmail credentials
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'usmanpervaiz724@gmail.com',
    pass: 'pxfa evfw cmmq olva', // App password
  },
});

export async function POST(request) {
  try {
    const { to, subject, body, type } = await request.json();

    // Validate required fields
    if (!to || !subject || !body) {
      return NextResponse.json(
        { error: 'Missing required fields: to, subject, body' },
        { status: 400 }
      );
    }

    // Email options
    const mailOptions = {
      from: {
        name: 'NextGen Hires - Recruitment Team',
        address: 'usmanpervaiz724@gmail.com',
      },
      to: to,
      subject: subject,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .header {
              background: linear-gradient(135deg, #f59e0b 0%, #f97316 100%);
              color: white;
              padding: 30px;
              text-align: center;
              border-radius: 10px 10px 0 0;
            }
            .content {
              background: #f9fafb;
              padding: 30px;
              border-radius: 0 0 10px 10px;
              border: 1px solid #e5e7eb;
            }
            .footer {
              text-align: center;
              margin-top: 20px;
              color: #6b7280;
              font-size: 14px;
            }
            .button {
              display: inline-block;
              padding: 12px 24px;
              background: ${type === 'interview' ? '#10b981' : '#ef4444'};
              color: white;
              text-decoration: none;
              border-radius: 5px;
              margin-top: 20px;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${type === 'interview' ? '🎉 Interview Invitation' : '📧 Application Update'}</h1>
          </div>
          <div class="content">
            ${cleanEmailBody(body).split('\n').filter(p => p.trim()).map(paragraph => `<p style="margin-bottom: 15px;">${paragraph.trim()}</p>`).join('')}
          </div>
          <div class="footer">
            <p style="margin-top: 30px; font-weight: 600; color: #374151;">Recruitment Team</p>
            <p style="margin-top: 5px; font-weight: 600; color: #f59e0b;">NextGen Hires</p>
          </div>
        </body>
        </html>
      `,
      text: cleanEmailBody(body), // Plain text version
    };

    // Send email
    const info = await transporter.sendMail(mailOptions);

    console.log('✅ Email sent successfully:', {
      messageId: info.messageId,
      to: to,
      subject: subject,
      type: type,
    });

    return NextResponse.json({
      success: true,
      messageId: info.messageId,
      message: 'Email sent successfully',
    });
  } catch (error) {
    console.error('❌ Error sending email:', error);
    return NextResponse.json(
      {
        error: 'Failed to send email',
        details: error.message,
      },
      { status: 500 }
    );
  }
}

