# CQORIA Highlighting Feature - Complete Technical Documentation

This document provides a comprehensive technical analysis of the highlighting feature in CQORIA, detailing every step from text selection to branch creation and beyond.

## Overview

The highlighting feature enables users to select text in PDF documents, automatically generate AI-powered questions about the selected content, create knowledge branches for exploration, and maintain hierarchical conversation trees about different topics within books.

## Architecture Overview

### Core Components
- **PDF Viewer** (`components/pdf-viewer.tsx`) - Main orchestrator
- **PDF Document** (`components/pdf-document.tsx`) - Text selection handling
- **Highlight Marker** (`components/highlighting/HighlightMarker.tsx`) - Visual highlight display
- **Highlight Popover** (`components/highlighting/HighlightPopover.tsx`) - Question suggestion interface
- **Branch Chat Interface** (`app/books/[id]/branch/[branchId]/BranchChatInterface.tsx`) - Conversation management

### Data Models
- **Highlight** (`types/highlight.ts`) - Text position, content, and metadata
- **Branch** (`types/branch.ts`) - Conversation threads with chat history
- **TextSelection** (`types/highlight.ts`) - Temporary selection data

### API Layer
- Highlight management routes (`/api/books/[id]/highlights/`)
- Branch management routes (`/api/books/[id]/branches/`)
- LLM integration routes (`/api/llm/`)

## Complete User Flow Analysis

### Phase 1: Enabling Highlighting Mode

**User Action**: Clicks the highlighter icon in the PDF viewer header

**Technical Flow**:
1. **Component**: `PDFViewer` (`pdf-viewer.tsx:175-177`)
   - Toggles `highlightingEnabled` state from `false` to `true`
   - Updates button appearance with "highlight" variant
   - Enables text selection mode in the PDF document

**Code Location**: `pdf-viewer.tsx:175-177`
```typescript
const toggleHighlighting = () => {
  setHighlightingEnabled(!highlightingEnabled);
};
```

### Phase 2: Text Selection Process

**User Action**: Clicks and drags to select text in the PDF

**Technical Flow**:

1. **Mouse/Touch Event Capture** (`pdf-document.tsx:88-136`)
   - Mouse events: `onMouseDown` → `onMouseMove` → `onMouseUp`
   - Touch events: `onTouchStart` → `onTouchMove` → `onTouchEnd`
   - Sets `isSelecting` state to track selection process

2. **Selection Processing** (`pdf-document.tsx:61-85`)
   ```typescript
   const getSelection = useCallback((): TextSelection | null => {
     const selection = window.getSelection();
     if (!selection || selection.isCollapsed || !pageRef.current) return null;

     const selectedText = selection.toString().trim();
     if (!selectedText) return null;

     const range = selection.getRangeAt(0);
     const rect = range.getBoundingClientRect();
     const pageRect = pageRef.current.getBoundingClientRect();

     // Calculate position relative to PDF page
     const position: HighlightPosition = {
       x: (rect.left - pageRect.left) / scale,
       y: (rect.top - pageRect.top) / scale,
       width: rect.width / scale,
       height: rect.height / scale,
     };

     return {
       text: selectedText,
       page: currentPage,
       position,
     };
   }, [currentPage, scale]);
   ```

3. **Selection Validation**
   - Checks if text is actually selected (`!selection.isCollapsed`)
   - Ensures selected text is not empty after trimming
   - Calculates precise positioning relative to PDF page
   - Accounts for current zoom scale factor

4. **Event Propagation** (`pdf-document.tsx:88-96`)
   ```typescript
   const handleMouseUp = useCallback(() => {
     if (!highlightingEnabled) return;

     const selection = getSelection();
     if (selection && onTextSelected) {
       onTextSelected(selection);
     }

     setIsSelecting(false);
   }, [highlightingEnabled, getSelection, onTextSelected]);
   ```

### Phase 3: Question Generation & Popover Display

**User Action**: Releases mouse/touch after selecting text

**Technical Flow**:

1. **Popover Activation** (`pdf-viewer.tsx:105-108`)
   ```typescript
   const handleTextSelected = (selection: TextSelection) => {
     setSelectedText(selection);
     setShowHighlightPopover(true);
   };
   ```

2. **AI Question Generation** (`HighlightPopover.tsx:24-57`)
   - **Trigger**: Automatically triggered when popover becomes visible
   - **API Call**: `POST /api/llm/suggest-questions`
   - **Request Body**: `{ text: selectedText }`

   ```typescript
   const generateSuggestedQuestions = async (text: string) => {
     setIsLoadingQuestions(true);
     try {
       const response = await fetch('/api/llm/suggest-questions', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ text }),
       });

       const data = await response.json();
       setSuggestedQuestions(data.questions);
     } catch (error) {
       console.error('Error generating questions:', error);
       setSuggestedQuestions([
         'What is the main concept being discussed here?',
         'How does this relate to broader themes in the text?',
         'Can you provide an example to illustrate this point?'
       ]);
     } finally {
       setIsLoadingQuestions(false);
     }
   };
   ```

3. **LLM Processing** (`/api/llm/suggest-questions/route.ts`)
   - **Authentication**: Validates user session
   - **Input Validation**: Checks text length (max 2000 characters)
   - **LLM Call**: Uses Groq's Llama 3.1 8B Instant model

   ```typescript
   const questions = await generateQuestions(text);
   ```

4. **Question Generation Logic** (`lib/llm/groq-client.ts:12-55`)
   ```typescript
   export async function generateQuestions(highlightedText: string): Promise<string[]> {
     const prompt = `Based on the following highlighted text, generate 3 thoughtful questions that would help someone dive deeper into this topic. The questions should be:
   1. One question about clarification or understanding
   2. One question about broader context or implications
   3. One question about practical application or examples

   Highlighted text: "${highlightedText}"

   Return only the 3 questions, each on a new line, without numbering or additional text.`;

     const completion = await groq.chat.completions.create({
       messages: [{ role: 'user', content: prompt }],
       model: 'llama-3.1-8b-instant',
       temperature: 0.7,
       max_tokens: 300,
     });

     const response = completion.choices[0]?.message?.content || '';
     const questions = response
       .split('\n')
       .map(q => q.trim())
       .filter(q => q.length > 0)
       .slice(0, 3);

     return questions.length === 3 ? questions : [
       'What is the main concept being discussed here?',
       'How does this relate to broader themes in the text?',
       'Can you provide an example to illustrate this point?'
     ];
   }
   ```

5. **Popover UI Rendering** (`HighlightPopover.tsx:75-163`)
   - Displays selected text preview with yellow highlight
   - Shows loading spinner during question generation
   - Renders 3 AI-generated question buttons
   - Provides custom question textarea
   - Mobile-optimized with minimum 44px touch targets

### Phase 4: Question Selection & Branch Creation

**User Action**: Clicks on a suggested question or enters a custom question

**Technical Flow**:

1. **Question Selection Handler** (`HighlightPopover.tsx:59-71`)
   ```typescript
   const handleQuestionClick = (question: string) => {
     onQuestionSelect(question);
     onClose();
     setCustomQuestion('');
   };
   ```

2. **Branch Creation Initiation** (`pdf-viewer.tsx:111-172`)
   ```typescript
   const handleQuestionSelect = async (question: string) => {
     if (!selectedText) return;

     setIsCreatingBranch(true);
     setShowHighlightPopover(false); // Close popover immediately
   ```

3. **Highlight Creation** (`pdf-viewer.tsx:118-136`)
   - **API Call**: `POST /api/books/${book.id}/highlights`
   - **Request Body**:
     ```typescript
     {
       page: selectedText.page,
       text: selectedText.text,
       position: selectedText.position,
       color: '#ffff00',
     }
     ```

4. **Highlight Storage** (`/api/books/[id]/highlights/route.ts:40-94`)
   ```typescript
   const newHighlight = {
     page: body.page,
     text: body.text,
     position: body.position,
     color: body.color || '#ffff00',
     note: body.note || '',
     createdAt: new Date(),
   };

   book.highlights.push(newHighlight);
   await book.save();
   ```

5. **Branch Creation** (`pdf-viewer.tsx:138-155`)
   - **API Call**: `POST /api/books/${book.id}/branches`
   - **Request Body**:
     ```typescript
     {
       bookId: book.id,
       highlightId: highlightData.highlight._id,
       question,
       title: question.slice(0, 50) + (question.length > 50 ? '...' : ''),
     }
     ```

6. **Initial LLM Response Generation** (`/api/books/[id]/branches/route.ts:68-147`)
   - Creates context for LLM with book title and highlighted text
   - Generates system prompt with context
   - Gets initial AI response to the question
   - Creates chat history with user question and AI response

   ```typescript
   let systemContent = `You are a helpful assistant discussing content from the document "${book.title}".`;

   if (highlightedText) {
     systemContent += ` The user highlighted this text: "${highlightedText}".`;
   }

   const contextMessages = [
     { role: 'system' as const, content: systemContent },
     { role: 'user' as const, content: body.question }
   ];

   const llmResponse = await chatWithLLM(contextMessages);

   const initialChatHistory = [
     {
       role: 'user' as const,
       content: body.question,
       timestamp: new Date(),
       saved: false,
     },
     {
       role: 'assistant' as const,
       content: llmResponse,
       timestamp: new Date(),
       saved: false,
     }
   ];
   ```

7. **Branch Database Storage** (`/api/books/[id]/branches/route.ts:134-146`)
   ```typescript
   const branch = new QueryBranch({
     userId: session.user.id,
     bookId: resolvedParams.id,
     parentBranchId: body.parentBranchId || null,
     highlightId: body.highlightId || null,
     title,
     question: body.question,
     chatHistory: initialChatHistory,
     status: 'active',
   });

   await branch.save();
   ```

### Phase 5: Navigation to Branch Chat

**User Action**: Automatic after successful branch creation

**Technical Flow**:

1. **Navigation** (`pdf-viewer.tsx:164-171`)
   ```typescript
   // Update local state
   setHighlights(prev => [...prev, {
     ...highlightData.highlight,
     createdAt: new Date(highlightData.highlight.createdAt),
   }]);

   // Navigate to the new branch
   router.push(`/books/${book.id}/branch/${branchData.branch._id}`);
   ```

2. **Branch Chat Interface Loading** (`app/books/[id]/branch/[branchId]/page.tsx`)
   - Fetches branch data from API
   - Loads book information
   - Renders `BranchChatInterface` component

3. **Chat Interface Initialization** (`BranchChatInterface.tsx:16-33`)
   ```typescript
   const branchWithDates = {
     ...currentBranch,
     createdAt: new Date(currentBranch.createdAt),
     updatedAt: new Date(currentBranch.updatedAt),
     chatHistory: currentBranch.chatHistory.map(msg => ({
       ...msg,
       timestamp: new Date(msg.timestamp),
     })),
   };
   ```

### Phase 6: Highlight Display & Management

**User Action**: Return to PDF view to see created highlights

**Technical Flow**:

1. **Highlight Rendering** (`pdf-viewer.tsx:54-60`)
   ```typescript
   const [highlights, setHighlights] = useState<Highlight[]>(
     (book.highlights || []).map(h => ({
       ...h,
       _id: h.id,
       color: h.color || '#ffff00'
     }))
   );
   ```

2. **Highlight Marker Display** (`HighlightMarker.tsx:54-85`)
   - Positioned absolutely on PDF page using calculated coordinates
   - Scales with PDF zoom level
   - Shows branch count indicator if branches exist
   - Displays tooltip with highlight text and note
   - Provides action menu for creating additional branches or deleting

   ```typescript
   <div
     className="absolute group cursor-pointer touch-manipulation"
     style={{
       left: highlight.position.x * scale,
       top: highlight.position.y * scale,
       width: highlight.position.width * scale,
       height: highlight.position.height * scale,
       minWidth: '44px', // Ensure minimum touch target size
       minHeight: '44px',
     }}
   >
     {/* Highlight background */}
     <div
       className="absolute inset-0 rounded-sm"
       style={{
         backgroundColor: highlight.color || '#ffff00',
         opacity: 0.3,
       }}
     />
   </div>
   ```

3. **Branch Count Display** (`HighlightMarker.tsx:81-85`)
   ```typescript
   {branchCount > 0 && (
     <div className="absolute -top-2 -right-2 bg-blue-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
       {branchCount}
     </div>
   )}
   ```

## Advanced Features

### Continuous Chat Conversations

**Location**: `BranchChatInterface.tsx`

1. **Message Sending** (`BranchChatInterface.tsx:34-64`)
   - Sends user message to `/api/branches/[branchId]/chat`
   - Updates local chat history
   - Returns AI response for UI update

2. **Message Persistence** (`BranchChatInterface.tsx:66-94`)
   - Allows users to mark important messages as "saved"
   - Updates database with saved status
   - Saved messages are highlighted in UI

### Sub-Branch Creation

**User Action**: Create follow-up questions from AI responses

**Technical Flow**:
1. User selects text from an AI response
2. Creates new branch with `parentBranchId` set to current branch
3. Maintains hierarchical relationship in database
4. Preserves conversation context through parent-child linking

### Mobile Optimization

**Touch Event Handling** (`pdf-document.tsx:109-136`):
- Separate touch event handlers for mobile devices
- Detection of touch capability: `'ontouchstart' in window || navigator.maxTouchPoints > 0`
- Delayed selection processing for better touch responsiveness
- Minimum 44px touch targets for accessibility

**Responsive Design**:
- Popover uses full-screen modal on mobile
- Touch-optimized button sizes
- Swipe gestures for PDF navigation
- Pinch-to-zoom support

### Performance Optimizations

1. **Dynamic PDF Loading**: PDF viewer is dynamically imported to avoid SSR issues
2. **Debounced Question Generation**: Questions only generated when popover is visible
3. **State Management**: Local state updates before API calls for immediate UI feedback
4. **Error Handling**: Fallback questions when AI generation fails

### Security Considerations

1. **Authentication**: All API routes validate user sessions
2. **Input Validation**: Text length limits and sanitization
3. **User Isolation**: Users can only access their own books and branches
4. **Rate Limiting**: Implicit through session management

## Data Flow Summary

```
1. User enables highlighting → State change in PDFViewer
2. User selects text → TextSelection object created
3. Selection triggers popover → API call to generate questions
4. User selects question → Highlight + Branch creation API calls
5. Highlight stored in Book.highlights array
6. Branch stored in QueryBranch collection with initial chat history
7. User navigated to branch chat interface
8. Highlight displayed on PDF with branch count indicator
9. User can continue conversation or create sub-branches
```

## Database Schema

### Book Model (highlights array)
```typescript
{
  _id: ObjectId,
  page: number,
  text: string,
  position: { x: number, y: number, width: number, height: number },
  color: string,
  note?: string,
  createdAt: Date
}
```

### QueryBranch Model
```typescript
{
  _id: ObjectId,
  userId: string,
  bookId: string,
  parentBranchId: string | null,
  highlightId?: string,
  title: string,
  question: string,
  chatHistory: [
    {
      role: 'user' | 'assistant',
      content: string,
      timestamp: Date,
      saved: boolean
    }
  ],
  status: 'active' | 'resolved' | 'archived',
  createdAt: Date,
  updatedAt: Date
}
```

## API Endpoints Summary

### Highlights
- `GET /api/books/[id]/highlights` - Fetch book highlights
- `POST /api/books/[id]/highlights` - Create new highlight
- `PUT /api/books/[id]/highlights/[highlightId]` - Update highlight
- `DELETE /api/books/[id]/highlights/[highlightId]` - Delete highlight

### Branches
- `GET /api/books/[id]/branches` - Fetch book branches
- `POST /api/books/[id]/branches` - Create new branch
- `GET /api/branches/[branchId]` - Get branch details
- `PUT /api/branches/[branchId]` - Update branch
- `DELETE /api/branches/[branchId]` - Delete branch
- `POST /api/branches/[branchId]/chat` - Send message
- `PUT /api/branches/[branchId]/save` - Save messages

### LLM Integration
- `POST /api/llm/suggest-questions` - Generate questions from text
- `POST /api/llm/chat` - Streaming chat with LLM

## UX Optimization Opportunities

Based on the technical analysis, here are key areas for UX improvement:

1. **Selection Feedback**: Add immediate visual feedback during text selection
2. **Loading States**: More granular loading indicators during branch creation
3. **Offline Support**: Cache questions and allow offline highlighting
4. **Keyboard Shortcuts**: Add hotkeys for common highlighting actions
5. **Batch Operations**: Allow multiple highlights before creating branches
6. **Search Integration**: Full-text search across all highlights and branches
7. **Export Features**: Export conversations and highlights
8. **Collaboration**: Share branches with other users
9. **Analytics**: Track reading patterns and knowledge mapping
10. **Smart Suggestions**: Learn from user behavior to improve question generation