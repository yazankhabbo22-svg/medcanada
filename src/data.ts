// Data layer: loads the two JSON files exported from Glide and turns
// the raw text/JSON fields into values the screens can use.

import schoolsJson from '../data/schools.json';
import pathsJson from '../data/paths.json';

export type RawSchool = {
  id: string;
  id_2: string; // short id, e.g. "mcmaster"
  name: string;
  province: string;
  city: string;
  cycle: string;
  program_years: string;
  portal: string;
  deadline: string;
  class_size: string;
  in_province_share: string;
  out_of_province_share: string;
  residency_definition: string;
  citizenship: string;
  degree_required: boolean | string;
  degree_note: string;
  prerequisites_required: boolean | string;
  prerequisites_detail: string;
  min_gpa_in_province: string;
  min_gpa_out_of_province: string;
  gpa_notes: string;
  mcat: string; // JSON text
  casper: string; // JSON text
  special_streams: string; // JSON text
  high_school_guidance: string;
  sources: string; // URLs separated by " | "
  interview?: string | null; // JSON text
  campus_options?: string | null; // plain text, e.g. Calgary's Lethbridge option
};

export type SchoolPath = {
  school_id: string;
  student_type: StudentType;
  your_province: string;
  pool: string;
  seats_for_you: string;
  min_gpa_for_you: string;
  university_needed: string;
  degree_required: string;
  mcat: string;
  casper: string;
  prerequisites: string;
  plan_for_you: string;
  official_link: string;
};

export type StudentType = 'high_school' | 'undergrad_in_progress' | 'graduate';

export type School = RawSchool & {
  key: string;
  classSize: number | null;
  years: string;
  needsDegree: boolean;
  hasPrereqs: boolean;
  mcatParsed: unknown;
  casperParsed: unknown;
  streamsParsed: unknown;
  mcatRequired: TriState;
  casperRequired: TriState;
  guidance: string;
  sourceList: string[];
  mainCity: string; // "Calgary"
  campuses: string; // "Plus Lethbridge campus via Southern Alberta Medical Program"
  interviewParsed: unknown;
  interviewShort: string; // "MMI · Virtual"
  campusOptions: string;
};

export type TriState = 'Yes' | 'No' | 'Varies' | 'See page';

export const PROVINCES: { code: string; name: string }[] = [
  { code: 'BC', name: 'British Columbia' },
  { code: 'AB', name: 'Alberta' },
  { code: 'SK', name: 'Saskatchewan' },
  { code: 'MB', name: 'Manitoba' },
  { code: 'ON', name: 'Ontario' },
  { code: 'QC', name: 'Quebec' },
  { code: 'NB', name: 'New Brunswick' },
  { code: 'NS', name: 'Nova Scotia' },
  { code: 'PE', name: 'Prince Edward Island' },
  { code: 'NL', name: 'Newfoundland and Labrador' },
  { code: 'Territories', name: 'Yukon, NWT or Nunavut' },
];

export const provinceName = (code: string) =>
  PROVINCES.find((p) => p.code === code)?.name ?? code;

// Some fields hold JSON written as text. Parse them if we can.
export function parseJsonField(v: unknown): unknown {
  if (typeof v !== 'string') return v;
  const t = v.trim();
  if (!(t.startsWith('{') || t.startsWith('['))) return v;
  try {
    return JSON.parse(t);
  } catch {
    return v;
  }
}

export function asBool(v: unknown): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') return /^(true|yes|required)$/i.test(v.trim());
  return false;
}

function triState(parsed: unknown): TriState {
  let req: unknown = parsed;
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    req = (parsed as Record<string, unknown>).required;
  }
  if (req === true) return 'Yes';
  if (req === false) return 'No';
  if (typeof req === 'string') {
    if (/^(yes|true|required)/i.test(req)) return 'Yes';
    if (/^(no|false|not\b)/i.test(req)) return 'No';
    if (/var|depend|option/i.test(req)) return 'Varies';
  }
  return 'See page';
}

// "Calgary (plus Lethbridge campus via ...)" -> "Plus Lethbridge campus via ..."
function campusesOf(city: string | null | undefined): string {
  const m = (city ?? '').match(/\((.+)\)\s*$/);
  if (!m) return '';
  const t = m[1].trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

// { format: "Multiple Mini-Interview (MMI)...", where: "Virtual" } -> "MMI · Virtual"
function interviewShortOf(iv: unknown): string {
  if (!iv || typeof iv !== 'object') return 'See page';
  const o = iv as Record<string, unknown>;
  const f = String(o.format ?? '');
  const w = String(o.where ?? '');
  let type = 'See page';
  if (/MPI|personal interview/i.test(f)) type = 'Personal interviews';
  else if (/(MMI|MEM)/.test(f) && /panel|circle/i.test(f)) type = 'MMI + panel';
  else if (/(MMI|MEM)/.test(f)) type = 'MMI';
  else if (/panel/i.test(f)) type = 'Panel';
  const where = /in person/i.test(w) ? 'In person' : /virtual|online|zoom/i.test(w) ? 'Virtual' : '';
  return where ? `${type} · ${where}` : type;
}

const GUIDANCE_PREFIX = /^\s*DERIVED GUIDANCE \(not official text\):\s*/i;

function toSchool(r: RawSchool): School {
  const size = parseInt(String(r.class_size ?? '').replace(/[^\d]/g, ''), 10);
  const mcatParsed = parseJsonField(r.mcat);
  const casperParsed = parseJsonField(r.casper);
  return {
    ...r,
    key: r.id_2,
    classSize: Number.isFinite(size) && size > 0 ? size : null,
    years: r.program_years ? `${r.program_years} years` : 'Length: see page',
    needsDegree: asBool(r.degree_required),
    hasPrereqs: asBool(r.prerequisites_required),
    mcatParsed,
    casperParsed,
    streamsParsed: parseJsonField(r.special_streams),
    mcatRequired: triState(mcatParsed),
    casperRequired: triState(casperParsed),
    guidance: (r.high_school_guidance ?? '').replace(GUIDANCE_PREFIX, ''),
    mainCity: (r.city ?? '').split('(')[0].trim(),
    campuses: campusesOf(r.city),
    interviewParsed: parseJsonField(r.interview),
    interviewShort: interviewShortOf(parseJsonField(r.interview)),
    campusOptions: (r.campus_options ?? '').trim(),
    sourceList: (r.sources ?? '')
      .split('|')
      .map((s) => s.trim())
      .filter((s) => /^https?:\/\//.test(s)),
  };
}

export const SCHOOLS: School[] = (schoolsJson as unknown as RawSchool[]).map(toSchool);
export const PATHS: SchoolPath[] = pathsJson as unknown as SchoolPath[];

export const schoolByKey = (key: string) => SCHOOLS.find((s) => s.key === key);

export function pathFor(
  schoolKey: string,
  type: StudentType,
  province: string,
): SchoolPath | undefined {
  return PATHS.find(
    (p) =>
      p.school_id === schoolKey &&
      p.student_type === type &&
      p.your_province === province,
  );
}

// "3.0" -> "3.0", "None" -> "No minimum", missing -> "See page"
export function gpaLabel(v: string | null | undefined): string {
  const t = (v ?? '').trim();
  if (!t) return 'See page';
  if (/^none$/i.test(t)) return 'No minimum';
  return t;
}

// Short GPA for small spaces: "75% overall (adjusted)..." -> "75%", "3.20 for Alberta residents" -> "3.20"
export function shortGpa(v: string | null | undefined): string {
  const t = (v ?? '').trim();
  if (!t) return 'See page';
  if (/no minimum|^none$/i.test(t)) return 'No minimum';
  const m = t.match(/\b\d+(?:\.\d+)?\s*%|\b\d\.\d+\b/);
  if (m) return m[0].replace(/\s+/g, '');
  // Quebec schools use R scores / CAG instead of GPA
  const r = t.match(/\b(R score|CAG)\s*(\d+(?:\.\d+)?)/i);
  if (r) return `${/cag/i.test(r[1]) ? 'CAG' : 'R'} ${parseFloat(r[2])}`;
  return 'See page';
}

const ACRONYMS: Record<string, string> = {
  mcat: 'MCAT', cars: 'CARS', gpa: 'GPA', agpa: 'AGPA', mmi: 'MMI', md: 'MD', phd: 'PhD', cpbs: 'CPBS',
  bbfl: 'BBFL', bbfls: 'BBFLS', psbb: 'PSBB', iac: 'IAC', dsaap: 'DSAAP', bsap: 'BSAP', isap: 'ISAP',
  saap: 'SAAP', mmtp: 'MMTP', baap: 'BAAP', samp: 'SAMP', uaa: 'UAA', dec: 'DEC', pniq: 'PNIQ', caf: 'CAF',
};

// Turn a key like "min_cars_in_province" into "Min CARS in province"
export function humanizeKey(k: string): string {
  const s = k
    .replace(/_/g, ' ')
    .trim()
    .split(/\s+/)
    .map((w) => ACRONYMS[w.toLowerCase()] ?? w.toLowerCase())
    .join(' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}
