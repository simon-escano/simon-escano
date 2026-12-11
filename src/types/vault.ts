/**
 * Shape of src/data/vault.json, the career-vault's public export (schemaVersion 1),
 * limited to the fields this site reads. The full contract is the vault's schema/index.ts.
 */
export interface VaultImage {
  src: string;
  caption?: string;
  alt?: string;
  cover?: boolean;
  /** CSS object-position for crops, e.g. "center 80%" */
  focus?: string;
}

export interface VaultLink {
  label: string;
  url: string;
  kind: string;
  icon?: string;
}

export interface VaultHighlight {
  text: string;
  tags: string[];
}

export interface VaultPeriod {
  start?: string;
  end?: string;
}

interface VaultEntry {
  slug: string;
  body: string;
  links: VaultLink[];
  images: VaultImage[];
  highlights: VaultHighlight[];
}

export interface VaultProject extends VaultEntry {
  title: string;
  one_liner?: string;
  role?: string;
  problem?: string;
  goal?: string;
  key_features: { text: string; icon?: string }[];
  tech_stack: { name: string; role: 'primary' | 'supporting' | 'infrastructure' }[];
  stack_reason?: string;
  rating?: number;
  architecture_mermaid?: string;
  results: { label: string; text: string; icon?: string }[];
}

export interface VaultExperience extends VaultEntry {
  company: string;
  role: string;
  location?: string;
  period: VaultPeriod;
}

export interface VaultEducation extends VaultEntry {
  degree: string;
  school: string;
  period: VaultPeriod;
  honors?: string;
  description?: string;
}

export interface VaultAchievement extends VaultEntry {
  title: string;
  placement?: string;
  event: string;
  date?: string;
  description?: string;
  verifiable: boolean;
  featured?: number;
}

export interface VaultCertification extends VaultEntry {
  title: string;
  issuer: string;
  date?: string;
  description?: string;
  credential_url?: string;
}

export interface VaultProfile {
  name: string;
  display_name?: string;
  headline: string;
  /** other job titles, most important first (the rotating titles) */
  titles?: string[];
  location?: string;
  contact: { email: string; phone?: string; github?: string; linkedin?: string; website?: string };
  philosophy?: string;
  hobbies: string[];
  images: VaultImage[];
  body: string;
}

export interface VaultExport {
  schemaVersion: number;
  profile: VaultProfile | null;
  projects: VaultProject[];
  experience: VaultExperience[];
  education: VaultEducation[];
  achievements: VaultAchievement[];
  certifications: VaultCertification[];
  skills: { name: string; icon?: string; items: { name: string; proficiency?: number }[] }[];
  languages: { name: string; level: string; proficiency: number }[];
}
