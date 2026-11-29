// First-year seats for 2027 entry and how each school splits them by where you live.
// Sources: each school's admissions pages and the AFMC "Admission Requirements of
// Canadian Faculties of Medicine, for admission in 2027" (checked November 2026).
//
// qual tells you how firm the number is:
//   exact   - the school publishes this exact number
//   atLeast - a guaranteed minimum (e.g. "at least 95% for Ontario residents")
//   upTo    - a maximum (e.g. "up to 5% for out-of-province")
//   about   - an approximate split worked out from published numbers

export type Qual = 'exact' | 'atLeast' | 'upTo' | 'about';

type Group = {
  provinces: string[];
  n: number;
  qual: Qual;
  who: string; // e.g. "Alberta residents"
  note?: string; // shown on the school page
};

type Other = {
  n: number; // 0 = no seats for you
  qual: Qual;
  note: string;
  eligible?: boolean; // false = you can't apply in the regular stream at all
};

type SeatRule = { total: number; totalNote?: string; groups: Group[]; other: Other };

const TERR = 'Territories';

export const SEAT_RULES: Record<string, SeatRule> = {
  ubc: {
    total: 328,
    groups: [
      {
        provinces: ['BC', TERR],
        n: 295,
        qual: 'atLeast',
        who: 'BC residents',
        note: 'Yukon, NWT and Nunavut residents are treated as BC residents.',
      },
    ],
    other: { n: 33, qual: 'upTo', note: 'Up to 10% of seats (33) can go to out-of-province applicants.' },
  },
  sfu: {
    total: 64,
    groups: [
      {
        provinces: ['BC', TERR],
        n: 64,
        qual: 'about',
        who: 'BC and territory residents',
        note: 'The open stream only accepts residents of BC, Yukon, NWT and Nunavut.',
      },
    ],
    other: {
      n: 0,
      qual: 'exact',
      eligible: false,
      note: "Not open to you in the regular stream: SFU only takes residents of BC and the territories. Indigenous applicants from anywhere in Canada can apply through the Indigenous stream.",
    },
  },
  ualberta: {
    total: 192,
    groups: [
      {
        provinces: ['AB', TERR],
        n: 163,
        qual: 'about',
        who: 'Alberta residents',
        note: '85% of seats are for Alberta residents (90% from the 2027-28 cycle). Yukon, NWT and Nunavut residents count as Alberta residents.',
      },
    ],
    other: { n: 29, qual: 'about', note: '15% of seats go to non-Alberta residents (10% from the 2027-28 cycle).' },
  },
  ucalgary: {
    total: 190,
    totalNote: '190 seats across Calgary and the Lethbridge campus (SAMP).',
    groups: [
      {
        provinces: ['AB', TERR],
        n: 162,
        qual: 'atLeast',
        who: 'Alberta residents',
        note: 'At most 15% of seats can go to non-Alberta residents, so at least 162 are for Albertans. NWT, Yukon and Nunavut count as Alberta.',
      },
    ],
    other: { n: 28, qual: 'upTo', note: 'At most 15% of seats (about 28) can go to non-Alberta residents.' },
  },
  usask: {
    total: 128,
    groups: [
      {
        provinces: ['SK', TERR],
        n: 122,
        qual: 'about',
        who: 'applicants with a Saskatchewan or rural connection',
        note: 'Most seats go to applicants with a Saskatchewan (or Yukon, NWT, Nunavut) and/or rural connection.',
      },
    ],
    other: {
      n: 6,
      qual: 'upTo',
      note: 'Up to 6 seats go to applicants with no Saskatchewan or rural connection. A rural background anywhere can still count as a connection.',
    },
  },
  umanitoba: {
    total: 140,
    groups: [
      {
        provinces: ['MB', TERR],
        n: 133,
        qual: 'atLeast',
        who: 'Manitoba-pool applicants',
        note: 'About 95% of seats go to the Manitoba pool. Residents of the territories are treated as part of the Manitoba pool.',
      },
    ],
    other: { n: 7, qual: 'upTo', note: 'Up to 5% of the class (about 7 seats) comes from the out-of-province pool.' },
  },
  nosm: {
    total: 88,
    groups: [],
    other: {
      n: 88,
      qual: 'exact',
      note: 'No residency quota: all 88 seats are open to applicants from anywhere in Canada. Northern, rural and remote experience is scored instead.',
    },
  },
  western: ontario(187),
  mcmaster: ontario(217),
  queens: { ...ontario(134), totalNote: '134 seats (114 Kingston + 20 Queen’s-Lakeridge in Durham), plus up to 6 extra seats for military members.' },
  utoronto: ontario(303),
  uottawa: { ...ontario(170), totalNote: '170 government-funded seats (about 183 with special programs like MD/PhD).' },
  tmu: ontario(94),
  mcgill: {
    total: 250,
    totalNote: '250 MDCM seats. Quebec CEGEP students apply to the separate Med-P year (93 seats).',
    groups: [{ provinces: ['QC'], n: 241, qual: 'about', who: 'Quebec residents' }],
    other: { n: 5, qual: 'exact', note: '5 seats for Canadians from outside Quebec.' },
  },
  laval: {
    total: 316,
    groups: [
      { provinces: ['QC'], n: 301, qual: 'about', who: 'Quebec residents' },
      {
        provinces: ['NB'],
        n: 3,
        qual: 'exact',
        who: 'New Brunswick residents',
        note: '3 seats under the Quebec-New Brunswick agreement (French-language program).',
      },
    ],
    other: { n: 1, qual: 'exact', note: '1 seat for a Canadian from another province or territory.' },
  },
  udem: {
    total: 403,
    groups: [
      { provinces: ['QC'], n: 390, qual: 'exact', who: 'Quebec residents' },
      {
        provinces: ['NB'],
        n: 3,
        qual: 'exact',
        who: 'New Brunswick residents',
        note: '3 seats under the Quebec-New Brunswick agreement (French-language program).',
      },
    ],
    other: { n: 0, qual: 'exact', note: 'No seats for residents of other provinces.' },
  },
  sherbrooke: {
    total: 238,
    groups: [
      { provinces: ['QC'], n: 208, qual: 'exact', who: 'Quebec residents' },
      {
        provinces: ['NB', 'NS', 'PE'],
        n: 28,
        qual: 'exact',
        who: 'Atlantic residents',
        note: 'They are shared by New Brunswick, Nova Scotia and PEI residents (French-language program; much of it is taught at the Moncton campus).',
      },
    ],
    other: { n: 1, qual: 'exact', note: '1 seat for a Canadian from another province.' },
  },
  dalhousie: {
    total: 169,
    groups: [
      { provinces: ['NS'], n: 117, qual: 'exact', who: 'Nova Scotia residents', note: '87 in Halifax and 30 at the Cape Breton campus.' },
      { provinces: ['NB'], n: 40, qual: 'exact', who: 'New Brunswick residents', note: 'At the Saint John, NB campus.' },
      { provinces: ['PE'], n: 6, qual: 'exact', who: 'PEI residents', note: 'At the Halifax campus.' },
    ],
    other: {
      n: 0,
      qual: 'exact',
      note: 'No general out-of-province seats. Only 6 seats are open to other Canadians, and only through the Indigenous or Black Learners pathways.',
    },
  },
  memorial: {
    total: 110,
    groups: [
      { provinces: ['NL'], n: 84, qual: 'exact', who: 'Newfoundland and Labrador residents', note: "At the St. John's campus." },
      { provinces: ['PE'], n: 20, qual: 'exact', who: 'PEI residents', note: 'At the Charlottetown, PEI campus.' },
    ],
    other: { n: 6, qual: 'exact', note: '6 seats for applicants from other provinces (over 450 apply for them each year).' },
  },
};

function ontario(total: number): SeatRule {
  const home = Math.ceil(total * 0.95);
  return {
    total,
    groups: [
      {
        provinces: ['ON'],
        n: home,
        qual: 'atLeast',
        who: 'Ontario residents',
        note: 'Ontario law (O. Reg. 130/25) reserves at least 95% of seats for Ontario residents.',
      },
    ],
    other: { n: total - home, qual: 'upTo', note: `Up to 5% of seats (about ${total - home}) for applicants from outside Ontario.` },
  };
}

export type SeatInfo = {
  total: number;
  n: number; // seats you compete for (best estimate)
  qual: Qual;
  pool: 'home' | 'reserved' | 'open' | 'other' | 'none';
  rankN: number; // for sorting: seats per province when several provinces share a group
  short: string; // one line for cards, e.g. "At least 162 of 190 seats for you"
  long: string; // full sentence for the school page
  poolText: string; // "Alberta residents" / "Out-of-province"
};

const PROV_NAME: Record<string, string> = {
  BC: 'British Columbia',
  AB: 'Alberta',
  SK: 'Saskatchewan',
  MB: 'Manitoba',
  ON: 'Ontario',
  QC: 'Quebec',
  NB: 'New Brunswick',
  NS: 'Nova Scotia',
  PE: 'Prince Edward Island',
  NL: 'Newfoundland and Labrador',
  Territories: 'the territories',
};

function phrase(q: Qual, n: number): string {
  return q === 'atLeast' ? `At least ${n}` : q === 'upTo' ? `Up to ${n}` : q === 'about' ? `About ${n}` : `${n}`;
}

export function seatInfo(key: string, schoolProvince: string, province: string): SeatInfo | null {
  const r = SEAT_RULES[key];
  if (!r) return null;
  const g = r.groups.find((x) => x.provinces.includes(province));
  if (g) {
    const own = schoolProvince === province;
    const terr = province === TERR && !own;
    const real = g.provinces.filter((p) => p !== TERR);
    const shared = real.length > 1;
    return {
      total: r.total,
      n: g.n,
      rankN: shared ? Math.round(g.n / real.length) : g.n,
      qual: g.qual,
      pool: own || terr ? 'home' : 'reserved',
      short: shared
        ? `${phrase(g.qual, g.n)} of ${r.total} seats, shared by ${real.map((p) => (p === 'PE' ? 'PEI' : p)).join(', ')}`
        : g.n >= r.total
          ? `All ${r.total} seats are for ${g.who}`
          : `${phrase(g.qual, g.n)} of ${r.total} seats for you`,
      long: `${g.n >= r.total ? `All ${r.total}` : phrase(g.qual, g.n) + ' of ' + r.total} seats are for ${g.who}.${g.note ? ' ' + g.note : ''}`,
      poolText: terr ? `Territory residents count as ${PROV_NAME[schoolProvince] ?? schoolProvince} residents here` : `Seats for ${g.who}`,
    };
  }
  const o = r.other;
  if (r.groups.length === 0) {
    return {
      total: r.total,
      n: o.n,
      rankN: o.n,
      qual: o.qual,
      pool: 'open',
      short: `${r.total} seats, open to all Canadians`,
      long: o.note,
      poolText: 'Open to all Canadians',
    };
  }
  if (o.n === 0) {
    return {
      total: r.total,
      n: 0,
      rankN: 0,
      qual: 'exact',
      pool: 'none',
      short: o.eligible === false ? 'Not open to your province' : `No seats for ${PROV_NAME[province] ?? 'your province'}`,
      long: o.note,
      poolText: o.eligible === false ? 'Not eligible (regular stream)' : 'No seats for your province',
    };
  }
  return {
    total: r.total,
    n: o.n,
    rankN: o.n,
    qual: o.qual,
    pool: 'other',
    short: `${phrase(o.qual, o.n)} of ${r.total} seats for you`,
    long: o.note,
    poolText: 'Out-of-province pool',
  };
}

export function totalSeatsNote(key: string): string | null {
  const r = SEAT_RULES[key];
  return r ? (r.totalNote ?? `${r.total} first-year seats.`) : null;
}
