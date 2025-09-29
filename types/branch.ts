export interface ChatMessage {
  _id?: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  saved: boolean;
  user?: {
    id: string;
    name?: string;
    email: string;
    image?: string;
  };
}

export interface QueryBranch {
  _id: string;
  userId: string;
  bookId: string;
  parentBranchId: string | null;
  title: string;
  prompt: string;
  chatHistory: ChatMessage[];
  status: 'active' | 'resolved' | 'archived';
  createdAt: Date;
  updatedAt: Date;
}

export interface BranchCreationData {
  bookId?: string;
  parentBranchId?: string;
  prompt: string;
  title: string;
  contextResponse?: string; // Original response that user is branching from
}

export interface BranchUpdateData {
  title?: string;
  status?: 'active' | 'resolved' | 'archived';
}