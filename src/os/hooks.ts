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
  source: 'precise' | 'approximate' | 'default';
}

const browserTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Used only when the visitor cannot be located at all. */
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

const locateByIp = async (): Promise<Place> => {
  const geo = await fetchJson('https://get.geojs.io/v1/ip/geo.json');
  const lat = parseFloat(geo.latitude);
  const lon = parseFloat(geo.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error('No coordinates');
  return {
    lat: round(lat),
    lon: round(lon),
    city: geo.city || geo.region || geo.country || 'Your area',
    countryCode: geo.country_code || '',
    timezone: geo.timezone || browserTimezone(),
    source: 'approximate',
  };
};

const locateByBrowser = async (): Promise<Place> => {
  const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Geolocation unsupported'));
    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000, maximumAge: 600000 });
  });
  const lat = round(pos.coords.latitude);
  const lon = round(pos.coords.longitude);
  const named = await fetchJson(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`,
  ).catch(() => ({}));
  return {
    lat,
    lon,
    city: named.city || named.locality || named.principalSubdivision || 'Current location',
    countryCode: named.countryCode || '',
    timezone: browserTimezone(),
    source: 'precise',
  };
};

/**
 * Starts from an approximate IP location so widgets fill in without a
 * permission prompt; the visitor can then opt in to their exact location.
 */
export const usePlace = () => {
  const [place, setPlace] = useState<Place | null>(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const permission = await navigator.permissions
        ?.query({ name: 'geolocation' })
        .then((p) => p.state)
        .catch(() => 'prompt');
      const found = await (permission === 'granted' ? locateByBrowser().catch(locateByIp) : locateByIp()).catch(
        () => DEFAULT_PLACE,
      );
      // A precise fix the visitor asked for meanwhile wins over this one.
      if (live) setPlace((current) => current ?? found);
    })();
    return () => {
      live = false;
    };
  }, []);

  const locate = useCallback(async () => {
    setLocating(true);
    setError(null);
    try {
      setPlace(await locateByBrowser());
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
  isDay: boolean;
}

export const useWeather = (place: Place | null) => {
  const [weather, setWeather] = useState<Weather | null>(null);
  const [failed, setFailed] = useState(false);
  const lat = place?.lat;
  const lon = place?.lon;

  useEffect(() => {
    if (lat === undefined || lon === undefined) return;
    let live = true;
    const load = async () => {
      try {
        const res = await fetchJson(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
            '&current=temperature_2m,apparent_temperature,weather_code,is_day' +
            '&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1',
        );
        if (!live) return;
        setWeather({
          temp: res.current.temperature_2m,
          feels: res.current.apparent_temperature,
          high: res.daily.temperature_2m_max[0],
          low: res.daily.temperature_2m_min[0],
          code: res.current.weather_code,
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
