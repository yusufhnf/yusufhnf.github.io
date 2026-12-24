import {
  Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, LocateFixed, Moon, Sun,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useNow } from './hooks';
import type { Place, Weather } from './hooks';
import type { PrayerDay } from './prayer';

const ClockWidget = ({ place }: { place: Place }) => {
  const now = useNow(1000);
  const timeZone = place.timezone;
  const [hours, minutes, s] = now.toLocaleTimeString('en-GB', { timeZone }).split(':').map(Number);
  const m = minutes + s / 60;
  const h = (hours % 12) + m / 60;
  return (
    <div className="os-widget os-clock">
      <svg viewBox="0 0 100 100" role="img" aria-label={now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone })}>
        <circle cx="50" cy="50" r="49" className="clock-face" />
        {Array.from({ length: 60 }, (_, i) => (
          <line
            key={i}
            x1="50" x2="50" y1="4" y2={i % 5 ? 6 : 8}
            className={i % 5 ? 'clock-tick' : 'clock-tick clock-hour-tick'}
            transform={`rotate(${i * 6} 50 50)`}
          />
        ))}
        {Array.from({ length: 12 }, (_, i) => {
          const a = ((i + 1) * Math.PI) / 6;
          return (
            <text key={i} x={50 + 34.5 * Math.sin(a)} y={50 - 34.5 * Math.cos(a)} className="clock-num">
              {i + 1}
            </text>
          );
        })}
        <line x1="50" y1="50" x2="50" y2="27" className="clock-hand" strokeWidth="4" transform={`rotate(${h * 30} 50 50)`} />
        <line x1="50" y1="50" x2="50" y2="13" className="clock-hand" strokeWidth="2.8" transform={`rotate(${m * 6} 50 50)`} />
        <line x1="50" y1="59" x2="50" y2="10" className="clock-second" transform={`rotate(${s * 6} 50 50)`} />
        <circle cx="50" cy="50" r="2" className="clock-pin" />
      </svg>
      <p>
        <b>{now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone })}</b>
        <span>{place.city}</span>
      </p>
    </div>
  );
};

const describe = (code: number, isDay: boolean): [string, LucideIcon] => {
  if (code === 0) return ['Clear', isDay ? Sun : Moon];
  if (code <= 2) return ['Partly cloudy', isDay ? CloudSun : CloudMoon];
  if (code === 3) return ['Overcast', Cloud];
  if (code <= 48) return ['Fog', CloudFog];
  if (code <= 57) return ['Drizzle', CloudDrizzle];
  if (code <= 67) return ['Rain', CloudRain];
  if (code <= 77) return ['Snow', CloudSnow];
  if (code <= 82) return ['Showers', CloudRain];
  if (code <= 86) return ['Snow showers', CloudSnow];
  return ['Thunderstorm', CloudLightning];
};

interface PlaceProps {
  place: Place;
  locating: boolean;
  onLocate: () => void;
}

const WeatherWidget = ({ place, locating, onLocate, weather, failed }: PlaceProps & { weather: Weather | null; failed: boolean }) => {
  const [label, Icon] = weather ? describe(weather.code, weather.isDay) : ['', Cloud];
  const deg = (n: number) => `${Math.round(n)}°`;
  return (
    <div className="os-widget os-weather">
      <div className="os-widget-head">
        <strong>{place.city}</strong>
        {place.source === 'default' && (
          <button
            type="button"
            onClick={onLocate}
            disabled={locating}
            aria-label="Use my location"
            title="Use my location"
          >
            <LocateFixed size={15} />
          </button>
        )}
      </div>
      {weather ? (
        <>
          <span className="os-temp">{deg(weather.temp)}</span>
          <div className="os-weather-foot">
            <Icon size={20} />
            <span>{label}</span>
            <small>
              H:{deg(weather.high)} L:{deg(weather.low)}
            </small>
          </div>
        </>
      ) : (
        <p className="os-widget-note">{failed ? 'Weather is unavailable right now.' : 'Loading weather…'}</p>
      )}
    </div>
  );
};

const countdown = (ms: number) => {
  const mins = Math.max(0, Math.ceil(ms / 60000));
  const h = Math.floor(mins / 60);
  return h ? `${h}h ${mins % 60}m` : `${mins}m`;
};

const PrayerWidget = ({ place, day, now }: { place: Place; day: PrayerDay; now: Date }) => {
  const time = (d: Date) =>
    d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: place.timezone });
  return (
    <div className="os-widget os-prayer">
      <div className="os-prayer-next">
        <div>
          <span>Next shalat</span>
          <strong>{day.next.name}</strong>
        </div>
        <div>
          <span>in {countdown(day.next.at.getTime() - now.getTime())}</span>
          <strong>{time(day.next.at)}</strong>
        </div>
      </div>
      <ol>
        {day.times.map((t) => (
          <li key={t.name} data-next={t.name === day.next.name} data-past={t.at <= now && t.name !== day.next.name}>
            <span>{t.name}</span>
            <b>{time(t.at)}</b>
          </li>
        ))}
      </ol>
      <small>
        {place.city} · {day.method}
      </small>
    </div>
  );
};

interface Props extends PlaceProps {
  weather: Weather | null;
  weatherFailed: boolean;
  locateError: string | null;
  prayer: PrayerDay;
  now: Date;
}

const Widgets = ({ place, locating, onLocate, weather, weatherFailed, locateError, prayer, now }: Props) => (
  <aside className="os-widgets" aria-label="Widgets">
    <ClockWidget place={place} />
    <WeatherWidget place={place} locating={locating} onLocate={onLocate} weather={weather} failed={weatherFailed} />
    <PrayerWidget place={place} day={prayer} now={now} />
    {locateError && <p className="os-locate-error" role="status">{locateError}</p>}
  </aside>
);

export default Widgets;
