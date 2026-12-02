"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { gsap, initGSAP, revealOnScroll } from "@/lib/animations/gsap";
import { haptic } from "@/lib/haptics";
import { profile } from "@/content/profile";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Clock,
  HeartPulse,
  MapPin,
  Orbit,
  Pause,
  Play,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { GitHubIcon, LinkedInIcon, RelayBrandIcon } from "@/components/ui/BrandIcons";
import { Contact } from "./Contact";
import { Journey } from "./Journey";
import styles from "./Portfolio.module.css";

const OrbitCore = dynamic(() => import("@/components/three/OrbitCore"), { ssr: false });

const PROJECT_DISPLAY: Record<
  string,
  { name: string; category: string; visualClass: string; badge?: string }
> = {
  "relay-workspace": {
    name: "Relay Workspace",
    category: "DEVTOOLS · INTERNSHIP SELECTED",
    visualClass: "visualRelay",
    badge: "ROUND 1 INTERNSHIP SELECTED",
  },
  healthdost: {
    name: "HealthDost",
    category: "HEALTHCARE · AI",
    visualClass: "visual0",
  },
  "civic-issue-system": {
    name: "Civic Issue System",
    category: "CIVIC TECH · FULL STACK",
    visualClass: "visual1",
  },
  "online-examination-system": {
    name: "Online Examination",
    category: "EDUCATION · FRONTEND",
    visualClass: "visual2",
  },
  "banking-management-system": {
    name: "Banking Management",
    category: "FINTECH · BACKEND",
    visualClass: "visual3",
  },
};

export function Portfolio() {
  const root = useRef<HTMLDivElement>(null);
  const [orbitPaused, setOrbitPaused] = useState(false);
  const [orbitReady, setOrbitReady] = useState(false);
  useEffect(() => {
    initGSAP();
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      let heroEntered = false;
      let fallbackTimer: number | undefined;
      let playHeroEntry: (() => void) | undefined;

      const context = gsap.context(() => {
        // Stage hero elements behind lifting loader curtain for seamless spring bounce entrance
        gsap.set(`.${styles.hero}`, { scale: 0.965, y: 18, transformOrigin: "center top" });
        gsap.set(`.${styles.aura}`, { scale: 0.72, opacity: 0 });
        gsap.set(`.${styles.navigation}`, { y: -36, scale: 0.94, opacity: 0 });
        gsap.set("[data-entry]", { y: 44, scale: 0.96, opacity: 0 });
        gsap.set(`.${styles.heroActions} > a`, { y: 22, scale: 0.86, opacity: 0 });
        gsap.set(`.${styles.orbitStage}`, { scale: 0.72, y: 38, rotate: -10, opacity: 0 });

        playHeroEntry = () => {
          if (heroEntered) return;
          heroEntered = true;

          gsap
            .timeline()
            .to(
              `.${styles.hero}`,
              {
                scale: 1,
                y: 0,
                duration: 1.05,
                ease: "power4.out",
                clearProps: "transform",
              },
              0,
            )
            .to(
              `.${styles.aura}`,
              {
                scale: 1,
                opacity: 1,
                duration: 1.15,
                ease: "power3.out",
              },
              0.05,
            )
            .to(
              `.${styles.navigation}`,
              {
                y: 0,
                scale: 1,
                opacity: 1,
                duration: 0.95,
                ease: "back.out(1.6)",
              },
              0.08,
            )
            .to(
              "[data-entry]",
              {
                y: 0,
                scale: 1,
                opacity: 1,
                duration: 1.05,
                stagger: 0.075,
                ease: "back.out(1.25)",
              },
              0.12,
            )
            .to(
              `.${styles.heroActions} > a`,
              {
                y: 0,
                scale: 1,
                opacity: 1,
                duration: 1.15,
                stagger: 0.08,
                ease: "elastic.out(1, 0.65)",
              },
              0.32,
            )
            .to(
              `.${styles.orbitStage}`,
              {
                scale: 1,
                y: 0,
                rotate: 0,
                opacity: 1,
                duration: 1.4,
                ease: "elastic.out(1, 0.68)",
              },
              0.18,
            );
        };

        gsap.fromTo(
          `.${styles.aura}`,
          { y: 0 },
          {
            y: 180,
            ease: "none",
            scrollTrigger: {
              trigger: `.${styles.hero}`,
              start: "top top",
              end: "bottom top",
              scrub: 1.4,
            },
          },
        );
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
          revealOnScroll(el, { y: 45, duration: 1 });
        });

        const projectCards = gsap.utils.toArray<HTMLElement>(`.${styles.project}`);
        projectCards.forEach((card, index) => {
          revealOnScroll(card, {
            y: 68,
            scale: 0.95,
            duration: 0.95,
            start: "top 92%",
            onEnter: () => haptic.cardReveal(),
          });

          // Continuous 3D sticky-deck compression when the next card scrolls over this card
          const nextCard = projectCards[index + 1];
          const cardSurface = card.querySelector(`.${styles.projectLink}`) as HTMLElement | null;
          if (nextCard && cardSurface) {
            const targetScale = 0.89 + index * 0.022;
            gsap.fromTo(
              cardSurface,
              {
                scale: 1,
                rotateX: 0,
                filter: "brightness(1)",
                transformPerspective: 1400,
              },
              {
                scale: targetScale,
                rotateX: -2.4,
                filter: "brightness(0.95)",
                ease: "none",
                scrollTrigger: {
                  trigger: nextCard,
                  start: "top 86%",
                  end: "top 20%",
                  scrub: 0.65,
                },
              },
            );
          }

          const artwork = card.querySelector(
            `.${styles.projectVisual} > div:first-child`,
          ) as HTMLElement | null;
          if (artwork) {
            gsap.fromTo(
              artwork,
              { y: 18 },
              {
                y: -18,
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

      const handleLoaded = () => playHeroEntry?.();
      if (document.documentElement.dataset.portfolioLoaded === "true") {
        handleLoaded();
      } else {
        window.addEventListener("portfolio:loaded", handleLoaded, { once: true });
        // Safety fallback if LoadingScreen is skipped or slow fonts timeout
        fallbackTimer = window.setTimeout(handleLoaded, 2900);
      }

      return () => {
        window.removeEventListener("portfolio:loaded", handleLoaded);
        if (fallbackTimer) window.clearTimeout(fallbackTimer);
        context.revert();
      };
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
                <span>Explore my work</span>
                <ArrowRight size={16} aria-hidden="true" />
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
            <Orbit size={15} className={styles.cross} aria-hidden="true" />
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
              {orbitPaused ? (
                <Play size={10} aria-hidden="true" />
              ) : (
                <Pause size={10} aria-hidden="true" />
              )}
              <span>{orbitPaused ? "Resume" : "Pause"}</span>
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
              Web applications I’ve built for browser IDEs, healthcare, civic reporting,
              examinations, and banking.
            </p>
          </div>
          <div className={styles.projectGrid}>
            {profile.projects.map((project, index) => {
              const meta = PROJECT_DISPLAY[project.slug] ?? {
                name: project.title,
                category: "ENGINEERING",
                visualClass: `visual${index % 4}`,
              };
              const isRelay = project.slug === "relay-workspace";

              return (
                <article
                  key={project.slug}
                  className={styles.project}
                  style={{ "--card-index": index } as React.CSSProperties}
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
                    aria-label={`Explore ${meta.name}`}
                    data-haptic="heavy"
                    onClick={() => haptic.heavy()}
                  >
                    <div
                      className={`${styles.projectVisual} ${styles[meta.visualClass] ?? styles.visual0}`}
                    >
                      {isRelay ? (
                        <div className={styles.relayMock}>
                          <div className={styles.relayTop}>
                            <span className={styles.relayBrandWrap}>
                              <RelayBrandIcon size={20} />
                              <span>Relay</span>
                            </span>
                            <small>relay-workspace.parthnagar.dev</small>
                          </div>
                          <div className={styles.relayWindow}>
                            <div className={styles.relayTabs}>
                              <span>notebook.ipynb</span>
                              <span>preview.html</span>
                            </div>
                            <strong>
                              Write, run &amp;
                              <br />
                              preview code.
                            </strong>
                            <small>MONACO EDITOR · PYTHON KERNEL · CSV ANALYTICS</small>
                          </div>
                        </div>
                      ) : project.slug === "healthdost" ? (
                        <div className={styles.healthMock}>
                          <span>
                            healthdost
                            <HeartPulse size={18} aria-hidden="true" />
                          </span>
                          <p>
                            Rural healthcare
                            <br />
                            assistance.
                          </p>
                          <div className={styles.healthWave}>
                            <Plus size={42} strokeWidth={2.2} aria-hidden="true" />
                          </div>
                          <small>AI-ASSISTED HEALTHCARE</small>
                        </div>
                      ) : project.slug === "civic-issue-system" ? (
                        <div className={styles.civicMock}>
                          <div className={styles.mapGrid} />
                          <span className={styles.mapPin}>
                            <MapPin size={18} strokeWidth={2.2} aria-hidden="true" />
                          </span>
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
                      ) : project.slug === "online-examination-system" ? (
                        <div className={styles.examMock}>
                          <span>ONLINE EXAMINATION</span>
                          <strong>
                            Questions, answers,
                            <br />
                            and timed tests.
                          </strong>
                          <div>
                            <b>Question 08</b>
                            <span className={styles.examTimer}>
                              <Clock size={11} aria-hidden="true" />
                              24:59
                            </span>
                          </div>
                          <i />
                          <i />
                          <i />
                        </div>
                      ) : (
                        <div className={styles.bankMock}>
                          <span>BANKING MANAGEMENT</span>
                          <div className={styles.bankCard}>
                            <span className={styles.bankCardTop}>
                              <span>MJ / BANKING</span>
                              <ShieldCheck size={16} aria-hidden="true" />
                            </span>
                            <strong>Accounts &amp; transfers.</strong>
                            <small>ATOMIC TRANSACTIONS · PRECISE BY DESIGN</small>
                          </div>
                        </div>
                      )}
                      <span className={styles.previewLabel}>
                        {meta.badge ?? "INTERFACE CONCEPT"}
                      </span>
                    </div>
                    <div className={styles.projectInfo}>
                      <span>{meta.category}</span>
                      <h3>
                        {meta.name}
                        <span className={styles.viewProjectLabel}>
                          View project
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </span>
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
              );
            })}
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
              className={`${styles.quietLink} ${styles.iconLink}`}
              href={profile.links.github}
              target="_blank"
              rel="noopener noreferrer"
            >
              <GitHubIcon size={15} />
              <span>Find me on GitHub</span>
              <ArrowUpRight size={14} aria-hidden="true" />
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
          <a href={profile.links.github} target="_blank" rel="noopener noreferrer" className={styles.iconLink}>
            <GitHubIcon size={14} />
            <span>GitHub</span>
          </a>
          <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer" className={styles.iconLink}>
            <LinkedInIcon size={14} />
            <span>LinkedIn</span>
          </a>
          <a href="#hero" className={styles.iconLink}>
            <span>Back to top</span>
            <ArrowUp size={13} aria-hidden="true" />
          </a>
        </div>
      </footer>
    </div>
  );
}
