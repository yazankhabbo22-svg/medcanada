// "My Situation" logic: which pool you're in, roughly how many seats you
// compete for, how well each school fits, and the road-to-med-school steps.
// Pure functions only, so it's easy to test.

import { SeatInfo, seatInfo } from './seats';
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

export function seatsFor(school: School, s: Situation | null): SeatInfo | null {
  return s ? seatInfo(school.key, school.province, s.province) : null;
}

// True when seats are set aside for your province (your own province's school,
// or e.g. PEI seats at Dalhousie, or territory residents counting as Albertans).
export function isHomePool(info: SeatInfo | null): boolean {
  return !!info && (info.pool === 'home' || info.pool === 'reserved');
}

// Seats this student competes for (best estimate), or null if unknown.
export function estimateSeats(info: SeatInfo | null): number | null {
  return info ? info.n : null;
}

export type Fit = 'Strong fit' | 'Possible' | 'Reach' | 'Needs a degree first' | 'No seats for you';

export function fitFor(school: School, info: SeatInfo | null, s: Situation): Fit {
  if (info && info.pool === 'none') return 'No seats for you';
  // High schoolers and first-degree students who haven't started can't apply yet.
  // Students with a degree in progress can apply in their final year everywhere.
  if (school.needsDegree && !hasDegree(s) && !(s.stage === 'university' && s.degree === 'in_progress'))
    return 'Needs a degree first';
  // Seats set aside for you: a strong fit, unless there are only a handful (e.g. 3 NB seats at Laval).
  if (isHomePool(info)) return info && info.n < 10 ? 'Reach' : 'Strong fit';
  if (info && info.n < 10) return 'Reach';
  return 'Possible';
}

const FIT_ORDER: Record<Fit, number> = {
  'Strong fit': 0,
  Possible: 1,
  'Needs a degree first': 2,
  Reach: 3,
  'No seats for you': 4,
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
  info: SeatInfo | null;
  seats: number | null;
  fit: Fit;
};

const POOL_ORDER = { home: 1, reserved: 1, open: 2, other: 3, none: 4 } as const;

export function rankSchools(s: Situation, sort: 'best' | 'seats'): Ranked[] {
  const type = studentType(s);
  const rows: Ranked[] = SCHOOLS.map((school) => {
    const path = pathFor(school.key, type, s.province);
    const info = seatsFor(school, s);
    return { school, path, info, seats: estimateSeats(info), fit: fitFor(school, info, s) };
  });
  const seatsOf = (r: Ranked) => r.info?.rankN ?? r.seats ?? -1;
  if (sort === 'seats') {
    // Seats set aside for your province come first (most seats first), then schools where you
    // compete in an open or out-of-province pool (most seats first), then schools with none.
    const tier = (r: Ranked) => (isHomePool(r.info) ? 0 : r.info?.pool === 'none' ? 2 : 1);
    return rows.sort(
      (a, b) =>
        tier(a) - tier(b) ||
        seatsOf(b) - seatsOf(a) ||
        (b.info?.total ?? 0) - (a.info?.total ?? 0) ||
        a.school.name.localeCompare(b.school.name),
    );
  }
  // Best fit: schools in your own province first, then schools with seats set aside
  // for you elsewhere (e.g. PEI seats at Dalhousie), then open schools, then the rest.
  const home = (r: Ranked) => (r.school.province === s.province ? 0 : r.info ? POOL_ORDER[r.info.pool] : 3);
  return rows.sort(
    (a, b) =>
      home(a) - home(b) ||
      FIT_ORDER[a.fit] - FIT_ORDER[b.fit] ||
      seatsOf(b) - seatsOf(a) ||
      gpaNumber(a.path?.min_gpa_for_you) - gpaNumber(b.path?.min_gpa_for_you),
  );
}

export type PoolLabel = { text: string; tone: 'green' | 'blue' | 'amber' | 'red' };

export function poolLabel(school: School, info: SeatInfo | null, s: Situation): PoolLabel {
  if (info?.pool === 'none') return { text: 'No seats for you', tone: 'red' };
  if (school.province === s.province) return { text: 'Your province', tone: 'green' };
  if (isHomePool(info)) return { text: 'Seats reserved for you', tone: 'blue' };
  if (info?.pool === 'open') return { text: 'Open to all Canadians', tone: 'blue' };
  return { text: 'Out of province', tone: 'amber' };
}

export function seatsLabel(info: SeatInfo | null): string {
  return info ? info.short : 'Seats not published';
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
      text: `Pick a program you'll do well in. ${total - needDeg} schools let you apply after 2 or 3 years of university; the other ${needDeg} want a finished degree.`,
    });
  } else {
    steps.push({
      title: 'Finish your degree',
      text: `${needDeg} schools need your degree finished before classes start, but you can apply during your final year. The other ${total - needDeg} let you apply after 2 or 3 years.`,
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
