// dayNightWeather.js — Alpine 24-hour day-night cycle, temperature & wind chill model,
// 24h weather forecast strip, blizzard squalls, aurora borealis ribbons, and visibility radius.

export const DAY_DURATION_SEC = 180; // 3 real minutes per full 24h alpine day

export const WEATHER_STATES = {
  CLEAR: {
    id: 'CLEAR',
    label: 'CLEAR ALPINE',
    tempMod: 0,
    windSpeed: 18,
    snowRate: 0.2,
    chillMult: 0.85,
    resolveDrain: 0.0,
  },
  CRISP_WIND: {
    id: 'CRISP_WIND',
    label: 'RIDGE GALE',
    tempMod: -5,
    windSpeed: 48,
    snowRate: 0.55,
    chillMult: 1.15,
    resolveDrain: 0.12,
  },
  SNOWFALL: {
    id: 'SNOWFALL',
    label: 'HEAVY SNOW',
    tempMod: -9,
    windSpeed: 68,
    snowRate: 0.9,
    chillMult: 1.35,
    resolveDrain: 0.28,
  },
  WHITEOUT_SQUALL: {
    id: 'WHITEOUT_SQUALL',
    label: 'BLIZZARD SQUALL',
    tempMod: -16,
    windSpeed: 112,
    snowRate: 1.5,
    chillMult: 1.75,
    resolveDrain: 0.68,
  },
};

export function createDayNightState(day = 1, hour = 8.5, weatherId = 'CLEAR') {
  return {
    day,
    hour, // 0..24
    totalHoursElapsed: (day - 1) * 24 + hour,
    weather: WEATHER_STATES[weatherId] || WEATHER_STATES.CLEAR,
    nextWeather: WEATHER_STATES.CRISP_WIND,
    weatherTimer: 38,
    windAngle: 0.42, // blowing down-right
    squallIntensity: weatherId === 'WHITEOUT_SQUALL' ? 1 : weatherId === 'SNOWFALL' ? 0.5 : 0.12,
    auroraPhase: 0,
    nightSurvivedPending: false,
    lastSampleHour: Math.floor(hour),
    dawnForecast: 'NIGHT 4 FORECAST · BLIZZARD -28°C',
  };
}

export function getDayPhase(hour) {
  if (hour >= 5.5 && hour < 8.0) return { id: 'DAWN', label: 'DAWN', isNight: false, dangerMult: 0.8 };
  if (hour >= 8.0 && hour < 13.0) return { id: 'MORNING', label: 'MORNING', isNight: false, dangerMult: 0.6 };
  if (hour >= 13.0 && hour < 17.8) return { id: 'AFTERNOON', label: 'AFTERNOON', isNight: false, dangerMult: 0.85 };
  if (hour >= 17.8 && hour < 20.5) return { id: 'DUSK', label: 'DUSK', isNight: false, dangerMult: 1.35 };
  return { id: 'LONG_NIGHT', label: 'LONG NIGHT', isNight: true, dangerMult: 1.95 };
}

export function getSunLightLevel(hour) {
  // Returns 0.0 (midnight) to 1.0 (noon)
  if (hour >= 9 && hour <= 16.5) return 1.0;
  if (hour >= 5 && hour < 9) return (hour - 5) / 4;
  if (hour > 16.5 && hour <= 21) return 1 - (hour - 16.5) / 4.5;
  return 0.04;
}

export function getDuskFactor(hour) {
  // 0..1 warm-violet twilight factor peaking around 19:20 and 06:15
  const evening = Math.exp(-Math.pow((hour - 19.3) / 1.45, 2));
  const morning = Math.exp(-Math.pow((hour - 6.2) / 1.1, 2));
  return Math.min(1, Math.max(evening, morning));
}

export function getAuroraIntensity(clock) {
  const light = getSunLightLevel(clock.hour);
  if (light > 0.42) return 0;
  const nightDepth = 1 - light / 0.42;
  return Math.min(1, nightDepth * (0.68 + 0.32 * Math.sin(clock.auroraPhase * 0.7)));
}

export function getAmbientTemperature(clock, biome) {
  const light = getSunLightLevel(clock.hour);
  const baseTemp = -18 + light * 15; // -18°C night base, -3°C noon base
  const dayEscalation = -(clock.day - 1) * 1.15;
  const biomeMod = biome ? biome.tempOffset : 0;
  const weatherMod = clock.weather.tempMod;
  return Math.round(baseTemp + dayEscalation + biomeMod + weatherMod);
}

export function get24hWeatherForecast(clock, liveTemp = null) {
  // Crisp 4-window alpine forecast strip for top HUD: DUSK -> SQUALL -> AURORA -> DAWN
  const esc = Math.max(0, clock.day - 3);
  const h = clock.hour;
  const activeIdx = (h >= 17.5 && h < 21.5)
    ? 0
    : (h >= 21.5 || h < 2.2)
      ? 1
      : (h >= 2.2 && h < 5.5)
        ? 2
        : 3;

  const temps = [-(18 + esc), -(34 + esc), -(29 + esc), -(8 + esc)];
  if (typeof liveTemp === 'number') temps[activeIdx] = liveTemp;

  return [
    { id: 'dusk', label: `DUSK ${temps[0]}°C`, tone: '#ffaa4a', active: activeIdx === 0 },
    { id: 'squall', label: `SQUALL ${temps[1]}°C`, tone: '#6ce2ff', active: activeIdx === 1 },
    { id: 'aurora', label: `AURORA ${temps[2]}°C`, tone: '#58f0c8', active: activeIdx === 2 },
    { id: 'dawn', label: `DAWN ${temps[3]}°C`, tone: '#ffd87a', active: activeIdx === 3 },
  ];
}

export function getClockLabel(hour) {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getNextDayForecast(day) {
  const forecasts = [
    'CLEAR SKIES · -6°C',
    'RIDGE GALE · -14°C',
    'HIGH WINDS · -19°C',
    'BLIZZARD FRONT · -28°C',
    'AURORA FREEZE · -32°C',
  ];
  return forecasts[day % forecasts.length];
}

export function getVisibilityRadius(clock, hasTorch, campLightBonus = 0) {
  const light = getSunLightLevel(clock.hour);
  const base = 240 + light * 520;
  const torchBoost = hasTorch ? 170 : 0;
  const stormPenalty = clock.squallIntensity * 75;
  return Math.max(165, base + torchBoost + campLightBonus - stormPenalty);
}

export function updateDayNightWeather(clock, dt, rng) {
  const hoursDelta = (dt / DAY_DURATION_SEC) * 24;
  const prevHour = clock.hour;
  clock.hour += hoursDelta;
  clock.totalHoursElapsed += hoursDelta;
  clock.auroraPhase += dt * 0.9;

  if (clock.hour >= 24) {
    clock.hour -= 24;
  }

  // Trigger dawn debrief when crossing 06:00 after surviving a night
  if (prevHour < 6.0 && clock.hour >= 6.0 && clock.totalHoursElapsed > 10) {
    clock.day += 1;
    clock.nightSurvivedPending = true;
    clock.dawnForecast = getNextDayForecast(clock.day);
  }

  // Dynamic alpine weather transitions — blizzards favor Dusk & Long Night
  clock.weatherTimer -= dt;
  if (clock.weatherTimer <= 0) {
    const phase = getDayPhase(clock.hour);
    const roll = rng();
    if (phase.isNight) {
      if (roll < 0.45) clock.weather = WEATHER_STATES.WHITEOUT_SQUALL;
      else if (roll < 0.8) clock.weather = WEATHER_STATES.SNOWFALL;
      else clock.weather = WEATHER_STATES.CRISP_WIND;
    } else if (phase.id === 'DUSK') {
      clock.weather = roll < 0.55 ? WEATHER_STATES.SNOWFALL : WEATHER_STATES.CRISP_WIND;
    } else {
      if (roll < 0.52) clock.weather = WEATHER_STATES.CLEAR;
      else if (roll < 0.84) clock.weather = WEATHER_STATES.CRISP_WIND;
      else clock.weather = WEATHER_STATES.SNOWFALL;
    }
    clock.weatherTimer = 32 + rng() * 28;
  }

  const targetSquall = clock.weather.id === 'WHITEOUT_SQUALL'
    ? 1.0
    : clock.weather.id === 'SNOWFALL'
      ? 0.58
      : clock.weather.id === 'CRISP_WIND'
        ? 0.28
        : 0.08;
  clock.squallIntensity += (targetSquall - clock.squallIntensity) * Math.min(1, dt * 1.4);
}
