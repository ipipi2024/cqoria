// lib/email/sendEmail.ts
import { Resend } from 'resend';

if (!process.env.RESEND_API_KEY) {
  throw new Error('Missing RESEND_API_KEY environment variable');
}

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  try {
    const response = await resend.emails.send({
      from: process.env.EMAIL_FROM || 'noreply@cqoria.com',
      to: [to],
      subject,
      html,
    });

    if (response.error) {
      throw new Error(`Resend API error: ${response.error.message}`);
    }

    console.log('Email sent successfully:', response.data?.id || 'Unknown ID');
    return { id: response.data?.id || 'sent' };
  } catch (error) {
    console.error('Failed to send email:', error);
    throw error;
  }
}