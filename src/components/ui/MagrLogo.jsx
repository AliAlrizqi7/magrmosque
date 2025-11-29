import React from "react";

// MAGR Logo embedded as SVG for offline support and no external requests
export default function MagrLogo({ className = "w-full h-full" }) {
  return (
    <svg 
      viewBox="0 0 512 512" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <rect width="512" height="512" fill="#1B7F5F" rx="64"/>
      <g transform="translate(70, 100)">
        <path 
          d="M186 0L236 50L186 100L136 50L186 0Z" 
          fill="#E8F4F1" 
          opacity="0.95"
        />
        <path 
          d="M126 60L176 110L126 160L76 110L126 60Z" 
          fill="#E8F4F1" 
          opacity="0.95"
        />
        <path 
          d="M246 60L296 110L246 160L196 110L246 60Z" 
          fill="#E8F4F1" 
          opacity="0.95"
        />
        <path 
          d="M66 120L116 170L66 220L16 170L66 120Z" 
          fill="#E8F4F1" 
          opacity="0.95"
        />
        <path 
          d="M186 120L236 170L186 220L136 170L186 120Z" 
          fill="#E8F4F1" 
          opacity="0.95"
        />
        <path 
          d="M306 120L356 170L306 220L256 170L306 120Z" 
          fill="#E8F4F1" 
          opacity="0.95"
        />
      </g>
      <text 
        x="256" 
        y="420" 
        fontSize="120" 
        fontWeight="bold" 
        fill="#E8F4F1" 
        textAnchor="middle" 
        fontFamily="Arial, sans-serif"
      >
        MAGR
      </text>
    </svg>
  );
}