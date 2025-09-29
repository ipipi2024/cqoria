'use client';

import { useState, useEffect } from 'react';
import { Clock, Users } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Caption } from '@/components/ui/typography';

interface QueueStatusProps {
  sessionId: string;
  isShared: boolean;
  isVisible: boolean;
}

interface QueueData {
  queueLength: number;
  isProcessing: boolean;
  estimatedWaitTime: number;
}

export default function QueueStatus({ sessionId, isShared, isVisible }: QueueStatusProps) {
  const [queueData, setQueueData] = useState<QueueData | null>(null);
  // const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isShared || !isVisible) {
      setQueueData(null);
      return;
    }

    const fetchQueueStatus = async () => {
      try {
        // setLoading(true);
        const response = await fetch(`/api/sessions/${sessionId}/queue`);
        if (response.ok) {
          const data = await response.json();
          setQueueData(data.data);
        }
      } catch (error) {
        console.error('Error fetching queue status:', error);
      } finally {
        // setLoading(false);
      }
    };

    fetchQueueStatus();

    // Poll queue status every 5 seconds when visible
    const interval = setInterval(fetchQueueStatus, 5000);

    return () => clearInterval(interval);
  }, [sessionId, isShared, isVisible]);

  if (!isShared || !isVisible || !queueData) {
    return null;
  }

  if (queueData.queueLength === 0 && !queueData.isProcessing) {
    return null;
  }

  return (
    <Card variant="learning" className="mb-4 bg-yellow-50 border-yellow-200">
      <div className="p-3">
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1">
            {queueData.isProcessing ? (
              <div className="w-3 h-3 border border-yellow-500 border-t-transparent rounded-full animate-spin" />
            ) : (
              <Clock className="w-4 h-4 text-yellow-600" />
            )}
            <Caption className="text-yellow-900 font-medium">
              {queueData.isProcessing ? 'AI Processing...' : 'Message Queue'}
            </Caption>
          </div>

          {queueData.queueLength > 0 && (
            <div className="flex items-center space-x-1">
              <Users className="w-3 h-3 text-yellow-600" />
              <Caption color="secondary">
                {queueData.queueLength} message{queueData.queueLength !== 1 ? 's' : ''} queued
              </Caption>
            </div>
          )}

          {queueData.estimatedWaitTime > 0 && (
            <Caption color="secondary">
              Est. wait: {Math.ceil(queueData.estimatedWaitTime / 60)} min
            </Caption>
          )}
        </div>

        {queueData.isProcessing && (
          <Caption color="secondary" className="mt-1">
            Another participant is currently chatting with the AI. Your message will be processed next.
          </Caption>
        )}
      </div>
    </Card>
  );
}