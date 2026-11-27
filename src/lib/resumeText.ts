/**
 * Resume builder records store their content as JSON (`JSON.stringify(data)`).
 * AI features (tailor, cover letter, JD match) need readable plain text, not
 * JSON, so convert structured resumes before sending/scoring them.
 */

type StructuredResume = {
  personalInfo?: {
    name?: string;
    title?: string;
    email?: string;
    phone?: string;
    location?: string;
    linkedin?: string;
    website?: string;
  };
  summary?: string;
  experience?: Array<{
    company?: string;
    position?: string;
    location?: string;
    startDate?: string;
    endDate?: string;
    current?: boolean;
    achievements?: string[];
  }>;
  education?: Array<{
    school?: string;
    degree?: string;
    field?: string;
    graduationDate?: string;
  }>;
  skills?: string[];
  certifications?: string[];
  projects?: Array<{ name?: string; description?: string; technologies?: string }>;
  languages?: string[];
};

function isStructuredResume(value: unknown): value is StructuredResume {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.personalInfo === "object" ||
    Array.isArray(v.experience) ||
    Array.isArray(v.education) ||
    Array.isArray(v.skills) ||
    typeof v.summary === "string"
  );
}

const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const strList = (v: unknown): string[] =>
  Array.isArray(v) ? v.map(str).filter(Boolean) : [];

/** Convert a structured (builder) resume object to plain text. */
export function structuredResumeToText(d: StructuredResume): string {
  const lines: string[] = [];
  const p = d.personalInfo ?? {};
  if (str(p.name)) lines.push(str(p.name));
  if (str(p.title)) lines.push(str(p.title));
  const contact = [p.email, p.phone, p.location].map(str).filter(Boolean).join(" | ");
  if (contact) lines.push(contact);
  if (str(p.linkedin)) lines.push(str(p.linkedin));
  if (str(p.website)) lines.push(str(p.website));

  if (str(d.summary)) {
    lines.push("\nPROFESSIONAL SUMMARY");
    lines.push(str(d.summary));
  }

  const experience = Array.isArray(d.experience) ? d.experience : [];
  if (experience.length > 0) {
    lines.push("\nEXPERIENCE");
    for (const exp of experience) {
      const header = [exp.position, exp.company, exp.location].map(str).filter(Boolean).join(" | ");
      if (header) lines.push(`\n${header}`);
      const dates = [str(exp.startDate), exp.current ? "Present" : str(exp.endDate)].filter(Boolean).join(" – ");
      if (dates) lines.push(dates);
      strList(exp.achievements).forEach((a) => lines.push(`• ${a}`));
    }
  }

  const education = Array.isArray(d.education) ? d.education : [];
  if (education.length > 0) {
    lines.push("\nEDUCATION");
    for (const edu of education) {
      const degree = `${str(edu.degree)}${str(edu.field) ? ` in ${str(edu.field)}` : ""}`;
      const line = [degree, str(edu.school)].filter(Boolean).join(" — ");
      if (line) lines.push(line);
      if (str(edu.graduationDate)) lines.push(str(edu.graduationDate));
    }
  }

  const skills = strList(d.skills);
  if (skills.length > 0) {
    lines.push("\nSKILLS");
    lines.push(skills.join(" • "));
  }

  const certs = strList(d.certifications);
  if (certs.length > 0) {
    lines.push("\nCERTIFICATIONS");
    certs.forEach((c) => lines.push(`• ${c}`));
  }

  const projects = Array.isArray(d.projects) ? d.projects : [];
  if (projects.length > 0) {
    lines.push("\nPROJECTS");
    for (const proj of projects) {
      const header = `${str(proj.name)}${str(proj.technologies) ? ` | ${str(proj.technologies)}` : ""}`;
      if (header) lines.push(`\n${header}`);
      if (str(proj.description)) lines.push(str(proj.description));
    }
  }

  const languages = strList(d.languages);
  if (languages.length > 0) {
    lines.push("\nLANGUAGES");
    lines.push(languages.join(" • "));
  }

  return lines.join("\n").trim();
}

/**
 * Return resume content as plain text. If the content is a JSON-encoded
 * builder resume it is converted; anything else is returned unchanged.
 */
export function resumeContentToPlainText(content: string | null | undefined): string {
  if (!content) return "";
  const trimmed = content.trim();
  if (!trimmed.startsWith("{")) return content;
  try {
    const parsed = JSON.parse(trimmed);
    if (isStructuredResume(parsed)) return structuredResumeToText(parsed);
  } catch {
    /* not JSON — treat as plain text */
  }
  return content;
}
