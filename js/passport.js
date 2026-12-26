// Cosmic Passport field-guide entries for iconic stars & constellations.
// Researched facts (etymology, cataloging history, approximate distances in light-years).
// For entries not listed here, buildPassport() generates a consistent passport using
// catalog metadata + live distance/history parsing from Wikipedia's summary extract.

export const STAR_PASSPORTS = {
  cma_alp: {
    nameOrigin: 'Greek "Seirios" — "glowing" or "scorching" (also the Dog Star; Egyptian Sothis).',
    discoveredBy: 'Known since antiquity; Sirius B white dwarf predicted by Friedrich Bessel (1844) & seen by Alvan Graham Clark (1862).',
    catalogDate: 'Antiquity · Bayer α CMa (1603)',
    distanceLy: '8.6 light-years',
    distanceNum: 8.6,
    quest: 'Watch it sparkle near the horizon — low air bends its light into flashing rainbow colors!',
  },
  ori_alp: {
    nameOrigin: 'Arabic "Ibt al-Jawzā’" / "Yad al-Jawzā’" — "the hand of the Central One" (Orion).',
    discoveredBy: 'Known since antiquity; recorded by Ptolemy; companion star wake investigated with Hubble.',
    catalogDate: 'Antiquity · Bayer α Ori (1603)',
    distanceLy: '600–700 light-years',
    distanceNum: 650,
    quest: 'Compare Betelgeuse’s warm ember glow directly across Orion against icy blue Rigel.',
  },
  ori_bet: {
    nameOrigin: 'Arabic "Rijl al-Jawzā’" — "the foot of the Central One" (left leg of Orion).',
    discoveredBy: 'Known since antiquity; formally cataloged by Ptolemy and Johann Bayer.',
    catalogDate: 'Antiquity · Bayer β Ori (1603)',
    distanceLy: '850–860 light-years',
    distanceNum: 860,
    quest: 'Spot why Rigel is actually brighter than α-star Betelgeuse most nights!',
  },
  umi_alp: {
    nameOrigin: 'Modern Latin "Stella Polaris" — "Pole Star"; ancient Greek "Cynosura" ("dog’s tail").',
    discoveredBy: 'Tracked by ancient navigators worldwide; noted as the North Star since medieval times.',
    catalogDate: 'Antiquity · Bayer α UMi (1603)',
    distanceLy: '430–447 light-years',
    distanceNum: 433,
    quest: 'Use the Big Dipper’s outer bowl stars (Merak → Dubhe) and jump 5× to find true North.',
  },
  lyr_alp: {
    nameOrigin: 'Arabic "Al-Nasr al-Wāqi’" — "the falling eagle" or "swooping vulture."',
    discoveredBy: 'Known since antiquity; first star (besides the Sun) photographed (1850, Whipple & Bond).',
    catalogDate: 'Antiquity · Bayer α Lyr (1603)',
    distanceLy: '25.0 light-years',
    distanceNum: 25,
    quest: 'Spot Vega as the brightest corner of the Summer Triangle (Vega · Deneb · Altair).',
  },
  boo_alp: {
    nameOrigin: 'Greek "Arktouros" — "guardian of the bear" (following Ursa Major).',
    discoveredBy: 'Known since antiquity; first star seen in daytime through a telescope (1635, Jean-Baptiste Morin).',
    catalogDate: 'Antiquity · Bayer α Boo (1603)',
    distanceLy: '36.7 light-years',
    distanceNum: 36.7,
    quest: 'Follow the curve of the Big Dipper’s handle: "Arc to Arcturus!"',
  },
  aql_alp: {
    nameOrigin: 'Arabic "Al-Nasr al-Ṭā’ir" — "the flying eagle."',
    discoveredBy: 'Known since antiquity; cataloged by Ptolemy in the Almagest.',
    catalogDate: 'Antiquity · Bayer α Aql (1603)',
    distanceLy: '16.7 light-years',
    distanceNum: 16.7,
    quest: 'Look for Altair’s two close wingman stars flanking it in a nearly straight line.',
  },
  cyg_alp: {
    nameOrigin: 'Arabic "Dhanab al-Dajājah" — "tail of the hen" (marking the swan’s tail).',
    discoveredBy: 'Known since antiquity; charted in Ptolemy’s Almagest and Bayer’s Uranometria.',
    catalogDate: 'Antiquity · Bayer α Cyg (1603)',
    distanceLy: '2,600 light-years',
    distanceNum: 2600,
    quest: 'Trace the Northern Cross right down the glowing lane of the Milky Way.',
  },
  aur_alp: {
    nameOrigin: 'Latin "Capella" — "little she-goat" carried on the Charioteer’s shoulder.',
    discoveredBy: 'Known since antiquity; spectroscopic binary nature revealed in 1899 (Campbell & Newall).',
    catalogDate: 'Antiquity · Bayer α Aur (1603)',
    distanceLy: '42.9 light-years',
    distanceNum: 42.9,
    quest: 'Look almost straight overhead in winter for this bright, steady golden beacon.',
  },
  cen_alp: {
    nameOrigin: 'Arabic "Rijl Qantūris" ("foot of the Centaur"); Greek letter α for brightest in Centaurus.',
    discoveredBy: 'Known to ancient southern observers; double star discovered by Jean Richaud (1689).',
    catalogDate: 'Antiquity · Southern catalog (1603+)',
    distanceLy: '4.37 light-years',
    distanceNum: 4.37,
    quest: 'You’re looking at the closest bright star system to Earth — a mere 4-year light trip!',
  },
  sco_alp: {
    nameOrigin: 'Greek "Anti-Ares" — "rival of Mars," for its fiery red glow near the planet’s path.',
    discoveredBy: 'Known since antiquity; red supergiant companion discovered by Johann Tobias Bürg (1819).',
    catalogDate: 'Antiquity · Bayer α Sco (1603)',
    distanceLy: '550 light-years',
    distanceNum: 550,
    quest: 'Compare Antares’s ruby shimmer to Mars whenever the red planet visits Scorpius.',
  },
  tau_alp: {
    nameOrigin: 'Arabic "Al-Dabarān" — "the follower" (chasing the Pleiades across the sky).',
    discoveredBy: 'Known since antiquity; recorded in Babylonian, Greek, and Islamic star catalogs.',
    catalogDate: 'Antiquity · Bayer α Tau (1603)',
    distanceLy: '65–66.5 light-years',
    distanceNum: 65,
    quest: 'Follow Orion’s belt upward to land right on this fiery orange bull’s eye.',
  },
  vir_alp: {
    nameOrigin: 'Latin "Spīca virginis" — "ear of grain" held by the harvest maiden Virgo.',
    discoveredBy: 'Known since antiquity; Hipparchus measured Earth’s precession using Spica (c. 127 BCE).',
    catalogDate: 'Antiquity · Bayer α Vir (1603)',
    distanceLy: '250 light-years',
    distanceNum: 250,
    quest: 'After you "arc to Arcturus," keep curving south to "spike on to Spica!"',
  },
  cmi_alp: {
    nameOrigin: 'Greek "Prokyōn" — "before the dog," rising just ahead of the Dog Star Sirius.',
    discoveredBy: 'Known since antiquity; white dwarf companion discovered by John Martin Schaeberle (1896).',
    catalogDate: 'Antiquity · Bayer α CMi (1603)',
    distanceLy: '11.46 light-years',
    distanceNum: 11.46,
    quest: 'Connect Procyon, Sirius, and Betelgeuse to trace the giant Winter Triangle.',
  },
  uma_alp: {
    nameOrigin: 'Arabic "al-dubb" — shortened from "back of the greater bear."',
    discoveredBy: 'Known since antiquity; northern pointer star for millennia.',
    catalogDate: 'Antiquity · Bayer α UMa (1603)',
    distanceLy: '123 light-years',
    distanceNum: 123,
    quest: 'Team up Dubhe with Merak to point a straight laser line right to Polaris.',
  },
  uma_eps: {
    nameOrigin: 'Arabic "al-alyat" — meaning the tail region of the bear.',
    discoveredBy: 'Known since antiquity; brightest star in the Big Dipper.',
    catalogDate: 'Antiquity · Bayer ε UMa (1603)',
    distanceLy: '81 light-years',
    distanceNum: 81,
    quest: 'Spot Alioth as the inner handle star glowing brightest in the Big Dipper.',
  },
  cas_alp: {
    nameOrigin: 'Arabic "al-ṣadr" — meaning "the breast" of the enthroned queen.',
    discoveredBy: 'Known since antiquity; charted in Ptolemy’s Almagest.',
    catalogDate: 'Antiquity · Bayer α Cas (1603)',
    distanceLy: '228 light-years',
    distanceNum: 228,
    quest: 'Use the bottom point of Cassiopeia’s W to spot the queen opposite the Big Dipper.',
  },
};

export const CONSTELLATION_PASSPORTS = {
  orion: {
    nameOrigin: 'Greek myth of Orion, the giant hunter (celebrated across Mesopotamian & Egyptian sky lore too).',
    discoveredBy: 'Ancient skywatchers; formalized by Claudius Ptolemy in the Almagest.',
    catalogDate: 'c. 150 CE (Ptolemy) · Bayer (1603)',
    distanceLy: '250 to 1,300+ light-years (optical pattern)',
    quest: 'Count the three belt stars, then look just below them for the hazy Orion Nebula (M42)!',
  },
  ursa_major: {
    nameOrigin: 'Latin for "Great Bear"; its 7 bright stars form the famous Big Dipper (Plough / Wagon).',
    discoveredBy: 'Ancient Northern Hemisphere cultures; formalized by Ptolemy.',
    catalogDate: 'c. 150 CE (Ptolemy) · Bayer (1603)',
    distanceLy: '58 to 124 light-years (many move together)',
    quest: 'Try finding Mizar’s tiny companion Alcor in the bend of the handle — an ancient eyesight test!',
  },
  ursa_minor: {
    nameOrigin: 'Latin for "Little Bear," home to Polaris at the tip of the Little Dipper’s handle.',
    discoveredBy: 'Attributed to Thales of Miletus (c. 600 BCE) for navigation; listed by Ptolemy.',
    catalogDate: 'c. 150 CE (Ptolemy) · Bayer (1603)',
    distanceLy: '96 to 447 light-years',
    quest: 'Can you spot all 7 stars from your backyard, or just Polaris, Kochab, and Pherkad?',
  },
  cassiopeia: {
    nameOrigin: 'Named for Queen Cassiopeia of Greek myth, placed near the pole in her chair.',
    discoveredBy: 'Ancient observers; formalized in Ptolemy’s Almagest.',
    catalogDate: 'c. 150 CE (Ptolemy) · Bayer (1603)',
    distanceLy: '55 to 550 light-years',
    quest: 'Check whether the queen looks like an "M" or a "W" tonight depending on the hour!',
  },
  scorpius: {
    nameOrigin: 'Latin for "Scorpion" — one of the few patterns that genuinely looks like its name.',
    discoveredBy: 'Ancient Babylonian & Greek astronomers; formalized by Ptolemy.',
    catalogDate: 'c. 150 CE (Ptolemy) · Bayer (1603)',
    distanceLy: '65 to 570+ light-years',
    quest: 'Notice how Scorpius and Orion sit opposite each other — you almost never see both at once.',
  },
  crux: {
    nameOrigin: 'Latin for "Cross" — the iconic Southern Cross used for centuries by navigators.',
    discoveredBy: 'Visible to ancient Greeks before precession; re-charted by European explorers & Petrus Plancius.',
    catalogDate: '16th century · Formalized (1603–1679)',
    distanceLy: '88 to 364 light-years',
    quest: 'Trace the long arm downward 4.5× to aim toward the South Celestial Pole.',
  },
  cygnus: {
    nameOrigin: 'Greek for "Swan," also called the Northern Cross gliding along the Milky Way.',
    discoveredBy: 'Ancient observers; formalized by Ptolemy in the Almagest.',
    catalogDate: 'c. 150 CE (Ptolemy) · Bayer (1603)',
    distanceLy: '170 to 2,600 light-years',
    quest: 'Find the swan’s beak (Albireo) — through binoculars it splits into gold and sapphire twins!',
  },
  taurus: {
    nameOrigin: 'Latin for "Bull," one of the oldest constellations, charging past Orion.',
    discoveredBy: 'Ancient Mesopotamian & Bronze Age cultures; formalized by Ptolemy.',
    catalogDate: 'c. 150 CE (Ptolemy) · Bayer (1603)',
    distanceLy: '65 to 440 light-years',
    quest: 'Spot the tiny misty clump of the Pleiades (Seven Sisters) riding on the bull’s shoulder.',
  },
  leo: {
    nameOrigin: 'Latin for "Lion," crowned by a backward question mark called The Sickle.',
    discoveredBy: 'Ancient Babylonian & Greek observers; formalized by Ptolemy.',
    catalogDate: 'c. 150 CE (Ptolemy) · Bayer (1603)',
    distanceLy: '36 to 260 light-years',
    quest: 'Look for the crisp triangle hindquarters right behind the lion’s mane.',
  },
  sagittarius: {
    nameOrigin: 'Latin for "Archer," whose brightest stars form the unmistakable Teapot.',
    discoveredBy: 'Ancient Babylonian & Greek astronomers; formalized by Ptolemy.',
    catalogDate: 'c. 150 CE (Ptolemy) · Bayer (1603)',
    distanceLy: '78 to 230 light-years',
    quest: 'Scan just off the Teapot’s spout — you’re gazing straight at the center of our Milky Way!',
  },
};

export function extractDistanceFromText(text) {
  if (!text) return null;
  const match = text.match(/(\d[\d,]*(?:\.\d+)?)\s*(?:light[\s-]years?|ly\b)/i);
  if (!match) return null;
  const num = Number(match[1].replace(/,/g, ''));
  return {
    label: `${match[1]} light-years`,
    num: Number.isFinite(num) && num > 0 ? num : null,
  };
}

function formatLightTimeCapsule(distanceNum) {
  if (!distanceNum || !Number.isFinite(distanceNum)) return null;
  const yearNow = new Date().getFullYear();
  if (distanceNum < 15) {
    return `Light leaving tonight took just ${distanceNum} years to reach your eyes!`;
  }
  const departure = Math.round(yearNow - distanceNum);
  if (departure > 0) {
    return `Time capsule: the starlight hitting your eyes tonight left around the year ${departure}!`;
  }
  return `Time capsule: that light left roughly ${Math.abs(departure)} BCE — before modern civilization!`;
}

export function buildPassport(type, item, liveExtract = null) {
  if (type === 'planet') {
    return {
      nameOrigin: `Named after the ancient Roman deity associated with ${item.name}’s speed, brightness, or hue.`,
      discoveredBy: 'Tracked since antiquity by naked-eye astronomers worldwide (one of the five classical wandering stars).',
      catalogDate: 'Antiquity · Solar System Planet',
      distanceLy: 'Within our Solar System (light-minutes away)',
      timeCapsule: 'Unlike stars, planets don’t twinkle much — look for a steady, glowing point along the ecliptic!',
      quest: `Spot ${item.name} tonight and note whether it shines steadier than nearby twinkling stars.`,
    };
  }

  if (type === 'moon') {
    return {
      nameOrigin: 'Old English "mōna" (Latin "Luna") — Earth’s sole natural satellite.',
      discoveredBy: 'Observed since the dawn of humanity; craters first sketched through a telescope by Galileo (1609).',
      catalogDate: 'Antiquity · Earth–Moon System',
      distanceLy: '~238,900 miles (~1.28 light-seconds!)',
      timeCapsule: 'Time capsule: moonlight hitting your eyes tonight left the Moon just 1.3 seconds ago!',
      quest: 'Aim binoculars along the terminator line (light/shadow edge) to see towering craters cast crisp shadows.',
    };
  }

  if (type === 'messier') {
    const parsedDist = extractDistanceFromText(liveExtract);
    return {
      nameOrigin: `Cataloged as ${item.short} in Charles Messier’s famous list of deep-sky "non-comet" objects.`,
      discoveredBy: 'Compiled by French comet hunter Charles Messier (and collaborators) so astronomers wouldn’t mistake them for comets.',
      catalogDate: 'Messier Catalog (1774–1781)',
      distanceLy: parsedDist?.label || 'Deep-sky object (hundreds to millions of light-years)',
      timeCapsule: formatLightTimeCapsule(parsedDist?.num || null),
      quest: item.tip || `Try spotting ${item.short} with binoculars from a dark spot away from streetlights!`,
    };
  }

  const curated = type === 'star' ? STAR_PASSPORTS[item.id] : CONSTELLATION_PASSPORTS[item.id];
  const parsedDist = extractDistanceFromText(liveExtract);

  const nameOrigin =
    curated?.nameOrigin ||
    (type === 'constellation'
      ? `Named "${item.subtitle || item.name}" — classical Latin/IAU constellation title (${item.abbr}).`
      : `Bayer designation ${item.bayer || item.name}, carrying historic Arabic, Greek, or Latin star-lore roots.`);

  const discoveredBy =
    curated?.discoveredBy ||
    (type === 'constellation'
      ? 'Cataloged by ancient skywatchers and standardized by the International Astronomical Union (IAU).'
      : 'Known since antiquity or charted during historic telescopic sky surveys; check SIMBAD for full catalog IDs.');

  const catalogDate =
    curated?.catalogDate ||
    (type === 'constellation'
      ? item.hemisphere === 'Southern'
        ? '16th–18th century southern charts · IAU (1922)'
        : 'Antiquity · Bayer Uranometria (1603)'
      : 'Antiquity / Historic survey · Bayer (1603)');

  const distanceLy =
    curated?.distanceLy ||
    parsedDist?.label ||
    (type === 'constellation'
      ? 'Stars lie at widely different depths (optical pattern)'
      : 'Check Wikipedia / SIMBAD for parallax distance');

  const distanceNum = curated?.distanceNum || parsedDist?.num || null;
  const timeCapsule = formatLightTimeCapsule(distanceNum);

  const quest =
    curated?.quest ||
    (type === 'constellation'
      ? `Trace ${item.name}’s stick lines overhead and spot its brightest star: ${item.brightest}.`
      : `Step away from bright lights and use its compass bearing above to spot ${item.name} with the naked eye.`);

  return {
    nameOrigin,
    discoveredBy,
    catalogDate,
    distanceLy,
    timeCapsule,
    quest,
  };
}
