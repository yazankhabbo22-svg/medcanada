// Saves "My Situation" on the device (phone storage, or the browser on web).
// No accounts or servers needed.

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Situation } from './situation';

const KEY = 'medcanada.situation.v1';

export async function loadSituation(): Promise<Situation | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Situation) : null;
  } catch {
    return null;
  }
}

export async function saveSituation(s: Situation | null): Promise<void> {
  try {
    if (s) await AsyncStorage.setItem(KEY, JSON.stringify(s));
    else await AsyncStorage.removeItem(KEY);
  } catch {
    // Storage can fail (e.g. private browsing). The app still works for this visit.
  }
}
