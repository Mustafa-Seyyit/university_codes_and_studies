import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ReportError } from '../data/repository.mjs';
import { getRepository } from '../native/reports';

export function useReportQuery(load) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ data: null, error: null, loading: true });

  useFocusEffect(useCallback(() => {
    let active = true;
    setState(previous => ({
      data: previous.load === load ? previous.data : null, error: null, loading: true, load, attempt,
    }));
    getRepository().then(load).then(data => {
      if (active) setState({ data, error: null, loading: false, load, attempt });
    }).catch(error => {
      if (active) {
        setState(previous => ({
          ...previous, loading: false,
          error: error instanceof ReportError ? error.message : 'Kayıtlar şu anda okunamıyor.',
        }));
      }
    });
    return () => { active = false; };
  }, [attempt, load]));

  return {
    data: state.load === load ? state.data : null,
    error: state.load === load ? state.error : null,
    loading: state.load !== load || state.attempt !== attempt || state.loading,
    reload: useCallback(() => setAttempt(previous => previous + 1), []),
  };
}
