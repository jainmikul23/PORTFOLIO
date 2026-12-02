"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { gsap, initGSAP } from "@/lib/animations/gsap";
import { profile } from "@/content/profile";
import { Contact } from "./Contact";
import styles from "./Portfolio.module.css";

const names = ["HealthDost", "Civic Issue System", "Online Examination", "Banking Management"];
const categories = [
  "HEALTHCARE · AI",
  "CIVIC TECH · FULL STACK",
  "EDUCATION · FRONTEND",
  "FINTECH · BACKEND",
];

export function Portfolio() {
  const root = useRef<HTMLDivElement>(null);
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
          gsap.from(el, {
            y: 45,
            opacity: 0,
            duration: 1,
            scrollTrigger: { trigger: el, start: "top 92%", once: true },
          });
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
              Thoughtful code. Tangible experiences.
            </p>
            <h1 data-entry>
              Built with logic.
              <br />
              <span>Made to feel.</span>
            </h1>
            <p className={styles.intro} data-entry>
              I’m Mikul. I bring a product mindset to full stack engineering — building useful
              things with a little more care.
            </p>
            <div className={styles.heroActions} data-entry>
              <a className={styles.primaryButton} href="#projects">
                Explore my work
              </a>
              <a className={styles.quietLink} href="#about">
                A little about me
              </a>
            </div>
          </div>
          <div className={styles.heroPortrait} data-entry>
            <div className={styles.photoFrame}>
              <Image
                src="/mikul-jain.jpg"
                alt="Mikul Jain outdoors by the water"
                width={1024}
                height={1014}
                priority
                sizes="(max-width: 640px) 85vw, 36vw"
              />
            </div>
            <span className={styles.photoSticker}>
              Always
              <br />
              curious.
            </span>
            <div className={styles.photoNote}>
              <strong>Mikul Jain</strong>
              <span>Developer. Explorer. Work in progress.</span>
            </div>
          </div>
          <div className={styles.heroBottom} data-entry>
            <span>
              SCROLL TO DISCOVER <span className={styles.scrollLine} />
            </span>
            <span>DESIGNED WITH INTENT / DEVELOPED WITH CARE</span>
          </div>
        </section>
        <div className={styles.techStrip}>
          <span>THE TOOLS BEHIND THE WORK</span>
          <p>
            React <i>·</i> Next.js <i>·</i> TypeScript <i>·</i> Python <i>·</i> MySQL <i>·</i>{" "}
            Three.js
          </p>
        </div>
        <section id="projects" className={styles.work}>
          <div className={styles.sectionHeading} data-reveal>
            <div>
              <p className={styles.eyebrow}>SELECTED WORK</p>
              <h2>Ideas, made real.</h2>
            </div>
            <p>
              Different problems. The same curiosity.
              <br />A selection of things I’ve been building.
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
                >
                  <div className={`${styles.projectVisual} ${styles[`visual${index}`]}`}>
                    {index === 0 ? (
                      <div className={styles.healthMock}>
                        <span>
                          healthdost<span>✳</span>
                        </span>
                        <p>
                          Care, closer
                          <br />
                          to home.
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
                            Better streets.
                            <br />
                            Together.
                          </strong>
                          <small>Reported · Verified · Resolved</small>
                        </div>
                      </div>
                    ) : index === 2 ? (
                      <div className={styles.examMock}>
                        <span>YOUR NEXT CHAPTER</span>
                        <strong>
                          Think clearly.
                          <br />
                          Test confidently.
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
                        <span>EVERY DETAIL. ACCOUNTED FOR.</span>
                        <div className={styles.bankCard}>
                          <span>MJ / BANKING</span>
                          <strong>Built on trust.</strong>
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
            <Image src="/mikul-jain.jpg" alt="Mikul Jain" width={1024} height={1014} />
            <span>THE PERSON BEHIND THE PIXELS</span>
          </div>
          <div className={styles.aboutCopy} data-reveal>
            <p className={styles.eyebrow}>A LITTLE ABOUT ME</p>
            <h2>
              Curious by nature.
              <br />
              <span>Builder by choice.</span>
            </h2>
            <p>
              I’m a Computer Science student at AITR, Indore. I like understanding how things work,
              asking better questions, and turning messy problems into something people can actually
              use.
            </p>
            <p>
              My work moves between React interfaces, Python backends, databases, and experiments
              with AI. Away from the screen, you’ll find me following cricket, exploring a trail, or
              getting lost in a good film.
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
        <section className={styles.approach}>
          <div data-reveal>
            <p className={styles.eyebrow}>HOW I THINK</p>
            <h2>
              Good software starts
              <br />
              with paying attention.
            </h2>
          </div>
          <div className={styles.principles}>
            {[
              [
                "Understand first.",
                "Start with the person using it. Find the friction before choosing the framework.",
              ],
              [
                "Build with intention.",
                "Clear interfaces, considered data models, and small details that make a difference.",
              ],
              [
                "Keep getting better.",
                "Ship, listen, and refine. There is always something new worth learning.",
              ],
            ].map(([title, copy]) => (
              <div key={title} data-reveal>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            ))}
          </div>
        </section>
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
