import { portfolioKnowledge } from "../data/portfolioKnowledge";

type TopicId =
  | "personal"
  | "journey"
  | "skills"
  | "projects"
  | "experience"
  | "education"
  | "certifications"
  | "career"
  | "contact"
  | "links"
  | "location";

export type PortfolioConversationMessage = {
  role: "assistant" | "visitor";
  content: string;
};

type PortfolioProject = (typeof portfolioKnowledge.projects)[number];

const tokenVariants: Record<string, string> = {
  built: "build",
  builds: "build",
  building: "build",
  used: "use",
  uses: "use",
  made: "make",
  making: "make",
  created: "create",
  creating: "create",
  worked: "work",
  working: "work",
  learning: "learn",
  learned: "learn",
  skills: "skill",
  technologies: "technology",
  tools: "tool",
  frameworks: "framework",
  languages: "language",
  interests: "interest",
  opportunities: "opportunity",
  internships: "internship",
  certificates: "certificate",
  certifications: "certification",
  credentials: "credential",
  courses: "course",
  roles: "role",
  profiles: "profile",
  links: "link",
  websites: "website",
  applications: "application",
  students: "student",
  years: "year",
  months: "month",
  degrees: "degree",
  studies: "study",
  studied: "study",
  studying: "study",
  volunteering: "volunteer",
  instructors: "instructor",
  teaching: "teach",
  taught: "teach",
  goals: "goal",
  aims: "aim",
  aspirations: "aspiration",
  experienced: "experience",
  projects: "project",
  databases: "database",
  collaborations: "collaboration",
  educational: "education",
  motivates: "motivate",
  motivated: "motivate",
  motivation: "motivate",
  apis: "api",
};

function normalizeText(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function getTokens(query: string) {
  return new Set(
    normalizeText(query)
      .split(" ")
      .filter(Boolean)
      .map((token) => tokenVariants[token] ?? token),
  );
}

function hasAny(tokens: Set<string>, ...terms: string[]) {
  return terms.some((term) => tokens.has(term));
}

function hasPhrase(query: string, ...phrases: string[]) {
  const paddedQuery = ` ${normalizeText(query)} `;
  return phrases.some((phrase) =>
    paddedQuery.includes(` ${normalizeText(phrase)} `),
  );
}

function formatProjectResponse(
  query: string,
  selectedProjects?: readonly PortfolioProject[],
) {
  const normalizedQuery = ` ${normalizeText(query)} `;
  const tokens = getTokens(query);
  if (hasAny(tokens, "independent", "independently")) {
    return `I can’t verify which projects Vitalis built independently. ${portfolioKnowledge.projectAuthorshipNote}`;
  }
  const namedProjects = portfolioKnowledge.projects.filter((project) =>
    project.aliases.some((alias) =>
      normalizedQuery.includes(` ${normalizeText(alias)} `),
    ),
  );
  const asksWhichProject =
    hasPhrase(query, "which project", "which projects", "which one", "which of them");
  const matchingTechnologyProjects =
    asksWhichProject && hasAny(tokens, "react")
      ? portfolioKnowledge.projects.filter((project) =>
          project.technologies.some(
            (technology) => normalizeText(technology) === "react",
          ),
        )
      : [];
  const wantsOneProject = hasPhrase(
    query,
    "one of his projects",
    "one of his most interesting projects",
    "an interesting project",
    "one project",
  );
  const asksForMoreDetail = hasAny(tokens, "detail", "detailed") ||
    hasPhrase(
      query,
      "tell me more",
      "more about",
      "in detail",
      "interesting project",
      "explain further",
    );
  const asksForTechnologies = hasAny(
    tokens,
    "technology",
    "tech",
    "stack",
    "tool",
  ) || hasPhrase(query, "what did he use", "what technologies did he use", "what was it built with");
  const asksForOnlineLinks =
    hasAny(tokens, "online", "explore", "link", "url", "source", "repository", "repo") ||
    hasPhrase(
      query,
      "see some of his work",
      "show me his work",
      "can i see it",
      "can i see them",
      "source code",
    );
  const projects =
    namedProjects.length > 0
      ? namedProjects
      : matchingTechnologyProjects.length > 0
        ? matchingTechnologyProjects
      : selectedProjects
        ? selectedProjects
      : wantsOneProject
        ? portfolioKnowledge.projects.slice(0, 1)
        : portfolioKnowledge.projects;

  if (asksForOnlineLinks) {
    return projects
      .map((project) => {
        const liveUrl = "liveUrl" in project ? project.liveUrl : undefined;
        const liveLink = liveUrl ? `Live site: ${liveUrl}. ` : "";
        return `${project.name}: ${liveLink}Source: ${project.sourceUrl}`;
      })
      .join("\n");
  }

  if (asksForTechnologies && !asksForMoreDetail) {
    return projects
      .map(
        (project) =>
          `${project.name}: ${project.technologies.join(", ")}.`,
      )
      .join("\n");
  }

  return projects
    .map((project) => {
      const liveUrl = "liveUrl" in project ? project.liveUrl : undefined;
      const links = liveUrl
        ? `Live site: ${liveUrl} | Source: ${project.sourceUrl}`
        : `Source: ${project.sourceUrl}`;
      const description = asksForMoreDetail || wantsOneProject
        ? project.description
        : project.summary;
      const introduction =
        wantsOneProject && namedProjects.length === 0
          ? "One project worth exploring is "
          : "";

      return `${introduction}${project.name}: ${description} Technologies: ${project.technologies.join(", ")}. ${links}`;
    })
    .join("\n\n");
}

function formatExperienceResponse(query: string) {
  const tokens = getTokens(query);
  const instructor = portfolioKnowledge.experience.find((entry) =>
    entry.title.includes("Instructor"),
  );
  const collaboration = portfolioKnowledge.experience.find((entry) =>
    entry.title.includes("Cross Department"),
  );

  if (hasPhrase(query, "outside coding", "outside of coding")) {
    return `He has people-focused experience alongside his software work: volunteer Scratch teaching with school learners and collaboration with Product Design students on portfolio websites. The instructor role is volunteer; the cross-department projects were freelance and collaborative.`;
  }
  if (
    hasPhrase(
      query,
      "what does he bring to a development team",
      "what does he bring to the team",
      "what can he bring to a development team",
    )
  ) {
    return `His front-end/UI toolkit includes HTML, JavaScript, TypeScript, React, Next.js, and Tailwind. He has built practical web projects, collaborated with Product Design students, and volunteers teaching Scratch to school learners. This brings together project practice, cross-disciplinary teamwork, and teaching experience; no individual skill ratings are given.`;
  }
  if (
    instructor &&
    hasAny(tokens, "instructor", "teach", "mentor", "volunteer")
  ) {
    return `${instructor.title}: ${instructor.description} This is a volunteer role, ongoing since ${instructor.period.split("–")[0]}.`;
  }
  if (
    collaboration &&
    (hasAny(tokens, "collaboration", "freelance") ||
      hasPhrase(query, "cross department"))
  ) {
    return `${collaboration.title}: ${collaboration.description} It was freelance collaborative work in ${collaboration.period}.`;
  }
  if (hasPhrase(query, "how experienced is he", "how much experience does he have")) {
    return `Vitalis has 10+ months as a software developer student, freelance collaborative project work from March 2024, and an ongoing volunteer coding-instructor role since March 2025. The listed student period is not a stated total for professional developer employment.`;
  }

  const experience = portfolioKnowledge.experience
    .map((entry) => `${entry.title} (${entry.period}): ${entry.description}`)
    .join("\n\n");
  return `${experience}\n\nVitalis has 10+ months as a software developer student, separate from the work experience above.`;
}

function formatCertificationsResponse() {
  return portfolioKnowledge.courseCertificates
    .map(
      (certification) =>
        `${certification.title} — ${certification.provider}, ${certification.date}`,
    )
    .join("\n");
}

function getProfileResponse(isDetailed: boolean) {
  const { personal, skills, projects } = portfolioKnowledge;
  const introduction = personal.introduction;

  if (!isDetailed) {
    return `${introduction} His current front-end/UI skills include ${skills.frontend.join(", ")}. He has built practical web projects and volunteers as a youth coding instructor.`;
  }

  const projectExamples = projects.map((project) => {
    if (project.name === "Nyamatusi Website") return "a wildlife and travel website";
    if (project.name === "Jafuta Foundation") return "a foundation website";
    return "a browser-based task manager";
  });
  const projectSummary =
    projectExamples.length > 1
      ? `${projectExamples.slice(0, -1).join(", ")}, and ${projectExamples[projectExamples.length - 1]}`
      : projectExamples[0] ?? "web projects";

  return `${introduction} His current front-end/UI skills include ${skills.frontend.join(", ")}, and his interests span interactive websites, AI-powered applications, and modern software architecture. His projects include ${projectSummary}. He also volunteers to introduce school learners to programming through Scratch and has collaborated with Product Design students on portfolio websites. He is open to junior front-end opportunities, internships, and collaborative projects.`;
}

function getDeveloperDirectionResponse() {
  const { professionalDirection } = portfolioKnowledge.personal;
  return `Vitalis is an ${professionalDirection.title.toLowerCase()}. His current front-end/UI skills include ${portfolioKnowledge.skills.frontend.join(", ")}. Backend development, databases, AI and automation, and DevOps/cloud are areas he is working toward, not established professional experience.`;
}

function getTopicResponse(topicId: TopicId, query: string) {
  switch (topicId) {
    case "personal":
      return getProfileResponse(
        hasAny(getTokens(query), "detail", "detailed", "overview") ||
          hasPhrase(query, "tell me about", "describe vitalis"),
      );
    case "journey":
      if (hasAny(getTokens(query), "improve", "development", "skill")) {
        return portfolioKnowledge.journey.learning;
      }
      return `He is expanding his front-end skills in React and Next.js while exploring modern web technologies. No specific course or curriculum is named.`;
    case "skills": {
      if (hasAny(getTokens(query), "backend", "api")) {
        const backend = portfolioKnowledge.skills.upcomingGroups.find((group) =>
          group.name.includes("Backend"),
        );
        if (backend) {
          return `Backend development is an area Vitalis is working toward or exploring. The listed areas include ${backend.technologies.join(", ")}; these are not established professional experience.`;
        }
      }
      if (
        hasAny(getTokens(query), "current", "upcoming", "plan", "difference") &&
        hasAny(getTokens(query), "skill", "technology")
      ) {
        const upcoming = portfolioKnowledge.skills.upcomingGroups
          .map((group) => `${group.name} (${group.technologies.join(", ")})`)
          .join("; ");
        return `His current front-end/UI skills are ${portfolioKnowledge.skills.frontend.join(", ")}. He is working toward or exploring ${upcoming}. These are growth areas, not established professional experience; individual proficiency ratings are not given.`;
      }
      const asksForReactNext =
        hasAny(getTokens(query), "react", "next") &&
        hasAny(getTokens(query), "experience", "skill", "technology", "know");
      if (asksForReactNext) {
        return `React.js and Next.js are among Vitalis’s front-end/UI technologies. He used React for the Jafuta Foundation project, and Next.js is identified among the technologies for his cross-department project work. No duration or proficiency rating is given for either.`;
      }

      const upcoming = portfolioKnowledge.skills.upcomingGroups
        .map((group) => `${group.name} (${group.technologies.join(", ")})`)
        .join("; ");
      return `His current front-end/UI skills include ${portfolioKnowledge.skills.frontend.join(", ")}. He is working toward or exploring ${upcoming}. Those are growth areas, not established professional experience, and no individual proficiency ratings are provided.`;
    }
    case "projects":
      return formatProjectResponse(query);
    case "experience":
      return formatExperienceResponse(query);
    case "education":
      return `${portfolioKnowledge.education.formalEducationMissing} Separately, Vitalis has ${portfolioKnowledge.education.softwareDevelopmentStudy}; that describes software-development learning, not a formal qualification.`;
    case "certifications":
      return `The listed learning certificates are:\n${formatCertificationsResponse()}`;
    case "career":
      if (hasAny(getTokens(query), "long", "goal", "aim", "aspiration")) {
        return `${portfolioKnowledge.career.longTermGoalsMissing} ${portfolioKnowledge.career.interests}`;
      }
      if (hasAny(getTokens(query), "hire", "hiring")) {
        const [nyamatusi, jafuta] = portfolioKnowledge.projects;
        return `His projects include ${nyamatusi.name} (${nyamatusi.technologies.join(", ")}) and ${jafuta.name} (${jafuta.technologies.join(", ")}). He has also collaborated with Product Design students on portfolio websites and volunteers teaching Scratch to school learners. That combines hands-on web project work, cross-disciplinary collaboration, and teaching experience relevant to an internship.`;
      }
      if (hasAny(getTokens(query), "collaboration", "collaborate", "collaborative")) {
        return `Yes. Vitalis is open to collaborative projects. He has also collaborated with Product Design students on portfolio websites.`;
      }
      return `${portfolioKnowledge.career.opportunities} His preferred location, work arrangement, salary, and target employer are not specified.`;
    case "contact":
      return `You can email Vitalis at ${portfolioKnowledge.contact.email}. His GitHub is ${portfolioKnowledge.contact.github}, and his LinkedIn is ${portfolioKnowledge.contact.linkedIn}.`;
    case "links":
      return `Vitalis’s professional profiles are GitHub (${portfolioKnowledge.contact.github}) and LinkedIn (${portfolioKnowledge.contact.linkedIn}).`;
    case "location":
      return `The portfolio does not provide verified information about Vitalis’s location or nationality.`;
  }
}

function getUnknownResponse(query: string) {
  const tokens = getTokens(query);
  if (hasAny(tokens, "motivate")) {
    return portfolioKnowledge.journey.motivationMissing;
  }
  if (hasAny(tokens, "database", "postgresql", "postgres", "mysql", "sql")) {
    return `PostgreSQL and MySQL are listed as upcoming technologies. ${portfolioKnowledge.skills.database.experienceNote}`;
  }
  if (hasAny(tokens, "beginner", "intermediate", "advanced", "proficiency", "level")) {
    return portfolioKnowledge.skills.proficiencyMissing;
  }
  if (hasAny(tokens, "education", "degree", "school", "university", "college")) {
    return portfolioKnowledge.education.formalEducationMissing;
  }
  if (hasAny(tokens, "goal", "long")) {
    return portfolioKnowledge.career.longTermGoalsMissing;
  }
  if (hasAny(tokens, "independent", "independently")) {
    return `I can’t verify which projects Vitalis built independently. ${portfolioKnowledge.projectAuthorshipNote}`;
  }
  if (hasAny(tokens, "different", "other", "unique")) {
    return `His background combines practical web projects, freelance collaboration with Product Design students, and volunteer Scratch instruction. I can describe that combination, but I can’t claim it makes him unique compared with other developers.`;
  }
  return `I don’t have verified information about that. I can help with Vitalis’s background, skills, projects, experience, certificates, or career interests.`;
}

function getTopicId(query: string, tokens: Set<string>): TopicId | undefined {
  if (
    hasPhrase(
      query,
      "not mentioned",
      "isn't mentioned",
      "is not mentioned",
      "not in your available information",
      "not in the available information",
      "something you don't know",
      "something you do not know",
    )
  ) {
    return undefined;
  }
  if (hasAny(tokens, "motivate")) return undefined;
  if (hasAny(tokens, "database", "postgresql", "postgres", "mysql", "sql")) {
    return undefined;
  }
  if (hasAny(tokens, "beginner", "intermediate", "advanced", "proficiency")) {
    return undefined;
  }
  if (hasAny(tokens, "certification", "certificate", "credential", "coursera")) {
    return "certifications";
  }
  if (hasAny(tokens, "education", "degree", "school", "university", "college", "academic")) {
    return "education";
  }
  if (
    hasPhrase(
      query,
      "what kind of developer",
      "what kind of developer is he aspiring to become",
      "what type of developer",
      "front end or full stack",
      "frontend or fullstack",
    )
  ) {
    return "personal";
  }
  if (
    hasPhrase(
      query,
      "what does he bring to a development team",
      "what does he bring to the team",
      "what can he bring to a development team",
    )
  ) {
    return "experience";
  }
  if (
    !hasAny(tokens, "project") &&
    hasAny(tokens, "react", "next") &&
    hasAny(tokens, "experience", "skill", "technology", "know")
  ) {
    return "skills";
  }
  if (
    hasAny(
      tokens,
      "project",
      "portfolio",
      "build",
      "create",
      "make",
      "website",
      "application",
      "app",
      "demo",
      "repository",
      "repo",
      "nyamatusi",
      "safari",
      "wildlife",
      "jafuta",
      "foundation",
      "task",
      "todo",
      "productivity",
    ) ||
    hasPhrase(
      query,
      "see his work",
      "see some of his work",
      "show me his work",
      "source code",
      "source repository",
      "source repo",
    )
  ) {
    return "projects";
  }
  if (hasAny(tokens, "instructor", "teach", "mentor", "volunteer", "employment", "experience")) {
    return "experience";
  }
  if (
    hasAny(tokens, "long", "goal", "aim", "aspiration") &&
    hasAny(tokens, "career", "future", "professional", "goal", "aim", "aspiration")
  ) {
    return "career";
  }
  if (hasAny(tokens, "backend", "api", "devops", "cloud")) {
    return "skills";
  }
  if (
    hasAny(
      tokens,
      "opportunity",
      "internship",
      "hire",
      "hiring",
      "junior",
      "career",
      "collaboration",
      "collaborate",
    )
  ) {
    return "career";
  }
  if (hasAny(tokens, "contact", "email", "mail", "reach", "phone", "message")) {
    return "contact";
  }
  if (hasAny(tokens, "github", "linkedin", "social", "profile", "online", "link")) {
    return "links";
  }
  if (hasAny(tokens, "location", "based", "reside", "city", "country", "nationality")) {
    return "location";
  }
  if (
    hasAny(tokens, "current", "upcoming", "plan", "difference") &&
    hasAny(tokens, "skill", "technology")
  ) {
    return "skills";
  }
  if (hasAny(tokens, "learn", "improve", "journey", "interest", "explore", "growth")) {
    return "journey";
  }
  if (
    hasAny(
      tokens,
      "skill",
      "technology",
      "tech",
      "stack",
      "programming",
      "language",
      "framework",
      "tool",
      "know",
      "use",
      "ai",
      "automation",
    )
  ) {
    return "skills";
  }
  if (
    hasPhrase(
      query,
      "who is vitalis",
      "who is he",
      "tell me about vitalis",
      "tell me about him",
      "what does he do",
      "what does vitalis do",
      "describe vitalis",
      "give me an overview of vitalis",
      "overview of his profile",
      "describe his profile",
    )
  ) {
    return "personal";
  }
  return undefined;
}

function getConversationTopic(
  history: readonly PortfolioConversationMessage[],
): TopicId | undefined {
  for (let index = history.length - 1; index >= 0; index--) {
    const entry = history[index];
    if (entry.role !== "visitor") continue;
    const query = normalizeText(entry.content);
    if (
      hasPhrase(
        query,
        "which one",
        "which of them",
        "the first one",
        "the second one",
        "the third one",
        "what did he use",
        "what technologies did he use",
        "what was it built with",
      )
    ) {
      continue;
    }
    const topic = getTopicId(query, getTokens(query));
    if (topic) return topic;
  }
  return undefined;
}

function getProjectsMentioned(content: string): PortfolioProject[] {
  const normalized = ` ${normalizeText(content)} `;
  return portfolioKnowledge.projects.filter((project) =>
    [project.name, ...project.aliases].some((alias) =>
      normalized.includes(` ${normalizeText(alias)} `),
    ),
  );
}

function resolveProjectReference(
  query: string,
  history: readonly PortfolioConversationMessage[],
  contextTopic?: TopicId,
): { projects: PortfolioProject[] } | { ambiguous: true } | undefined {
  const tokens = getTokens(query);
  if (getProjectsMentioned(query).length > 0) return undefined;
  const assistantMessages = history.filter((entry) => entry.role === "assistant");
  const lastAssistantProjects = assistantMessages.length
    ? getProjectsMentioned(assistantMessages[assistantMessages.length - 1].content)
    : [];
  const assistantProjectLists = assistantMessages
    .map((entry) => getProjectsMentioned(entry.content))
    .filter((projects) => projects.length > 1);
  const mostRecentProjectList =
    assistantProjectLists[assistantProjectLists.length - 1] ?? [];
  const refersToAll = hasAny(tokens, "them", "they");
  const refersToOther = hasAny(tokens, "other");
  const ordinal =
    hasAny(tokens, "first", "1st")
      ? 0
      : hasAny(tokens, "second", "2nd")
        ? 1
        : hasAny(tokens, "third", "3rd")
          ? 2
          : undefined;
  const asksWhichUsesReact =
    hasAny(tokens, "react") &&
    hasPhrase(query, "which one", "which of them", "which project");
  const hasProjectReference =
    hasAny(tokens, "it", "that", "them", "they", "other") ||
    hasPhrase(
      query,
      "the first one",
      "the second one",
      "the third one",
      "which one",
      "which of them",
      "tell me more",
      "explain further",
      "can i see it",
      "can i see them",
      "what did he use",
      "what technologies did he use",
      "what was it built with",
    ) ||
    (contextTopic === "projects" &&
      (hasPhrase(query, "source code") ||
        (hasAny(tokens, "he", "his") && hasAny(tokens, "use", "technology", "tech"))));

  if (!hasProjectReference || asksWhichUsesReact) return undefined;

  if (ordinal !== undefined) {
    const options =
      mostRecentProjectList.length > 0
        ? mostRecentProjectList
        : [...portfolioKnowledge.projects];
    const project = options[ordinal];
    return project ? { projects: [project] } : { ambiguous: true };
  }

  if (refersToAll) {
    const projects =
      mostRecentProjectList.length > 0
        ? mostRecentProjectList
        : lastAssistantProjects;
    return projects.length > 0 ? { projects } : { ambiguous: true };
  }

  if (refersToOther) {
    const options = mostRecentProjectList.filter(
      (project) => !lastAssistantProjects.includes(project),
    );
    return options.length === 1
      ? { projects: options }
      : { ambiguous: true };
  }

  if (lastAssistantProjects.length === 1) {
    return { projects: lastAssistantProjects };
  }
  return { ambiguous: true };
}

function isFollowUpRequest(query: string) {
  const tokens = getTokens(query);
  return (
    hasAny(tokens, "it", "that", "them", "they", "one", "other", "more", "further") ||
    (hasAny(tokens, "he", "his") &&
      hasAny(tokens, "use", "know", "build", "do", "experience", "learn")) ||
    hasPhrase(
      query,
      "tell me more",
      "explain further",
      "can i see it",
      "can i see them",
      "what about that",
      "when did that start",
      "when did this start",
    )
  );
}

function getContextualResponse(
  message: string,
  history: readonly PortfolioConversationMessage[],
  topic: TopicId | undefined,
): string | undefined {
  if (!isFollowUpRequest(message)) return undefined;
  const tokens = getTokens(message);
  const lastAssistant = history
    .filter((entry) => entry.role === "assistant")
    .at(-1)?.content;

  if (topic === "projects") {
    const projectReference = resolveProjectReference(message, history, topic);
    if (projectReference && "ambiguous" in projectReference) {
      return "Which project do you mean: Nyamatusi Website, Jafuta Foundation, or Task Manager?";
    }
    if (projectReference) {
      return formatProjectResponse(message, projectReference.projects);
    }
    if (
      hasAny(tokens, "react") &&
      hasPhrase(message, "which one", "which of them")
    ) {
      return formatProjectResponse("Which project uses React?");
    }
  }

  if (
    topic === "certifications" &&
    hasAny(tokens, "organisation", "organization", "issuer", "issued")
  ) {
    const providers = [
      ...new Set(portfolioKnowledge.courseCertificates.map((item) => item.provider)),
    ];
    return `The listed certificate providers are ${providers.join(", ")}.`;
  }

  if (topic === "experience") {
    const instructor = portfolioKnowledge.experience.find((entry) =>
      entry.title.includes("Instructor"),
    );
    if (
      instructor &&
      hasPhrase(
        message,
        "when did that start",
        "when did this start",
        "when did it start",
      )
    ) {
      if (
        lastAssistant &&
        /instructor|scratch|volunteer/i.test(lastAssistant)
      ) {
        return `The volunteer Youth Coding Instructor role has been ongoing since ${instructor.period.split("–")[0]}.`;
      }
      return "Which experience or role are you asking about?";
    }
    if (lastAssistant && /youth coding instructor|scratch/i.test(lastAssistant)) {
      return formatExperienceResponse("teaching");
    }
  }

  if (topic) return getTopicResponse(topic, message);
  return undefined;
}

function getFollowUpClarification() {
  return "What would you like me to expand on? I can help with projects, skills, experience, education, certificates, or contact details.";
}

function getProjectClarification() {
  return "Which project do you mean: Nyamatusi Website, Jafuta Foundation, or Task Manager?";
}

function isProjectTechnologyFollowUp(query: string) {
  const tokens = getTokens(query);
  return (
    (hasAny(tokens, "react") &&
      hasPhrase(query, "which one", "which of them", "which project")) ||
    (hasAny(tokens, "he", "his", "it", "that", "they", "them") &&
      (hasAny(tokens, "use", "technology", "tech", "stack") ||
        hasPhrase(query, "what was it built with")))
  );
}

export function getPortfolioPrototypeResponse(
  message: string,
  history: readonly PortfolioConversationMessage[] = [],
) {
  const query = normalizeText(message);
  const tokens = getTokens(query);

  if (
    hasPhrase(
      query,
      "what kind of developer",
      "what kind of developer is he aspiring to become",
      "what type of developer",
      "front end or full stack",
      "frontend or fullstack",
    )
  ) {
    return getDeveloperDirectionResponse();
  }

  const contextualTopic = getConversationTopic(history);
  if (
    contextualTopic === "projects" &&
    isProjectTechnologyFollowUp(message)
  ) {
    if (
      hasAny(tokens, "react") &&
      hasPhrase(message, "which one", "which of them", "which project")
    ) {
      return formatProjectResponse("Which project uses React?");
    }
    const projectReference = resolveProjectReference(
      message,
      history,
      contextualTopic,
    );
    if (projectReference && "ambiguous" in projectReference) {
      return getProjectClarification();
    }
    if (projectReference && "projects" in projectReference) {
      return formatProjectResponse(
        "What technologies did he use?",
        projectReference.projects,
      );
    }
  }

  const topicId = getTopicId(query, tokens);
  if (
    hasAny(tokens, "motivate", "database", "postgresql", "postgres", "mysql", "sql") ||
    hasAny(tokens, "beginner", "intermediate", "advanced", "proficiency", "level")
  ) {
    return getUnknownResponse(query);
  }
  if (topicId) {
    if (topicId === "projects") {
      const projectReference = resolveProjectReference(
        message,
        history,
        contextualTopic,
      );
      if (projectReference && "ambiguous" in projectReference) {
        return getProjectClarification();
      }
      return formatProjectResponse(
        message,
        projectReference && "projects" in projectReference
          ? projectReference.projects
          : undefined,
      );
    }
    return getTopicResponse(topicId, message);
  }

  const contextualResponse = getContextualResponse(
    message,
    history,
    contextualTopic,
  );
  if (contextualResponse) return contextualResponse;
  if (isFollowUpRequest(message)) return getFollowUpClarification();
  return getUnknownResponse(query);
}
