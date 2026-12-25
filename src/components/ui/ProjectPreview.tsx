import Image from "next/image";
import type { Project } from "@/content/schema";

interface ProjectPreviewProps {
  preview: Project["preview"];
  className?: string;
  priority?: boolean;
}

// All five captures share a 16:10 viewport. Preserve the original pixels for UI text.
export function ProjectPreview({ preview, className, priority }: ProjectPreviewProps) {
  return (
    <Image
      className={className}
      src={preview.src}
      alt={preview.alt}
      width={1600}
      height={1000}
      unoptimized
      priority={priority}
    />
  );
}
