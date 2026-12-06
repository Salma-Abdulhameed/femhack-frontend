import React from "react";

export function BrandLogo({ className = "h-8 w-8" }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" fill="#4B5563" />
      <path
        d="M9 26V16.5C9 11.8056 13.0294 8 18 8C22.9706 8 27 11.8056 27 16.5V26"
        stroke="#F9FAFB"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M14 19.2L16.9 22.1L22.6 15.6"
        stroke="#D1D5DB"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
