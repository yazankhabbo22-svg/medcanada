// "My Situation" logic: which pool you're in, roughly how many seats you
// compete for, how well each school fits, and the road-to-med-school steps.
// Pure functions only, so it's easy to test.

import {
  SCHOOLS,
  School,
  SchoolPath,
  StudentType,
  pathFor,
  provinceName,
} from './data';

export type Stage = 'high_school' | 'university' | 'grad';
export type DegreeStatus = 'no' | 'in_progress' | 'yes';

export type Situation = {
  province: string;
  stage: Stage;
  degree: DegreeStatus;
};

export const STAGE_LABEL: Record<Stage, string> = {
  high_school: 'High school',
  university: 'University',
  grad: 'Grad school',
};

export function studentType(s: Situation): StudentType {
  if (s.stage === 'high_school') return 'high_school';
  if (s.stage === 'grad') return 'graduate';
  return s.degree === 'yes' ? 'graduate' : 'undergrad_in_progress';
}

// Grad students always have a degree; we don't ask them.
export function hasDegree(s: Situation): boolean {
  return s.stage === 'grad' || (s.stage === 'university' && s.degree === 'yes');
}

export function isHomePool(path: SchoolPath | undefined): boolean {
  if (!path) return false;
  return /^home/i.test(path.pool) || /^your pool$/i.test(path.seats_for_you.trim());
}

// Rough number of seats this student competes for, or null if unknown.
export function estimateSeats(school: School, path: SchoolPath | undefined): number | null {
  if (!path) return null;
  const cs = school.classSize;
  const t = path.seats_for_you ?? '';
  if (isHomePool(path)) {
    // Some home pools are a slice of the class, e.g. "117 seats (Nova Scotia pool)".
    const own = t.match(/^(\d+)\s*seats/i);
    if (own) return parseInt(own[1], 10);
    if (/not published/i.test(t)) return null;
    return cs;
  }
  if (/open to all canadians/i.test(t)) return cs;
  if (/focused/i.test(t)) return null;
  if (/almost none/i.test(t)) {
    const m = t.match(/(\d+)\s*places?/i);
    return m ? parseInt(m[1], 10) : 0;
  }
  let m = t.match(/max\.?\s*(\d+)\b(?!\s*%)/i);
  if (m) return parseInt(m[1], 10);
  m = t.match(/(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+)/i);
  if (m) return Math.round((parseFloat(m[1]) / 100) * parseInt(m[2], 10));
  m = t.match(/(\d+(?:\.\d+)?)\s*%/);
  if (m && cs) return Math.round((parseFloat(m[1]) / 100) * cs);
  m = t.match(/(\d+)\s*(seats|places)/i);
  if (m) return parseInt(m[1], 10);
  return null;
}

export type Fit = 'Strong fit' | 'Possible' | 'Reach' | 'Needs a degree first';

export function fitFor(school: School, path: SchoolPath | undefined, s: Situation): Fit {
  if (school.needsDegree && !hasDegree(s)) return 'Needs a degree first';
  if (isHomePool(path)) return 'Strong fit';
  const seats = estimateSeats(school, path);
  if (seats !== null && seats < 10) return 'Reach';
  return 'Possible';
}

const FIT_ORDER: Record<Fit, number> = {
  'Strong fit': 0,
  Possible: 1,
  'Needs a degree first': 2,
  Reach: 3,
};

// GPA on a 4.0 scale for sorting. "85%" -> 3.4, "No minimum" -> 0,
// unknown ("See page") -> sorts after every known number.
export function gpaNumber(v: string | undefined): number {
  const t = (v ?? '').trim();
  if (/no minimum|^none$/i.test(t)) return 0;
  const pct = t.match(/(\d+(?:\.\d+)?)\s*%/);
  if (pct) return (parseFloat(pct[1]) / 100) * 4;
  const n = t.match(/\d\.\d+/);
  if (n) return parseFloat(n[0]);
  return 4.5;
}

export type Ranked = {
  school: School;
  path: SchoolPath | undefined;
  seats: number | null;
  fit: Fit;
};

export function rankSchools(s: Situation, sort: 'best' | 'seats'): Ranked[] {
  const type = studentType(s);
  const rows: Ranked[] = SCHOOLS.map((school) => {
    const path = pathFor(school.key, type, s.province);
    return { school, path, seats: estimateSeats(school, path), fit: fitFor(school, path, s) };
  });
  if (sort === 'seats') {
    // Schools with a known number come first; unknown ones go last (never hidden).
    return rows.sort((a, b) => {
      if (a.seats === null && b.seats === null) return a.school.name.localeCompare(b.school.name);
      if (a.seats === null) return 1;
      if (b.seats === null) return -1;
      return b.seats - a.seats;
    });
  }
  // Best fit: schools in your own province first, then schools with seats reserved
  // for your province elsewhere (e.g. PEI seats at Memorial), then everything else.
  const home = (r: Ranked) => (r.school.province === s.province ? 0 : isHomePool(r.path) ? 1 : 2);
  return rows.sort(
    (a, b) =>
      home(a) - home(b) ||
      FIT_ORDER[a.fit] - FIT_ORDER[b.fit] ||
      gpaNumber(a.path?.min_gpa_for_you) - gpaNumber(b.path?.min_gpa_for_you) ||
      (b.seats ?? -1) - (a.seats ?? -1),
  );
}

export type PoolLabel = { text: string; tone: 'green' | 'blue' | 'amber' };

// "Your province" / "Seats reserved for you" / "Out of province"
export function poolLabel(school: School, path: SchoolPath | undefined, s: Situation): PoolLabel {
  if (school.province === s.province) return { text: 'Your province', tone: 'green' };
  if (isHomePool(path)) return { text: 'Seats reserved for you', tone: 'blue' };
  return { text: 'Out of province', tone: 'amber' };
}

export function seatsLabel(seats: number | null): string {
  return seats === null ? 'Seats not published' : `About ${seats} seats for you`;
}

export type RoadStep = { title: string; text: string };

const SHORT_NAME: Record<string, string> = { utoronto: 'Toronto', western: 'Western', ualberta: 'Alberta', ucalgary: 'Calgary' };

export function roadmap(s: Situation, ranked: Ranked[]): RoadStep[] {
  const total = SCHOOLS.length;
  const needDeg = SCHOOLS.filter((x) => x.needsDegree).length;
  const mcatN = SCHOOLS.filter((x) => x.mcatRequired === 'Yes').length;
  const casperN = SCHOOLS.filter((x) => x.casperRequired === 'Yes').length;
  const steps: RoadStep[] = [];

  if (hasDegree(s)) {
    steps.push({ title: 'Your degree is covered', text: `You meet the degree rule at all ${total} schools.` });
  } else if (s.stage === 'high_school') {
    steps.push({
      title: 'Start university',
      text: `Pick a program you'll do well in. ${total - needDeg} schools let you apply before finishing a degree.`,
    });
  } else {
    steps.push({
      title: 'Finish your degree',
      text: `${needDeg} schools want it complete. ${total - needDeg} let you apply earlier.`,
    });
  }

  const top = ranked[0];
  const gpa = (top?.path?.min_gpa_for_you ?? '').trim();
  if (top && gpa) {
    const short = /^[\d.]+%?$/.test(gpa);
    steps.push({
      title: 'Aim for your GPA target',
      text: short
        ? `${top.school.name} asks for ${gpa} from ${provinceName(s.province)}.`
        : `Your top match, ${top.school.name}: ${gpa}.`,
    });
  }
  steps.push({ title: 'Plan the tests', text: `MCAT matters at ${mcatN} schools and Casper at ${casperN}.` });
  const mmiN = SCHOOLS.filter((x) => x.interviewShort.startsWith('MMI')).length;
  const others = SCHOOLS.filter((x) => !x.interviewShort.startsWith('MMI')).map((x) => `${SHORT_NAME[x.key] ?? x.mainCity} (${x.interviewShort.split(' · ')[0].toLowerCase()})`);
  steps.push({
    title: 'Get ready for interviews',
    text: `${mmiN} of ${total} schools use MMIs: short, timed scenario stations.${others.length ? ` The others: ${others.join(', ')}.` : ''} Each school page shows its format and dates.`,
  });
  steps.push({ title: 'Apply', text: "Many deadlines fall in early October. Check each school's page." });
  return steps;
}
