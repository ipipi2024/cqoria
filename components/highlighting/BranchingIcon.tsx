'use client';

import { GitBranch } from 'lucide-react';
import { useState, useEffect } from 'react';

interface BranchingIconProps {
  position: { x: number; y: number };
  onClick: () => void;
  onClickOutside: () => void;
}

export default function BranchingIcon({ position, onClick, onClickOutside }: BranchingIconProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [viewportDimensions, setViewportDimensions] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? window.innerHeight : 800
  });

  useEffect(() => {
    // Fade in animation
    const timer = setTimeout(() => setIsVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const updateViewportDimensions = () => {
      if (typeof window !== 'undefined') {
        setViewportDimensions({
          width: window.innerWidth,
          height: window.innerHeight
        });
      }
    };

    // Update viewport dimensions on resize and orientation change
    window.addEventListener('resize', updateViewportDimensions);
    window.addEventListener('orientationchange', () => {
      // Use requestAnimationFrame for immediate, smooth updates
      requestAnimationFrame(updateViewportDimensions);
    });

    return () => {
      window.removeEventListener('resize', updateViewportDimensions);
      window.removeEventListener('orientationchange', updateViewportDimensions);
    };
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

  // Use dynamic viewport dimensions that update on orientation change
  const { width: viewportWidth, height: viewportHeight } = viewportDimensions;

  // Position is already relative to viewport from getBoundingClientRect()
  // Don't add scroll offset since we're using position: fixed
  const adjustedX = Math.min(Math.max(position.x, padding), viewportWidth - iconSize - padding);
  const adjustedY = Math.min(Math.max(position.y, padding), viewportHeight - iconSize - padding);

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