"use client";

import React from "react";
import Image from "next/image";
import styles from "./Journey.module.css";
import { profile } from "@/content/profile";
import { GraduationCap, Users, Sparkles, Calendar, Award, ExternalLink } from "lucide-react";

const getCategoryIcon = (category: string) => {
  if (category.includes("Academic"))
    return <GraduationCap size={20} className={styles.headerIcon} />;
  if (category.includes("Hackathon")) return <Award size={20} className={styles.headerIcon} />;
  if (category.includes("Collaborative")) return <Users size={20} className={styles.headerIcon} />;
  return <Sparkles size={20} className={styles.headerIcon} />;
};

export const Journey: React.FC = () => {
  return (
    <section id="journey" className={styles.journeySection} aria-label="Journey & Milestones">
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
                        aria-label={`View LinkedIn post for ${item.title}`}
                      >
                        <span>View LinkedIn Post</span>
                        <ExternalLink size={13} />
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
