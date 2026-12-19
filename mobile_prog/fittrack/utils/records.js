import { yerelTarih } from './calculations';

function enUzunAktiviteSerisi(activities) {
  const dates = [
    ...new Set(activities.map(item => item?.date)),
  ]
    .filter(date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date))
    .sort();

  if (dates.length === 0) {
    return {
      days: 0,
      startDate: null,
      endDate: null,
    };
  }

  let bestDays = 0;
  let bestStart = null;
  let bestEnd = null;

  let currentDays = 0;
  let currentStart = null;
  let previous = null;

  for (const date of dates) {
    if (previous) {
      const parts = previous.split('-').map(Number);
      const next = new Date(parts[0], parts[1] - 1, parts[2]);
      next.setDate(next.getDate() + 1);

      if (yerelTarih(next) === date) {
        currentDays += 1;
      } else {
        currentDays = 1;
        currentStart = date;
      }
    } else {
      currentDays = 1;
      currentStart = date;
    }

    if (currentDays > bestDays) {
      bestDays = currentDays;
      bestStart = currentStart;
      bestEnd = date;
    }

    previous = date;
  }

  return {
    days: bestDays,
    startDate: bestStart,
    endDate: bestEnd,
  };
}

export function kisiselRekorlariHesapla(activities = []) {
  const list = Array.isArray(activities) ? activities : [];

  let longestDuration = null;
  let longestDistance = null;
  const dailySteps = {};

  for (const item of list) {
    if (!item) continue;

    const duration = Number(item.duration) || 0;
    if (
      duration > 0 &&
      (!longestDuration || duration > longestDuration.duration)
    ) {
      longestDuration = {
        duration,
        type: item.type || 'Aktivite',
        date: item.date || '-',
      };
    }

    const distance = Number(item.distance) || 0;
    if (
      distance > 0 &&
      (!longestDistance || distance > longestDistance.distance)
    ) {
      longestDistance = {
        distance,
        type: item.type || 'Aktivite',
        date: item.date || '-',
      };
    }

    if (item.date) {
      const steps = Number(item.steps) || 0;
      dailySteps[item.date] = (dailySteps[item.date] || 0) + steps;
    }
  }

  let highestDailySteps = null;
  for (const [date, steps] of Object.entries(dailySteps)) {
    if (
      steps > 0 &&
      (!highestDailySteps || steps > highestDailySteps.steps)
    ) {
      highestDailySteps = { steps, date };
    }
  }

  return {
    longestDuration,
    longestDistance,
    highestDailySteps,
    longestStreak: enUzunAktiviteSerisi(list),
  };
}
