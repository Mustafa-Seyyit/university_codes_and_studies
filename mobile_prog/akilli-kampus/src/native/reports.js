import AsyncStorage from '@react-native-async-storage/async-storage';
import { CryptoDigestAlgorithm, digestStringAsync, randomUUID } from 'expo-crypto';
import { openDatabaseAsync } from 'expo-sqlite';
import { createRepository } from '../data/repository.mjs';
import { LEGACY_KEY } from '../data/legacy.mjs';
import { media } from './device';

let store;

export function getRepository() {
  if (!store) {
    store = openDatabaseAsync('akilli-kampus.db')
      .then(db => createRepository(db, {
        legacyStorage: {
          read: () => AsyncStorage.getItem(LEGACY_KEY),
          digest: value => digestStringAsync(CryptoDigestAlgorithm.SHA256, value),
          remove: () => AsyncStorage.removeItem(LEGACY_KEY),
        },
        media,
        makeId: randomUUID,
      }))
      .catch(error => {
        store = undefined;
        throw error;
      });
  }
  return store;
}
