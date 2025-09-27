Implement shared chat sessions with invite system and message direction feature
I need to add two main features to my chat application:
Feature 1: Shared Chat Sessions with Email Invites
Database Changes:

Modify ChatSession model: add users: ObjectId[] array and optional inviteToken: string
Modify ChatBranch model: add users: ObjectId[] array
Keep existing userId field as the owner
Update all existing database queries from { userId } to { users: userId }

Backend API:

POST /chat/:id/invite - accepts { email }, generates unique invite token, saves to ChatSession, sends email with join link
GET /chat/join/:token - handles invite link clicks:

If user logged in: add to chat users array, redirect to chat
If user has account but not logged in: redirect to login page with token stored
If no account: redirect to signup page with token stored
After login/signup: auto-join chat using stored token, redirect to chat



Frontend:

Add "Invite to Chat" button (only visible to chat owner)
Email input modal for sending invites
Update chat queries to work with users array
Display user avatars/names in chat header for shared chats

Email Integration:

Use existing email service to send invite emails
Email content: "[Owner Name] invited you to join a chat on Cqoria. Get Started: yoursite.com/chat/join/{inviteToken}"

Feature 2: Message Direction Toggle
Database Changes:

Add directedTo: string field to ChatMessage model
Values: "llm" (default) or "users"

Backend Logic:

When processing new messages, check directedTo field
If "llm": process with LLM as normal
If "users": skip LLM processing, just save the user message

Frontend:

Add toggle button next to send button in chat input
Toggle between "Cqoria" (default) and "Users"
No visual changes to message display needed

Permission Model:

All users in users array can view and send messages
Only original owner (userId) can send invites
New branches inherit parent's users array

Please implement these features while maintaining the existing chat functionality for single-user chats.