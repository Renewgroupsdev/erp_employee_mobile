import AsyncStorage from '@react-native-async-storage/async-storage';

import { FOLDERS, GmailMessage } from '../model/gmail.types';

/** First page of each folder, per account: shown instantly while fresh data loads. */
const key = (email: string, tab: string) => `gmail.cache.${email}.${tab}`;

export const GmailCache = {
  async read(email: string, tab: string): Promise<GmailMessage[]> {
    try {
      const raw = await AsyncStorage.getItem(key(email, tab));
      return raw ? (JSON.parse(raw) as GmailMessage[]) : [];
    } catch {
      return [];
    }
  },
  write(email: string, tab: string, messages: GmailMessage[]) {
    AsyncStorage.setItem(key(email, tab), JSON.stringify(messages)).catch(() => undefined);
  },
  async clear(email: string) {
    await Promise.all(
      // social, promotions: folders of older app versions
      [...FOLDERS, 'social', 'promotions'].map(t => AsyncStorage.removeItem(key(email, t))),
    ).catch(() => undefined);
  },
};
