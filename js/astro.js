// Pure client-side astronomy utilities (no network calls required).

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;

export function mod(n, m) {
  return ((n % m) + m) % m;
}

export function julianDate(date) {
  return date.getTime() / 86400000 + 2440587.5;
}

// Greenwich Mean Sidereal Time in degrees (0–360)
export function gmstDegrees(date) {
  const jd = julianDate(date);
  const d = jd - 2451545.0;
  const gmst = 280.46061837 + 360.98564736629 * d;
  return mod(gmst, 360);
}

// Local Sidereal Time in degrees (0–360)
export function lstDegrees(date, lonDeg) {
  return mod(gmstDegrees(date) + lonDeg, 360);
}

// Convert equatorial coordinates (RA in hours, Dec in degrees)
// to horizontal coordinates (alt in degrees, az in degrees clockwise from North).
export function equatorialToHorizontal(raHours, decDeg, latDeg, lstDeg) {
  const raDeg = raHours * 15;
  const ha = mod(lstDeg - raDeg, 360) * DEG;
  const dec = decDeg * DEG;
  const lat = latDeg * DEG;

  const sinAlt = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(ha);
  const clampedSinAlt = Math.max(-1, Math.min(1, sinAlt));
  const alt = Math.asin(clampedSinAlt);

  const y = -Math.sin(ha) * Math.cos(dec);
  const x = Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.sin(lat) * Math.cos(ha);
  const az = mod(Math.atan2(y, x) * RAD, 360);

  return { alt: alt * RAD, az };
}

export function compassDirection(azDeg) {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round(mod(azDeg, 360) / 22.5) % 16;
  return dirs[idx];
}

// Approximate Sun position (low-precision solar ephemeris, ~0.01° accuracy)
export function sunAltitude(date, latDeg, lonDeg) {
  const d = julianDate(date) - 2451545.0;
  const g = mod(357.529 + 0.98560028 * d, 360) * DEG;
  const q = mod(280.459 + 0.98564736 * d, 360);
  const l = mod(q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g), 360) * DEG;
  const e = (23.439 - 0.00000036 * d) * DEG;

  const ra = mod(Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) * RAD, 360) / 15;
  const dec = Math.asin(Math.sin(e) * Math.sin(l)) * RAD;
  const lst = lstDegrees(date, lonDeg);
  return equatorialToHorizontal(ra, dec, latDeg, lst).alt;
}

export function skyConditionLabel(sunAltDeg) {
  if (sunAltDeg <= -18) return { label: 'Dark Night', tone: 'good' };
  if (sunAltDeg <= -12) return { label: 'Astro Twilight', tone: 'good' };
  if (sunAltDeg <= -6) return { label: 'Nautical Twilight', tone: 'warn' };
  if (sunAltDeg <= 0) return { label: 'Civil Twilight', tone: 'warn' };
  return { label: 'Daylight (preview)', tone: 'day' };
}

// Approximate Moon phase & illumination %
export function moonPhase(date) {
  const synodic = 29.53058867;
  // Known New Moon epoch: 2000-01-06 18:14 UTC
  const knownNewMoon = Date.UTC(2000, 0, 6, 18, 14, 0);
  const days = (date.getTime() - knownNewMoon) / 86400000;
  const age = mod(days, synodic);
  const phase = age / synodic;
  const illumination = Math.round(((1 - Math.cos(2 * Math.PI * phase)) / 2) * 100);

  let name = 'New Moon';
  let emoji = '🌑';
  if (phase < 0.0625 || phase >= 0.9375) { name = 'New Moon'; emoji = '🌑'; }
  else if (phase < 0.1875) { name = 'Waxing Crescent'; emoji = '🌒'; }
  else if (phase < 0.3125) { name = 'First Quarter'; emoji = '🌓'; }
  else if (phase < 0.4375) { name = 'Waxing Gibbous'; emoji = '🌔'; }
  else if (phase < 0.5625) { name = 'Full Moon'; emoji = '🌕'; }
  else if (phase < 0.6875) { name = 'Waning Gibbous'; emoji = '🌖'; }
  else if (phase < 0.8125) { name = 'Last Quarter'; emoji = '🌗'; }
  else { name = 'Waning Crescent'; emoji = '🌘'; }

  return { age, phase, illumination, name, emoji };
}

// Stereographic / equidistant zenith-centered projection for holding the phone overhead.
// Facing `headingDeg`: that direction sits at top of the dome; East is left, West is right.
export function projectAltAz(altDeg, azDeg, headingDeg, cx, cy, radius, panX = 0, panY = 0) {
  // Clamp slightly below horizon so stars fading out can still draw smoothly
  const zenithDist = (90 - altDeg) / 90; // 0 at zenith, 1 at horizon
  const r = zenithDist * radius;
  const relAz = (azDeg - headingDeg) * DEG;
  const x = cx - r * Math.sin(relAz) + panX;
  const y = cy - r * Math.cos(relAz) + panY;
  return { x, y, r };
}

// Calculate centroid of a constellation in horizontal coordinates
export function constellationPosition(constellation, starPositions) {
  const seen = new Set();
  let sumX = 0;
  let sumY = 0;
  let sumZ = 0;
  let maxAlt = -90;
  let visibleCount = 0;

  for (const [a, b] of constellation.lines) {
    for (const id of [a, b]) {
      if (seen.has(id)) continue;
      seen.add(id);
      const pos = starPositions[id];
      if (!pos) continue;
      const altR = pos.alt * DEG;
      const azR = pos.az * DEG;
      sumX += Math.cos(altR) * Math.sin(azR);
      sumY += Math.cos(altR) * Math.cos(azR);
      sumZ += Math.sin(altR);
      if (pos.alt > maxAlt) maxAlt = pos.alt;
      if (pos.alt > 0) visibleCount++;
    }
  }

  const total = seen.size || 1;
  const len = Math.hypot(sumX, sumY, sumZ) || 1;
  const avgAlt = Math.asin(Math.max(-1, Math.min(1, sumZ / len))) * RAD;
  const avgAz = mod(Math.atan2(sumX, sumY) * RAD, 360);

  return {
    alt: avgAlt,
    az: avgAz,
    maxAlt,
    visibleCount,
    totalStars: total,
    isVisible: visibleCount > 0 && maxAlt > 5,
    direction: compassDirection(avgAz),
  };
}

// Approximate galactic plane (Milky Way) points for subtle visual glow
export function milkyWayCurve(latDeg, lstDeg) {
  // Galactic north pole J2000: RA 12h51.4m (12.857h), Dec +27.13°
  const gnpRa = 12.857 * 15 * DEG;
  const gnpDec = 27.13 * DEG;

  const points = [];
  for (let i = 0; i <= 72; i++) {
    const lon = (i / 72) * 2 * Math.PI;
    // Orthogonal basis for galactic equator
    const x1 = -Math.sin(gnpRa);
    const y1 = Math.cos(gnpRa);
    const z1 = 0;

    const x2 = -Math.sin(gnpDec) * Math.cos(gnpRa);
    const y2 = -Math.sin(gnpDec) * Math.sin(gnpRa);
    const z2 = Math.cos(gnpDec);

    const x = x1 * Math.cos(lon) + x2 * Math.sin(lon);
    const y = y1 * Math.cos(lon) + y2 * Math.sin(lon);
    const z = z1 * Math.cos(lon) + z2 * Math.sin(lon);

    const raHours = mod(Math.atan2(y, x) * RAD, 360) / 15;
    const decDeg = Math.asin(Math.max(-1, Math.min(1, z))) * RAD;
    const horiz = equatorialToHorizontal(raHours, decDeg, latDeg, lstDeg);
    points.push(horiz);
  }
  return points;
}
