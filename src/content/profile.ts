import { ProfileSchema, type Profile } from "./schema";

export const rawProfile = {
  name: "Mikul Jain",
  positioning: "Product-Minded Full Stack Developer",
  headline: "I don't just write code. I turn ideas into experiences.",
  supportingIntro:
    "I'm Mikul Jain — a Computer Science student and aspiring Full Stack Developer who enjoys exploring technology, solving problems and bringing ideas to life.",
  education: {
    college: "Acropolis Institute of Technology and Research (AITR)",
    degree: "B.Tech in Computer Science & Engineering",
    year: "Third-year engineering student",
    cgpa: "8.22",
    location: "Indore, Madhya Pradesh, India",
  },
  capabilities: [
    {
      id: "product-thinking",
      title: "01 — Product Thinking",
      subtitle: "From Ambiguity to User Value",
      description:
        "I enjoy understanding problems before opening the editor: identifying real user frictions, prioritizing high-impact features, and bridging the gap between business objectives and technical implementation.",
      items: [
        "Problem Identification & User Empathy",
        "Feature Scoping & MVP Prioritization",
        "Information Architecture & Intuitive UX",
        "Connecting Tech Feasibility to Practical Outcomes",
      ],
    },
    {
      id: "fullstack-engineering",
      title: "02 — Full Stack Engineering",
      subtitle: "Robust Systems & Seamless Interfaces",
      description:
        "Building end-to-end applications across the MERN and Python ecosystems with strong emphasis on schema normalization, API contracts, and fluid responsive frontend engineering.",
      items: [
        "React, Next.js & Modern Component Architecture",
        "Node.js, Express & REST API Design",
        "MySQL & MongoDB Relational/Document Storage",
        "ACID Transaction Guarantees & State Synchronization",
      ],
    },
    {
      id: "exploring-tech",
      title: "03 — Exploring Technology",
      subtitle: "AI Integration & Creative Development",
      description:
        "Actively experimenting with Gemini 2.5 Flash, 3D WebGL via Three.js, and modern development tooling to craft interfaces that feel alive and responsive.",
      items: [
        "Multimodal AI Integration (Gemini 2.5 Flash)",
        "3D WebGL Experiences (Three.js & R3F)",
        "Peer-to-Peer WebRTC Media Consultations",
        "Continuous Technical Experimentation",
      ],
    },
  ],
  skills: {
    frontend: ["React", "Next.js", "JavaScript", "TypeScript", "HTML5", "CSS Modules / SCSS", "Three.js"],
    backend: ["Node.js", "Express", "Python", "Django", "REST APIs"],
    database: ["MySQL", "MongoDB", "Relational Modeling", "ACID Compliance"],
    languages: ["JavaScript", "TypeScript", "Python", "C / C++ (Academic)"],
    tools: ["Git & GitHub", "Vite", "VS Code", "Postman", "Linux", "UML Diagramming"],
    aiEmerging: ["Gemini 2.5 Flash API", "WebRTC Video Streams", "OpenStreetMap Overpass API"],
  },
  projects: [
    {
      slug: "relay-workspace",
      title: "Relay Workspace: Browser IDE & Python Notebooks",
      tagline:
        "In-browser engineering workspace for Monaco code editing, live HTML previews, Jupyter notebooks, and CSV analysis — used to clear Round 1 internship selection for Quantnexaai × GoG.",
      problem:
        "Setting up local Python kernels, CSV exploration scripts, and HTML preview servers creates unnecessary friction when reviewing code, running notebooks, or demonstrating prototypes quickly.",
      solution:
        "Built Relay Workspace (relay-workspace.parthnagar.dev), a zero-setup browser IDE combining Monaco-style code editing, local file/folder tree ingestion, side-by-side HTML live previews, stateful .ipynb Python notebook execution, and interactive CSV analytics.",
      myContribution:
        "Built and shipped the web workspace architecture across the Code Editor (#editor) and Data Analysis (#analysis) modes, implementing in-browser Python notebook execution with session state persistence across cells, live HTML site previews, and interactive CSV visualization.",
      flagship: true,
      stack: ["React", "TypeScript", "Monaco Editor", "Python Notebooks", "CSV Analytics", "Vite"],
      role: "Creator & Full Stack Lead • Cleared Quantnexaai × GoG Round 1",
      impact:
        "Selected in Round 1 for the Quantnexaai × GoG Internship program; live in production at relay-workspace.parthnagar.dev.",
      links: {
        live: "https://relay-workspace.parthnagar.dev/",
        github: "https://github.com/jainmikul23",
      },
      highlights: [
        "Cleared Round 1 Internship Selection for Quantnexaai × GoG alongside teammates Parth Nagar, Parul Vyas, Parth Jakar, and Om Waghale",
        "Browser-native Monaco code editor supporting single-file and full local directory uploads with live side-by-side HTML previews",
        "Stateful Jupyter (.ipynb) execution running sequential or single cells with shared session variables and zero local Python setup",
        "Dedicated Data Analysis workspace with custom CSV upload, table inspection, charting results, and interactive dashboard views",
      ],
    },
    {
      slug: "healthdost",
      title: "HealthDost: Rural AI Healthcare",
      tagline: "Health-tech single-page app engineered for rural India with limited physical healthcare access.",
      problem:
        "In rural regions around Indore, physical doctor access is severely constrained by travel distance and clinic shortages. Patients lack immediate triage and emergency navigation.",
      solution:
        "Engineered a zero-backend progressive web app integrating Gemini 2.5 Flash for multimodal medical analysis, an automated 85% confidence doctor handoff rule, browser-mediated WebRTC video calling, and an emergency hospital locator.",
      myContribution:
        "Architected the complete React + TypeScript application, engineered the 85% AI-to-doctor threshold handoff logic, implemented WebRTC video consultation using localStorage signalling between patient/doctor tabs, and integrated OpenStreetMap Overpass API for SOS hospital alerts.",
      flagship: true,
      stack: ["React", "TypeScript", "Vite", "Gemini 2.5 Flash", "WebRTC", "OpenStreetMap API"],
      role: "Lead Full Stack & AI Integration Engineer",
      impact: "Designed for rural Central India with low network overhead and zero server dependency.",
      links: {
        github: "https://github.com/jainmikul23",
        live: "TODO: https://...",
      },
      highlights: [
        "Gemini 2.5 Flash medical triage with personalized health scores and vernacular recommendations",
        "Deterministic handoff: Confidence below 85% automatically initiates AI Doctor Chat",
        "WebRTC video consultation with local tab signalling via browser storage events",
        "Overpass API geolocation finder with emergency SOS pre-notification dispatch",
      ],
    },
    {
      slug: "civic-issue-system",
      title: "Crowdsourced Civic Issue Reporting and Resolution System",
      tagline: "Municipal grievance pipeline with transparent tracking from citizen reporting to administrative verification.",
      problem:
        "Civic issues (potholes, sanitation, water supply) frequently go unattended due to fragmented complaint systems and zero visibility into municipal assignment or resolution proof.",
      solution:
        "Built a crowdsourced civic reporting system with a strict 5-stage lifecycle (Reported → Verified → Assigned → In Progress → Resolved), connecting citizens with administrative resolution workflows.",
      myContribution:
        "TODO: Contributed to full-stack implementation, authoring formal RGPV UML diagrams (Use Case, DFD Levels 0/1/2, ERD), and designing role-based access for citizens and authorities (Team of 5, July-Dec 2026).",
      flagship: true,
      stack: ["React", "Node.js", "Express", "MySQL", "UML Modeling"],
      role: "Full Stack Engineering Contributor (Team of 5)",
      impact: "Designed for municipal accountability across citizen reporting and authority resolution stages.",
      links: {
        github: "https://github.com/jainmikul23",
      },
      highlights: [
        "Transparent 5-stage issue resolution state machine",
        "Formal RGPV-standard UML diagrams: Use Case, DFD 0/1/2, and ERD",
        "Role-separated portals for citizen tracking and municipal administration",
        "Timestamped verification logs ensuring accountability",
      ],
    },
    {
      slug: "online-examination-system",
      title: "Online Examination System",
      tagline: "Structured assessment platform with formal SRS documentation and synchronized timer engine.",
      problem:
        "Academic testing environments require deterministic timer synchronization, resilient answer caching, and structured multi-section question navigation.",
      solution:
        "Engineered formal IEEE-standard Software Requirements Specification (SRS), comprehensive UML sequence diagrams, and modular React assessment GUI components.",
      myContribution:
        "Authored system specifications, engineered client-side exam timer controls, and built question navigator interfaces with state persistence.",
      flagship: false,
      stack: ["React", "JavaScript", "SRS", "UML Design"],
      role: "System Analyst & Frontend Developer",
      links: {
        github: "https://github.com/jainmikul23",
      },
      highlights: [
        "Formal IEEE-format Software Requirements Specification (SRS)",
        "React assessment GUI with auto-submit countdown timers",
        "Modular question navigator supporting multi-section engineering exams",
      ],
    },
    {
      slug: "banking-management-system",
      title: "Banking Management System",
      tagline: "Core relational banking engine with atomic ledger transfers and 3D glassmorphic dashboard.",
      problem:
        "Financial systems must guarantee zero balance drift and absolute data consistency under concurrent transfer requests.",
      solution:
        "Developed a Django + MySQL platform implementing strict ACID transaction row-locking (`select_for_update`), account statement generation, and loan schedules.",
      myContribution:
        "Designed the relational MySQL schema, wrote atomic transfer handlers with rollback protection, and integrated a 3D glassmorphism interface.",
      flagship: false,
      stack: ["Python", "Django", "MySQL", "Three.js", "CSS Modules"],
      role: "Backend & Database Architect",
      links: {
        github: "https://github.com/jainmikul23",
      },
      highlights: [
        "Atomic database transactions preventing race conditions during ledger transfers",
        "Automated account statement generation with debit/credit balance validations",
        "Three.js 3D glass card visuals integrated into Django server-rendered views",
      ],
    },
  ],
  journey: [
    {
      period: "2026 • Internship",
      title: "Selected — Round 1 • Quantnexaai × GoG Internship",
      organization: "Quantnexaai <> GeeksforGeeks (GoG)",
      category: "Internship Recognition",
      description:
        "Cleared Round 1 selection for the Quantnexaai × GoG internship program with Relay Workspace (relay-workspace.parthnagar.dev), an in-browser code editor, live HTML previewer, and stateful Python/Jupyter notebook analysis workspace.",
      image: "/images/quantnexaai-intern-round1.jpg",
      badge: "Round 1 Selected • Quantnexaai <> GoG (Built Relay Workspace)",
      link: "https://relay-workspace.parthnagar.dev/",
    },
    {
      period: "2023 - Present",
      title: "B.Tech in Computer Science & Engineering",
      organization: "Acropolis Institute of Technology and Research (AITR), Indore",
      category: "Academic Foundation",
      description:
        "Maintaining an 8.22 CGPA while mastering core computer science: Data Structures & Algorithms, DBMS, Operating Systems, Computer Networks, and Object-Oriented Software Design.",
    },
    {
      period: "Jan 2026",
      title: "Top 10 Teams • CodeSpire 3.0 Finale",
      organization: "AITR, Google Developer Groups (GDG) On Campus & Hack2Skill",
      category: "Hackathon Recognition",
      description:
        "Awarded Top 10 Teams certificate at CodeSpire 3.0 Finale with Team Hashira for 'Rural Health Helpdesk' — an AI-assisted healthcare platform integrating Gemini API symptom interpretation, doctor triage pathways, and consultation queue scheduling. Evaluated by Prof. (Dr) Kamal Kumar Sethi (HOD CSE) & Ishika Jain (Lead GDG).",
      image: "/images/codespire-top10.jpg",
      badge: "Top 10 Teams Certificate • GDG On Campus & Hack2Skill",
      link: "https://www.linkedin.com/posts/mikul-jain-29b6b231a_healthtech-aiinhealthcare-prototyping-ugcPost-7415053328117719040-oeez/",
    },
    {
      period: "2026",
      title: "Finalist • Kriyeta 36+hr Hackathon",
      organization: "Kriyeta National Hackathon (Round-2 Finalist)",
      category: "Hackathon Recognition",
      description:
        "Selected as a Finalist in the grueling 36+ hour national hackathon. Engineered 'Civic Eye' — an AI-driven real-time road damage and pothole detection system combining computer vision with mobile motion sensing for real-time municipal road maintenance alerts.",
      image: "/images/kriyeta-finalist.jpg",
      badge: "Round-2 Finalist • 36+ Hour National Hackathon",
      link: "https://www.linkedin.com/posts/mikul-jain-29b6b231a_hackathon-kriyeta-finalist-ugcPost-7452021778521935872-Ygi1/",
    },
    {
      period: "HackDay • 2nd Position",
      title: "2nd Position • HackDay Hackathon",
      organization: "AITR ACM Student Chapter & ACM-W • Powered by Google",
      category: "Hackathon Recognition",
      description:
        "Secured 2nd Position at HackDay, organized by the AITR ACM Student Chapter and ACM-W (Powered by Google) at Acropolis Institute of Technology and Research, recognized for high-impact software design and rapid engineering execution.",
      image: "/images/mikul-hackathon-award.jpg",
      badge: "2nd Position Trophy & Certificate • ACM-W & Google",
    },
    {
      period: "July - Dec 2026",
      title: "Civic Issue Reporting System (Minor Project)",
      organization: "AITR Academic Curriculum • Team of 5",
      category: "Collaborative Engineering",
      description:
        "Led architectural modeling and full-stack development of a municipal grievance resolution platform following rigorous RGPV UML standards.",
    },
    {
      period: "2026",
      title: "HealthDost: Rural AI Healthcare Triage",
      organization: "Independent Product Engineering",
      category: "Product Innovation",
      description:
        "Architected and shipped a client-side health application combining Gemini 2.5 Flash medical triage, WebRTC video consultation, and OpenStreetMap hospital routing.",
    },
  ],
  interests: [
    {
      name: "Cricket",
      category: "Sport & Strategy",
      reflection: "Strategic field placements and tactical patience under pressure mirror architectural planning in distributed systems.",
    },
    {
      name: "Football",
      category: "High-Paced Collaboration",
      reflection: "Fast situational awareness, teamwork, and knowing when to pass or take the shot.",
    },
    {
      name: "Hiking & Rafting",
      category: "Adventures in Nature",
      reflection: "Navigating mountain trails and turbulent rapids instills adaptability and calm decision-making when conditions change.",
    },
    {
      name: "Cinema & Reading",
      category: "Storytelling & Perspectives",
      reflection: "Analyzing director vision, world-building, and character arcs informs how I approach digital storytelling and UX.",
    },
    {
      name: "Music",
      category: "Focus & Rhythm",
      reflection: "The soundtrack to deep flow states during late-night debugging and system architecture design.",
    },
  ],
  links: {
    linkedin: "https://www.linkedin.com/in/mikul-jain-29b6b231a",
    github: "https://github.com/jainmikul23",
    email: "mikuljain09@gmail.com",
  },
} as const;

export const profile: Profile = ProfileSchema.parse(rawProfile);
