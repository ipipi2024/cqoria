'use client';

import { GitBranch } from 'lucide-react';
import { useState, useEffect } from 'react';

interface BranchingIconProps {
  position: { x: number; y: number };
  scale: number;
  onClick: () => void;
  onClickOutside: () => void;
}

export default function BranchingIcon({ position, scale, onClick, onClickOutside }: BranchingIconProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Fade in animation
    const timer = setTimeout(() => setIsVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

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

  // Calculate position with bounds checking - using smaller consistent size
  const iconSize = 24; // Match LLM response button size (h-6 w-6)
  const padding = 8;

  // Ensure icon stays within viewport
  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 800;

  // Adjust position to account for any scroll offset and ensure it stays in bounds
  const scrollX = typeof window !== 'undefined' ? window.scrollX : 0;
  const scrollY = typeof window !== 'undefined' ? window.scrollY : 0;

  const adjustedX = Math.min(Math.max(position.x + scrollX, padding), viewportWidth - iconSize - padding);
  const adjustedY = Math.min(Math.max(position.y + scrollY, padding), viewportHeight - iconSize - padding);

  return (
    <div
      className={`branching-icon fixed z-40 cursor-pointer transition-all duration-200 ease-in-out ${
        isVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
      }`}
      style={{
        left: adjustedX,
        top: adjustedY,
        width: iconSize,
        height: iconSize,
      }}
      onClick={onClick}
      onTouchStart={(e) => e.stopPropagation()} // Prevent text selection conflicts
    >
      <div className="w-full h-full bg-blue-500 hover:bg-blue-600 active:bg-blue-700 rounded-md shadow-sm flex items-center justify-center transition-colors">
        <GitBranch
          className="text-white w-3 h-3"
        />
      </div>
    </div>
  );
}