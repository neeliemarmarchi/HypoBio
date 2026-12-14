// Species evidence for the challenge. Distances, masses and times use SI units.
// Keep published estimates distinct from direct measurements and game settings.
export const sources = {
  vernes: {
    title: 'Vernes (2001), northern flying squirrel glides in New Brunswick',
    url: 'https://doi.org/10.1644/1545-1542(2001)082%3C1026%3AGPOTNF%3E2.0.CO%3B2',
  },
  bahlman: {
    title: 'Bahlman et al. (2013), northern flying squirrel glide aerodynamics',
    url: 'https://doi.org/10.1098/rsif.2012.0794',
  },
  chiu: {
    title: 'Chiu et al. (2010), flight behavior of big brown bats',
    url: 'https://doi.org/10.1242/jeb.044818',
  },
  nps: {
    title: 'National Park Service, How Bats Fly',
    url: 'https://www.nps.gov/subjects/bats/how-bats-fly.htm',
  },
  rapier: {
    title: 'Rapier, Rigid-body forces and impulses',
    url: 'https://rapier.rs/docs/user_guides/javascript/rigid_body_forces_and_impulses/',
  },
} as const

// Fractions are stored in SI so the renderer and solver share one unit system.
export const measurements = {
  glideRatio: {
    value: 1.98,
    unit: 'm/m',
    note: 'Reported glide ratio from a study of 100 wild glides.',
    source: sources.vernes,
  },
  launchHeight: {
    value: 9.8,
    unit: 'm',
    note: 'Mean height of the squirrels at launch.',
    source: sources.vernes,
  },
  gapRange: {
    min: 3.2,
    max: 45,
    unit: 'm',
    note: 'Range of horizontal distances observed in this study.',
    source: sources.vernes,
  },
  launchSpeed: {
    value: 5.4,
    min: 3.3,
    max: 8.4,
    unit: 'm/s',
    note: 'Mean and observed range for five launches in section 3.3.',
    source: sources.bahlman,
  },
  squirrelMass: {
    value: 0.0927,
    unit: 'kg',
    note: 'Population mean used by the authors as a proxy for the animals they filmed.',
    source: sources.bahlman,
  },
  wingAreaEstimate: {
    value: 0.0154,
    unit: 'm²',
    note: 'Effective wing area estimated from mass and wing loading in section 2.6. The game uses it as a membrane-area proxy.',
    source: sources.bahlman,
  },
  batMassRange: {
    min: 0.014,
    max: 0.016,
    unit: 'kg',
    note: 'Range reported for adult mean mass under Animals.',
    source: sources.chiu,
  },
} as const

export const reference = {
  glideRatio: measurements.glideRatio.value,
  launchHeightM: measurements.launchHeight.value,
  launchSpeedMps: measurements.launchSpeed.value,
  squirrelMassKg: measurements.squirrelMass.value,
  squirrelAreaM2: measurements.wingAreaEstimate.value,
  // Hypothetical representative individual at the midpoint of the reported range.
  batMassKg: (measurements.batMassRange.min + measurements.batMassRange.max) / 2,
} as const

export const facts = [
  {
    id: 'glide',
    text: 'In a New Brunswick forest, northern flying squirrels glided about two metres forward for each metre down. Scientists reported a glide ratio of 1.98.',
    source: sources.vernes.title,
    url: sources.vernes.url,
  },
  {
    id: 'membrane',
    text: 'A flying squirrel can change the shape of its gliding surface by moving its legs. That changes the forces the air exerts on it.',
    source: sources.bahlman.title,
    url: sources.bahlman.url,
  },
  {
    id: 'flight',
    text: 'A bat’s wings are shaped like hands with long fingers. Flexible skin between the fingers lets the bat change wing shape during powered flight.',
    source: sources.nps.title,
    url: sources.nps.url,
  },
] as const

export const assumptions = [
  'Both animals experience the same steady wind, gravity and tree spacing in a side view.',
  'The squirrel glides without thrust. Air moving past its membrane produces lift across the airflow and drag along it.',
  'The bat can add energy by flapping. Its model has limits on how fast it can climb and steer toward the target.',
  'With the same shape and tissue density, doubling each length gives four times the membrane area and eight times the body mass. The mass multiplier then changes only mass.',
  'The baseline combines evidence from different groups of animals. Target geometry, wind, powered-flight limits and altered traits are hypothetical.',
] as const

/** Change all lengths first, then independently change the mass. */
export function squirrelTraits(size: number, massMultiplier: number) {
  return {
    massKg: reference.squirrelMassKg * size ** 3 * massMultiplier,
    areaM2: reference.squirrelAreaM2 * size ** 2,
  }
}

// Hypothetical solver parameters. Units are metres, kilograms, seconds and newtons.
export const model = {
  dt: 1 / 120,
  maxTime: 8,
  g: 9.81,
  airDensity: 1.225,
  liftCoefficient: 1.665,
  dragCoefficient: 0.65,
  spreadTime: 0.22,
  targetHalfHeight: 0.55,
  treeHalfWidth: 0.06,
  contactRadius: 0.065,
  batCruise: 5.4,
  batClimb: 2.3,
  batDescent: 4,
  batMaxAcceleration: 16,
}
