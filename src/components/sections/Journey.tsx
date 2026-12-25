"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { LinkedInIcon, RelayBrandIcon } from "@/components/ui/BrandIcons";
import { profile } from "@/content/profile";
import { ScrollTitle } from "@/components/ui/ScrollTitle";
import styles from "./Journey.module.css";

// Preserve each original certificate's margins, especially the wide selection list.
const aspectRatios: Record<string, string> = {
  "/images/codespire-top10.jpg": "1080 / 758",
  "/images/kriyeta-finalist.jpg": "864 / 680",
  "/images/quantnexaai-intern-round1.jpg": "1024 / 238",
};

export function Journey() {
  const viewer = useRef<HTMLDialogElement>(null);
  const [original, setOriginal] = useState<{ src: string; alt: string } | null>(null);
  const openOriginal = (src: string, alt: string) => {
    setOriginal({ src, alt });
    viewer.current?.showModal();
  };

  return (
    <section id="journey" className={styles.section} aria-labelledby="journey-title">
      <p className={styles.label}>03 &nbsp;/&nbsp; Awards</p>
      <ScrollTitle id="journey-title">Awards &amp; milestones</ScrollTitle>
      {profile.journey.map(
        ({ title, period, category, organization, description, link, image, badge }) => (
          <article data-scroll-row className={styles.milestone} key={title}>
            <div className={styles.date}>
              {period}
              <span>{category}</span>
            </div>
            <div className={styles.copy}>
              <h3>{title}</h3>
              <p className={styles.organization}>{organization}</p>
              <p className={styles.description}>{description}</p>
              {(link || image) && (
                <div className={styles.actions}>
                  {link && (
                    <a href={link} target="_blank" rel="noopener noreferrer">
                      {link.includes("linkedin.com") ? (
                        <>
                          <LinkedInIcon size={18} />
                          View on LinkedIn
                        </>
                      ) : (
                        <>
                          <RelayBrandIcon />
                          Open Relay Workspace
                        </>
                      )}
                    </a>
                  )}
                  {image && (
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      aria-label={`View original ${badge || title}`}
                      onClick={() => openOriginal(image, badge || title)}
                    >
                      View original
                    </button>
                  )}
                </div>
              )}
            </div>
            {image && (
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={`Enlarge ${badge || title}`}
                className={styles.image}
                style={{ aspectRatio: aspectRatios[image] ?? "4 / 3" }}
                onClick={() => openOriginal(image, badge || title)}
              >
                <Image src={image} alt={badge || title} fill unoptimized />
              </button>
            )}
          </article>
        ),
      )}
      <dialog
        ref={viewer}
        className={styles.viewer}
        aria-labelledby="award-caption"
        data-lenis-prevent
        onClose={() => setOriginal(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) viewer.current?.close();
        }}
      >
        <div className={styles.viewerBar}>
          <p id="award-caption">{original?.alt}</p>
          <button type="button" onClick={() => viewer.current?.close()}>
            Close
          </button>
        </div>
        {original && (
          <div
            className={styles.original}
            style={{ aspectRatio: aspectRatios[original.src] ?? "4 / 3" }}
          >
            <Image src={original.src} alt={original.alt} fill unoptimized />
          </div>
        )}
      </dialog>
    </section>
  );
}
