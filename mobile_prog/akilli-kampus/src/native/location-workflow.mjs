import { MAX_ADDRESS } from '../domain/reports.mjs';

export function firstObservation(subscribe, { timeoutMs, timeoutError }) {
  return new Promise((resolve, reject) => {
    let subscription;
    let completed = false;
    const timer = setTimeout(() => finish(null, timeoutError), timeoutMs);

    function finish(value, error) {
      if (completed) return;
      completed = true;
      clearTimeout(timer);
      try {
        subscription?.remove();
      } catch {
        // A failed listener cleanup must not leave the caller waiting.
      }
      if (error) reject(error);
      else resolve(value);
    }

    Promise.resolve().then(() => subscribe(
      value => finish(value),
      error => finish(null, error),
    )).then(result => {
      subscription = result;
      if (completed) subscription.remove();
    }).catch(error => finish(null, error));
  });
}

export function addressLabel(result) {
  if (!result) return '';
  const parts = [result.street, result.district, result.city || result.subregion, result.region, result.country];
  return [...new Set(parts.filter(Boolean))].join(', ').slice(0, MAX_ADDRESS);
}
