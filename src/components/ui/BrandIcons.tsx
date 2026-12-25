import Image from "next/image";
import React from "react";

interface IconProps {
  size?: number;
  className?: string;
}

/**
 * Official Relay Workspace brand mark from https://relay-workspace.parthnagar.dev/relay-icon.svg
 */
export const RelayBrandIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <rect width="64" height="64" rx="14" fill="#194a3d" />
    <path
      d="m24 23-9 9 9 9m16-18 9 9-9 9m-5-21-6 24"
      stroke="#f4f1ea"
      strokeWidth="4.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// White Invertocat from https://brand.github.com/foundations/logo
export const GitHubIcon: React.FC<IconProps> = ({ size = 20, className }) => (
  <Image
    src="/brands/github-white.svg"
    alt=""
    aria-hidden="true"
    width={size}
    height={size}
    unoptimized
    className={className}
    style={{
      backgroundColor: "#116329",
      borderRadius: "18%",
      padding: size * 0.12,
      objectFit: "contain",
    }}
  />
);

// The official In logo includes the registered mark to the right of the square.
// https://brand.linkedin.com/downloads
export const LinkedInIcon: React.FC<IconProps> = ({ size = 20, className }) => (
  <Image
    src="/brands/linkedin.png"
    alt=""
    aria-hidden="true"
    width={Math.round((size * 635) / 540)}
    height={size}
    unoptimized
    className={className}
    style={{ objectFit: "contain" }}
  />
);

/**
 * Real multi-color Gmail "M" envelope brand mark
 */
export const GmailIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M2 6.5V18a2 2 0 0 0 2 2h2.5V10.8L12 15l5.5-4.2V20H20a2 2 0 0 0 2-2V6.5a2 2 0 0 0-3.2-1.6L12 10 5.2 4.9A2 2 0 0 0 2 6.5Z"
      fill="#EA4335"
    />
    <path d="M2 6.5V18a2 2 0 0 0 2 2h2.5v-9.2L2 7.4V6.5Z" fill="#4285F4" />
    <path d="M22 6.5V18a2 2 0 0 1-2 2h-2.5v-9.2L22 7.4V6.5Z" fill="#34A853" />
    <path d="M17.5 10.8V5.9L20.8 4.4A1.5 1.5 0 0 1 22 6.5v.9l-4.5 3.4Z" fill="#FBBC04" />
  </svg>
);
