'use client';

import { Save, X } from 'lucide-react';

interface SaveControlsProps {
  selectedCount: number;
  onSave: () => void;
  onClear: () => void;
  isLoading?: boolean;
}

export default function SaveControls({
  selectedCount,
  onSave,
  onClear,
  isLoading = false,
}: SaveControlsProps) {
  return (
    <div className="flex items-center space-x-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
      <span className="text-sm text-blue-800">
        {selectedCount} message{selectedCount !== 1 ? 's' : ''} selected
      </span>
      <button
        onClick={onSave}
        disabled={isLoading}
        className="flex items-center space-x-1 px-2 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Save className="w-3 h-3" />
        <span>Save</span>
      </button>
      <button
        onClick={onClear}
        className="flex items-center space-x-1 px-2 py-1 text-gray-600 hover:text-gray-800 text-sm"
      >
        <X className="w-3 h-3" />
        <span>Clear</span>
      </button>
    </div>
  );
}