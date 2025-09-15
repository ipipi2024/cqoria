export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  saved: boolean;
}

export interface QueryBranch {
  _id: string;
  userId: string;
  bookId: string;
  parentBranchId: string | null;
  highlightId?: string;
  title: string;
  question: string;
  chatHistory: ChatMessage[];
  status: 'active' | 'resolved' | 'archived';
  createdAt: Date;
  updatedAt: Date;
}

export interface BranchCreationData {
  bookId: string;
  parentBranchId?: string;
  highlightId?: string;
  question: string;
  title?: string;
  contextResponse?: string; // Original response that user is branching from
}

export interface BranchUpdateData {
  title?: string;
  status?: 'active' | 'resolved' | 'archived';
}