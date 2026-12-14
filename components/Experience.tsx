import RandomLetterSwap from "./animations/RandomLetterSwap";
import ScrollHighlightParagraph from "./animations/ScrollHighlightParagraph";

const experiences = [
  {
    title: "Youth Coding Instructor",
    period: "March 2025 — Present",
    badge: "Volunteered",
    description:
      "Collaborate with fellow Instructors and students to introduce school learners to programming through Scratch, design and build hands-on 3D games using block-based coding, combining guided lessons with practical, hands-on activities.",
    capabilities: [
      {
        title: "Collaborative Teaching & Mentorship",
        text: "Work in a team of at least three instructors, with one leading tech sessions while interacting with peers and managing the lesson flow.",
      },
      {
        title: "Game Development & Spatial Learning",
        text: "Guide groups of three or more learners through creating 2D environments within a 3D format, and facilitate lesson themes that encourage visual interaction and understanding.",
      },
    ],
    tags: ["Scratch Programming", "Team Work", "Teaching", "Mentorship"],
  },
  {
    title: "Cross Department Projects",
    period: "March 2024 — Freelance",
    badge: "Collaborative Assignments",
    description:
      "Collaborated with Product Design students as part of a cross-department initiative at Uncommon.orgpnpm run dev, with a common goal to plan and build professional portfolios. The experience brought together design thinking and software implementation to turn portfolio concepts into functional websites.",
    capabilities: [
      {
        title: "Design & Development Collaboration",
        text: "Worked alongside Product Design students, contributing their design logic and software development to translate portfolio ideas and visual concepts into working web experiences.",
      },
      {
        title: "Portfolio Development & Implementation",
        text: "Contributed to building portfolio websites, applying front-end development skills to create consistent layouts, implement interface elements and bring the proposed designs to life.",
      },
    ],
    tags: ["Next.js", "React.js", "JavaScript", "Typescript", "Git", "CSS3", "Tailwindcss", "Node.js"],
  },
];

export default function Experience() {
  return (
    <section
      id="experience"
      className="scroll-mt-[68px] bg-[#fafafa] pb-16 pt-10 text-[#171717] sm:pb-20 sm:pt-12"
      aria-labelledby="experience-heading"
    >
      <div className="layout-container">
        <h2
          id="experience-heading"
          className="mb-7 font-mono text-[clamp(42px,6vw,64px)] font-black uppercase leading-[0.98] tracking-[0.01em]"
        >
          <RandomLetterSwap text="Experience" />
        </h2>

        <div className="-mx-2 grid grid-cols-[22px_minmax(0,1fr)] sm:mx-0 sm:grid-cols-[72px_minmax(0,850px)] sm:pl-30">
          <div className="relative border-r border-[#171717]/20" aria-hidden="true">
            <span className="absolute right-[-5px] top-0 h-[10px] w-[10px] bg-[#171717]" />
          </div>

          <div className="space-y-7 pb-2 pl-4 sm:pl-8">
            {experiences.map((experience) => (
              <article
                key={experience.title}
                className="relative flex flex-col border border-[#171717]/20 bg-white px-4 py-5 shadow-[0_2px_10px_rgba(0,0,0,0.018)] sm:min-h-[400px] sm:px-9 sm:py-8"
              >
                <span
                  className="absolute -left-[22px] top-[-1px] h-3 w-3 border border-[#171717]/30 bg-[#f4f4f4] sm:-left-[41px]"
                  aria-hidden="true"
                />

                <div className="flex flex-col items-start gap-3 lg:flex-row lg:items-start lg:justify-between lg:gap-4">
                  <div>
                    <h3 className="font-mono text-[clamp(20px,2vw,24px)] font-black uppercase leading-[1.1]">
                      {experience.title}
                    </h3>
                    <ScrollHighlightParagraph className="mt-3 font-mono text-xs font-semibold text-[#333]">
                      {experience.period}
                    </ScrollHighlightParagraph>
                  </div>
                  <span className="shrink-0 border border-[#171717]/15 px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#555]">
                    {experience.badge}
                  </span>
                </div>

                <ScrollHighlightParagraph className="mt-6 max-w-[740px] text-base leading-[1.65] text-[#333]">
                  {experience.description}
                </ScrollHighlightParagraph>

                <div className="mt-6 grid flex-1 gap-4 md:grid-cols-2">
                  {experience.capabilities.map((capability) => (
                    <div
                      key={capability.title}
                      className="min-h-[140px] border border-[#171717]/10 bg-[#f6f6f6] px-4 py-4 sm:px-5 sm:py-5"
                    >
                      <h4 className="font-mono text-[15px] font-bold leading-[1.4]">
                        {capability.title}
                      </h4>
                      <ScrollHighlightParagraph className="mt-3 text-[15px] leading-[1.6] text-[#333]">
                        {capability.text}
                      </ScrollHighlightParagraph>
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex items-start gap-4 border-t border-[#171717]/10 pt-5">
                  <span className="mt-2 w-2 shrink-0 bg-[#171717] py-3" aria-hidden="true" />
                  <div className="flex flex-wrap gap-2">
                    {experience.tags.map((tag) => (
                      <span
                        key={tag}
                        className="border border-[#171717]/15 px-2.5 py-2 font-mono text-xs text-[#333]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
