import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { School, gpaLabel, parseJsonField, pathFor, provinceName } from '../data';
import { STAGE_LABEL, Situation, isHomePool, seatsFor, studentType } from '../situation';
import { totalSeatsNote } from '../seats';
import { Accordion, Card, DataView, KV } from '../components';
import { colors, radius } from '../theme';

export default function SchoolDetailScreen({
  school,
  situation,
  onBack,
  onEditSituation,
}: {
  school: School;
  situation: Situation | null;
  onBack: () => void;
  onEditSituation: () => void;
}) {
  const path = situation ? pathFor(school.key, studentType(situation), situation.province) : undefined;
  const info = seatsFor(school, situation);
  const home = info ? (info.pool === 'open' ? null : isHomePool(info)) : null;
  const streams = school.streamsParsed;
  const casper = school.casperParsed;

  return (
    <ScrollView contentContainerStyle={st.content}>
      <Pressable onPress={onBack} accessibilityRole="link" style={{ paddingVertical: 6 }}>
        <Text style={st.crumb} numberOfLines={1}>
          ‹ Schools › {school.name}
        </Text>
      </Pressable>
      <Text style={st.h1}>{school.name}</Text>
      <Text style={st.sub}>{school.mainCity}, {school.province}</Text>
      {school.campuses ? <Text style={[st.sub, { color: colors.primary }]}>{school.campuses}</Text> : null}

      {school.guidance ? (
        <View style={st.guide}>
          <Text style={st.guideTitle}>ⓘ  Plain-language guide for high school students</Text>
          <Text style={st.guideText}>{school.guidance}</Text>
          <Text style={st.guideNote}>Summary written for students, not official text.</Text>
        </View>
      ) : null}

      <View style={st.notice}>
        <Text style={st.noticeText}>
          Rules change every year. The official sources (numbered links) are the real source, so always check them
          before you apply.{' '}
          {school.sourceList.map((u, i) => (
            <Text key={u} style={st.link} onPress={() => Linking.openURL(u)}>
              {i + 1}{' '}
            </Text>
          ))}
        </Text>
      </View>

      {situation && path ? (
        <Card style={{ marginBottom: 16 }}>
          <View style={st.forYouHead}>
            <View>
              <Text style={st.cardTitle}>For you</Text>
              <Text style={st.sub}>
                {provinceName(situation.province)} · {STAGE_LABEL[situation.stage]}
              </Text>
            </View>
            <Pressable onPress={onEditSituation}>
              <Text style={st.link}>Change</Text>
            </Pressable>
          </View>
          {path.plan_for_you ? <Text style={[st.body, { marginVertical: 8 }]}>{path.plan_for_you}</Text> : null}
          <KV k="Your pool" v={info ? info.poolText : path.pool} />
          <KV k="Seats for you" v={info ? info.long : path.seats_for_you} />
          <KV k="Minimum GPA for you" v={gpaLabel(path.min_gpa_for_you)} />
          <KV k="Before you apply" v={path.university_needed} />
          <KV k="MCAT" v={path.mcat} />
          <KV k="Casper" v={path.casper} />
          <KV k="Prerequisites" v={path.prerequisites} />
        </Card>
      ) : (
        <Card style={{ marginBottom: 16 }}>
          <Text style={st.cardTitle}>See what this means for you</Text>
          <Text style={[st.body, { marginVertical: 8 }]}>
            Tell us your province and where you are in school, and this page shows only what applies to you.
          </Text>
          <Pressable style={st.button} onPress={onEditSituation}>
            <Text style={st.buttonText}>Set up My Situation</Text>
          </Pressable>
        </Card>
      )}

      <Text style={st.h2}>Full details</Text>

      {school.campusOptions ? (
        <Accordion title="Campus options" summary={school.campusOptions.split('\n')[0]} initiallyOpen>
          {school.campusOptions.split('\n\n').map((para, i) => (
            <Text key={i} style={i === 0 ? st.cardTitle : st.body}>
              {para}
            </Text>
          ))}
        </Accordion>
      ) : null}

      <Accordion title="Seats and residency" initiallyOpen>
        <ShareBox label="In-province share" text={school.in_province_share} yours={home === true} />
        <ShareBox label="Out-of-province share" text={school.out_of_province_share} yours={home === false} />
        <KV k="Location" v={school.city} />
        <KV k="Class size" v={totalSeatsNote(school.key) ?? (school.classSize ? String(school.classSize) : 'Not published')} />
        <KV k="Program length" v={school.years} />
        <KV k="Residency" v={school.residency_definition} />
        <KV k="Citizenship" v={school.citizenship} />
      </Accordion>

      <Accordion title="Eligibility" summary={school.needsDegree ? 'Degree needed' : 'No degree needed'}>
        <Text style={st.body}>{school.degree_note}</Text>
      </Accordion>

      <Accordion title="Prerequisite courses" summary={school.hasPrereqs ? 'Required courses' : 'No required courses'}>
        <DataView value={parseJsonField(school.prerequisites_detail) || (school.hasPrereqs ? 'Yes - see official sources' : 'None')} />
      </Accordion>

      <Accordion title="GPA and MCAT" initiallyOpen>
        <ShareBox label="Minimum GPA, in province" text={gpaLabel(school.min_gpa_in_province)} yours={home === true} />
        <ShareBox label="Minimum GPA, out of province" text={gpaLabel(school.min_gpa_out_of_province)} yours={home === false} />
        <KV k="GPA notes" v={school.gpa_notes} />
        <KV k="MCAT required" v={school.mcatRequired} />
        <KV k="MCAT details" v={<DataView value={school.mcatParsed} skip={['required']} />} />
      </Accordion>

      <Accordion title="Interview" summary={school.interviewShort}>
        <DataView value={school.interviewParsed} labels={INTERVIEW_LABELS} />
      </Accordion>

      <Accordion title="Casper" summary={school.casperRequired === 'Yes' ? 'Required' : school.casperRequired === 'No' ? 'Not required' : 'See page'}>
        <DataView value={casper} skip={['required']} />
      </Accordion>

      <Accordion title="Special streams" summary="Tap to see the pathways">
        <DataView value={streams} />
      </Accordion>

      <Accordion title="Deadlines" summary={school.deadline}>
        <Text style={st.body}>{school.deadline}</Text>
        {school.portal ? <KV k="Apply through" v={school.portal} /> : null}
        {school.cycle ? <KV k="Cycle" v={school.cycle} /> : null}
      </Accordion>

      <Card>
        <Text style={st.cardTitle}>Official sources</Text>
        <View style={st.sourceRow}>
          {school.sourceList.map((u, i) => (
            <Pressable key={u} style={st.sourceDot} onPress={() => Linking.openURL(u)} accessibilityRole="link" accessibilityLabel={`Official source ${i + 1}`}>
              <Text style={st.sourceNum}>{i + 1}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={st.small}>Tap a number to open that official page.</Text>
      </Card>
    </ScrollView>
  );
}

const INTERVIEW_LABELS: Record<string, string> = {
  format: 'Format',
  where: 'Where',
  when: 'When',
  how_chosen: 'Who gets invited',
  weight: 'How much it counts',
  note: 'Good to know',
};

function ShareBox({ label, text, yours }: { label: string; text: string; yours: boolean }) {
  return (
    <View style={[st.share, yours && st.shareYours]}>
      <Text style={st.shareLabel}>
        {label}
        {yours ? <Text style={{ color: colors.primary, fontWeight: '600' }}> · yours</Text> : null}
      </Text>
      <Text style={st.shareText}>{text || 'Not listed'}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  content: { padding: 16, paddingBottom: 110, maxWidth: 720, width: '100%', alignSelf: 'center' },
  crumb: { color: colors.textWeak, fontSize: 13 },
  h1: { fontSize: 26, fontWeight: '700', color: colors.text, marginTop: 4 },
  h2: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: 8, marginBottom: 10 },
  sub: { fontSize: 13, color: colors.textWeak, marginTop: 2 },
  guide: {
    backgroundColor: colors.guideBg,
    borderColor: colors.guideBorder,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 14,
    marginTop: 16,
    gap: 6,
  },
  guideTitle: { fontWeight: '700', color: colors.text, fontSize: 15 },
  guideText: { fontSize: 15, lineHeight: 22, color: colors.text },
  guideNote: { fontSize: 12, color: colors.textWeak },
  notice: { backgroundColor: colors.surface, borderRadius: radius.md, padding: 12, marginVertical: 16 },
  noticeText: { fontSize: 13, color: colors.textWeak, lineHeight: 19 },
  link: { color: colors.primary, fontWeight: '600' },
  forYouHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  body: { fontSize: 14, color: colors.text, lineHeight: 20 },
  button: { backgroundColor: colors.primary, borderRadius: radius.pill, paddingVertical: 10, paddingHorizontal: 16, alignSelf: 'flex-start' },
  buttonText: { color: '#fff', fontWeight: '600' },
  share: { backgroundColor: colors.surface, borderRadius: radius.sm, padding: 12, borderWidth: 1, borderColor: 'transparent' },
  shareYours: { backgroundColor: colors.guideBg, borderColor: colors.primary },
  shareLabel: { fontSize: 12, color: colors.textWeak, marginBottom: 4 },
  shareText: { fontSize: 15, fontWeight: '600', color: colors.text, lineHeight: 21 },
  sourceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 10 },
  sourceDot: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  sourceNum: { color: colors.primary, fontWeight: '700' },
  small: { fontSize: 12, color: colors.textWeak },
});
