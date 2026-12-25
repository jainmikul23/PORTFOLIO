import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { GitHubIcon } from "@/components/ui/BrandIcons";
import { ProjectPreview } from "@/components/ui/ProjectPreview";
import { profile } from "@/content/profile";
import styles from "./page.module.css";

interface CaseStudyPageProps {
  params: Promise<{ slug: string }>;
}

interface Study {
  title: string;
  intro: string;
  notes: [heading: string, text: string][];
}

const studies: Record<string, Study> = {
  "relay-workspace": {
    title: "Relay Workspace",
    intro:
      "A browser workspace for editing code, running Python notebooks and exploring data without a local setup.",
    notes: [
      [
        "From folder to live preview",
        "I built the editor around Monaco. Open one file or bring in an entire directory and Relay preserves the folder structure. The side-by-side HTML preview shows your changes as you type.",
      ],
      [
        "Keeping a notebook in memory",
        "You can run an entire Jupyter notebook or a single cell. The Python session retains variables between runs, so changing the last chart doesn’t mean rerunning every step that prepared its data.",
      ],
      [
        "Exploring a dataset",
        "In the analysis view, you can start with a sample CSV or upload your own. Run Python transformations, check the resulting table and bring the charts together in an interactive dashboard.",
      ],
      [
        "The team",
        "I worked on Relay with Parth Nagar, Parul Vyas, Parth Jakar and Om Waghale. We cleared the first round of the Quantnexaai × GoG internship selection.",
      ],
    ],
  },
  healthdost: {
    title: "HealthDost",
    intro:
      "A lightweight prototype for people in rural communities around Indore to share symptoms, find hospitals and connect with a doctor.",
    notes: [
      [
        "From symptoms to review",
        "I built the patient flow in React and TypeScript. Gemini 2.5 Flash interprets symptoms and vital signs, then produces a health score and recommendations in the patient’s language.",
      ],
      [
        "The handoff rule",
        "When the model reports confidence below 85%, the app opens AI Doctor Chat and passes the symptoms and vitals into the review workflow.",
      ],
      [
        "Testing a video consultation",
        "For the WebRTC demo, the patient and doctor open separate tabs. Browser storage events carry connection offers, answers and network candidates. The two tabs must share a browser and origin. Calls across devices would need a signalling service.",
      ],
      [
        "After the call",
        "The doctor can record notes and the app generates a visit summary. An SOS flow uses the OpenStreetMap Overpass API to find nearby hospitals and send an advance alert.",
      ],
    ],
  },
  "civic-issue-system": {
    title: "Civic Issue System",
    intro:
      "A shared record for residents and municipal teams to follow a neighbourhood repair from the first report to proof of resolution.",
    notes: [
      [
        "Who owns a report?",
        "A resident reporting a pothole or water leak needs to see who is handling it. Our five-person team built separate portals for residents and municipal staff as a minor project at AITR from July to December 2026.",
      ],
      [
        "Five stages, one history",
        "Residents submit a location with their complaint. Staff verify the report, assign it to a team and mark work in progress. When the team resolves the issue, it can attach evidence. Timestamped verification logs preserve the history.",
      ],
      [
        "Modelling the handoffs",
        "Our RGPV documentation includes a use case model for residents and authorities. Three levels of data flow diagrams trace the system from an overview down to individual transactions.",
      ],
      [
        "Linking evidence to a ward",
        "The entity–relationship diagram connects each geotagged complaint to its resident, municipal ward and resolution media. The MySQL schema keeps those records linked throughout the repair.",
      ],
    ],
  },
  "online-examination-system": {
    title: "Online Examination",
    intro:
      "A timed assessment interface that keeps answers in place as students move between questions and sections.",
    notes: [
      [
        "Mapping an exam session",
        "I wrote the software requirements specification in IEEE format and used UML sequence diagrams to describe the steps of a timed exam.",
      ],
      [
        "Returning to a question",
        "I built the React question navigator so students can move across sections and return to an earlier answer with their selection intact.",
      ],
      [
        "When time runs out",
        "The client-side timer coordinates the countdown with the question interface. The exam submits automatically when the clock reaches zero.",
      ],
    ],
  },
  "banking-management-system": {
    title: "Banking Management",
    intro:
      "A Django and MySQL application for transferring funds, generating statements and managing loan schedules.",
    notes: [
      [
        "Two transfers at once",
        "Two requests can try to debit the same account before either has finished. I used Django’s select_for_update to lock the affected rows while a transfer is in progress.",
      ],
      [
        "Keeping both sides together",
        "I designed the MySQL schema and wrapped each debit and credit in one atomic transaction. If either step fails, both changes roll back.",
      ],
      [
        "Reading the ledger",
        "The application generates statements with debit and credit checks and displays loan schedules. I integrated Three.js cards into Django’s server-rendered dashboard.",
      ],
    ],
  },
};

export function generateStaticParams() {
  return profile.projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: CaseStudyPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = profile.projects.find((p) => p.slug === slug);
  if (!project) return { title: "Project not found" };

  const title = project.title;
  const description = studies[slug]?.intro ?? project.tagline;
  const url = `/projects/${slug}`;
  const images = [project.preview.src];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, images, type: "article" },
    twitter: { title, description, images, card: "summary_large_image" },
  };
}

const number = (n: number) => String(n).padStart(2, "0");

export default async function ProjectCaseStudyPage({ params }: CaseStudyPageProps) {
  const { slug } = await params;
  const projects = profile.projects;
  const index = projects.findIndex((p) => p.slug === slug);
  const project = projects[index];
  if (!project) notFound();

  const study = studies[slug];
  const { live, github } = project.links;
  const next = projects[(index + 1) % projects.length];
  const notes = study?.notes ?? [
    ["The problem", project.problem],
    ["The solution", project.solution],
  ];

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <nav className={styles.nav} aria-label="Portfolio">
          <Link href="/#projects" data-haptic="selection">
            All projects
          </Link>
          <Link href="/" className={styles.name}>
            Mikul Jain
          </Link>
          <Link href="/#contact" data-haptic="selection">
            Let’s talk
          </Link>
        </nav>
        <header className={styles.hero}>
          <div>
            <p className={styles.label}>
              Case study {number(index + 1)} / {number(projects.length)}
            </p>
            <h1>{study?.title ?? project.title}</h1>
            <p className={styles.intro}>{study?.intro ?? project.tagline}</p>
            <div className={styles.actions}>
              <a
                className={styles.live}
                href={live ?? project.preview.src}
                target="_blank"
                rel="noopener noreferrer"
                data-haptic="impact"
              >
                {live ? "Open live project" : "View full screenshot"}
              </a>
              {github && github !== profile.links.github && (
                <a href={github} target="_blank" rel="noopener noreferrer">
                  <GitHubIcon /> View source
                </a>
              )}
            </div>
          </div>
          <a
            className={styles.screenshot}
            href={project.preview.src}
            aria-label={`View full screenshot of ${study?.title ?? project.title}`}
            target="_blank"
            rel="noopener noreferrer"
            data-haptic="light"
          >
            <ProjectPreview preview={project.preview} priority />
          </a>
        </header>
        <dl className={styles.meta}>
          <div>
            <dt className={styles.label}>My role</dt>
            <dd>{project.role.split(" • ")[0]}</dd>
          </div>
          <div>
            <dt className={styles.label}>Tools &amp; technologies</dt>
            <dd>{project.stack.join("  /  ")}</dd>
          </div>
        </dl>
        <section className={styles.notes}>
          <h2>Build notes</h2>
          <ol>
            {notes.map(([heading, text], i) => (
              <li key={heading}>
                <span className={styles.label} aria-hidden="true">
                  {number(i + 1)}
                </span>
                <div>
                  <h3>{heading}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        {next && (
          <Link className={styles.next} href={`/projects/${next.slug}`} data-haptic="impact">
            <div>
              <p className={styles.label}>Next project</p>
              <p className={styles.nextTitle}>{studies[next.slug]?.title ?? next.title}</p>
            </div>
            <ProjectPreview preview={next.preview} className={styles.preview} />
          </Link>
        )}
        <footer className={styles.nav}>
          <Link href="/#projects" data-haptic="selection">
            All projects
          </Link>
          <Link href="/#contact" data-haptic="selection">
            Discuss this project
          </Link>
        </footer>
      </div>
    </main>
  );
}
