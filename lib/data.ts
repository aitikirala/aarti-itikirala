export const profile = {
  name: "Aarti Itikirala",
  role: "Software Engineer II",
  company: "JPMorgan Chase",
  tagline: "I build AI agents, cloud pipelines, and the developer tools that tie them together.",
  github: "https://github.com/aitikirala",
  linkedin: "https://www.linkedin.com/in/aarti-itikirala/",
}

export type Job = {
  title: string
  company: string
  date: string
  points: string[]
  tags: string[]
}

export const jobs: Job[] = [
  {
    title: "Software Engineer II",
    company: "JPMorgan Chase",
    date: "Jan 2026 — Present",
    points: [
      "Owned the end-to-end development of an AI-powered internal developer assistant that automates engineering workflows through natural language interactions.",
      "Designed and implemented 5 AI agents using Python, prompt engineering, MCP integrations, and enterprise API orchestration.",
      "Built agentic workflows to automate end-to-end testing, validate API behavior, and streamline access to internal developer tools.",
      "Created evaluation frameworks using Bruno to test agent behavior, API routing, and LLM-to-tool interactions for production readiness.",
      "Partnered with engineering leadership to deliver AI demos, technical documentation, and enablement sessions for 15+ engineers.",
    ],
    tags: ["Python", "AI Agents", "LLMs", "MCP", "Prompt Engineering", "React", "APIs", "Bruno"],
  },
  {
    title: "Software Engineer",
    company: "Accenture Federal Services",
    date: "Jun 2024 — Jan 2026",
    points: [
      "Built a cross-cloud, event-driven AI pipeline integrating AWS S3, SQS, Lambda, GCP Cloud Storage, Vertex AI, Bedrock agents, and Gemini models.",
      "Developed a full-stack Synthetic Data Generator using Python and Next.js, enabling teams to generate ML/OCR test data without manual scripts.",
      "Engineered 6+ production AWS Lambda functions for distributed data processing, reducing workflow latency and manual intervention by 76%.",
    ],
    tags: ["AWS Lambda", "S3", "SQS", "GCP", "Vertex AI", "Bedrock", "Gemini", "Next.js", "Python"],
  },
  {
    title: "Software Engineer Intern",
    company: "People Tech Group",
    date: "Jul 2022 — May 2024",
    points: [
      "Built custom AWS AppFlow and Lambda-based integrations for GitHub and Workday, automating enterprise data synchronization and workflow management.",
      "Collaborated with cross-functional engineering teams to design secure, scalable connector workflows for enterprise application integrations.",
    ],
    tags: ["AWS Lambda", "AWS AppFlow", "GitHub", "Workday", "Enterprise Integrations", "APIs"],
  },
]

export type Project = {
  name: string
  description: string
  image: string
  github: string
  live?: string
  tags: string[]
}

export const projects: Project[] = [
  {
    name: "Aarti's Photo Blog",
    description: "A creative space to grow my passion for photography and share the stories behind my travels.",
    image: "/images/photo-blog.png",
    github: "https://github.com/aitikirala/aarti-photos",
    live: "https://aarti-photos.vercel.app",
    tags: ["Next.js", "EXIF", "Blob Storage"],
  },
  {
    name: "PalettePin",
    description:
      "A visual inspiration app that extracts harmonious color palettes from any image to guide fashion and interior design choices.",
    image: "/images/palette-pin.png",
    github: "https://github.com/aitikirala/palette_pin",
    tags: ["K-Means Clustering", "OpenCV", "Algorithms", "Python"],
  },
  {
    name: "Campus Connector",
    description:
      "A campus-focused service marketplace that connects UMD students with local student-run businesses for walkable, on-demand services.",
    image: "/images/campusconnector3.png",
    github: "https://github.com/aitikirala/campusconnector",
    tags: ["PHP", "Kotlin", "Database Design", "SQL"],
  },
  {
    name: "Wingman",
    description:
      "A mobile app that uses AI to generate personalized trip itineraries based on location, vibe, nearby attractions, weather, and time.",
    image: "/images/wingman.png",
    github: "https://github.com/aitikirala/wingman_app",
    tags: ["Flutter", "Dart", "Kotlin", "Swift", "Firebase"],
  },
]

export type Cert = {
  title: string
  issuer: string
  issued?: string
  href?: string
  image: string
}

export const certs: Cert[] = [
  {
    title: "Solutions Architect – Associate",
    issuer: "AWS",
    issued: "Aug 2024",
    href: "https://www.credly.com/badges/38efde8c-4e2a-436d-8003-de2bb80d7c96",
    image: "/aws_solarch.png",
  },
  {
    title: "Machine Learning Engineer – Associate",
    issuer: "AWS",
    issued: "May 2025",
    href: "https://www.credly.com/badges/6c3e625b-5e9a-4896-a201-53fd209436b8",
    image: "/machlearning.png",
  },
  {
    title: "Data Engineer – Associate",
    issuer: "AWS",
    // TODO: add issue date
    href: "https://www.credly.com/badges/51c73396-7a84-425d-bb47-e368057ee197",
    image: "/aws_dataeng.png",
  },
  {
    title: "Java SE 11 Developer",
    issuer: "Oracle",
    issued: "May 2021",
    href: "https://catalog-education.oracle.com/ords/certview/sharebadge?id=C2595ADA331C266FA05DC0ABFB072307347496F7124E23235875D76E31046BE1",
    image: "/oracle.png",
  },
]

export const education = {
  degree: "B.S. Computer Science",
  minor: "Statistics",
  school: "University of Maryland, College Park",
  years: "2020 — 2024",
  courses: [
    "Object Oriented Programming (Java)",
    "Advanced Data Structures",
    "Functional Programming (Rust, OCaml, Ruby)",
    "Advanced Linear Algebra",
    "Discrete Structures",
    "Computer Systems (C/C++)",
    "Data Science (SQL, Python)",
    "App Development (Kotlin, Swift)",
    "Compilers (C, Racket)",
    "Algorithms",
    "Database Design",
    "Human-Computer Interaction",
    "Network Security (C)",
    "Applied Probability & Statistics",
  ],
  highlights: [
    "Honors Student",
    "Association for Women in Computing — Board Member",
    "OMSE Academic Excellence Award",
    "Women's Club Ultimate Frisbee",
  ],
  activities: [
    "Association for Women in Computing",
    "I4C",
    "Ultimate Frisbee",
    "Honors Humanities",
    "International Economics & Finance Society",
    "WMUC Radio",
  ],
  capstone: {
    title: "Interdisciplinary Innovation and Practical Experience in Software Design",
    body: "Completed a capstone through the Honors Humanities program, integrating design thinking with technology and social impact — alongside an intensive apprenticeship in collaborative software development and client communication.",
  },
}

export const skills = [
  "Python",
  "TypeScript",
  "React",
  "Next.js",
  "AI Agents",
  "MCP",
  "LLMs",
  "AWS Lambda",
  "Bedrock",
  "Vertex AI",
  "Gemini",
  "SQS",
  "S3",
  "Java",
  "Kotlin",
  "Swift",
  "SQL",
  "Flutter",
]
