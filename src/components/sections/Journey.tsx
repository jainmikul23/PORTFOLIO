"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ParticlePhoto } from "@/components/ui/ParticlePhoto";
import { profile } from "@/content/profile";
import { gsap, initGSAP, revealOnScroll } from "@/lib/animations/gsap";
import styles from "./Journey.module.css";

// Preserve each original certificate's margins, especially the wide selection list.
const aspectRatios: Record<string, string> = {
  "/images/codespire-top10.jpg": "1080 / 758",
  "/images/kriyeta-finalist.jpg": "864 / 680",
  "/images/quantnexaai-intern-round1.jpg": "1024 / 238",
};

export function Journey() {
  const sectionRef = useRef<HTMLElement>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const [original, setOriginal] = useState<{ src: string; alt: string } | null>(null);

  useEffect(() => {
    initGSAP();
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const context = gsap.context(() => {
        gsap.utils.toArray<HTMLElement>(`.${styles.milestone}`).forEach((item) => {
          revealOnScroll(Array.from(item.children), {
            trigger: item,
            y: 16,
            stagger: 0.055,
            duration: 0.66,
          });
        });
      }, sectionRef);
      return () => context.revert();
    });
    return () => media.revert();
  }, []);

  return (
    <section
      id="journey"
      ref={sectionRef}
      className={styles.section}
      aria-labelledby="journey-title"
    >
      <p className={styles.label}>03 &nbsp;/&nbsp; Awards</p>
      <h2 id="journey-title">Awards &amp; milestones</h2>
      {profile.journey.map(
        ({ title, period, category, organization, description, link, image, badge }) => (
          <article className={styles.milestone} key={title}>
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
                      {link.includes("linkedin.com") ? "View on LinkedIn" : "Open Relay Workspace"}
                      <span aria-hidden="true">↗</span>
                    </a>
                  )}
                  {image && (
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      aria-label={`View original ${badge || title}`}
                      onClick={() => {
                        setOriginal({ src: image, alt: badge || title });
                        viewer.current?.showModal();
                      }}
                    >
                      View original
                    </button>
                  )}
                </div>
              )}
            </div>
            {image && (
              <div className={styles.image} style={{ aspectRatio: aspectRatios[image] ?? "4 / 3" }}>
                <ParticlePhoto src={image} alt={badge || title} />
              </div>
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
