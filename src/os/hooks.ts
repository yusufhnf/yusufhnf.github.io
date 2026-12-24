import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

export const useNow = (intervalMs: number) => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
};

export const useMediaQuery = (query: string) =>
  useSyncExternalStore(
    useCallback(
      (notify) => {
        const mq = window.matchMedia(query);
        mq.addEventListener('change', notify);
        return () => mq.removeEventListener('change', notify);
      },
      [query],
    ),
    () => window.matchMedia(query).matches,
  );

export const useIsMobile = () => useMediaQuery('(max-width: 767px)');

export interface Place {
  lat: number;
  lon: number;
  city: string;
  countryCode: string;
  timezone: string;
  source: 'visitor' | 'default';
}

/** Yusuf's home, shown until the visitor shares a location or when they decline. */
const DEFAULT_PLACE: Place = {
  lat: -7.12,
  lon: 112.42,
  city: 'Lamongan',
  countryCode: 'ID',
  timezone: 'Asia/Jakarta',
  source: 'default',
};

// Two decimals is about 1 km: enough for weather and prayer times, and it
// avoids handing an exact position to third-party services.
const round = (n: number) => Math.round(n * 100) / 100;

const fetchJson = async (url: string) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
};

/** Triggers the browser's permission prompt when the visitor has not decided yet. */
const locateVisitor = async (): Promise<Place> => {
  const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Geolocation unsupported'));
    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000, maximumAge: 600000 });
  });
  const lat = round(pos.coords.latitude);
  const lon = round(pos.coords.longitude);
  const [named, zone] = await Promise.all([
    fetchJson(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`,
    ).catch(() => ({})),
    fetchJson(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&timezone=auto`).catch(() => ({})),
  ]);
  return {
    lat,
    lon,
    city: named.city || named.locality || named.principalSubdivision || 'Current location',
    countryCode: named.countryCode || '',
    timezone: zone.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
    source: 'visitor',
  };
};

/** Asks for the visitor's location once the desktop opens; `locate` lets them retry. */
export const usePlace = () => {
  const [place, setPlace] = useState(DEFAULT_PLACE);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    locateVisitor().then(
      (found) => live && setPlace(found),
      () => {}, // Declined or unavailable: stay on the default place.
    );
    return () => {
      live = false;
    };
  }, []);

  const locate = useCallback(async () => {
    setLocating(true);
    setError(null);
    try {
      setPlace(await locateVisitor());
    } catch {
      setError('Location unavailable. Allow it in your browser settings.');
    } finally {
      setLocating(false);
    }
  }, []);

  return { place, locating, error, locate };
};

export interface Weather {
  temp: number;
  feels: number;
  high: number;
  low: number;
  code: number;
  /** km/h */
  wind: number;
  isDay: boolean;
}

export const useWeather = ({ lat, lon }: Place) => {
  const [weather, setWeather] = useState<Weather | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    const load = async () => {
      try {
        const res = await fetchJson(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
            '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day' +
            '&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1',
        );
        if (!live) return;
        setWeather({
          temp: res.current.temperature_2m,
          feels: res.current.apparent_temperature,
          high: res.daily.temperature_2m_max[0],
          low: res.daily.temperature_2m_min[0],
          code: res.current.weather_code,
          wind: res.current.wind_speed_10m,
          isDay: res.current.is_day === 1,
        });
        setFailed(false);
      } catch {
        if (live) setFailed(true);
      }
    };
    setWeather(null);
    load();
    const timer = setInterval(load, 15 * 60 * 1000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [lat, lon]);

  return { weather, failed };
};
