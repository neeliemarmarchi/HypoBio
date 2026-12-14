import type { RaceAnimal, RaceEvent } from './challenges'

type ConservationStatus = 'Near threatened' | 'Vulnerable' | 'Endangered' | 'Critically endangered'
export type FieldNote = {
  status: ConservationStatus
  habitat: string
  fact: string
  source: { name: string; url: string }
}

export type RaceSpecies = { event: RaceEvent; animal: RaceAnimal; note: FieldNote }

// Mass presets (kg), pace (m/s), acceleration (m/s²), and powered flight limits
// are hypothetical game inputs. The linked sources support the field notes.
export const raceSpecies: RaceSpecies[] = [
  {
    event: 'sprint',
    animal: {
      id: 'hirola', name: 'Hirola', short: 'Hirola', latin: 'Beatragus hunteri',
      movement: 'Runner', referenceKg: 85, femaleKg: 78, maleKg: 92, pace: 16.5, acceleration: 7.1,
    },
    note: {
      status: 'Critically endangered',
      habitat: 'Eastern Kenya and southwestern Somalia',
      fact: 'This antelope favors open grassland with short grasses and scattered shrubs.',
      source: { name: 'Hirola Conservation Programme', url: 'https://www.hirolaconservation.org/hirola-facts/' },
    },
  },
  {
    event: 'sprint',
    animal: {
      id: 'grevys-zebra', name: 'Grévy’s zebra', short: 'Zebra', latin: 'Equus grevyi',
      movement: 'Runner', referenceKg: 390, femaleKg: 365, maleKg: 415, pace: 15.5, acceleration: 6.6,
    },
    note: {
      status: 'Endangered',
      habitat: 'Dry grasslands of Kenya and Ethiopia',
      fact: 'Long legs and hooves help this zebra run across open grassland.',
      source: { name: 'Smithsonian’s National Zoo', url: 'https://nationalzoo.si.edu/animals/grevys-zebra' },
    },
  },
  {
    event: 'jump',
    animal: {
      id: 'walia-ibex', name: 'Walia ibex', short: 'Ibex', latin: 'Capra walie',
      movement: 'Leaper', referenceKg: 99, femaleKg: 79, maleKg: 120, pace: 9.4, acceleration: 0,
    },
    note: {
      status: 'Critically endangered',
      habitat: 'Simien Mountains, Ethiopia',
      fact: 'This wild goat lives on steep cliffs and rocky mountain slopes.',
      source: { name: 'IUCN Red List, 2026 assessment', url: 'https://doi.org/10.2305/IUCN.UK.2026-1.RLTS.T3797A287341240.en' },
    },
  },
  {
    event: 'swim',
    animal: {
      id: 'giant-otter', name: 'Giant otter', short: 'Otter', latin: 'Pteronura brasiliensis',
      movement: 'Swimmer', referenceKg: 29, femaleKg: 26, maleKg: 32, pace: 2.35, acceleration: 2.5,
    },
    note: {
      status: 'Endangered',
      habitat: 'South American freshwater habitats',
      fact: 'Its broad, flattened tail has a winglike shape that gives the species its scientific name.',
      source: { name: 'IUCN Otter Specialist Group', url: 'https://www.otterspecialistgroup.org/otter-species/giant-otter-pteronura-brasiliensis/' },
    },
  },
  {
    event: 'swim',
    animal: {
      id: 'galapagos-penguin', name: 'Galápagos penguin', short: 'Penguin', latin: 'Spheniscus mendiculus',
      movement: 'Swimmer', referenceKg: 2.2, femaleKg: 1.9, maleKg: 2.4, pace: 2.55, acceleration: 2.15,
    },
    note: {
      status: 'Endangered',
      habitat: 'Galápagos Islands, Ecuador',
      fact: 'This tropical penguin hunts schooling fish in cool, nutrient-rich coastal waters.',
      source: { name: 'Galápagos Conservation Trust', url: 'https://galapagosconservation.org.uk/species/galapagos-penguin/' },
    },
  },
  {
    event: 'flight',
    animal: {
      id: 'rodrigues-flying-fox', name: 'Rodrigues flying fox', short: 'Flying fox', latin: 'Pteropus rodricensis',
      movement: 'Powered flyer', referenceKg: 0.35, femaleKg: 0.31, maleKg: 0.39, pace: 0, acceleration: 0,
      poweredFlight: { cruiseMps: 5.0, climbMps: 2.0, maxAcceleration: 15 },
    },
    note: {
      status: 'Endangered',
      habitat: 'Rodrigues Island, Indian Ocean',
      fact: 'This fruit bat eats fruit and helps spread seeds in its island forest.',
      source: { name: 'San Diego Zoo Wildlife Alliance', url: 'https://animals.sandiegozoo.org/animals/rodrigues-flying-fox' },
    },
  },
]

// These shared discoveries are extra choices. All original animals stay playable.
export const rewards: (RaceSpecies & { titles: number })[] = [
  {
    titles: 1, event: 'sprint',
    animal: {
      id: 'red-panda', name: 'Red panda', short: 'Red panda', latin: 'Ailurus fulgens',
      movement: 'Bounder', referenceKg: 5, femaleKg: 4.6, maleKg: 5.4, pace: 10.5, acceleration: 6.1,
    },
    note: {
      status: 'Endangered', habitat: 'Mountain forests of Asia',
      fact: 'Flexible ankles help a red panda climb down a tree headfirst.',
      source: { name: 'Smithsonian’s National Zoo', url: 'https://nationalzoo.si.edu/animals/red-panda' },
    },
  },
  {
    titles: 3, event: 'sprint',
    animal: {
      id: 'maned-wolf', name: 'Maned wolf', short: 'Maned wolf', latin: 'Chrysocyon brachyurus',
      movement: 'Runner', referenceKg: 24, femaleKg: 22, maleKg: 26, pace: 16.2, acceleration: 6.8,
    },
    note: {
      status: 'Near threatened', habitat: 'South American grasslands',
      fact: 'Its long legs help it see over tall grass. It can turn its ears to track prey below.',
      source: { name: 'Smithsonian’s National Zoo', url: 'https://nationalzoo.si.edu/animals/maned-wolf' },
    },
  },
  {
    titles: 5, event: 'sprint',
    animal: {
      id: 'pangolin', name: 'Sunda pangolin', short: 'Pangolin', latin: 'Manis javanica',
      movement: 'Runner', referenceKg: 6, femaleKg: 5.2, maleKg: 6.8, pace: 8.3, acceleration: 5.5,
    },
    note: {
      status: 'Critically endangered', habitat: 'Southeast Asia',
      fact: 'The Sunda pangolin spends more time in trees than its relative, the Chinese pangolin.',
      source: { name: 'IUCN Pangolin Specialist Group', url: 'https://pangolinsg.org/portfolio/sunda-pangolin/' },
    },
  },
  {
    titles: 7, event: 'jump',
    animal: {
      id: 'clouded-leopard', name: 'Clouded leopard', short: 'Clouded leopard', latin: 'Neofelis nebulosa',
      movement: 'Leaper', referenceKg: 18, femaleKg: 15, maleKg: 21, pace: 9.5, acceleration: 0,
    },
    note: {
      status: 'Vulnerable', habitat: 'Forests of Southeast Asia',
      fact: 'Special pads on this cat’s big paws help it grip tree branches.',
      source: { name: 'Smithsonian’s National Zoo', url: 'https://nationalzoo.si.edu/animals/clouded-leopard' },
    },
  },
  {
    titles: 10, event: 'sprint',
    animal: {
      id: 'okapi', name: 'Okapi', short: 'Okapi', latin: 'Okapia johnstoni',
      movement: 'Runner', referenceKg: 240, femaleKg: 255, maleKg: 225, pace: 15.4, acceleration: 6.9,
    },
    note: {
      status: 'Endangered', habitat: 'Rainforests of the Democratic Republic of the Congo',
      fact: 'The okapi is a close relative of the giraffe. Its shorter neck helps it move under branches.',
      source: { name: 'San Diego Zoo Wildlife Alliance', url: 'https://animals.sandiegozoo.org/animals/okapi' },
    },
  },
]
