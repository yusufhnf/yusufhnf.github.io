import { CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PrayerTimes } from 'adhan';
import type { CalculationParameters } from 'adhan';
import type { Place } from './hooks';

/** Kemenag RI: Fajr 20°, Isha 18°, plus the customary 2-minute safety margin. */
const kemenag = () => {
  const params = CalculationMethod.Other();
  params.fajrAngle = 20;
  params.ishaAngle = 18;
  params.adjustments = { fajr: 2, sunrise: -2, dhuhr: 2, asr: 2, maghrib: 2, isha: 2 };
  return params;
};

const METHODS: { countries: string[]; name: string; params: () => CalculationParameters }[] = [
  { countries: ['ID'], name: 'Kemenag RI', params: kemenag },
  { countries: ['SG', 'MY', 'BN'], name: 'Singapore', params: CalculationMethod.Singapore },
  { countries: ['SA', 'YE', 'BH', 'OM'], name: 'Umm al-Qura', params: CalculationMethod.UmmAlQura },
  { countries: ['AE'], name: 'Dubai', params: CalculationMethod.Dubai },
  { countries: ['QA'], name: 'Qatar', params: CalculationMethod.Qatar },
  { countries: ['KW'], name: 'Kuwait', params: CalculationMethod.Kuwait },
  { countries: ['EG', 'SD', 'LY'], name: 'Egyptian', params: CalculationMethod.Egyptian },
  { countries: ['PK', 'IN', 'BD', 'AF'], name: 'Karachi', params: CalculationMethod.Karachi },
  { countries: ['TR'], name: 'Diyanet', params: CalculationMethod.Turkey },
  { countries: ['IR'], name: 'Tehran', params: CalculationMethod.Tehran },
  { countries: ['US', 'CA'], name: 'ISNA', params: CalculationMethod.NorthAmerica },
];

const HANAFI_ASR = ['PK', 'IN', 'BD', 'AF'];

export interface PrayerDay {
  method: string;
  times: { name: string; at: Date }[];
  sunrise: Date;
  next: { name: string; at: Date };
}

export const getPrayerDay = (place: Place, now: Date): PrayerDay => {
  const method = METHODS.find((m) => m.countries.includes(place.countryCode)) ?? {
    name: 'Muslim World League',
    params: CalculationMethod.MuslimWorldLeague,
  };
  const coords = new Coordinates(place.lat, place.lon);
  const params = method.params();
  params.madhab = HANAFI_ASR.includes(place.countryCode) ? Madhab.Hanafi : Madhab.Shafi;
  params.highLatitudeRule = HighLatitudeRule.recommended(coords);

  // adhan reads the calendar day off the Date's local fields, so build one
  // that carries today's date at the place rather than in the browser.
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', {
    timeZone: place.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(now)
    .split('-')
    .map(Number);

  const today = new PrayerTimes(coords, new Date(y, m - 1, d), params);
  const times = [
    { name: 'Fajr', at: today.fajr },
    { name: 'Dhuhr', at: today.dhuhr },
    { name: 'Asr', at: today.asr },
    { name: 'Maghrib', at: today.maghrib },
    { name: 'Isha', at: today.isha },
  ];
  const next = times.find((t) => t.at > now) ?? {
    name: 'Fajr',
    at: new PrayerTimes(coords, new Date(y, m - 1, d + 1), params).fajr,
  };
  return { method: method.name, times, sunrise: today.sunrise, next };
};

export type Phase = 'dawn' | 'day' | 'dusk' | 'night';

/** Time of day for the live wallpaper, from the real sun at the place. */
export const getPhase = (day: PrayerDay, now: Date): Phase => {
  const HOUR = 3600000;
  const at = (name: string) => day.times.find((t) => t.name === name)!.at.getTime();
  const t = now.getTime();
  const sunrise = day.sunrise.getTime();
  if (t < sunrise - HOUR || t >= at('Maghrib') + 0.75 * HOUR) return 'night';
  if (t < sunrise + HOUR) return 'dawn';
  if (t < at('Maghrib') - HOUR) return 'day';
  return 'dusk';
};

/**
 * How far the sun (or, at night, the moon) has travelled, from 0 at rising to
 * 1 at setting. Slightly outside that range while it is below the horizon.
 */
export const getOrbit = (day: PrayerDay, now: Date, phase: Phase) => {
  const DAY = 86400000;
  const t = now.getTime();
  let rise = day.sunrise.getTime();
  let set = day.times.find((p) => p.name === 'Maghrib')!.at.getTime();
  if (phase === 'night') [rise, set] = t < rise ? [set - DAY, rise] : [set, rise + DAY];
  const progress = (t - rise) / (set - rise);
  // Near the poles the sun may not rise or set at all.
  return Number.isFinite(progress) ? progress : 0.5;
};
