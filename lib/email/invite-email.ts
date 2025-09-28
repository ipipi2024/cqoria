import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

interface SendInviteEmailProps {
  inviteeEmail: string;
  inviterName: string;
  inviterEmail: string;
  sessionTitle: string;
  inviteToken: string;
  message?: string;
}

export async function sendInviteEmail({
  inviteeEmail,
  inviterName,
  inviterEmail,
  sessionTitle,
  inviteToken,
  message,
}: SendInviteEmailProps) {
  const inviteUrl = `${process.env.NEXTAUTH_URL}/invite/${inviteToken}`;

  const emailHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Chat Invitation - CQORIA</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background-color: #f8f9fa; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 32px; text-align: center; }
        .content { padding: 32px; }
        .button { display: inline-block; background: #667eea; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 500; margin: 16px 0; }
        .message-box { background: #f1f5f9; border-left: 4px solid #667eea; padding: 16px; margin: 16px 0; border-radius: 4px; }
        .footer { background: #f8f9fa; padding: 24px; text-align: center; color: #6b7280; font-size: 14px; }
        .divider { height: 1px; background: #e5e7eb; margin: 24px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1 style="margin: 0; font-size: 24px;">🤝 Chat Invitation</h1>
          <p style="margin: 8px 0 0 0; opacity: 0.9;">You're invited to join a collaborative AI chat</p>
        </div>

        <div class="content">
          <h2 style="color: #1f2937; margin-top: 0;">Hi there!</h2>

          <p style="color: #374151; line-height: 1.6;">
            <strong>${inviterName}</strong> (${inviterEmail}) has invited you to join a shared chat session on CQORIA.
          </p>

          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <h3 style="margin: 0 0 8px 0; color: #1e40af; font-size: 16px;">📝 Session: "${sessionTitle}"</h3>
            <p style="margin: 0; color: #1e3a8a; font-size: 14px;">Collaborate with AI and other participants in real-time</p>
          </div>

          ${message ? `
          <div class="message-box">
            <h4 style="margin: 0 0 8px 0; color: #374151;">💬 Personal Message:</h4>
            <p style="margin: 0; color: #4b5563; font-style: italic;">"${message}"</p>
          </div>
          ` : ''}

          <div style="text-align: center; margin: 32px 0;">
            <a href="${inviteUrl}" class="button" style="color: white;">
              🚀 Join Chat Session
            </a>
          </div>

          <div class="divider"></div>

          <h3 style="color: #1f2937; font-size: 16px;">What you can do:</h3>
          <ul style="color: #374151; line-height: 1.6;">
            <li>💭 Chat with AI alongside other participants</li>
            <li>🔄 See real-time conversations</li>
            <li>🌟 Collaborate on complex topics</li>
            <li>📚 Access shared conversation history</li>
          </ul>

          <p style="color: #6b7280; font-size: 14px; margin-top: 24px;">
            <strong>Note:</strong> This invitation will expire in 7 days. If you don't have a CQORIA account, you'll be prompted to sign up.
          </p>
        </div>

        <div class="footer">
          <p style="margin: 0;">
            This invitation was sent by ${inviterName} via
            <a href="${process.env.NEXTAUTH_URL}" style="color: #667eea; text-decoration: none;">CQORIA</a>
          </p>
          <p style="margin: 8px 0 0 0;">
            If you didn't expect this invitation, you can safely ignore this email.
          </p>
        </div>
      </div>
    </body>
    </html>
  `;

  const emailText = `
    Chat Invitation - CQORIA

    Hi there!

    ${inviterName} (${inviterEmail}) has invited you to join a shared chat session on CQORIA.

    Session: "${sessionTitle}"
    Collaborate with AI and other participants in real-time.

    ${message ? `Personal Message: "${message}"` : ''}

    Join the session: ${inviteUrl}

    What you can do:
    - Chat with AI alongside other participants
    - See real-time conversations
    - Collaborate on complex topics
    - Access shared conversation history

    Note: This invitation will expire in 7 days. If you don't have a CQORIA account, you'll be prompted to sign up.

    This invitation was sent by ${inviterName} via CQORIA (${process.env.NEXTAUTH_URL})
    If you didn't expect this invitation, you can safely ignore this email.
  `;

  try {
    const result = await resend.emails.send({
      from: process.env.EMAIL_FROM || 'CQORIA <noreply@cqoria.com>',
      to: inviteeEmail,
      subject: `💬 ${inviterName} invited you to join "${sessionTitle}" on CQORIA`,
      html: emailHTML,
      text: emailText,
    });

    return { success: true, messageId: result.data?.id };
  } catch (error) {
    console.error('Failed to send invite email:', error);
    throw new Error('Failed to send invitation email');
  }
}