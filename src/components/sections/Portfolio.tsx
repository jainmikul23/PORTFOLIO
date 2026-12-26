"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { gsap, initGSAP, entryRange } from "@/lib/animations/gsap";
import monogram from "@/content/monogram.json";
import { profile } from "@/content/profile";
import type { Project } from "@/content/schema";
import { GitHubIcon, LinkedInIcon } from "@/components/ui/BrandIcons";
import { ProjectPreview } from "@/components/ui/ProjectPreview";
import { ParticlePhoto } from "@/components/ui/ParticlePhoto";
import { Contact } from "./Contact";
import { ScrollTitle } from "@/components/ui/ScrollTitle";
import { Journey } from "./Journey";
import styles from "./Portfolio.module.css";

const OrbitCore = dynamic(() => import("@/components/three/OrbitCore"), { ssr: false });

const projects: Record<string, { name: string; category: string; summary: string }> = {
  "relay-workspace": {
    name: "Relay Workspace",
    category: "Developer tools",
    summary:
      "A browser workspace for writing code, running Python notebooks and exploring CSV files without a local setup.",
  },
  healthdost: {
    name: "HealthDost",
    category: "Healthcare",
    summary:
      "Symptom assessment, video consultations and a hospital locator for people in rural India.",
  },
  "civic-issue-system": {
    name: "Civic Issue System",
    category: "Civic tech",
    summary:
      "A way for residents and municipal teams to track a complaint from the first report to a verified fix.",
  },
  "online-examination-system": {
    name: "Online Examination",
    category: "Education",
    summary:
      "A timed exam interface that keeps answers in place as students move between sections.",
  },
  "banking-management-system": {
    name: "Banking Management",
    category: "Finance",
    summary:
      "A Django backend for account statements, loan schedules and transfers that update both accounts together.",
  },
};

function Monogram() {
  return (
    <a href="#hero" className={styles.monogram} aria-label="Mikul Jain home">
      <svg viewBox="0 0 60 34" width="60" height="34" aria-hidden="true" fill="currentColor">
        <path d={monogram[0]} />
        <path d={monogram[1]} />
      </svg>
    </a>
  );
}

function Arrow({ direction = "out" }: { direction?: "out" | "down" | "up" }) {
  return (
    <span className={styles.arrow} data-direction={direction} aria-hidden="true">
      <svg
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <path d="M1 10h17M10 2l8 8-8 8" />
      </svg>
    </span>
  );
}

const localTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
});

function Location() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const tick = () => setTime(localTime.format(new Date()));
    tick();
    const timer = window.setInterval(tick, 10000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <p className={styles.location}>
      <svg width="19" height="19" viewBox="-10 -10 20 20" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <path
            key={i}
            d="M0-10V10"
            transform={`rotate(${i * 30})`}
            stroke="currentColor"
            strokeWidth="2"
          />
        ))}
      </svg>
      Indore, India <span>/</span> <time>{time} IST</time>
    </p>
  );
}

function SocialLinks() {
  return (
    <div className={styles.socials}>
      <a href={profile.links.github} aria-label="GitHub" target="_blank" rel="noopener noreferrer">
        <GitHubIcon size={22} /> <span>GitHub</span>
      </a>
      <a
        href={profile.links.linkedin}
        aria-label="LinkedIn"
        target="_blank"
        rel="noopener noreferrer"
      >
        <LinkedInIcon size={22} /> <span>LinkedIn</span>
      </a>
    </div>
  );
}

function Hero() {
  const [orbit, setOrbit] = useState(false);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <section id="hero" className={styles.hero}>
      <div className={styles.heroCopy}>
        <Location />
        <h1>
          <span className={styles.name}>
            <span>Mikul</span> <span>Jain</span>
            <i aria-hidden="true" />
          </span>
          <span className={styles.role}>
            <span>Full stack developer</span>
          </span>
        </h1>
        <p className={styles.intro}>
          I’m a computer science student building developer tools and web apps for rural healthcare.
        </p>
        <div className={styles.heroActions}>
          <a className={styles.primaryButton} data-haptic="impact" href="#projects">
            Explore my work <Arrow direction="down" />
          </a>
          <a className={styles.quietLink} href="#about">
            About me <Arrow />
          </a>
        </div>
      </div>
      <div className={styles.art} id="art">
        {(!orbit || !ready || failed) && (
          <ParticlePhoto variant="hero" alt="Mikul Jain wearing sunglasses" />
        )}
        {orbit && !failed && (
          <div
            className={styles.orbit}
            data-ready={ready || undefined}
            role="img"
            aria-label="Interactive 3D glass orbit"
          >
            <OrbitCore
              paused={paused}
              onReady={() => setReady(true)}
              onError={() => setFailed(true)}
            />
          </div>
        )}
      </div>
      <div className={styles.heroBottom}>
        <SocialLinks />
        <a className={styles.discover} href="#projects">
          <span /> Scroll to explore
        </a>
        <div className={styles.controls}>
          {failed ? (
            <span role="status">Orbit unavailable</span>
          ) : (
            <>
              {orbit && !ready && (
                <span role="status" className={styles.loading}>
                  Loading…
                </span>
              )}
              {orbit && ready && (
                <button type="button" className={styles.pause} onClick={() => setPaused(!paused)}>
                  {paused ? "Resume" : "Pause"}
                </button>
              )}
              <div role="group" aria-label="Interactive artwork" className={styles.switch}>
                <button
                  type="button"
                  aria-controls="art"
                  aria-pressed={!orbit}
                  aria-disabled={!orbit}
                  onClick={() => setOrbit(false)}
                >
                  Particles
                </button>
                <button
                  type="button"
                  aria-controls="art"
                  aria-pressed={orbit}
                  onClick={() => {
                    if (!orbit) {
                      setReady(false);
                      setOrbit(true);
                      setPaused(false);
                    }
                  }}
                  aria-disabled={orbit}
                >
                  Orbit
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function WorkPreview({ project }: { project: Project }) {
  const frame = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const target = frame.current;
    if (!target) return;
    if (!("IntersectionObserver" in window)) {
      setNear(true);
      return;
    }
    // Native lazy loading starts several screens ahead. Wait for the first scroll,
    // then give each capture one viewport to load before it comes into view.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        setNear(true);
      },
      { rootMargin: `${window.innerHeight}px 0px` },
    );
    const observe = () => observer.observe(target);
    if (window.scrollY > 0 || target.getBoundingClientRect().top < window.innerHeight) observe();
    else window.addEventListener("scroll", observe, { passive: true, once: true });
    return () => {
      window.removeEventListener("scroll", observe);
      observer.disconnect();
    };
  }, []);
  const capture = <ProjectPreview preview={project.preview} />;
  return (
    <div ref={frame} className={styles.visual} data-action={project.links.live ? "Visit" : "Read"}>
      {near ? capture : <noscript>{capture}</noscript>}
    </div>
  );
}

function Work() {
  return (
    <section id="projects" className={styles.work}>
      <div className={styles.sectionHeading}>
        <p className={styles.eyebrow}>01 &nbsp;/&nbsp; Portfolio</p>
        <ScrollTitle>Selected work</ScrollTitle>
      </div>
      <div className={styles.projectGrid}>
        {profile.projects.map((project, index) => {
          const meta = projects[project.slug] ?? {
            name: project.title,
            category: "Web app",
            summary: project.tagline,
          };
          const study = `/projects/${project.slug}`;
          const live = project.links.live;
          return (
            <article className={styles.project} key={project.slug}>
              <Link
                className={styles.previewLink}
                href={live ?? study}
                target={live ? "_blank" : undefined}
                rel={live ? "noopener noreferrer" : undefined}
                aria-label={live ? `Open ${meta.name} live site` : `Read ${meta.name} case study`}
                data-haptic="medium"
              >
                <div className={styles.caption}>
                  <span>
                    0{index + 1} / {meta.category}
                  </span>
                  <span>
                    {live ? "Live site" : "Case study"} <Arrow />
                  </span>
                </div>
                <WorkPreview project={project} />
              </Link>
              <div className={styles.projectInfo}>
                <h3>
                  <Link
                    href={study}
                    aria-label={`Explore ${meta.name}`}
                    className={styles.projectLink}
                    data-haptic="medium"
                  >
                    {meta.name}
                    <Arrow />
                  </Link>
                </h3>
                <p>{meta.summary}</p>
                <div className={styles.stack}>{project.stack.slice(0, 3).join("  /  ")}</div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function About() {
  return (
    <section id="about" className={styles.about}>
      <div className={styles.photo} data-scroll-photo="portrait">
        <ParticlePhoto variant="about" alt="Mikul Jain outdoors by the water" />
      </div>
      <div className={styles.aboutCopy} data-scroll-copy>
        <p className={styles.eyebrow}>02 &nbsp;/&nbsp; About me</p>
        <ScrollTitle>Behind the code</ScrollTitle>
        <p>
          I’m studying computer science and engineering at Acropolis Institute of Technology and
          Research in Indore. My current CGPA is {profile.education.cgpa}.
        </p>
        <p>
          I like working on both sides of an app. For Relay, that meant building an editor in React
          and figuring out how to keep Python variables alive between notebook cells.
        </p>
        <p>
          Away from the keyboard, I’m usually watching a film, playing cricket or planning my next
          hike.
        </p>
        <dl className={styles.toolkit}>
          {[
            ["Interface", "React, Next.js, TypeScript, Three.js"],
            ["Backend", "Node.js, Express, Python, Django"],
            ["Data", "MySQL, MongoDB"],
          ].map(([label, tools]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{tools}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function animateSections() {
  const elements = (selector: string) => gsap.utils.toArray<HTMLElement>(selector);

  // The introduction recedes gently as the particles lift away.
  gsap.to(`.${styles.heroCopy}`, {
    yPercent: 9,
    scale: 0.94,
    ease: "none",
    scrollTrigger: { trigger: "#hero", start: 0, end: "bottom 20%", scrub: 0.16 },
  });

  for (const title of elements("[data-scroll-title]")) {
    gsap.from(title.children, {
      yPercent: 115,
      rotation: 2,
      stagger: 0.12,
      ease: "power2.out",
      scrollTrigger: entryRange(title, 64),
    });
  }

  // Move each preview as one flat surface and settle at its natural pixel size.
  for (const preview of elements(`.${styles.previewLink}`)) {
    const frame = preview.querySelector(`.${styles.visual}`);
    const caption = preview.querySelector(`.${styles.caption}`);
    gsap.from(caption, {
      y: 18,
      opacity: 0.15,
      ease: "power2.out",
      scrollTrigger: entryRange(preview, 70),
    });
    gsap.from(frame, {
      scale: 0.91,
      yPercent: 7,
      opacity: 0.5,
      ease: "power1.out",
      scrollTrigger: entryRange(preview, 48),
    });
  }

  // Separate triggers let stacked mobile layouts enter one item at a time.
  for (const block of elements(`.${styles.projectInfo}, [data-scroll-copy], [data-scroll-row]`)) {
    const lines = block.querySelectorAll(":scope > :not(h2)");
    gsap.from(lines, {
      y: 30,
      opacity: 0.12,
      stagger: 0.09,
      ease: "power2.out",
      scrollTrigger: entryRange(block, 60),
    });
  }
  for (const photo of elements("[data-scroll-photo]")) {
    gsap.from(photo, {
      scale: 0.94,
      opacity: 0.3,
      ease: "power1.out",
      scrollTrigger: entryRange(photo, 55),
    });
    gsap.fromTo(
      photo.children,
      { scale: 1.15, yPercent: -6 },
      {
        scale: 1.15,
        yPercent: 6,
        ease: "none",
        scrollTrigger: { trigger: photo, start: "top bottom", end: "bottom top", scrub: 0.16 },
      },
    );
  }
  for (const panel of elements("[data-scroll-panel]")) {
    gsap.from(panel, { y: 42, opacity: 0.3, ease: "power2.out", scrollTrigger: entryRange(panel) });
  }
}

export function Portfolio() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    initGSAP();
    const media = gsap.matchMedia(root);
    media.add("(prefers-reduced-motion: no-preference)", animateSections);
    media.add(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
      () => {
        const surfaces = gsap.utils.toArray<HTMLElement>(`.${styles.visual}`);
        const cleanups = surfaces.map((surface) => {
          let frame = 0;
          const track = (event: PointerEvent) => {
            if (event.pointerType !== "mouse") return;
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
              const box = surface.getBoundingClientRect();
              surface.style.setProperty("--x", `${event.clientX - box.left}px`);
              surface.style.setProperty("--y", `${event.clientY - box.top}px`);
              if (!surface.hasAttribute("data-tracking")) {
                surface.dataset.tracking = "";
                window.addEventListener("scroll", leave, { once: true, passive: true });
              }
            });
          };
          const leave = () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", leave);
            delete surface.dataset.tracking;
          };
          surface.addEventListener("pointermove", track);
          surface.addEventListener("pointerleave", leave);
          return () => {
            leave();
            surface.removeEventListener("pointermove", track);
            surface.removeEventListener("pointerleave", leave);
          };
        });
        return () => cleanups.forEach((cleanup) => cleanup());
      },
    );
    return () => media.revert();
  }, []);
  return (
    <div ref={root} className={styles.portfolio}>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <header className={styles.navigation}>
        <Monogram />
        <nav aria-label="Main navigation">
          <a href="#projects">Work</a>
          <a href="#about">About</a>
          <a href="#journey">Awards</a>
        </nav>
        <a href="#contact" className={styles.navContact}>
          Let’s talk <Arrow />
        </a>
      </header>
      <main id="main-content" tabIndex={-1}>
        <Hero />
        <Work />
        <About />
        <Journey />
        <Contact />
      </main>
      <footer className={styles.footer}>
        <span>© {new Date().getFullYear()} Mikul Jain</span>
        <SocialLinks />
        <a href="#hero">
          Back to top <Arrow direction="up" />
        </a>
      </footer>
    </div>
  );
}
