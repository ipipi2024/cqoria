# CQORIA Highlighting & Knowledge Branching Feature Implementation Plan

## Executive Summary

This document outlines the implementation plan for CQORIA's core highlighting and knowledge branching feature. Based on analysis of the existing codebase, this feature will integrate seamlessly with the current PDF reading system, authentication flow, and database architecture.

## Current Codebase Analysis

### Existing Architecture
- **Framework**: Next.js 15 with TypeScript and Tailwind CSS
- **Authentication**: NextAuth.js with email magic links
- **Database**: MongoDB with Mongoose ODM
- **PDF Handling**: react-pdf library with optimized single-page rendering
- **File Storage**: Firebase integration for PDF storage
- **UI Components**: Custom React components with Lucide icons

### Key Existing Components
- `PDFViewer` (`components/pdf-viewer.tsx`): Main PDF reading interface
- `PDFDocument` (`components/pdf-document.tsx`): Core PDF rendering component
- `Book` model (`models/Book.ts`): Already includes highlights array structure
- Book routes (`app/books/[id]/page.tsx`): Server-side book fetching
- Authentication system: Complete email-based auth flow

### Database Foundation
The existing `Book` schema supports highlights, but needs enhancement for multiple questions per highlight:

**Enhanced Highlight Structure:**
```typescript
highlights: [{
  _id: ObjectId,               // Unique highlight ID
  page: Number,
  text: String,
  position: { x, y, width, height },
  color: String,
  note: String,
  questions: [{               // NEW: Array of questions from this highlight
    _id: ObjectId,
    question: String,
    branchId: ObjectId,       // Links to the QueryBranch this question created
    createdAt: Date,
    isCustom: Boolean         // true for user-typed questions, false for AI-suggested
  }],
  createdAt: Date
}]
```

## Feature Implementation Plan

### 1. Text Selection & Highlighting System

#### 1.1 Text Selection Enhancement
**Files to modify:**
- `components/pdf-document.tsx` - Add text selection handling
- `components/pdf-viewer.tsx` - Add highlight management state

**Implementation:**
- Utilize react-pdf's built-in text layer for accurate text selection
- Implement mouse/touch event handlers for text highlighting
- Store selection coordinates relative to PDF page dimensions
- Add visual highlight overlays using absolute positioning

#### 1.2 Highlight Storage
**New API endpoints:**
- `POST /api/books/[id]/highlights` - Create new highlight
- `PUT /api/books/[id]/highlights/[highlightId]` - Update highlight
- `DELETE /api/books/[id]/highlights/[highlightId]` - Delete highlight

**Database:** Leverages existing `highlights` array in Book model

### 2. Question Suggestion System

#### 2.1 LLM Integration
**New service file:** `lib/llm/groq-client.ts`
```typescript
// Groq API integration for cost-effective LLM queries
export async function generateQuestions(highlightedText: string): Promise<string[]>
export async function chatWithLLM(messages: ChatMessage[]): Promise<string>
```

#### 2.2 Question UI Component
**New component:** `components/highlight-actions.tsx`
- Displays 3 AI-suggested questions based on highlighted text
- Allows multiple question selection (checkboxes for AI suggestions)
- Provides custom question input field with "Add Question" button
- Shows existing questions for the highlight (with ability to create more)
- Integrates with existing UI design patterns

### 3. Knowledge Branching System

#### 3.1 New Database Models

**Query Branch Model** (`models/QueryBranch.ts`):
```typescript
{
  _id: ObjectId,
  userId: ObjectId,
  bookId: ObjectId,
  parentBranchId: ObjectId | null, // null for root branches, ObjectId for child branches
  highlightId?: ObjectId,          // Link to original highlight (for root branches)
  questionId?: ObjectId,           // NEW: Links to specific question in highlight's questions array
  title: String,                   // Auto-generated from question
  question: String,                // Original question (duplicated for easy access)
  chatHistory: [{
    role: 'user' | 'assistant',
    content: String,
    timestamp: Date,
    saved: Boolean                 // User can choose which responses to save
  }],
  status: 'active' | 'resolved' | 'archived',
  createdAt: Date,
  updatedAt: Date
}
```

**Navigation Logic:**
Instead of a separate navigation model, we use simple parent-child relationships:
- Root branches have `parentBranchId: null`
- Child branches have `parentBranchId: ObjectId` pointing to their parent
- Tree structure is built dynamically from these relationships

**Benefits of Multiple Questions per Highlight:**
- **Comprehensive Exploration**: Users can ask multiple questions about the same concept
- **Question History**: See what's already been asked to avoid duplication
- **Flexible Learning**: Choose which aspects to explore based on current learning goals
- **Better Organization**: All related questions grouped under their source highlight
- **Progressive Understanding**: Build knowledge incrementally with related questions

**Example Database Queries:**
```typescript
// Get all root branches for a book
const rootBranches = await QueryBranch.find({
  bookId: bookId,
  parentBranchId: null
});

// Get all children of a specific branch
const childBranches = await QueryBranch.find({
  parentBranchId: branchId
});

// Get complete branch tree (for tree visualization)
const allBranches = await QueryBranch.find({ bookId: bookId });
// Then build tree structure using lib/utils/branch-tree.ts
```

**Tree Building Utility** (`lib/utils/branch-tree.ts`):
```typescript
export interface BranchWithChildren extends QueryBranch {
  children: BranchWithChildren[];
}

export function buildBranchTree(branches: QueryBranch[]): BranchWithChildren[] {
  const branchMap = new Map(branches.map(b => [b._id.toString(), { ...b, children: [] }]));
  const rootBranches: BranchWithChildren[] = [];

  branches.forEach(branch => {
    const branchWithChildren = branchMap.get(branch._id.toString())!;

    if (branch.parentBranchId === null) {
      // Root branch
      rootBranches.push(branchWithChildren);
    } else {
      // Child branch - add to parent's children array
      const parent = branchMap.get(branch.parentBranchId.toString());
      if (parent) {
        parent.children.push(branchWithChildren);
      }
    }
  });

  return rootBranches;
}
```

#### 3.2 New Pages & Routes

**Branch Chat Page:** `app/books/[id]/branch/[branchId]/page.tsx`
- Full-screen chat interface with LLM
- Side panel showing original highlighted text
- Option to create sub-branches from chat responses
- Save/discard conversation controls

**Branch Overview Page:** `app/books/[id]/branches/page.tsx`
- Tree view of all query branches for a book
- Search and filter functionality
- Quick navigation to highlighted text or chat

#### 3.3 Navigation System

**Enhanced Book Reader:**
- Branch indicator icons on highlights
- Quick access branch sidebar
- Breadcrumb navigation for nested branches

### 4. UI/UX Integration

#### 4.1 Reading Interface Enhancements
**Modified:** `components/pdf-viewer.tsx`
- Add highlight toggle button in header
- Branch count indicator
- Quick branch access dropdown

#### 4.2 New UI Components

**`components/highlighting/`**:
- `HighlightPopover.tsx` - Question suggestion and management popup
- `HighlightMarker.tsx` - Visual highlight overlay with question count indicator
- `BranchIndicator.tsx` - Shows question/branch count on highlights
- `QuestionList.tsx` - Shows existing questions for a highlight
- `QuestionSelector.tsx` - Multi-select interface for AI-suggested questions

**`components/chat/`**:
- `BranchChat.tsx` - Main chat interface
- `ChatMessage.tsx` - Individual message component
- `SaveControls.tsx` - Save/discard conversation options

**`components/navigation/`**:
- `BranchTree.tsx` - Hierarchical branch navigation
- `BranchBreadcrumb.tsx` - Current branch path
- `QuickBranchAccess.tsx` - Dropdown branch selector

### 5. API Endpoints

#### 5.1 Highlight Management
- `GET /api/books/[id]/highlights` - Get all highlights for a book with their questions
- `POST /api/books/[id]/highlights` - Create highlight (initially with empty questions array)
- `POST /api/books/[id]/highlights/[highlightId]/questions` - Add question(s) to highlight and create branch(es)
- `PUT /api/books/[id]/highlights/[highlightId]` - Update highlight properties
- `DELETE /api/books/[id]/highlights/[highlightId]` - Delete highlight + all its questions and branches
- `DELETE /api/books/[id]/highlights/[highlightId]/questions/[questionId]` - Delete specific question and its branch

#### 5.2 Branch Management
- `GET /api/books/[id]/branches` - Get all branches for a book (tree built client-side)
- `POST /api/books/[id]/branches` - Create new branch (sets parentBranchId: null for root)
- `GET /api/branches/[branchId]` - Get branch details + chat history
- `GET /api/branches/[branchId]/children` - Get direct child branches
- `PUT /api/branches/[branchId]/chat` - Add message to chat
- `PUT /api/branches/[branchId]/save` - Save selected chat messages
- `DELETE /api/branches/[branchId]` - Delete branch and all its children

#### 5.3 LLM Integration
- `POST /api/llm/suggest-questions` - Generate questions from text
- `POST /api/llm/chat` - Chat with LLM (streaming support)

### 6. User Experience Flow

#### 6.1 Highlighting Flow
1. User reads PDF in existing `PDFViewer`
2. User highlights text (click & drag)
3. Highlight created with empty `questions` array
4. `HighlightPopover` appears with 3 AI questions + custom input
5. User can select multiple AI questions AND/OR add custom questions
6. Each selected question creates a new `QueryBranch` and adds question to highlight's `questions` array
7. User can choose which branch to explore first, or explore multiple branches

#### 6.2 Branching Flow
1. User chats with LLM in branch interface
2. Can highlight LLM responses to create sub-branches
3. User marks helpful responses as "saved"
4. Can navigate back to original highlight or create related branches

#### 6.3 Navigation Flow
1. Book reader shows question count indicators on highlights
2. Clicking highlight shows existing questions + option to add more
3. User can access branch overview page showing all question trees
4. Tree navigation allows jumping between questions/branches from same highlight
5. Breadcrumbs show current branch path and originating highlight

### 7. Implementation Phases

#### Phase 1: Core Highlighting (Week 1-2)
- Text selection and highlight creation
- Highlight storage and retrieval
- Basic highlight UI overlay
- Groq LLM integration for question suggestions

#### Phase 2: Basic Branching (Week 2-3)
- Query branch model and API
- Branch chat page
- Save/discard conversation controls
- Simple branch navigation

#### Phase 3: Advanced Navigation (Week 3-4)
- Branch tree visualization
- Nested branch support
- Enhanced reader UI with branch indicators
- Branch overview page

#### Phase 4: Polish & Optimization (Week 4-5)
- Performance optimization for large branch trees
- Mobile-responsive branch interface
- Keyboard shortcuts for power users
- Error handling and edge cases

### 8. Integration Points with Existing Code

#### 8.1 PDF Viewer Enhancement
The existing `PDFViewer` component will be enhanced rather than replaced:
- Add highlight state management
- Integrate with new highlight components
- Maintain existing navigation and zoom features

#### 8.2 Database Schema Evolution
- `Book.highlights` array will be extended with branch references
- New collections for branches maintain referential integrity
- Existing book APIs remain compatible

#### 8.3 Authentication Integration
- All new routes protected with existing NextAuth middleware
- User ownership validation for branches and highlights
- Session management consistent with current system

### 9. Technical Considerations

#### 9.1 Performance
- Lazy loading of branch data to prevent memory issues
- Efficient highlighting with CSS transforms
- Streaming LLM responses for better UX

#### 9.2 Mobile Support
- Touch-friendly text selection
- Responsive branch navigation
- Optimized chat interface for mobile

#### 9.3 Cost Management
- Groq API chosen for cost-effective LLM queries
- Efficient prompt engineering to minimize tokens
- User controls for LLM usage

### 10. File Structure Changes

```
components/
├── highlighting/
│   ├── HighlightPopover.tsx
│   ├── HighlightMarker.tsx
│   ├── BranchIndicator.tsx
│   ├── QuestionList.tsx
│   └── QuestionSelector.tsx
├── chat/
│   ├── BranchChat.tsx
│   ├── ChatMessage.tsx
│   └── SaveControls.tsx
├── navigation/
│   ├── BranchTree.tsx
│   ├── BranchBreadcrumb.tsx
│   └── QuickBranchAccess.tsx
└── (existing components)

app/
├── books/[id]/
│   ├── branch/[branchId]/page.tsx
│   ├── branches/page.tsx
│   └── (existing pages)
└── api/
    ├── branches/[branchId]/route.ts
    ├── books/[id]/
    │   ├── highlights/route.ts
    │   └── branches/route.ts
    └── llm/
        ├── suggest-questions/route.ts
        └── chat/route.ts

models/
├── QueryBranch.ts
└── (existing models)

lib/
├── llm/
│   └── groq-client.ts
├── utils/
│   └── branch-tree.ts  // Tree building utilities
└── (existing libs)

types/
├── branch.ts
├── highlight.ts
└── (existing types)
```

## Conclusion

This implementation plan leverages CQORIA's existing robust foundation while adding the core highlighting and branching functionality. The modular approach ensures minimal disruption to existing features while providing a seamless, integrated experience for users to explore knowledge through interactive questioning and branching conversations.

The phased implementation allows for iterative development and user feedback integration, ensuring the feature meets user needs while maintaining code quality and performance standards.