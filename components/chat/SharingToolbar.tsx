'use client';

import { useState } from 'react';
import { Share, Users, Mail, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Caption } from '@/components/ui/typography';
import ShareSessionModal from './ShareSessionModal';
import InviteModal from './InviteModal';
import ParticipantsModal from './ParticipantsModal';
import { useSession } from 'next-auth/react';
import type { SessionPermissions, ShareSettings } from '@/lib/api/chat-sharing';

interface SharingToolbarProps {
  sessionId: string;
  sessionTitle: string;
  isShared: boolean;
  shareSettings?: ShareSettings;
  userPermissions: SessionPermissions;
  onSharedStateChange?: (isShared: boolean, shareSettings?: ShareSettings) => void;
  onLeaveSession?: () => void;
}

export default function SharingToolbar({
  sessionId,
  sessionTitle,
  isShared,
  shareSettings,
  userPermissions,
  onSharedStateChange,
  onLeaveSession,
}: SharingToolbarProps) {
  const { data: session } = useSession();
  const [activeModal, setActiveModal] = useState<'share' | 'invite' | 'participants' | null>(null);

  const canShare = userPermissions.role === 'owner';
  const canInvite = userPermissions.canInvite;
  const canViewParticipants = userPermissions.canRead;

  if (!isShared && !canShare) {
    return null; // Don't show toolbar if session isn't shared and user can't share
  }

  return (
    <>
      <Card variant="learning" className="mb-4 bg-blue-50 border-blue-200">
        <div className="p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              {isShared ? (
                <>
                  <Users className="w-4 h-4 text-blue-600" />
                  <Caption className="text-blue-900 font-medium">
                    Shared Session
                  </Caption>
                  <Caption color="secondary">
                    Collaborative chat with AI
                  </Caption>
                </>
              ) : (
                <>
                  <Share className="w-4 h-4 text-blue-600" />
                  <Caption className="text-blue-900 font-medium">
                    Private Session
                  </Caption>
                  <Caption color="secondary">
                    Only you can access this chat
                  </Caption>
                </>
              )}
            </div>

            <div className="flex items-center space-x-2">
              {isShared && canViewParticipants && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveModal('participants')}
                  className="text-blue-600 border-blue-300 hover:bg-blue-50"
                >
                  <Users className="w-3 h-3 mr-1" />
                  Participants
                </Button>
              )}

              {isShared && canInvite && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveModal('invite')}
                  className="text-blue-600 border-blue-300 hover:bg-blue-50"
                >
                  <Mail className="w-3 h-3 mr-1" />
                  Invite
                </Button>
              )}

              {canShare && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveModal('share')}
                  className="text-blue-600 border-blue-300 hover:bg-blue-50"
                >
                  <Settings className="w-3 h-3 mr-1" />
                  {isShared ? 'Manage' : 'Share'}
                </Button>
              )}
            </div>
          </div>

          {isShared && shareSettings && (
            <div className="mt-2 flex items-center space-x-4 text-xs text-gray-600">
              <span>Max: {shareSettings.maxParticipants} participants</span>
              {shareSettings.allowInvites && <span>• Invites allowed</span>}
              {shareSettings.participantPermissions.canInviteOthers && <span>• Members can invite</span>}
            </div>
          )}
        </div>
      </Card>

      {/* Modals */}
      {activeModal === 'share' && (
        <ShareSessionModal
          sessionId={sessionId}
          sessionTitle={sessionTitle}
          isShared={isShared}
          shareSettings={shareSettings}
          userPermissions={userPermissions}
          onClose={() => setActiveModal(null)}
          onSharedStateChange={(newIsShared, newShareSettings) => {
            onSharedStateChange?.(newIsShared, newShareSettings);
            setActiveModal(null);
          }}
        />
      )}

      {activeModal === 'invite' && (
        <InviteModal
          sessionId={sessionId}
          sessionTitle={sessionTitle}
          userPermissions={userPermissions}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'participants' && session?.user?.email && (
        <ParticipantsModal
          sessionId={sessionId}
          sessionTitle={sessionTitle}
          userPermissions={userPermissions}
          currentUserEmail={session.user.email}
          onClose={() => setActiveModal(null)}
          onLeaveSession={() => {
            setActiveModal(null);
            onLeaveSession?.();
          }}
        />
      )}
    </>
  );
}