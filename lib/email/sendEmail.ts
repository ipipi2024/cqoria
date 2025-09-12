// lib/email/sendEmail.ts
import { MailerSend, EmailParams, Sender, Recipient } from 'mailersend';

if (!process.env.MAILERSEND_API_KEY) {
  throw new Error('Missing MAILERSEND_API_KEY environment variable');
}

const mailerSend = new MailerSend({
  apiKey: process.env.MAILERSEND_API_KEY,
});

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
    const sentFrom = new Sender(
      process.env.EMAIL_FROM || 'noreply@cqoria.com',
      'Cqoria'
    );

    const recipients = [new Recipient(to)];

    const emailParams = new EmailParams()
      .setFrom(sentFrom)
      .setTo(recipients)
      .setReplyTo(sentFrom)
      .setSubject(subject)
      .setHtml(html);

    const response = await mailerSend.email.send(emailParams);
    
    console.log('Email sent successfully:', response.body?.message_id || 'Unknown ID');
    return { id: response.body?.message_id || 'sent' };
  } catch (error) {
    console.error('Failed to send email:', error);
    throw error;
  }
}