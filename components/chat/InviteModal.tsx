'use client';

import { useState, useEffect } from 'react';
import { X, Mail, Send, Trash2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { H3, BodyText, Caption } from '@/components/ui/typography';
import {
  createInvite,
  getSessionInvites,
  cancelInvite,
  deleteInvite,
  type ChatInvite,
  type SessionPermissions,
} from '@/lib/api/chat-sharing';

interface InviteModalProps {
  sessionId: string;
  sessionTitle: string;
  userPermissions: SessionPermissions;
  onClose: () => void;
}

export default function InviteModal({
  sessionId,
  sessionTitle,
  userPermissions,
  onClose,
}: InviteModalProps) {
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteMessage, setInviteMessage] = useState('');
  const [invites, setInvites] = useState<ChatInvite[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingInvites, setLoadingInvites] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canInvite = userPermissions.canInvite;
  const canManageInvites = userPermissions.canRemoveParticipants;

  useEffect(() => {
    fetchInvites();
  }, [sessionId]);

  const fetchInvites = async () => {
    try {
      setLoadingInvites(true);
      const data = await getSessionInvites(sessionId);
      setInvites(data);
    } catch (err) {
      console.error('Error fetching invites:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch invites');
    } finally {
      setLoadingInvites(false);
    }
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!inviteEmail.trim()) {
      setError('Please enter an email address');
      return;
    }

    if (!isValidEmail(inviteEmail)) {
      setError('Please enter a valid email address');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      await createInvite(sessionId, inviteEmail.trim(), inviteMessage.trim() || undefined);

      // Reset form
      setInviteEmail('');
      setInviteMessage('');

      // Refresh invites list
      await fetchInvites();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send invite');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelInvite = async (inviteId: string) => {
    try {
      await cancelInvite(inviteId);
      await fetchInvites();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to cancel invite');
    }
  };

  const handleDeleteInvite = async (inviteId: string) => {
    try {
      await deleteInvite(inviteId);
      await fetchInvites();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete invite');
    }
  };

  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'accepted':
        return 'bg-green-100 text-green-800';
      case 'declined':
        return 'bg-red-100 text-red-800';
      case 'expired':
        return 'bg-gray-100 text-gray-800';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <Card variant="learning" className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <Users className="w-5 h-5 text-primary-500 mr-2" />
              <H3>Manage Invitations</H3>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>

          <BodyText color="secondary" className="mb-6">
            {sessionTitle}
          </BodyText>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg mb-4">
              <BodyText>{error}</BodyText>
            </div>
          )}

          {/* Send Invite Form */}
          {canInvite && (
            <Card variant="learning" className="mb-6 bg-blue-50 border-blue-200">
              <div className="p-4">
                <div className="flex items-center mb-3">
                  <Mail className="w-4 h-4 text-blue-600 mr-2" />
                  <BodyText className="font-medium text-blue-900">Send New Invitation</BodyText>
                </div>

                <form onSubmit={handleSendInvite} className="space-y-3">
                  <div>
                    <label htmlFor="inviteEmail" className="block text-sm font-medium text-gray-700 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      id="inviteEmail"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="colleague@example.com"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      disabled={loading}
                    />
                  </div>

                  <div>
                    <label htmlFor="inviteMessage" className="block text-sm font-medium text-gray-700 mb-1">
                      Personal Message (Optional)
                    </label>
                    <textarea
                      id="inviteMessage"
                      value={inviteMessage}
                      onChange={(e) => setInviteMessage(e.target.value)}
                      placeholder="Join me in this AI conversation..."
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      disabled={loading}
                    />
                  </div>

                  <Button type="submit" disabled={loading || !inviteEmail.trim()}>
                    <Send className="w-4 h-4 mr-2" />
                    {loading ? 'Sending...' : 'Send Invitation'}
                  </Button>
                </form>
              </div>
            </Card>
          )}

          {!canInvite && (
            <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg mb-6">
              <Caption className="text-yellow-800">
                You don&apos;t have permission to send invitations to this session.
              </Caption>
            </div>
          )}

          {/* Existing Invites */}
          <div>
            <BodyText className="font-medium mb-3">Existing Invitations</BodyText>

            {loadingInvites ? (
              <div className="text-center py-4">
                <BodyText color="secondary">Loading invitations...</BodyText>
              </div>
            ) : invites.length === 0 ? (
              <div className="text-center py-4">
                <Mail className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                <BodyText color="secondary">No invitations sent yet</BodyText>
              </div>
            ) : (
              <div className="space-y-3">
                {invites.map((invite) => (
                  <Card key={invite.id} variant="learning" className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <BodyText className="font-medium">{invite.inviteeEmail}</BodyText>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(invite.status)}`}>
                            {invite.status}
                          </span>
                        </div>

                        <div className="flex items-center text-sm text-gray-500 space-x-4">
                          <span>From: {invite.inviter.email}</span>
                          <span>Sent: {new Date(invite.createdAt).toLocaleDateString()}</span>
                          {invite.expiresAt && (
                            <span>Expires: {new Date(invite.expiresAt).toLocaleDateString()}</span>
                          )}
                        </div>

                        {invite.message && (
                          <Caption color="secondary" className="mt-2 italic">
                            &quot;{invite.message}&quot;
                          </Caption>
                        )}
                      </div>

                      {/* Actions */}
                      {canManageInvites && (
                        <div className="ml-4 flex space-x-2">
                          {invite.status === 'pending' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleCancelInvite(invite.id)}
                              className="text-orange-600 border-orange-300 hover:bg-orange-50"
                            >
                              Cancel
                            </Button>
                          )}

                          {['declined', 'expired', 'cancelled'].includes(invite.status) && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDeleteInvite(invite.id)}
                              className="text-red-600 border-red-300 hover:bg-red-50"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="mt-6 pt-4 border-t border-gray-200">
            <Button variant="outline" onClick={onClose} className="w-full">
              Close
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}