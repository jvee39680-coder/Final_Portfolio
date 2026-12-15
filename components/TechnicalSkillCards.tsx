import RandomLetterSwap from "./animations/RandomLetterSwap";
import ScrollHighlightParagraph from "./animations/ScrollHighlightParagraph";

const skillGroups = [
  {
    title: "Frontend and UI Development",
    number: "01",
    tags: [
      "HTML",
      "CSS",
      "JavaScript",
      "React.js",
      "Next.js",
      "Tailwind CSS",
      "TypeScript",
    ],
    footer: null,
  },
  {
    title: "Backend Systems and APIs",
    number: "02",
    tags: ["Node.js", "PostgreSQL", "Java", "Python", "Django", "MySQL"],
    footer: "Upcoming skills",
  },
  {
    title: "AI & Automation",
    number: "03",
    tags: ["OpenAI", "Python", "MCP", "Claude"],
    footer: "Upcoming skills",
  },
  {
    title: "DevOps & Cloud",
    number: "04",
    tags: ["Docker", "GitHub Actions", "Linux", "Azure DevOps"],
    footer: "Upcoming skills",
  },
];

export default function TechnicalSkillCards() {
  return (
    <section className="bg-[#fafafa] pb-12 text-[#171717] sm:pb-16" aria-label="Technical skill cards">
      <div className="layout-container grid gap-3 sm:grid-cols-2">
        {skillGroups.map((group) => (
          <article
            key={group.title}
            className="border border-[#171717]/20 bg-white px-5 py-5 shadow-[0_3px_12px_rgba(0,0,0,0.025)]"
          >
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-mono text-sm font-semibold sm:text-base">
                <RandomLetterSwap text={group.title} />
              </h2>
              <span className="font-mono text-[10px] text-[#777]">
                {group.number}
              </span>
            </div>

            <div className="mt-5 flex flex-wrap gap-1.5">
              {group.tags.map((tag) => (
                <span
                  key={tag}
                  className="border border-[#171717]/20 px-2 py-1.5 font-mono text-[9px] text-[#252525]"
                >
                  {tag}
                </span>
              ))}
            </div>

            {group.footer && (
              <ScrollHighlightParagraph className="mt-3 font-bold font-mono text-[10px] uppercase tracking-[0.02em] text-[#777]">
                {group.footer}
              </ScrollHighlightParagraph>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
