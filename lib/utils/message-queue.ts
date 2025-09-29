// import { Types } from 'mongoose';

interface QueuedRequest {
  id: string;
  sessionId: string;
  userId: string;
  message: string;
  timestamp: Date;
  resolve: (response: string) => void;
  reject: (error: Error) => void;
}

class MessageQueue {
  private queues: Map<string, QueuedRequest[]> = new Map();
  private processing: Set<string> = new Set();

  async addRequest(
    sessionId: string,
    userId: string,
    message: string,
    processor: (message: string, context: unknown[]) => Promise<string>,
    getContext: () => Promise<unknown[]>
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const requestId = `${Date.now()}-${Math.random().toString(36).substring(7)}`;

      const queuedRequest: QueuedRequest = {
        id: requestId,
        sessionId,
        userId,
        message,
        timestamp: new Date(),
        resolve,
        reject,
      };

      // Get or create queue for this session
      if (!this.queues.has(sessionId)) {
        this.queues.set(sessionId, []);
      }

      const sessionQueue = this.queues.get(sessionId)!;
      sessionQueue.push(queuedRequest);

      // Process the queue if not already processing
      this.processQueue(sessionId, processor, getContext);
    });
  }

  private async processQueue(
    sessionId: string,
    processor: (message: string, context: unknown[]) => Promise<string>,
    getContext: () => Promise<unknown[]>
  ) {
    if (this.processing.has(sessionId)) {
      return; // Already processing this session
    }

    this.processing.add(sessionId);

    try {
      const queue = this.queues.get(sessionId);
      if (!queue || queue.length === 0) {
        return;
      }

      while (queue.length > 0) {
        const request = queue.shift()!;

        try {
          // Get fresh context for each request
          const context = await getContext();

          // Process the message
          const response = await processor(request.message, context);

          // Resolve the promise
          request.resolve(response);

          // Small delay to prevent overwhelming the system
          await new Promise(resolve => setTimeout(resolve, 100));
        } catch (error) {
          console.error(`Error processing message for session ${sessionId}:`, error);
          request.reject(error instanceof Error ? error : new Error('Processing failed'));
        }
      }
    } finally {
      this.processing.delete(sessionId);

      // Clean up empty queues
      const queue = this.queues.get(sessionId);
      if (queue && queue.length === 0) {
        this.queues.delete(sessionId);
      }
    }
  }

  getQueueStatus(sessionId: string): {
    queueLength: number;
    isProcessing: boolean;
    estimatedWaitTime: number; // in seconds
  } {
    const queue = this.queues.get(sessionId) || [];
    const isProcessing = this.processing.has(sessionId);

    // Estimate 10 seconds per message in queue
    const estimatedWaitTime = queue.length * 10;

    return {
      queueLength: queue.length,
      isProcessing,
      estimatedWaitTime,
    };
  }

  clearSession(sessionId: string) {
    const queue = this.queues.get(sessionId);
    if (queue) {
      // Reject all pending requests
      queue.forEach(request => {
        request.reject(new Error('Session cleared'));
      });
      this.queues.delete(sessionId);
    }
    this.processing.delete(sessionId);
  }
}

// Global message queue instance
export const messageQueue = new MessageQueue();