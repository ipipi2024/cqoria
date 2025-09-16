'use client';

import React from 'react';

interface TreeLoadingProps {
  className?: string;
}

export default function TreeLoading({ className = '' }: TreeLoadingProps) {
  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      {/* Tree Animation */}
      <div className="relative w-48 h-48 mb-6">
        <svg
          viewBox="0 0 200 200"
          className="w-full h-full"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Tree Trunk */}
          <rect
            x="95"
            y="150"
            width="10"
            height="30"
            fill="#8B4513"
            className="animate-pulse"
          />

          {/* Root System */}
          <g className="animate-pulse" style={{ animationDelay: '0.5s' }}>
            <path
              d="M100 180 Q85 190 70 185"
              stroke="#8B4513"
              strokeWidth="2"
              fill="none"
              className="opacity-60"
            />
            <path
              d="M100 180 Q115 190 130 185"
              stroke="#8B4513"
              strokeWidth="2"
              fill="none"
              className="opacity-60"
            />
          </g>

          {/* Main Branches */}
          <g className="animate-pulse" style={{ animationDelay: '1s' }}>
            <path
              d="M100 150 Q80 130 60 120"
              stroke="#4A5D23"
              strokeWidth="3"
              fill="none"
            />
            <path
              d="M100 150 Q120 130 140 120"
              stroke="#4A5D23"
              strokeWidth="3"
              fill="none"
            />
            <path
              d="M100 150 Q100 120 100 100"
              stroke="#4A5D23"
              strokeWidth="3"
              fill="none"
            />
          </g>

          {/* Secondary Branches */}
          <g className="animate-pulse" style={{ animationDelay: '1.5s' }}>
            <path
              d="M60 120 Q50 110 40 105"
              stroke="#4A5D23"
              strokeWidth="2"
              fill="none"
            />
            <path
              d="M60 120 Q70 110 80 105"
              stroke="#4A5D23"
              strokeWidth="2"
              fill="none"
            />
            <path
              d="M140 120 Q130 110 120 105"
              stroke="#4A5D23"
              strokeWidth="2"
              fill="none"
            />
            <path
              d="M140 120 Q150 110 160 105"
              stroke="#4A5D23"
              strokeWidth="2"
              fill="none"
            />
            <path
              d="M100 100 Q90 90 80 85"
              stroke="#4A5D23"
              strokeWidth="2"
              fill="none"
            />
            <path
              d="M100 100 Q110 90 120 85"
              stroke="#4A5D23"
              strokeWidth="2"
              fill="none"
            />
          </g>

          {/* Leaves - Knowledge Nodes */}
          <g className="animate-pulse" style={{ animationDelay: '2s' }}>
            {/* Main knowledge clusters */}
            <circle cx="40" cy="105" r="8" fill="#22C55E" className="opacity-80 animate-pulse" />
            <circle cx="80" cy="85" r="6" fill="#16A34A" className="opacity-70 animate-pulse" style={{ animationDelay: '2.2s' }} />
            <circle cx="120" cy="85" r="6" fill="#16A34A" className="opacity-70 animate-pulse" style={{ animationDelay: '2.4s' }} />
            <circle cx="160" cy="105" r="8" fill="#22C55E" className="opacity-80 animate-pulse" style={{ animationDelay: '2.6s' }} />

            {/* Smaller knowledge points */}
            <circle cx="35" cy="95" r="4" fill="#4ADE80" className="opacity-60 animate-pulse" style={{ animationDelay: '2.8s' }} />
            <circle cx="50" cy="115" r="3" fill="#4ADE80" className="opacity-60 animate-pulse" style={{ animationDelay: '3s' }} />
            <circle cx="165" cy="95" r="4" fill="#4ADE80" className="opacity-60 animate-pulse" style={{ animationDelay: '3.2s' }} />
            <circle cx="150" cy="115" r="3" fill="#4ADE80" className="opacity-60 animate-pulse" style={{ animationDelay: '3.4s' }} />

            {/* Top knowledge crown */}
            <circle cx="85" cy="75" r="5" fill="#16A34A" className="opacity-75 animate-pulse" style={{ animationDelay: '3.6s' }} />
            <circle cx="100" cy="70" r="7" fill="#22C55E" className="opacity-85 animate-pulse" style={{ animationDelay: '3.8s' }} />
            <circle cx="115" cy="75" r="5" fill="#16A34A" className="opacity-75 animate-pulse" style={{ animationDelay: '4s' }} />
          </g>

          {/* Knowledge Flow Animation */}
          <g className="animate-pulse" style={{ animationDelay: '4.5s' }}>
            <circle cx="100" cy="70" r="2" fill="#FCD34D" className="animate-ping">
              <animate attributeName="r" values="2;6;2" dur="2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="1;0.3;1" dur="2s" repeatCount="indefinite" />
            </circle>
          </g>

          {/* Connecting Energy Lines */}
          <g className="opacity-30" style={{ animationDelay: '5s' }}>
            <path
              d="M100 70 Q70 90 40 105"
              stroke="#FCD34D"
              strokeWidth="1"
              fill="none"
              className="animate-pulse"
              strokeDasharray="2,2"
            />
            <path
              d="M100 70 Q130 90 160 105"
              stroke="#FCD34D"
              strokeWidth="1"
              fill="none"
              className="animate-pulse"
              strokeDasharray="2,2"
              style={{ animationDelay: '0.5s' }}
            />
          </g>
        </svg>
      </div>

      {/* Loading Text */}
      <div className="text-center space-y-2">
        <h3 className="text-lg font-semibold text-primary-600 animate-pulse">
          Grow Your Tree of Knowledge
        </h3>
        <p className="text-sm text-text-secondary animate-pulse" style={{ animationDelay: '1s' }}>
          Explore with CQORIA...
        </p>

        {/* Loading Dots */}
        <div className="flex justify-center space-x-1 mt-4">
          <div className="w-2 h-2 bg-primary-400 rounded-full animate-bounce"></div>
          <div className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
          <div className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
        </div>
      </div>
    </div>
  );
}