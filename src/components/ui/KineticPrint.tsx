import { Fragment } from "react";
import styles from "./KineticPrint.module.css";

interface KineticPrintProps {
  slug: string;
  className?: string;
}

const round = (value: number) => Math.round(value * 100) / 100;

// Each print is a stack of cross-sections along its own curve. Round trigonometric
// values so server and browser agree on the exact SVG coordinates.
function section(slug: string, t: number) {
  const angle = t * Math.PI * 2;
  const offset = t - 0.5;
  switch (slug) {
    case "relay-workspace":
      return (
        <rect
          x="-95"
          y="-65"
          width="190"
          height="130"
          rx="14"
          transform={`translate(${round(158 * offset)} ${round(-74 * offset)}) rotate(${round(132 * offset - 24)})`}
        />
      );
    case "healthdost":
      return (
        <ellipse
          cx={round(offset * 290)}
          cy={round(Math.sin(angle) * 57)}
          rx={round(38 + Math.sin(angle * 2) * 12)}
          ry={round(54 + Math.sin(angle) ** 2 * 24)}
        />
      );
    case "civic-issue-system":
      return (
        <path
          d="M0 -71 144 0 0 71 -144 0Z"
          transform={`translate(${round(Math.sin(angle) * 22)} ${round(140 * offset)}) scale(${round(1 - 0.34 * Math.sin(angle / 2))} 1)`}
        />
      );
    case "online-examination-system":
      return (
        <rect
          x="-46"
          y="-128"
          width="92"
          height="148"
          rx="8"
          transform={`translate(0 56) rotate(${round(offset * 202)})`}
        />
      );
    default:
      return (
        <ellipse cx="90" rx="57" ry="80" transform={`scale(1 .88) rotate(${round(t * 360)})`} />
      );
  }
}

export function KineticPrint({ slug, className }: KineticPrintProps) {
  // Split alternate strokes into two moving planes to keep hover animation cheap.
  const layers = [0, 1].map((layer) => (
    <g key={layer} className={styles.layer}>
      {Array.from({ length: 26 }, (_, i) => (
        <Fragment key={i}>
          {section(slug, (2 * i + layer) / (slug === "banking-management-system" ? 52 : 51))}
        </Fragment>
      ))}
    </g>
  ));

  return (
    <svg
      className={className}
      width="100%"
      height="100%"
      viewBox="-200 -160 400 320"
      fill="none"
      stroke="#121212"
      strokeWidth="1.5"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g className={styles.print}>{layers}</g>
    </svg>
  );
}
