# Text Selection and Branching Icon System - Technical Documentation

## Overview

The text selection and branching icon system in this codebase provides an intuitive way for users to select text in PDF documents and create knowledge branches from that text. When users select text on mobile devices, a branching icon appears immediately, allowing them to create new conversation branches based on the selected content.

## Architecture Overview

The system consists of four main components working together:

1. **PDFDocument** (`components/pdf-document.tsx`) - Handles text selection detection and coordinate calculation
2. **PDFViewer** (`components/pdf-viewer.tsx`) - Orchestrates the overall user experience and mobile touch handling
3. **BranchingIcon** (`components/highlighting/BranchingIcon.tsx`) - The floating branching icon that appears after text selection
4. **HighlightPopover** (`components/highlighting/HighlightPopover.tsx`) - The modal that allows users to ask questions about selected text

## Text Selection Detection System

### Core Selection Logic (`PDFDocument` component)

The text selection system uses native browser selection APIs combined with custom event handling:

```typescript
// Location: components/pdf-document.tsx:57-81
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

### Selection Event Handling

The system listens for both mouse and touch events to detect when text selection is complete:

```typescript
// Location: components/pdf-document.tsx:129-141
useEffect(() => {
  // Listen for selection completion on mouseup and touchend
  const handleMouseUp = (event: MouseEvent) => handleSelectionComplete(event);
  const handleTouchEnd = (event: TouchEvent) => handleSelectionComplete(event);

  document.addEventListener('mouseup', handleMouseUp);
  document.addEventListener('touchend', handleTouchEnd);

  return () => {
    document.removeEventListener('mouseup', handleMouseUp);
    document.removeEventListener('touchend', handleTouchEnd);
  };
}, [handleSelectionComplete]);
```

### Selection Completion Processing

When a selection event is detected, the system performs several checks before showing the branching icon:

```typescript
// Location: components/pdf-document.tsx:84-116
const handleSelectionComplete = useCallback((event: Event) => {
  // Check if the click was on our UI elements (branching icon, popover, etc.)
  const target = event.target as HTMLElement;
  if (target && (
    target.closest('.branching-icon') ||
    target.closest('[data-highlight-ui]') ||
    target.closest('.highlight-popover')
  )) {
    // Don't interfere with UI element clicks
    return;
  }

  // Small delay to ensure selection is complete
  setTimeout(() => {
    const selection = getSelection();
    if (selection && onTextSelected) {
      // Get the selection rectangle for positioning
      const windowSelection = window.getSelection();
      let selectionRect: DOMRect | undefined;

      if (windowSelection && windowSelection.rangeCount > 0) {
        selectionRect = windowSelection.getRangeAt(0).getBoundingClientRect();
      }

      onTextSelected(selection, selectionRect);
    } else if (onClickOutsideSelection) {
      // Only clear selection if clicking on PDF content area
      if (target && target.closest('[data-pdf-container]')) {
        onClickOutsideSelection();
      }
    }
  }, 100); // Small delay to ensure selection is stable
}, [getSelection, onTextSelected, onClickOutsideSelection]);
```

## Mobile-Specific Touch Handling

### Touch Event Coordination (`PDFViewer` component)

The mobile experience requires careful coordination between text selection and other touch gestures like swiping and pinch-to-zoom:

#### Selection Change Monitoring

```typescript
// Location: components/pdf-viewer.tsx:113-129
const handleSelectionChange = () => {
  const selection = window.getSelection();
  if (selection && !selection.isCollapsed) {
    // Text is being selected - disable swipe navigation
    isTextSelecting.current = true;
  } else {
    // No text selected - allow swipe navigation after a short delay
    setTimeout(() => {
      isTextSelecting.current = false;
    }, 100);
  }
};

document.addEventListener('selectionchange', handleSelectionChange);
```

#### Touch Gesture Discrimination

The system distinguishes between text selection and swipe gestures:

```typescript
// Location: components/pdf-viewer.tsx:358-389
const handleTouchEnd = (e: React.TouchEvent) => {
  // ... pinch handling code ...

  // Handle single touch swipe for page navigation
  if (e.changedTouches.length === 1) {
    const touch = e.changedTouches[0];
    const touchEndX = touch.clientX;
    const touchEndY = touch.clientY;

    const deltaX = touchStartX.current - touchEndX;
    const deltaY = touchStartY.current - touchEndY;

    // Check if this might be text selection behavior
    const selection = window.getSelection();
    const hasTextSelection = selection && !selection.isCollapsed;

    // Only trigger swipe if:
    // 1. Horizontal movement is greater than vertical
    // 2. Movement is significant (> 50px)
    // 3. Not currently selecting text
    // 4. No active text selection exists
    if (Math.abs(deltaX) > Math.abs(deltaY) &&
        Math.abs(deltaX) > 50 &&
        !isTextSelecting.current &&
        !hasTextSelection) {
      if (deltaX > 0) {
        // Swipe left - next page
        goToNextPage();
      } else {
        // Swipe right - previous page
        goToPrevPage();
      }
    }
  }
};
```

#### Touch Start Detection

The system detects whether a touch might lead to text selection:

```typescript
// Location: components/pdf-viewer.tsx:317-329
if (e.touches.length === 1) {
  // Single finger touch - prepare for swipe
  const touch = e.touches[0];
  touchStartX.current = touch.clientX;
  touchStartY.current = touch.clientY;
  isPinching.current = false;

  // Check if touch is on text content (potential text selection)
  const target = e.target as HTMLElement;
  const isOnTextLayer = target.closest('.react-pdf__Page__textContent') ||
                       target.closest('[data-pdf-container]');
  isTextSelecting.current = !!isOnTextLayer;
}
```

## Branching Icon System

### Icon Positioning and Appearance

The branching icon appears immediately after text selection with precise positioning:

```typescript
// Location: components/pdf-viewer.tsx:133-152
const handleTextSelected = (selection: TextSelection, selectionRect?: DOMRect) => {
  setSelectedText(selection);

  if (selectionRect) {
    // Position the icon near the selection rectangle
    setIconPosition({
      x: selectionRect.right + 8,
      y: selectionRect.top - 16
    });
  } else {
    // Fallback to center of page if no selection rect
    setIconPosition({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2
    });
  }

  setShowBranchingIcon(true);
  setShowHighlightPopover(false); // Ensure popover is hidden
};
```

### Icon Component Structure

The `BranchingIcon` component provides a fixed-position overlay with careful bounds checking:

```typescript
// Location: components/highlighting/BranchingIcon.tsx:37-48
// Calculate position with bounds checking - using smaller consistent size
const iconSize = 24; // Match LLM response button size (h-6 w-6)
const padding = 8;

// Ensure icon stays within viewport
const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;
const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 800;

// Position is already relative to viewport from getBoundingClientRect()
// Don't add scroll offset since we're using position: fixed
const adjustedX = Math.min(Math.max(position.x, padding), viewportWidth - iconSize - padding);
const adjustedY = Math.min(Math.max(position.y, padding), viewportHeight - iconSize - padding);
```

### Click Outside Detection

The icon handles click-outside behavior for both mouse and touch:

```typescript
// Location: components/highlighting/BranchingIcon.tsx:21-35
useEffect(() => {
  const handleClickOutside = (event: MouseEvent | TouchEvent) => {
    const target = event.target as HTMLElement;
    if (!target.closest('.branching-icon')) {
      onClickOutside();
    }
  };

  document.addEventListener('mousedown', handleClickOutside);
  document.addEventListener('touchstart', handleClickOutside);
  return () => {
    document.removeEventListener('mousedown', handleClickOutside);
    document.removeEventListener('touchstart', handleClickOutside);
  };
}, [onClickOutside]);
```

### Touch Conflict Prevention

The icon prevents touch events from interfering with text selection:

```typescript
// Location: components/highlighting/BranchingIcon.tsx:62
onTouchStart={(e) => e.stopPropagation()} // Prevent text selection conflicts
```

## Data Flow and State Management

### Selection State Flow

1. **Text Selection Detection**: User selects text ’ `handleSelectionComplete` triggered
2. **Position Calculation**: Selection coordinates calculated relative to PDF page
3. **Icon Display**: `BranchingIcon` shown at calculated position
4. **User Interaction**: User clicks icon ’ `HighlightPopover` displayed
5. **Question Selection**: User selects or creates question ’ Highlight and Branch created
6. **Navigation**: User redirected to new branch conversation

### State Variables

Key state variables that coordinate the system:

```typescript
// Location: components/pdf-viewer.tsx:64-69
const [selectedText, setSelectedText] = useState<TextSelection | null>(null);
const [showHighlightPopover, setShowHighlightPopover] = useState<boolean>(false);
const [showBranchingIcon, setShowBranchingIcon] = useState<boolean>(false);
const [iconPosition, setIconPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
const [isCreatingBranch, setIsCreatingBranch] = useState<boolean>(false);
```

### Mobile Touch State Tracking

Mobile-specific state tracking prevents gesture conflicts:

```typescript
// Location: components/pdf-viewer.tsx:77-78
const isTextSelecting = useRef<boolean>(false);
const isPinching = useRef<boolean>(false);
```

## Data Types and Interfaces

### Core Data Structures

```typescript
// Location: types/highlight.ts:1-22
export interface HighlightPosition {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TextSelection {
  text: string;
  page: number;
  position: HighlightPosition;
}

export interface Highlight {
  _id?: string;
  page: number;
  text: string;
  position: HighlightPosition;
  color: string;
  note?: string;
  createdAt: Date;
}
```

## Mobile UX Optimizations

### Touch Target Sizing

All interactive elements meet mobile accessibility standards:

```typescript
// Location: components/highlighting/HighlightPopover.tsx:118,148
style={{ minHeight: '44px' }} // Minimum touch target size
```

### Input Zoom Prevention

Form inputs prevent unwanted zoom on iOS:

```typescript
// Location: components/highlighting/HighlightPopover.tsx:138
style={{ fontSize: '16px' }} // Prevents zoom on iOS
```

### Touch Manipulation Classes

Components use optimized touch handling:

```typescript
// Location: components/highlighting/HighlightPopover.tsx:77,117
className="touch-manipulation"
```

## Performance Considerations

### Event Debouncing

Selection processing includes a small delay to ensure stability:

```typescript
// Location: components/pdf-document.tsx:97
setTimeout(() => {
  const selection = getSelection();
  // ... process selection
}, 100); // Small delay to ensure selection is stable
```

### Memory Management

Event listeners are properly cleaned up to prevent memory leaks:

```typescript
// Location: components/pdf-document.tsx:137-140
return () => {
  document.removeEventListener('mouseup', handleMouseUp);
  document.removeEventListener('touchend', handleTouchEnd);
};
```

## Browser Compatibility

The system uses standard Web APIs that work across modern browsers:

- `window.getSelection()` - Supported in all modern browsers
- `Range.getBoundingClientRect()` - Standard DOM API
- Touch events (`touchstart`, `touchend`, `touchmove`) - Standard Touch Events API

## Coordinate System

The system maintains precise coordinate mapping between:

1. **Viewport coordinates** - From `getBoundingClientRect()`
2. **PDF page coordinates** - Scaled relative to PDF dimensions
3. **Fixed positioning** - For overlay UI elements

Position scaling accounts for zoom level:

```typescript
// Location: components/pdf-document.tsx:69-74
const position: HighlightPosition = {
  x: (rect.left - pageRect.left) / scale,
  y: (rect.top - pageRect.top) / scale,
  width: rect.width / scale,
  height: rect.height / scale,
};
```

This comprehensive system provides a seamless text selection and branching experience across both desktop and mobile devices, with careful attention to touch gesture conflicts and mobile UX best practices.