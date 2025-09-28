// API client functions for chat sharing features

export interface SessionPermissions {
  canRead: boolean;
  canWrite: boolean;
  canInvite: boolean;
  canModify: boolean;
  canRemoveParticipants: boolean;
  role: 'owner' | 'admin' | 'member' | null;
}

export interface ChatParticipant {
  id: string;
  sessionId: string;
  user: {
    id: string;
    name?: string;
    email: string;
    image?: string;
  };
  role: 'owner' | 'admin' | 'member';
  status: 'active' | 'left' | 'removed';
  joinedAt: string;
  permissions: {
    canInviteOthers: boolean;
    canModifySession: boolean;
    canRemoveParticipants: boolean;
  };
  lastActivity: string;
}

export interface ChatInvite {
  id: string;
  sessionId: string;
  session?: {
    title: string;
    description: string;
    isShared: boolean;
  };
  inviter: {
    id: string;
    name?: string;
    email: string;
  };
  inviteeEmail: string;
  invitee?: {
    id: string;
    name?: string;
    email: string;
  } | null;
  status: 'pending' | 'accepted' | 'declined' | 'expired' | 'cancelled';
  message?: string;
  inviteToken?: string;
  expiresAt: string;
  createdAt: string;
  acceptedAt?: string | null;
  declinedAt?: string | null;
  cancelledAt?: string | null;
  type?: 'sent' | 'received';
}

export interface ShareSettings {
  allowInvites: boolean;
  maxParticipants: number;
  participantPermissions: {
    canInviteOthers: boolean;
    canModifySession: boolean;
  };
}

// Session sharing management
export async function enableSessionSharing(
  sessionId: string,
  shareSettings?: Partial<ShareSettings>
): Promise<{
  id: string;
  isShared: boolean;
  shareSettings: ShareSettings;
  participants: ChatParticipant[];
}> {
  const response = await fetch(`/api/sessions/${sessionId}/share`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ shareSettings }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to enable sharing');
  }

  const data = await response.json();
  return data.data;
}

export async function updateShareSettings(
  sessionId: string,
  shareSettings: Partial<ShareSettings>
): Promise<{ id: string; shareSettings: ShareSettings }> {
  const response = await fetch(`/api/sessions/${sessionId}/share`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ shareSettings }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to update share settings');
  }

  const data = await response.json();
  return data.data;
}

export async function disableSessionSharing(sessionId: string): Promise<void> {
  const response = await fetch(`/api/sessions/${sessionId}/share`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to disable sharing');
  }
}

// Invite management
export async function createInvite(
  sessionId: string,
  inviteeEmail: string,
  message?: string
): Promise<ChatInvite> {
  const response = await fetch(`/api/sessions/${sessionId}/invites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ inviteeEmail, message }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to create invite');
  }

  const data = await response.json();
  return data.data;
}

export async function getSessionInvites(sessionId: string): Promise<ChatInvite[]> {
  const response = await fetch(`/api/sessions/${sessionId}/invites`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch invites');
  }

  const data = await response.json();
  return data.data;
}

export async function getUserInvites(
  type: 'sent' | 'received' | 'all' = 'all',
  status?: string
): Promise<ChatInvite[]> {
  const params = new URLSearchParams({ type });
  if (status) params.append('status', status);

  const response = await fetch(`/api/invites?${params}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch user invites');
  }

  const data = await response.json();
  return data.data;
}

export async function cancelInvite(inviteId: string): Promise<void> {
  const response = await fetch(`/api/invites/${inviteId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'cancel' }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to cancel invite');
  }
}

export async function deleteInvite(inviteId: string): Promise<void> {
  const response = await fetch(`/api/invites/${inviteId}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to delete invite');
  }
}

export async function acceptInvite(
  inviteToken: string
): Promise<{
  sessionId: string;
  session: {
    id: string;
    title: string;
    description: string;
    isShared: boolean;
    shareSettings: ShareSettings;
  };
  participant: ChatParticipant;
}> {
  const response = await fetch('/api/invites/accept', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ inviteToken, action: 'accept' }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to accept invite');
  }

  const data = await response.json();
  return data.data;
}

export async function declineInvite(inviteToken: string): Promise<void> {
  const response = await fetch('/api/invites/accept', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ inviteToken, action: 'decline' }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to decline invite');
  }
}

// Participant management
export async function getSessionParticipants(sessionId: string): Promise<ChatParticipant[]> {
  const response = await fetch(`/api/sessions/${sessionId}/participants`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch participants');
  }

  const data = await response.json();
  return data.data;
}

export async function updateParticipant(
  sessionId: string,
  participantId: string,
  updates: {
    role?: 'admin' | 'member';
    permissions?: Partial<{
      canInviteOthers: boolean;
      canModifySession: boolean;
      canRemoveParticipants: boolean;
    }>;
  }
): Promise<ChatParticipant> {
  const response = await fetch(`/api/sessions/${sessionId}/participants/${participantId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to update participant');
  }

  const data = await response.json();
  return data.data;
}

export async function removeParticipant(
  sessionId: string,
  participantId: string
): Promise<void> {
  const response = await fetch(`/api/sessions/${sessionId}/participants/${participantId}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to remove participant');
  }
}

export async function leaveSession(sessionId: string, participantId: string): Promise<void> {
  return removeParticipant(sessionId, participantId);
}