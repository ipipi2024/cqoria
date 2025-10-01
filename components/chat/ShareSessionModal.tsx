'use client';

import { useState } from 'react';
import { X, Share, Users, Settings, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { H3, BodyText, Caption } from '@/components/ui/typography';
import {
  enableSessionSharing,
  disableSessionSharing,
  updateShareSettings,
  type ShareSettings,
  type SessionPermissions,
} from '@/lib/api/chat-sharing';

interface ShareSessionModalProps {
  sessionId: string;
  sessionTitle: string;
  isShared: boolean;
  shareSettings?: ShareSettings;
  userPermissions: SessionPermissions;
  onClose: () => void;
  onSharedStateChange: (isShared: boolean, shareSettings?: ShareSettings) => void;
}

export default function ShareSessionModal({
  sessionId,
  sessionTitle,
  isShared,
  shareSettings,
  userPermissions,
  onClose,
  onSharedStateChange,
}: ShareSessionModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<ShareSettings>(
    shareSettings || {
      allowInvites: true,
      maxParticipants: 10,
      participantPermissions: {
        canInviteOthers: false,
        canModifySession: false,
      },
    }
  );
  const [copiedLink, setCopiedLink] = useState(false);

  const canModify = userPermissions.role === 'owner';

  const handleEnableSharing = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await enableSessionSharing(sessionId, settings);
      onSharedStateChange(true, result.shareSettings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to enable sharing');
    } finally {
      setLoading(false);
    }
  };

  const handleDisableSharing = async () => {
    try {
      setLoading(true);
      setError(null);

      await disableSessionSharing(sessionId);
      onSharedStateChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to disable sharing');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateSettings = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await updateShareSettings(sessionId, settings);
      onSharedStateChange(true, result.shareSettings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update settings');
    } finally {
      setLoading(false);
    }
  };

  const copyShareLink = async () => {
    const shareUrl = `${window.location.origin}/chat/${sessionId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch (err) {
      setError('Failed to copy link to clipboard');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <Card variant="learning" className="w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <Share className="w-5 h-5 text-primary-500 mr-2" />
              <H3>Share Session</H3>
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

          {!isShared ? (
            /* Enable Sharing */
            <div className="space-y-4">
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 p-4 rounded-lg">
                <div className="flex items-center mb-2">
                  <Users className="w-4 h-4 text-blue-600 dark:text-blue-400 mr-2" />
                  <BodyText className="font-medium text-blue-900 dark:text-blue-100">
                    Enable Collaborative Chat
                  </BodyText>
                </div>
                <Caption color="secondary">
                  Allow others to join this chat session and participate in the conversation with the AI.
                </Caption>
              </div>

              {canModify && (
                <>
                  {/* Settings */}
                  <div className="space-y-3">
                    <div className="flex items-center">
                      <Settings className="w-4 h-4 text-gray-500 mr-2" />
                      <BodyText className="font-medium">Sharing Settings</BodyText>
                    </div>

                    <div className="space-y-3 pl-6">
                      <label className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={settings.allowInvites}
                          onChange={(e) =>
                            setSettings({ ...settings, allowInvites: e.target.checked })
                          }
                          className="rounded border-gray-300 dark:border-gray-600 dark:bg-gray-700 text-primary-600 dark:checked:bg-primary-500 dark:checked:border-primary-500 focus:ring-primary-500 dark:focus:ring-offset-gray-800"
                        />
                        <Caption>Allow participants to send invites</Caption>
                      </label>

                      <div>
                        <Caption className="block mb-1">Maximum participants</Caption>
                        <select
                          value={settings.maxParticipants}
                          onChange={(e) =>
                            setSettings({ ...settings, maxParticipants: Number(e.target.value) })
                          }
                          className="block w-32 px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                        >
                          {[2, 5, 10, 15, 20, 25, 30, 50].map((num) => (
                            <option key={num} value={num}>
                              {num}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <Caption className="block mb-2">Default participant permissions</Caption>
                        <div className="space-y-2 pl-4">
                          <label className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              checked={settings.participantPermissions.canInviteOthers}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  participantPermissions: {
                                    ...settings.participantPermissions,
                                    canInviteOthers: e.target.checked,
                                  },
                                })
                              }
                              className="rounded border-gray-300 dark:border-gray-600 dark:bg-gray-700 text-primary-600 dark:checked:bg-primary-500 dark:checked:border-primary-500 focus:ring-primary-500 dark:focus:ring-offset-gray-800"
                            />
                            <Caption>Can invite others</Caption>
                          </label>
                          <label className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              checked={settings.participantPermissions.canModifySession}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  participantPermissions: {
                                    ...settings.participantPermissions,
                                    canModifySession: e.target.checked,
                                  },
                                })
                              }
                              className="rounded border-gray-300 dark:border-gray-600 dark:bg-gray-700 text-primary-600 dark:checked:bg-primary-500 dark:checked:border-primary-500 focus:ring-primary-500 dark:focus:ring-offset-gray-800"
                            />
                            <Caption>Can modify session settings</Caption>
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex space-x-3">
                    <Button onClick={handleEnableSharing} disabled={loading} className="flex-1">
                      {loading ? 'Enabling...' : 'Enable Sharing'}
                    </Button>
                    <Button variant="outline" onClick={onClose}>
                      Cancel
                    </Button>
                  </div>
                </>
              )}

              {!canModify && (
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 p-3 rounded-lg">
                  <Caption className="text-yellow-800 dark:text-yellow-200">
                    Only the session owner can enable sharing.
                  </Caption>
                </div>
              )}
            </div>
          ) : (
            /* Manage Sharing */
            <div className="space-y-4">
              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 p-4 rounded-lg">
                <div className="flex items-center mb-2">
                  <Users className="w-4 h-4 text-green-600 dark:text-green-400 mr-2" />
                  <BodyText className="font-medium text-green-900 dark:text-green-100">
                    Sharing Enabled
                  </BodyText>
                </div>
                <Caption color="secondary">
                  This session is shared and others can participate in the conversation.
                </Caption>
              </div>

              {/* Share Link */}
              <div className="space-y-2">
                <Caption className="font-medium">Share Link</Caption>
                <div className="flex space-x-2">
                  <Button variant="outline" onClick={copyShareLink} className="flex-1">
                    <Copy className="w-4 h-4 mr-2" />
                    {copiedLink ? (
                      <>
                        <Check className="w-4 h-4 mr-1" />
                        Copied!
                      </>
                    ) : (
                      'Copy Link'
                    )}
                  </Button>
                </div>
              </div>

              {canModify && shareSettings && (
                <>
                  {/* Current Settings */}
                  <div className="space-y-3">
                    <div className="flex items-center">
                      <Settings className="w-4 h-4 text-gray-500 mr-2" />
                      <BodyText className="font-medium">Current Settings</BodyText>
                    </div>

                    <div className="space-y-3 pl-6">
                      <label className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={settings.allowInvites}
                          onChange={(e) =>
                            setSettings({ ...settings, allowInvites: e.target.checked })
                          }
                          className="rounded border-gray-300 dark:border-gray-600 dark:bg-gray-700 text-primary-600 dark:checked:bg-primary-500 dark:checked:border-primary-500 focus:ring-primary-500 dark:focus:ring-offset-gray-800"
                        />
                        <Caption>Allow participants to send invites</Caption>
                      </label>

                      <div>
                        <Caption className="block mb-1">Maximum participants</Caption>
                        <select
                          value={settings.maxParticipants}
                          onChange={(e) =>
                            setSettings({ ...settings, maxParticipants: Number(e.target.value) })
                          }
                          className="block w-32 px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                        >
                          {[2, 5, 10, 15, 20, 25, 30, 50].map((num) => (
                            <option key={num} value={num}>
                              {num}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="flex space-x-3">
                    <Button onClick={handleUpdateSettings} disabled={loading} className="flex-1">
                      {loading ? 'Updating...' : 'Update Settings'}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleDisableSharing}
                      disabled={loading}
                      className="text-red-600 border-red-300 hover:bg-red-50"
                    >
                      Disable Sharing
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}