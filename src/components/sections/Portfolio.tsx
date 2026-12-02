"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { gsap, initGSAP, revealOnScroll } from "@/lib/animations/gsap";
import { haptic } from "@/lib/haptics";
import { profile } from "@/content/profile";
import { Contact } from "./Contact";
import { Journey } from "./Journey";
import styles from "./Portfolio.module.css";

const OrbitCore = dynamic(() => import("@/components/three/OrbitCore"), { ssr: false });

const names = ["HealthDost", "Civic Issue System", "Online Examination", "Banking Management"];
const categories = [
  "HEALTHCARE · AI",
  "CIVIC TECH · FULL STACK",
  "EDUCATION · FRONTEND",
  "FINTECH · BACKEND",
];

export function Portfolio() {
  const root = useRef<HTMLDivElement>(null);
  const [orbitPaused, setOrbitPaused] = useState(false);
  const [orbitReady, setOrbitReady] = useState(false);
  useEffect(() => {
    initGSAP();
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const context = gsap.context(() => {
        gsap.from("[data-entry]", {
          y: 34,
          opacity: 0,
          duration: 1.4,
          stagger: 0.12,
          delay: 1.5,
          ease: "power3.out",
        });
        gsap.to(`.${styles.aura}`, {
          y: 180,
          scale: 1.3,
          opacity: 0.3,
          scrollTrigger: {
            trigger: `.${styles.hero}`,
            start: "top top",
            end: "bottom top",
            scrub: 1.4,
          },
        });
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
          revealOnScroll(el, { y: 45, duration: 1 });
        });
        gsap.utils.toArray<HTMLElement>(`.${styles.project}`).forEach((card, index) => {
          revealOnScroll(card, {
            y: 64,
            scale: 0.96,
            duration: 0.95,
            delay: (index % 2) * 0.08,
            start: "top 90%",
            onEnter: () => haptic.cardReveal(),
          });

          const artwork = card.querySelector(
            `.${styles.projectVisual} > div:first-child`,
          ) as HTMLElement | null;
          if (artwork) {
            gsap.fromTo(
              artwork,
              { y: 14 },
              {
                y: -14,
                ease: "none",
                scrollTrigger: {
                  trigger: card,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: 1,
                },
              },
            );
          }
        });
        revealOnScroll(`.${styles.aboutFacts} > div`, {
          trigger: `.${styles.aboutFacts}`,
          y: 24,
          duration: 0.85,
          stagger: 0.12,
          start: "top 90%",
        });
      }, root);
      return () => context.revert();
    });
    return () => media.revert();
  }, []);

  const tilt = (event: React.PointerEvent<HTMLElement>) => {
    if (
      event.pointerType !== "mouse" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const card = event.currentTarget;
    const box = card.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    card.style.setProperty("--mx", `${x * 100}%`);
    card.style.setProperty("--my", `${y * 100}%`);
    gsap.to(card, {
      rotateY: (x - 0.5) * 5,
      rotateX: (0.5 - y) * 5,
      duration: 0.65,
      ease: "power2.out",
    });
  };

  return (
    <div ref={root} className={styles.portfolio}>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <header className={styles.navigation}>
        <a href="#hero" className={styles.wordmark} aria-label="Mikul Jain home">
          mikul<span>®</span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#projects">Work</a>
          <a href="#about">About</a>
          <a href="#journey">Awards</a>
          <a href="#contact" className={styles.navContact}>
            Let’s talk
          </a>
        </nav>
      </header>
      <main id="main-content">
        <section id="hero" className={styles.hero}>
          <div className={styles.aura} aria-hidden="true" />
          <div className={styles.heroTop} data-entry>
            <span>FULL STACK DEVELOPER</span>
            <span>BASED IN INDORE, INDIA</span>
          </div>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow} data-entry>
              COMPUTER SCIENCE · AITR, INDORE
            </p>
            <h1 data-entry>
              Mikul Jain
              <br />
              <span>Full stack developer</span>
            </h1>
            <p className={styles.intro} data-entry>
              I’m a Computer Science student in Indore. I build web applications with React,
              Next.js, Python, and MySQL.
            </p>
            <div className={styles.heroActions} data-entry>
              <a
                className={styles.primaryButton}
                href="#projects"
                onClick={() => haptic.impact()}
              >
                Explore my work
              </a>
              <a
                className={styles.quietLink}
                href="#about"
                onClick={() => haptic.selection()}
              >
                A little about me
              </a>
            </div>
          </div>
          <div
            className={styles.orbitStage}
            role="img"
            aria-label="Interactive 3D Glass Orbit Core representing distributed systems architecture"
          >
            <div
              className={`${styles.orbitFallback} ${orbitReady ? styles.orbitFallbackHidden : ""}`}
              aria-hidden="true"
            />
            <OrbitCore paused={orbitPaused} onReady={() => setOrbitReady(true)} />
          </div>
          <div className={styles.objectCaption} data-entry>
            <span className={styles.cross} aria-hidden="true">
              +
            </span>
            <span>
              GLASS ORBIT CORE
              <br />
              <small>Distributed systems in motion</small>
            </span>
            <button
              type="button"
              className={styles.orbitPauseBtn}
              onClick={() => {
                haptic.selection();
                setOrbitPaused((prev) => !prev);
              }}
            >
              {orbitPaused ? "Resume" : "Pause"}
            </button>
          </div>
          <div className={styles.heroBottom} data-entry>
            <span>
              SCROLL TO DISCOVER <span className={styles.scrollLine} />
            </span>
            <span>REACT · NEXT.JS · PYTHON</span>
          </div>
        </section>
        <div className={styles.techStrip}>
          <span>TECH STACK</span>
          <p>
            React <i>·</i> Next.js <i>·</i> TypeScript <i>·</i> Python <i>·</i> MySQL <i>·</i>{" "}
            Three.js
          </p>
        </div>
        <section id="projects" className={styles.work}>
          <div className={styles.sectionHeading} data-reveal>
            <div>
              <p className={styles.eyebrow}>SELECTED WORK</p>
              <h2>Projects</h2>
            </div>
            <p>
              Web applications I’ve built for healthcare, civic reporting, examinations, and
              banking.
            </p>
          </div>
          <div className={styles.projectGrid}>
            {profile.projects.map((project, index) => (
              <article
                key={project.slug}
                className={styles.project}
                onPointerMove={tilt}
                onPointerLeave={(e) => {
                  gsap.to(e.currentTarget, {
                    rotateX: 0,
                    rotateY: 0,
                    duration: 0.8,
                    ease: "elastic.out(1,.6)",
                  });
                }}
              >
                <Link
                  href={`/projects/${project.slug}`}
                  className={styles.projectLink}
                  aria-label={`Explore ${names[index]}`}
                  data-haptic="heavy"
                  onClick={() => haptic.heavy()}
                >
                  <div className={`${styles.projectVisual} ${styles[`visual${index}`]}`}>
                    {index === 0 ? (
                      <div className={styles.healthMock}>
                        <span>
                          healthdost<span>✳</span>
                        </span>
                        <p>
                          Rural healthcare
                          <br />
                          assistance.
                        </p>
                        <div className={styles.healthWave}>＋</div>
                        <small>AI-ASSISTED HEALTHCARE</small>
                      </div>
                    ) : index === 1 ? (
                      <div className={styles.civicMock}>
                        <div className={styles.mapGrid} />
                        <span className={styles.mapPin}>+</span>
                        <div className={styles.mapTicket}>
                          <span>Community report</span>
                          <strong>
                            Report and track
                            <br />
                            civic issues.
                          </strong>
                          <small>Reported · Verified · Resolved</small>
                        </div>
                      </div>
                    ) : index === 2 ? (
                      <div className={styles.examMock}>
                        <span>ONLINE EXAMINATION</span>
                        <strong>
                          Questions, answers,
                          <br />
                          and timed tests.
                        </strong>
                        <div>
                          <b>Question 08</b>
                          <span>24:59</span>
                        </div>
                        <i />
                        <i />
                        <i />
                      </div>
                    ) : (
                      <div className={styles.bankMock}>
                        <span>BANKING MANAGEMENT</span>
                        <div className={styles.bankCard}>
                          <span>MJ / BANKING</span>
                          <strong>Accounts & transfers.</strong>
                          <small>ATOMIC TRANSACTIONS · PRECISE BY DESIGN</small>
                        </div>
                      </div>
                    )}
                    <span className={styles.previewLabel}>INTERFACE CONCEPT</span>
                  </div>
                  <div className={styles.projectInfo}>
                    <span>{categories[index]}</span>
                    <h3>
                      {names[index]}
                      <span>View project</span>
                    </h3>
                    <p>{project.tagline}</p>
                    <div className={styles.tags}>
                      {project.stack.slice(0, 3).map((tag) => (
                        <span key={tag}>{tag}</span>
                      ))}
                    </div>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </section>
        <section id="about" className={styles.about}>
          <div className={styles.portrait} data-reveal>
            <Image
              src="/mikul-jain.jpg"
              alt="Mikul Jain outdoors by the water"
              width={1024}
              height={1014}
              loading="lazy"
              sizes="(max-width: 640px) 88vw, 38vw"
            />
            <span>MIKUL JAIN · INDORE, INDIA</span>
          </div>
          <div className={styles.aboutCopy} data-reveal>
            <p className={styles.eyebrow}>ABOUT ME</p>
            <h2>
              Computer Science
              <br />
              <span>at AITR, Indore.</span>
            </h2>
            <p>
              I’m studying B.Tech in Computer Science &amp; Engineering at Acropolis Institute of
              Technology and Research, Indore, with an 8.22 CGPA.
            </p>
            <p>
              I work with React, Next.js, Node.js, Python, and MySQL. My projects include
              HealthDost, a civic issue reporting system, an examination platform, and a banking
              management system.
            </p>
            <p>
              Outside development, I enjoy cricket, football, hiking, rafting, films, reading, and
              music.
            </p>
            <div className={styles.aboutFacts}>
              <div>
                <strong>8.22</strong>
                <span>CGPA · Computer Science</span>
              </div>
              <div>
                <strong>Top 10</strong>
                <span>CodeSpire 3.0 · Team Hashira</span>
              </div>
            </div>
            <a
              className={styles.quietLink}
              href={profile.links.github}
              target="_blank"
              rel="noopener noreferrer"
            >
              Find me on GitHub
            </a>
          </div>
        </section>
        <Journey />
        <Contact />
      </main>
      <footer className={styles.footer}>
        <a href="#hero" className={styles.wordmark}>
          mikul<span>®</span>
        </a>
        <span>© {new Date().getFullYear()} Mikul Jain</span>
        <div>
          <a href={profile.links.github}>GitHub</a>
          <a href={profile.links.linkedin}>LinkedIn</a>
          <a href="#hero">Back to top</a>
        </div>
      </footer>
    </div>
  );
}
