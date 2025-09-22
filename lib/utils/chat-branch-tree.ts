export interface ChatBranchData {
  _id: string;
  userId: string;
  sessionId: string;
  parentBranchId: string | null;
  title: string;
  prompt: string;
  chatHistory: Array<{
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    saved: boolean;
  }>;
  status: 'active' | 'resolved' | 'archived';
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatBranchWithChildren extends ChatBranchData {
  children: ChatBranchWithChildren[];
}

export function buildChatBranchTree(branches: ChatBranchData[]): ChatBranchWithChildren[] {
  // Create a map of all branches with empty children arrays
  const branchMap = new Map<string, ChatBranchWithChildren>();

  branches.forEach(branch => {
    branchMap.set(branch._id, {
      ...branch,
      children: []
    });
  });

  const rootBranches: ChatBranchWithChildren[] = [];

  // Build the tree structure
  branches.forEach(branch => {
    const branchWithChildren = branchMap.get(branch._id)!;

    if (branch.parentBranchId === null) {
      // Root branch
      rootBranches.push(branchWithChildren);
    } else {
      // Child branch - add to parent's children array
      const parent = branchMap.get(branch.parentBranchId);
      if (parent) {
        parent.children.push(branchWithChildren);
      } else {
        // If parent is not found, treat as root (orphaned branch)
        console.warn(`Parent branch ${branch.parentBranchId} not found for branch ${branch._id}`);
        rootBranches.push(branchWithChildren);
      }
    }
  });

  return rootBranches;
}