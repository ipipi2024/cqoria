// import { Document } from 'mongoose';

export interface QueryBranchData {
  _id: string;
  userId: string;
  bookId: string;
  parentBranchId: string | null;
  highlightId?: string;
  title: string;
  question: string;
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

export interface BranchWithChildren extends QueryBranchData {
  children: BranchWithChildren[];
}

export function buildBranchTree(branches: QueryBranchData[]): BranchWithChildren[] {
  // Create a map of all branches with empty children arrays
  const branchMap = new Map<string, BranchWithChildren>();

  branches.forEach(branch => {
    branchMap.set(branch._id, {
      ...branch,
      children: []
    });
  });

  const rootBranches: BranchWithChildren[] = [];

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
      }
    }
  });

  return rootBranches;
}

export function flattenBranchTree(branches: BranchWithChildren[]): QueryBranchData[] {
  const result: QueryBranchData[] = [];

  function traverse(branch: BranchWithChildren) {
    result.push({
      _id: branch._id,
      userId: branch.userId,
      bookId: branch.bookId,
      parentBranchId: branch.parentBranchId,
      highlightId: branch.highlightId,
      title: branch.title,
      question: branch.question,
      chatHistory: branch.chatHistory,
      status: branch.status,
      createdAt: branch.createdAt,
      updatedAt: branch.updatedAt,
    });

    branch.children.forEach(traverse);
  }

  branches.forEach(traverse);
  return result;
}

export function findBranchPath(branches: BranchWithChildren[], targetId: string): QueryBranchData[] {
  const path: QueryBranchData[] = [];

  function search(branch: BranchWithChildren): boolean {
    path.push({
      _id: branch._id,
      userId: branch.userId,
      bookId: branch.bookId,
      parentBranchId: branch.parentBranchId,
      highlightId: branch.highlightId,
      title: branch.title,
      question: branch.question,
      chatHistory: branch.chatHistory,
      status: branch.status,
      createdAt: branch.createdAt,
      updatedAt: branch.updatedAt,
    });

    if (branch._id === targetId) {
      return true;
    }

    for (const child of branch.children) {
      if (search(child)) {
        return true;
      }
    }

    path.pop();
    return false;
  }

  for (const branch of branches) {
    if (search(branch)) {
      return path;
    }
  }

  return [];
}

export function getBranchDepth(branches: BranchWithChildren[], branchId: string): number {
  const path = findBranchPath(branches, branchId);
  return path.length - 1; // -1 because depth starts at 0
}

export function countTotalBranches(branches: BranchWithChildren[]): number {
  return flattenBranchTree(branches).length;
}