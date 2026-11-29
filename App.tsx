import React, { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import SchoolsScreen from './src/screens/SchoolsScreen';
import SchoolDetailScreen from './src/screens/SchoolDetailScreen';
import MySituationScreen from './src/screens/MySituationScreen';
import { schoolByKey } from './src/data';
import { Situation } from './src/situation';
import { loadSituation, saveSituation } from './src/storage';
import { colors } from './src/theme';

type Tab = 'schools' | 'situation';

export default function App() {
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>('schools');
  const [openSchool, setOpenSchool] = useState<string | null>(null);
  const [situation, setSituation] = useState<Situation | null>(null);

  useEffect(() => {
    loadSituation().then((s) => {
      setSituation(s);
      setReady(true);
    });
  }, []);

  // Android back button closes a school page before leaving the app.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (openSchool) {
        setOpenSchool(null);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [openSchool]);

  const changeSituation = (s: Situation | null) => {
    setSituation(s);
    saveSituation(s);
  };
  const goToSituation = () => {
    setOpenSchool(null);
    setTab('situation');
  };
  const open = (key: string) => setOpenSchool(key);

  const school = openSchool ? schoolByKey(openSchool) : undefined;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={st.root} edges={['top', 'left', 'right']}>
        <StatusBar style="dark" />
        {!ready ? (
          <ActivityIndicator style={{ flex: 1 }} color={colors.primary} />
        ) : (
          <View style={{ flex: 1 }}>
            {school ? (
              <SchoolDetailScreen
                school={school}
                situation={situation}
                onBack={() => setOpenSchool(null)}
                onEditSituation={goToSituation}
              />
            ) : tab === 'schools' ? (
              <SchoolsScreen situation={situation} onOpenSchool={open} onEditSituation={goToSituation} />
            ) : (
              <MySituationScreen situation={situation} onChange={changeSituation} onOpenSchool={open} />
            )}
          </View>
        )}
        <SafeAreaView edges={['bottom']} style={st.tabWrap} pointerEvents="box-none">
          <View style={st.tabBar}>
            <TabButton
              label="Schools"
              icon="🎓"
              active={tab === 'schools'}
              onPress={() => {
                setOpenSchool(null);
                setTab('schools');
              }}
            />
            <TabButton label="My Situation" icon="🧭" active={tab === 'situation'} onPress={goToSituation} />
          </View>
        </SafeAreaView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function TabButton({ label, icon, active, onPress }: { label: string; icon: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[st.tab, active && st.tabActive]}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
    >
      <Text style={{ fontSize: 16 }}>{icon}</Text>
      <Text style={[st.tabLabel, active && { color: colors.primary, fontWeight: '600' }]}>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  tabWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  tabBar: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: colors.bg,
    borderRadius: 999,
    padding: 6,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  tab: { paddingHorizontal: 18, paddingVertical: 6, borderRadius: 999, alignItems: 'center' },
  tabActive: { backgroundColor: colors.primarySoft },
  tabLabel: { fontSize: 11, color: colors.textWeak, marginTop: 1 },
});
