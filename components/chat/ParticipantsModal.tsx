'use client';

import { useState, useEffect } from 'react';
import { X, Users, Crown, Shield, User, Settings, UserMinus, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { H3, BodyText, Caption } from '@/components/ui/typography';
import {
  getSessionParticipants,
  updateParticipant,
  removeParticipant,
  leaveSession,
  type ChatParticipant,
  type SessionPermissions,
} from '@/lib/api/chat-sharing';

interface ParticipantsModalProps {
  sessionId: string;
  sessionTitle: string;
  userPermissions: SessionPermissions;
  currentUserEmail: string;
  onClose: () => void;
  onLeaveSession?: () => void;
}

export default function ParticipantsModal({
  sessionId,
  sessionTitle,
  userPermissions,
  currentUserEmail,
  onClose,
  onLeaveSession,
}: ParticipantsModalProps) {
  const [participants, setParticipants] = useState<ChatParticipant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const canManageParticipants = userPermissions.canRemoveParticipants;
  const isOwner = userPermissions.role === 'owner';

  useEffect(() => {
    fetchParticipants();
  }, [sessionId]);

  const fetchParticipants = async () => {
    try {
      setLoading(true);
      const data = await getSessionParticipants(sessionId);
      setParticipants(data);
    } catch (err) {
      console.error('Error fetching participants:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch participants');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRole = async (participantId: string, newRole: 'admin' | 'member') => {
    try {
      setActionLoading(participantId);
      await updateParticipant(sessionId, participantId, { role: newRole });
      await fetchParticipants();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update participant role');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRemoveParticipant = async (participantId: string) => {
    try {
      setActionLoading(participantId);
      await removeParticipant(sessionId, participantId);
      await fetchParticipants();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove participant');
    } finally {
      setActionLoading(null);
    }
  };

  const handleLeaveSession = async () => {
    const currentParticipant = participants.find(p => p.user.email === currentUserEmail);
    if (!currentParticipant) return;

    try {
      setActionLoading(currentParticipant.id);
      await leaveSession(sessionId, currentParticipant.id);
      onLeaveSession?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to leave session');
      setActionLoading(null);
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'owner':
        return <Crown className="w-4 h-4 text-yellow-600 dark:text-yellow-400" />;
      case 'admin':
        return <Shield className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
      case 'member':
        return <User className="w-4 h-4 text-gray-600 dark:text-gray-400" />;
      default:
        return <User className="w-4 h-4 text-gray-600 dark:text-gray-400" />;
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'owner':
        return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200';
      case 'admin':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200';
      case 'member':
        return 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200';
      default:
        return 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200';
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
              <H3>Session Participants</H3>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>

          <BodyText color="secondary" className="mb-6">
            {sessionTitle}
          </BodyText>

          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-200 p-3 rounded-lg mb-4">
              <BodyText>{error}</BodyText>
            </div>
          )}

          {/* Participants List */}
          {loading ? (
            <div className="text-center py-8">
              <BodyText color="secondary">Loading participants...</BodyText>
            </div>
          ) : participants.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
              <BodyText color="secondary">No participants found</BodyText>
            </div>
          ) : (
            <div className="space-y-3">
              {participants.map((participant) => {
                const isCurrentUser = participant.user.email === currentUserEmail;
                const canModifyThisParticipant = canManageParticipants &&
                  participant.role !== 'owner' &&
                  !isCurrentUser;

                return (
                  <Card key={participant.id} variant="learning" className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        {/* Avatar */}
                        <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
                          {participant.user.image ? (
                            <img
                              src={participant.user.image}
                              alt={participant.user.name || participant.user.email}
                              className="w-10 h-10 rounded-full"
                            />
                          ) : (
                            <span className="text-primary-600 font-medium">
                              {(participant.user.name || participant.user.email).charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>

                        {/* User Info */}
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <BodyText className="font-medium">
                              {participant.user.name || participant.user.email}
                              {isCurrentUser && (
                                <span className="text-sm text-gray-500 ml-1">(You)</span>
                              )}
                            </BodyText>
                            <div className="flex items-center space-x-1">
                              {getRoleIcon(participant.role)}
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRoleColor(participant.role)}`}>
                                {participant.role}
                              </span>
                            </div>
                          </div>

                          <Caption color="secondary">
                            {participant.user.email}
                          </Caption>

                          <Caption color="secondary" className="text-xs">
                            Joined: {new Date(participant.joinedAt).toLocaleDateString()}
                          </Caption>

                          {/* Permissions */}
                          {participant.role !== 'owner' && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {participant.permissions.canInviteOthers && (
                                <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-200 px-2 py-1 rounded">
                                  Can invite
                                </span>
                              )}
                              {participant.permissions.canModifySession && (
                                <span className="text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-200 px-2 py-1 rounded">
                                  Can modify
                                </span>
                              )}
                              {participant.permissions.canRemoveParticipants && (
                                <span className="text-xs bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-200 px-2 py-1 rounded">
                                  Can remove others
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center space-x-2">
                        {/* Role Management (for admins/owners) */}
                        {canModifyThisParticipant && (
                          <div className="flex items-center space-x-1">
                            <select
                              value={participant.role}
                              onChange={(e) => handleUpdateRole(participant.id, e.target.value as 'admin' | 'member')}
                              disabled={actionLoading === participant.id}
                              className="text-xs border border-gray-300 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-primary-500"
                            >
                              <option value="member">Member</option>
                              <option value="admin">Admin</option>
                            </select>
                          </div>
                        )}

                        {/* Remove participant */}
                        {canModifyThisParticipant && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleRemoveParticipant(participant.id)}
                            disabled={actionLoading === participant.id}
                            className="text-red-600 border-red-300 hover:bg-red-50"
                          >
                            <UserMinus className="w-3 h-3" />
                          </Button>
                        )}

                        {/* Leave session (for current user, non-owner) */}
                        {isCurrentUser && participant.role !== 'owner' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleLeaveSession}
                            disabled={actionLoading === participant.id}
                            className="text-orange-600 border-orange-300 hover:bg-orange-50"
                          >
                            <LogOut className="w-3 h-3 mr-1" />
                            Leave
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Footer */}
          <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700 flex justify-between">
            <div className="text-sm text-gray-500 dark:text-gray-400">
              {participants.length} participant{participants.length !== 1 ? 's' : ''}
            </div>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}