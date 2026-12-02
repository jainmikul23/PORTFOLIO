"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import styles from "./Journey.module.css";
import { profile } from "@/content/profile";
import { gsap, initGSAP, revealOnScroll } from "@/lib/animations/gsap";
import { haptic } from "@/lib/haptics";
import {
  GraduationCap,
  Users,
  Sparkles,
  Calendar,
  Award,
  ExternalLink,
  Briefcase,
} from "lucide-react";
import { LinkedInIcon, RelayBrandIcon } from "@/components/ui/BrandIcons";

const getCategoryIcon = (category: string) => {
  if (category.includes("Internship"))
    return <Briefcase size={20} className={styles.headerIcon} aria-hidden="true" />;
  if (category.includes("Academic"))
    return <GraduationCap size={20} className={styles.headerIcon} aria-hidden="true" />;
  if (category.includes("Hackathon"))
    return <Award size={20} className={styles.headerIcon} aria-hidden="true" />;
  if (category.includes("Collaborative"))
    return <Users size={20} className={styles.headerIcon} aria-hidden="true" />;
  return <Sparkles size={20} className={styles.headerIcon} aria-hidden="true" />;
};

export const Journey: React.FC = () => {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    initGSAP();
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        gsap.utils.toArray<HTMLElement>(`.${styles.timelineItem}`).forEach((item) => {
          const card = item.querySelector(`.${styles.milestoneCard}`);
          const dot = item.querySelector(`.${styles.spineDot}`);
          const period = item.querySelector(`.${styles.periodCol}`);
          const photo = item.querySelector(`.${styles.milestoneImageWrapper}`);

          if (card) {
            revealOnScroll(card, {
              trigger: item,
              y: 52,
              scale: 0.97,
              duration: 0.85,
              start: "top 92%",
              onEnter: () => haptic.selection(),
            });
          }

          if (photo) {
            gsap.fromTo(
              photo,
              { y: 14 },
              {
                y: -14,
                ease: "none",
                scrollTrigger: {
                  trigger: item,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: 0.8,
                },
              },
            );
          }

          if (dot) {
            revealOnScroll(dot, {
              trigger: item,
              y: 0,
              scale: 0.35,
              startOpacity: 0.4,
              duration: 0.65,
              ease: "back.out(1.7)",
              start: "top 92%",
            });
          }

          if (period) {
            revealOnScroll(period, {
              trigger: item,
              y: 0,
              x: -18,
              duration: 0.75,
              ease: "power2.out",
              start: "top 92%",
            });
          }
        });
      }, sectionRef);

      return () => ctx.revert();
    });

    return () => media.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="journey"
      className={styles.journeySection}
      aria-label="Journey & Milestones"
    >
      <div className={styles.container}>
        <div className={styles.sectionHeader}>
          <span className="label-caps">EDUCATION &amp; ACHIEVEMENTS</span>
          <h2 className={styles.sectionTitle}>
            Hackathons &amp; <span className={styles.accentText}>certificates.</span>
          </h2>
          <p className={styles.sectionSubtitle}>
            My education, hackathon results, and project milestones.
          </p>
        </div>

        <div className={styles.timelineWrapper}>
          {profile.journey.map((item, idx) => (
            <div key={idx} className={styles.timelineItem}>
              {/* Left Column: Period Badge */}
              <div className={styles.periodCol}>
                <span className={styles.periodBadge}>
                  <Calendar size={13} />
                  {item.period}
                </span>
                <span className={styles.categoryTag}>{item.category}</span>
              </div>

              {/* Center Column: Spine & Dot */}
              <div className={styles.spineCol}>
                <span className={styles.spineDot} />
                {idx !== profile.journey.length - 1 && <span className={styles.spineLine} />}
              </div>

              {/* Right Column: Narrative Card */}
              <div className={styles.cardCol}>
                <div className={styles.milestoneCard}>
                  <div className={styles.cardHeader}>
                    {getCategoryIcon(item.category)}
                    <h3 className={styles.milestoneTitle}>{item.title}</h3>
                  </div>

                  <span className={styles.organization}>{item.organization}</span>
                  <p className={styles.description}>{item.description}</p>

                  {item.image && (
                    <div className={styles.milestoneImageWrapper}>
                      <Image
                        src={item.image}
                        alt={item.title}
                        width={520}
                        height={340}
                        className={styles.milestoneImage}
                      />
                      <div className={styles.imageOverlayBadge}>
                        <Award size={14} className={styles.awardIcon} />
                        <span>{item.badge || item.organization}</span>
                      </div>
                    </div>
                  )}

                  {item.link && (
                    <div className={styles.cardActions}>
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.linkedinLink}
                        aria-label={
                          item.link.includes("linkedin.com")
                            ? `View LinkedIn post for ${item.title}`
                            : `Open live link for ${item.title}`
                        }
                      >
                        {item.link.includes("linkedin.com") ? (
                          <LinkedInIcon size={14} />
                        ) : (
                          <RelayBrandIcon size={15} />
                        )}
                        <span>
                          {item.link.includes("linkedin.com")
                            ? "View LinkedIn Post"
                            : "Open Relay Workspace"}
                        </span>
                        <ExternalLink size={13} aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
