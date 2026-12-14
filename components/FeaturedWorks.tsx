import Image from "next/image";
import RandomLetterSwap from "./animations/RandomLetterSwap";
import ScrollHighlightParagraph from "./animations/ScrollHighlightParagraph";

type Project = {
  number: string;
  category: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  technologies: string[];
  sourceUrl: string;
  liveUrl?: string;
};

const featuredProject: Project = {
  number: "01",
  category: "Wildlife & Travel",
  title: "Nyamatusi Website",
  description:
    "A wildlife exploration website presenting activities, itineraries, reviews, and gallery content.",
  image: "/assets/Nyamatusi.png",
  imageAlt: "Nyamatusi safari website featuring zebras in a savannah landscape",
  technologies: ["HTML", "CSS", "JavaScript"],
  sourceUrl: "https://github.com/jvee39680-coder/Nyamatusi-Website",
  liveUrl: "https://nyamatusi-website.vercel.app",
};

const supportingProjects: Project[] = [
  {
    number: "02",
    category: "Community",
    title: "Jafuta Foundation",
    description:
      "A foundation website built with React, reusable components, and clear navigation for its community work.",
    image: "/assets/jafuta-foundation.png",
    imageAlt: "Jafuta Foundation website featuring a teacher and students",
    technologies: ["React", "Vite", "Tailwind CSS"],
    sourceUrl: "https://github.com/jvee39680-coder/Jafuta-Foundations-Website",
    liveUrl: "https://jafuta-foundations-website.vercel.app",
  },
  {
    number: "03",
    category: "Productivity",
    title: "Task Manager",
    description:
      "A browser-based task list for adding, completing, and deleting everyday tasks.",
    image: "/assets/task-manager.png",
    imageAlt: "Task Manager app interface on a blue background",
    technologies: ["HTML", "CSS", "JavaScript"],
    sourceUrl: "https://github.com/jvee39680-coder/To-Do-List-App",
  },
];

function ProjectCard({
  project,
  featured = false,
}: {
  project: Project;
  featured?: boolean;
}) {
  const actions = [
    ...(project.liveUrl
      ? [{ label: "Live demo", href: project.liveUrl, primary: true }]
      : []),
    { label: "Source code", href: project.sourceUrl, primary: false },
  ];

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden border border-[#171717]/20 bg-white shadow-[0_3px_14px_rgba(0,0,0,0.035)]">
      <div
        className={`relative overflow-hidden bg-[#e8e8e8] ${
          featured ? "aspect-[1.65]" : "aspect-[2.1]"
        }`}
      >
        <Image
          src={project.image}
          alt={project.imageAlt}
          fill
          sizes={
            featured
              ? "(max-width: 1023px) 100vw, 65vw"
              : "(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 40vw"
          }
          className="object-cover transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none"
        />
      </div>

      <div className={`flex flex-1 flex-col ${featured ? "p-5 sm:p-7" : "p-5"}`}>
        <div className="flex items-center justify-between gap-3 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#666]">
          <span>{project.category}</span>
          <span>{project.number}</span>
        </div>

        <h3
          className={`mt-3 font-mono font-black uppercase leading-tight ${
            featured ? "text-[clamp(21px,2.5vw,28px)]" : "text-xl"
          }`}
        >
          {project.title}
        </h3>

        <ScrollHighlightParagraph
          className={`mt-3 max-w-[64ch] text-sm leading-[1.65] text-[#333] ${
            featured ? "sm:text-base" : ""
          }`}
        >
          {project.description}
        </ScrollHighlightParagraph>

        <div className="mt-4 flex flex-wrap gap-2">
          {project.technologies.map((technology) => (
            <span
              key={technology}
              className="border border-[#171717]/15 px-2.5 py-1.5 font-mono text-[11px] text-[#333]"
            >
              {technology}
            </span>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap gap-3 border-t border-[#171717]/10 pt-4">
          {actions.map((action) => (
            <a
              key={action.label}
              href={action.href}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex min-h-10 items-center justify-center px-4 font-mono text-[11px] font-semibold uppercase tracking-[0.04em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111] motion-reduce:transition-none ${
                action.primary
                  ? "bg-[#111] text-white hover:bg-[#343434]"
                  : "border border-[#171717]/25 bg-transparent text-[#171717] hover:bg-[#171717] hover:text-white"
              }`}
            >
              {action.label}
            </a>
          ))}
        </div>
      </div>
    </article>
  );
}

export default function FeaturedWorks() {
  return (
    <section
      id="projects"
      className="scroll-mt-[68px] bg-[#fafafa] py-16 text-[#171717] sm:py-20"
      aria-labelledby="featured-works-heading"
    >
      <div className="layout-container">
        <div className="mb-8 flex items-end justify-between gap-6 sm:mb-10">
          <div>
            <ScrollHighlightParagraph className="mb-3 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#666]">
              Selected projects
            </ScrollHighlightParagraph>
            <h2
              id="featured-works-heading"
              className="font-mono text-[clamp(40px,6vw,64px)] font-black uppercase leading-[0.98] tracking-[0.01em]"
            >
              <RandomLetterSwap text="Featured Works" />
            </h2>
          </div>
          <ScrollHighlightParagraph className="hidden max-w-[340px] pb-1 text-sm leading-6 text-[#444] sm:block">
            A selection of projects built around useful ideas, clear interfaces,
            and hands-on learning.
          </ScrollHighlightParagraph>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.85fr)] lg:gap-6">
          <ProjectCard project={featuredProject} featured />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1 lg:gap-6">
            {supportingProjects.map((project) => (
              <ProjectCard key={project.number} project={project} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
