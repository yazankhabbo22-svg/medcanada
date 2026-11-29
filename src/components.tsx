import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from './theme';
import { humanizeKey } from './data';

export function Badge({ label, tone = 'gray' }: { label: string; tone?: 'green' | 'amber' | 'blue' | 'gray' | 'red' }) {
  const map = {
    green: [colors.greenSoft, colors.green],
    amber: [colors.amberSoft, colors.amber],
    blue: [colors.blueSoft, colors.blue],
    gray: [colors.graySoft, colors.gray],
    red: [colors.redSoft, colors.red],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={[s.badge, { backgroundColor: bg }]}>
      <Text style={[s.badgeText, { color: fg }]}>{label}</Text>
    </View>
  );
}

export function fitTone(fit: string): 'green' | 'amber' | 'blue' | 'gray' | 'red' {
  if (fit === 'Strong fit') return 'green';
  if (fit === 'No seats for you') return 'red';
  if (fit === 'Needs a degree first') return 'amber';
  if (fit === 'Possible') return 'blue';
  return 'gray';
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={[s.chip, active && s.chipActive]}
    >
      <Text style={[s.chipText, active && s.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  return (
    <View style={s.seg}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={[s.segItem, on && s.segItemOn]}
          >
            <Text style={[s.segText, on && s.segTextOn]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: object }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Accordion({
  title,
  summary,
  children,
  initiallyOpen = false,
}: {
  title: string;
  summary?: string;
  children: React.ReactNode;
  initiallyOpen?: boolean;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <View style={s.acc}>
      <Pressable onPress={() => setOpen(!open)} style={s.accHead} accessibilityRole="button">
        <View style={{ flex: 1 }}>
          <Text style={s.accTitle}>{title}</Text>
          {!open && summary ? (
            <Text style={s.accSummary} numberOfLines={1}>
              {summary}
            </Text>
          ) : null}
        </View>
        <Text style={[s.chev, { transform: [{ rotate: open ? '-90deg' : '90deg' }] }]}>›</Text>
      </Pressable>
      {open ? <View style={s.accBody}>{children}</View> : null}
    </View>
  );
}

export function KV({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <View style={s.kv}>
      <Text style={s.kvK}>{k}</Text>
      <View style={{ flex: 1.4 }}>{typeof v === 'string' ? <Text style={s.kvV}>{v}</Text> : v}</View>
    </View>
  );
}

// Shows JSON-ish data as readable text. Never prints raw true/false.
export function DataView({
  value,
  skip = [],
  labels = {},
}: {
  value: unknown;
  skip?: string[];
  labels?: Record<string, string>;
}) {
  if (value === null || value === undefined || value === '') return <Text style={s.kvV}>Not listed</Text>;
  if (typeof value === 'boolean') return <Text style={s.kvV}>{value ? 'Yes' : 'No'}</Text>;
  if (typeof value === 'string' || typeof value === 'number') return <Text style={s.kvV}>{String(value)}</Text>;
  if (Array.isArray(value)) {
    return (
      <View>
        {value.map((item, i) => (
          <View key={i} style={s.bulletRow}>
            <Text style={s.kvV}>•  </Text>
            <View style={{ flex: 1 }}>
              <DataView value={item} />
            </View>
          </View>
        ))}
      </View>
    );
  }
  const entries = Object.entries(value as Record<string, unknown>).filter(([k]) => !skip.includes(k));
  if (entries.length === 0) return <Text style={s.kvV}>Not listed</Text>;
  return (
    <View style={{ gap: 8 }}>
      {entries.map(([k, v]) => (
        <View key={k}>
          <Text style={s.dvKey}>{labels[k] ?? humanizeKey(k)}</Text>
          <DataView value={v} />
        </View>
      ))}
    </View>
  );
}

export function Picker({
  value,
  options,
  onChange,
  placeholder = 'Choose…',
}: {
  value: string | null;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <>
      <Pressable style={s.picker} onPress={() => setOpen(true)} accessibilityRole="button">
        <Text style={[s.pickerText, !current && { color: colors.textWeak }]}>{current?.label ?? placeholder}</Text>
        <Text style={[s.chev, { transform: [{ rotate: '90deg' }] }]}>›</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={s.backdrop} onPress={() => setOpen(false)}>
          <View style={s.sheet}>
            <ScrollView>
              {options.map((o) => (
                <Pressable
                  key={o.value}
                  style={s.option}
                  onPress={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                >
                  <Text style={[s.optionText, o.value === value && { color: colors.primary, fontWeight: '600' }]}>
                    {o.value === value ? '✓  ' : ''}
                    {o.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

export const s = StyleSheet.create({
  badge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  badgeText: { fontSize: 12, fontWeight: '600' },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    marginRight: 8,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 14, color: colors.text },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  seg: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.md, padding: 4 },
  segItem: { flex: 1, paddingVertical: 9, alignItems: 'center', borderRadius: radius.sm },
  segItemOn: { backgroundColor: colors.bg, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, elevation: 1 },
  segText: { fontSize: 14, color: colors.textWeak, textAlign: 'center' },
  segTextOn: { color: colors.primary, fontWeight: '600' },
  card: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 14, backgroundColor: colors.bg },
  acc: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, marginBottom: 10, backgroundColor: colors.bg },
  accHead: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  accTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  accSummary: { fontSize: 13, color: colors.textWeak, marginTop: 2 },
  accBody: { paddingHorizontal: 14, paddingBottom: 14, gap: 10 },
  chev: { fontSize: 22, color: colors.textWeak, marginLeft: 8, lineHeight: 24 },
  kv: { flexDirection: 'row', gap: 12, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border },
  kvK: { flex: 1, fontSize: 13, color: colors.textWeak },
  kvV: { fontSize: 14, color: colors.text, lineHeight: 20 },
  dvKey: { fontSize: 12, color: colors.textWeak, marginBottom: 2 },
  bulletRow: { flexDirection: 'row' },
  picker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  pickerText: { fontSize: 15, color: colors.text },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    maxHeight: '70%',
    paddingVertical: 8,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  option: { paddingHorizontal: 20, paddingVertical: 14 },
  optionText: { fontSize: 16, color: colors.text },
});
