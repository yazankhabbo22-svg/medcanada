import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { PROVINCES, SCHOOLS, School, shortGpa, pathFor, provinceName } from '../data';
import { STAGE_LABEL, Situation, hasDegree, isHomePool, seatsFor, studentType } from '../situation';
import { Badge, Chip, Picker } from '../components';
import { colors, radius } from '../theme';

type Filter = 'degree' | 'mcat' | 'casper' | 'prereqs';

const FILTERS: { key: Filter; label: string; test: (s: School) => boolean }[] = [
  { key: 'degree', label: 'Needs a full degree', test: (s) => s.needsDegree },
  { key: 'mcat', label: 'MCAT required', test: (s) => s.mcatRequired === 'Yes' },
  { key: 'casper', label: 'Casper required', test: (s) => s.casperRequired === 'Yes' },
  { key: 'prereqs', label: 'Has prerequisites', test: (s) => s.hasPrereqs },
];

export default function SchoolsScreen({
  situation,
  onOpenSchool,
  onEditSituation,
}: {
  situation: Situation | null;
  onOpenSchool: (key: string) => void;
  onEditSituation: () => void;
}) {
  const [query, setQuery] = useState('');
  const [province, setProvince] = useState<string>('all');
  const [filters, setFilters] = useState<Filter[]>([]);

  const toggle = (f: Filter) => setFilters((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]));
  const reset = () => {
    setQuery('');
    setProvince('all');
    setFilters([]);
  };
  const filtered = query.trim() !== '' || province !== 'all' || filters.length > 0;

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SCHOOLS.filter((s) => {
      if (province !== 'all' && s.province !== province) return false;
      if (q) {
        const hay = `${s.name} ${s.city} ${s.province} ${provinceName(s.province)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return filters.every((f) => FILTERS.find((x) => x.key === f)!.test(s));
    });
  }, [query, province, filters]);

  const header = (
    <View style={{ gap: 12, paddingBottom: 8 }}>
      <View style={st.brand}>
        <View style={st.logo}>
          <Text style={st.logoText}>+</Text>
        </View>
        <Text style={st.h1}>MedCanada</Text>
      </View>
      <Pressable style={st.banner} onPress={onEditSituation} accessibilityRole="button">
        <Text style={st.bannerText}>
          {situation ? (
            <>
              Showing what matters for{' '}
              <Text style={{ fontWeight: '700' }}>
                {provinceName(situation.province)} · {STAGE_LABEL[situation.stage]}
              </Text>
            </>
          ) : (
            'Tell us about you to see only what applies to you'
          )}
        </Text>
        <Text style={st.bannerAction}>{situation ? 'Change' : 'Start'}</Text>
      </Pressable>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search by school, city or province"
        placeholderTextColor={colors.textWeak}
        style={st.search}
        clearButtonMode="while-editing"
        accessibilityLabel="Search schools"
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center' }}>
        <View style={{ width: 170, marginRight: 8 }}>
          <Picker
            value={province}
            onChange={setProvince}
            options={[{ value: 'all', label: 'All provinces' }, ...PROVINCES.filter((p) => p.code !== 'Territories').map((p) => ({ value: p.code, label: p.name }))]}
          />
        </View>
        {FILTERS.map((f) => (
          <Chip key={f.key} label={f.label} active={filters.includes(f.key)} onPress={() => toggle(f.key)} />
        ))}
      </ScrollView>
      <View style={st.countRow}>
        <Text style={st.count}>
          {list.length} of {SCHOOLS.length} schools
        </Text>
        {filtered ? (
          <Pressable onPress={reset}>
            <Text style={st.reset}>Reset filters</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  return (
    <FlatList
      data={list}
      keyExtractor={(s) => s.key}
      ListHeaderComponent={header}
      contentContainerStyle={st.content}
      ListEmptyComponent={<Text style={st.empty}>No schools match. Try a different search or reset the filters.</Text>}
      renderItem={({ item }) => <SchoolRow school={item} situation={situation} onPress={() => onOpenSchool(item.key)} />}
    />
  );
}

function SchoolRow({ school, situation, onPress }: { school: School; situation: Situation | null; onPress: () => void }) {
  const path = situation ? pathFor(school.key, studentType(situation), situation.province) : undefined;
  const gpa = shortGpa(path?.min_gpa_for_you ?? school.min_gpa_in_province);
  const seats = school.classSize ? `${school.classSize} seats` : 'Seats not published';
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.row, pressed && { backgroundColor: colors.surface }]} accessibilityRole="button">
      <Text style={st.rowTitle}>{school.name}</Text>
      <Text style={st.rowMeta}>
        {school.mainCity}, {school.province} · {school.years} · {seats}
      </Text>
      {school.campuses ? <Text style={st.rowMeta}>{school.campuses}</Text> : null}
      <Text style={st.rowMeta}>
        GPA {gpa} · MCAT {school.mcatRequired} · Casper {school.casperRequired}
      </Text>
      {situation ? (
        <View style={st.badges}>
          {isHomePool(seatsFor(school, situation)) ? <Badge label="Seats for you" tone="green" /> : null}
          {seatsFor(school, situation)?.pool === 'none' ? <Badge label="No seats for you" tone="red" /> : null}
          {school.needsDegree && !hasDegree(situation) ? <Badge label="Needs degree" tone="amber" /> : null}
        </View>
      ) : null}
    </Pressable>
  );
}

const st = StyleSheet.create({
  content: { padding: 16, paddingBottom: 110, maxWidth: 720, width: '100%', alignSelf: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  logo: { width: 34, height: 34, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  logoText: { color: '#fff', fontSize: 26, fontWeight: '800', lineHeight: 28 },
  h1: { fontSize: 28, fontWeight: '700', color: colors.text },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: 14,
    gap: 12,
  },
  bannerText: { flex: 1, fontSize: 14, color: colors.text },
  bannerAction: { color: colors.primary, fontWeight: '600', fontSize: 14 },
  search: {
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
  },
  countRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  count: { color: colors.textWeak, fontSize: 13 },
  reset: { color: colors.primary, fontWeight: '600', fontSize: 13 },
  row: { paddingVertical: 14, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 3 },
  rowTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  rowMeta: { fontSize: 13, color: colors.textWeak },
  badges: { flexDirection: 'row', gap: 6, marginTop: 4 },
  empty: { textAlign: 'center', color: colors.textWeak, marginTop: 32 },
});
