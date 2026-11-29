import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PROVINCES, shortGpa } from '../data';
import {
  DegreeStatus,
  poolLabel,
  Ranked,
  Situation,
  Stage,
  rankSchools,
  roadmap,
  seatsLabel,
} from '../situation';
import { Badge, Card, Picker, Segmented, fitTone } from '../components';
import { colors, radius } from '../theme';

export default function MySituationScreen({
  situation,
  onChange,
  onOpenSchool,
}: {
  situation: Situation | null;
  onChange: (s: Situation | null) => void;
  onOpenSchool: (key: string) => void;
}) {
  const [province, setProvince] = useState<string | null>(situation?.province ?? null);
  const [stage, setStage] = useState<Stage | null>(situation?.stage ?? null);
  const [degree, setDegree] = useState<DegreeStatus>(situation?.degree ?? 'no');
  const [sort, setSort] = useState<'best' | 'seats'>('best');
  const [showAll, setShowAll] = useState(false);

  const update = (p: string | null, s: Stage | null, d: DegreeStatus) => {
    setProvince(p);
    setStage(s);
    setDegree(d);
    onChange(p && s ? { province: p, stage: s, degree: s === 'grad' ? 'yes' : s === 'high_school' ? 'no' : d } : null);
  };

  const ranked = useMemo(() => (situation ? rankSchools(situation, sort) : []), [situation, sort]);
  const steps = useMemo(() => (situation ? roadmap(situation, rankSchools(situation, 'best')) : []), [situation]);
  const shown = showAll ? ranked : ranked.slice(0, 3);

  return (
    <ScrollView contentContainerStyle={st.content}>
      <Text style={st.h1}>My Situation</Text>

      <Card style={{ gap: 10 }}>
        <Text style={st.label}>I live in</Text>
        <Picker
          value={province}
          placeholder="Choose your province or territory"
          options={PROVINCES.map((p) => ({ value: p.code, label: p.name }))}
          onChange={(v) => update(v, stage, degree)}
        />
        <Text style={st.label}>I'm in</Text>
        <Segmented<Stage>
          value={stage}
          onChange={(v) => update(province, v, degree)}
          options={[
            { value: 'high_school', label: 'High school' },
            { value: 'university', label: 'University' },
            { value: 'grad', label: 'Grad school' },
          ]}
        />
        {stage === 'university' ? (
          <>
            <Text style={st.label}>I already have a degree</Text>
            <Segmented<DegreeStatus>
              value={degree}
              onChange={(v) => update(province, stage, v)}
              options={[
                { value: 'no', label: 'No' },
                { value: 'in_progress', label: 'In progress' },
                { value: 'yes', label: 'Yes' },
              ]}
            />
          </>
        ) : null}
      </Card>

      {situation ? (
        <>
          <Text style={st.h2}>Your schools</Text>
          <Segmented<'best' | 'seats'>
            value={sort}
            onChange={setSort}
            options={[
              { value: 'best', label: 'Best fit' },
              { value: 'seats', label: 'Most seats' },
            ]}
          />
          <View style={{ gap: 10, marginTop: 12 }}>
            {shown.map((r, i) => (
              <ResultCard key={r.school.key} r={r} n={i + 1} situation={situation as Situation} onPress={() => onOpenSchool(r.school.key)} />
            ))}
          </View>
          {ranked.length > 3 ? (
            <Pressable style={st.more} onPress={() => setShowAll(!showAll)}>
              <Text style={st.moreText}>{showAll ? 'Show top 3 only' : `See the other ${ranked.length - 3} schools`}</Text>
            </Pressable>
          ) : null}

          <Text style={st.h2}>Your road to medical school</Text>
          <Card style={{ gap: 14 }}>
            {steps.map((s, i) => (
              <View key={s.title} style={{ flexDirection: 'row', gap: 10 }}>
                <View style={st.stepNum}>
                  <Text style={st.stepNumText}>{i + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={st.stepTitle}>{s.title}</Text>
                  <Text style={st.stepText}>{s.text}</Text>
                </View>
              </View>
            ))}
          </Card>
        </>
      ) : (
        <Text style={st.hint}>Pick your province and where you are in school to see your best-fit schools.</Text>
      )}

      <View style={st.notice}>
        <Text style={st.noticeText}>
          ⓘ  A guide, not an official match. Seat numbers are rough. Rules change every year, so check each school's
          official sources.
        </Text>
      </View>

      {situation ? (
        <Pressable onPress={() => update(null, null, 'no')} style={{ alignSelf: 'center', padding: 8 }}>
          <Text style={{ color: colors.textWeak, fontSize: 13 }}>Clear my answers</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

function ResultCard({ r, n, situation, onPress }: { r: Ranked; n: number; situation: Situation; onPress: () => void }) {
  const pool = poolLabel(r.school, r.info, situation);
  const toneColor =
    pool.tone === 'green' ? colors.green : pool.tone === 'blue' ? colors.blue : pool.tone === 'red' ? colors.red : colors.amber;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.result, pressed && { backgroundColor: colors.surface }]}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
        <View style={st.rank}>
          <Text style={st.rankText}>{n}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={st.resultTitle}>{r.school.name}</Text>
          <Text style={st.sub}>
            {r.school.mainCity}, {r.school.province} ·{' '}
            <Text style={{ color: toneColor, fontWeight: '600' }}>{pool.text}</Text>
          </Text>
          {r.school.campuses ? <Text style={st.campus}>{r.school.campuses}</Text> : null}
        </View>
      </View>
      <View style={st.stats}>
        <Stat k="GPA" v={shortGpa(r.path?.min_gpa_for_you ?? r.school.min_gpa_in_province)} />
        <Stat k="MCAT" v={r.school.mcatRequired} />
        <Stat k="Casper" v={r.school.casperRequired} />
        <Stat k="Degree" v={r.school.needsDegree ? 'Needed' : 'No'} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={st.seats}>{seatsLabel(r.info)}</Text>
        <Badge label={r.fit} tone={fitTone(r.fit)} />
      </View>
      <Text style={st.campus}>Interview: {r.school.interviewShort}</Text>
    </Pressable>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={st.statK}>{k.toUpperCase()}</Text>
      <Text style={st.statV} numberOfLines={2}>
        {v}
      </Text>
    </View>
  );
}

const st = StyleSheet.create({
  content: { padding: 16, paddingBottom: 110, maxWidth: 720, width: '100%', alignSelf: 'center' },
  h1: { fontSize: 28, fontWeight: '700', color: colors.text, marginTop: 8, marginBottom: 12 },
  h2: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: 20, marginBottom: 10 },
  label: { fontSize: 14, color: colors.text, fontWeight: '500' },
  hint: { color: colors.textWeak, marginTop: 16, fontSize: 14 },
  result: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 14, gap: 10, backgroundColor: colors.bg },
  rank: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  rankText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  resultTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  sub: { fontSize: 13, color: colors.textWeak },
  campus: { fontSize: 12, color: colors.textWeak, marginTop: 2 },
  stats: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.sm, paddingVertical: 8 },
  statK: { fontSize: 10, color: colors.textWeak, letterSpacing: 0.5 },
  statV: { fontSize: 14, fontWeight: '600', color: colors.text, textAlign: 'center' },
  seats: { fontSize: 13, color: colors.text },
  more: { backgroundColor: colors.surface, borderRadius: radius.pill, paddingVertical: 10, alignItems: 'center', marginTop: 12 },
  moreText: { fontWeight: '600', color: colors.text },
  stepNum: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  stepNumText: { color: colors.primary, fontWeight: '700', fontSize: 12 },
  stepTitle: { fontWeight: '600', color: colors.text, fontSize: 14 },
  stepText: { color: colors.textWeak, fontSize: 13, lineHeight: 19 },
  notice: { backgroundColor: colors.surface, borderRadius: radius.md, padding: 12, marginTop: 20 },
  noticeText: { fontSize: 13, color: colors.textWeak, lineHeight: 19 },
});
