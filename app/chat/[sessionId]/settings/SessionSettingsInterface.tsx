'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Share, Users, Mail, Settings as SettingsIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { H2, H3, BodyText, Caption } from '@/components/ui/typography';
import ShareSessionModal from '@/components/chat/ShareSessionModal';
import InviteModal from '@/components/chat/InviteModal';
import ParticipantsModal from '@/components/chat/ParticipantsModal';
import { useSession } from 'next-auth/react';
import type { SessionPermissions, ShareSettings } from '@/lib/api/chat-sharing';

interface ChatSession {
  id: string;
  userId: string;
  title: string;
  description: string;
  status: string;
  isShared?: boolean;
  shareSettings?: ShareSettings;
  userPermissions?: SessionPermissions;
  createdAt: string;
  updatedAt: string;
}

interface SessionSettingsInterfaceProps {
  session: ChatSession;
}

export default function SessionSettingsInterface({
  session,
}: SessionSettingsInterfaceProps) {
  const router = useRouter();
  const { data: authSession } = useSession();
  const [activeModal, setActiveModal] = useState<'share' | 'invite' | 'participants' | null>(null);
  const [sessionState, setSessionState] = useState(session);

  const handleSharedStateChange = (isShared: boolean, shareSettings?: ShareSettings) => {
    setSessionState(prev => ({
      ...prev,
      isShared,
      shareSettings,
    }));
  };

  const handleLeaveSession = () => {
    router.push('/chat/sessions');
  };

  const canShare = sessionState.userPermissions?.role === 'owner';
  const canInvite = sessionState.userPermissions?.canInvite;
  const canViewParticipants = sessionState.userPermissions?.canRead;

  return (
    <div className="min-h-screen bg-learning-cream dark:bg-gray-900 transition-colors duration-300">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Header with Back Button */}
        <div className="mb-6 flex items-center space-x-4">
          <button
            onClick={() => router.push(`/chat/${session.id}`)}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors duration-200"
            title="Back to Chat"
          >
            <ArrowLeft className="w-6 h-6 text-gray-600 dark:text-gray-400" />
          </button>
          <div>
            <H2 className="text-gray-900 dark:text-gray-100">Session Settings</H2>
            <Caption color="secondary">{sessionState.title}</Caption>
          </div>
        </div>

        {/* Settings Sections */}
        <div className="space-y-6">
          {/* Sharing Settings */}
          <Card variant="learning" className="p-6">
            <div className="flex items-center mb-4">
              <Share className="w-5 h-5 text-primary-500 mr-2" />
              <H3>Sharing & Collaboration</H3>
            </div>

            <div className="space-y-4">
              {/* Current Status */}
              <div className={`p-4 rounded-lg border ${
                sessionState.isShared
                  ? 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800'
                  : 'bg-gray-50 border-gray-200 dark:bg-gray-800/50 dark:border-gray-700'
              }`}>
                <div className="flex items-center mb-2">
                  {sessionState.isShared ? (
                    <>
                      <Users className="w-4 h-4 text-green-600 dark:text-green-400 mr-2" />
                      <BodyText className="font-medium text-green-900 dark:text-green-100">
                        Shared Session
                      </BodyText>
                    </>
                  ) : (
                    <>
                      <SettingsIcon className="w-4 h-4 text-gray-600 dark:text-gray-400 mr-2" />
                      <BodyText className="font-medium text-gray-900 dark:text-gray-100">
                        Private Session
                      </BodyText>
                    </>
                  )}
                </div>
                <Caption color="secondary">
                  {sessionState.isShared
                    ? 'This session is shared and others can participate in the conversation.'
                    : 'Only you can access this chat session.'}
                </Caption>
              </div>

              {/* Sharing Actions */}
              <div className="flex flex-wrap gap-3">
                {sessionState.isShared && canViewParticipants && (
                  <Button
                    variant="outline"
                    onClick={() => setActiveModal('participants')}
                    className="flex items-center"
                  >
                    <Users className="w-4 h-4 mr-2" />
                    View Participants
                  </Button>
                )}

                {sessionState.isShared && canInvite && (
                  <Button
                    variant="outline"
                    onClick={() => setActiveModal('invite')}
                    className="flex items-center"
                  >
                    <Mail className="w-4 h-4 mr-2" />
                    Invite Members
                  </Button>
                )}

                {canShare && (
                  <Button
                    onClick={() => setActiveModal('share')}
                    className="flex items-center"
                  >
                    <SettingsIcon className="w-4 h-4 mr-2" />
                    {sessionState.isShared ? 'Manage Sharing' : 'Enable Sharing'}
                  </Button>
                )}
              </div>

              {/* Share Settings Info */}
              {sessionState.isShared && sessionState.shareSettings && (
                <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                  <Caption className="font-medium text-blue-900 dark:text-blue-100 mb-2">
                    Current Settings
                  </Caption>
                  <div className="space-y-1 text-xs text-blue-800 dark:text-blue-200">
                    <div>• Max participants: {sessionState.shareSettings.maxParticipants}</div>
                    {sessionState.shareSettings.allowInvites && <div>• Invites allowed</div>}
                    {sessionState.shareSettings.participantPermissions.canInviteOthers && (
                      <div>• Members can invite others</div>
                    )}
                    {sessionState.shareSettings.participantPermissions.canModifySession && (
                      <div>• Members can modify session</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Session Information */}
          <Card variant="learning" className="p-6">
            <div className="flex items-center mb-4">
              <SettingsIcon className="w-5 h-5 text-primary-500 mr-2" />
              <H3>Session Information</H3>
            </div>

            <div className="space-y-3">
              <div>
                <Caption className="font-medium text-gray-700 dark:text-gray-300">Title</Caption>
                <BodyText>{sessionState.title}</BodyText>
              </div>

              {sessionState.description && (
                <div>
                  <Caption className="font-medium text-gray-700 dark:text-gray-300">Description</Caption>
                  <BodyText>{sessionState.description}</BodyText>
                </div>
              )}

              <div>
                <Caption className="font-medium text-gray-700 dark:text-gray-300">Your Role</Caption>
                <BodyText className="capitalize">
                  {sessionState.userPermissions?.role || 'N/A'}
                </BodyText>
              </div>

              <div>
                <Caption className="font-medium text-gray-700 dark:text-gray-300">Created</Caption>
                <BodyText>
                  {new Date(sessionState.createdAt).toLocaleString()}
                </BodyText>
              </div>

              <div>
                <Caption className="font-medium text-gray-700 dark:text-gray-300">Last Updated</Caption>
                <BodyText>
                  {new Date(sessionState.updatedAt).toLocaleString()}
                </BodyText>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Modals */}
      {activeModal === 'share' && sessionState.userPermissions && (
        <ShareSessionModal
          sessionId={sessionState.id}
          sessionTitle={sessionState.title}
          isShared={sessionState.isShared || false}
          shareSettings={sessionState.shareSettings}
          userPermissions={sessionState.userPermissions}
          onClose={() => setActiveModal(null)}
          onSharedStateChange={(newIsShared, newShareSettings) => {
            handleSharedStateChange(newIsShared, newShareSettings);
            setActiveModal(null);
          }}
        />
      )}

      {activeModal === 'invite' && sessionState.userPermissions && (
        <InviteModal
          sessionId={sessionState.id}
          sessionTitle={sessionState.title}
          userPermissions={sessionState.userPermissions}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'participants' && authSession?.user?.email && sessionState.userPermissions && (
        <ParticipantsModal
          sessionId={sessionState.id}
          sessionTitle={sessionState.title}
          userPermissions={sessionState.userPermissions}
          currentUserEmail={authSession.user.email}
          onClose={() => setActiveModal(null)}
          onLeaveSession={() => {
            setActiveModal(null);
            handleLeaveSession();
          }}
        />
      )}
    </div>
  );
}
