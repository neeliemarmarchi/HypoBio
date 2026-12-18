// Observations of real animals for the field guide and coach.
export const fieldFacts = {
  cheetah: {
    text: 'When a cheetah sprints, its spine bends and straightens. That stretch helps its legs reach farther with each stride.',
    source: 'Smithsonian’s National Zoo, Cheetah',
    url: 'https://nationalzoo.si.edu/animals/cheetah',
  },
  gazelle: {
    text: 'A Thomson’s gazelle can make sharp turns in the middle of a sprint. A predator chasing it has to change direction too.',
    source: 'North Carolina Zoo, Thomson’s Gazelle',
    url: 'https://www.nczoo.org/wildlife/animals/thomsons-gazelle',
  },
  leopard: {
    text: 'A snow leopard’s back legs are longer than its front legs. They launch the cat into a leap, and its long tail helps it balance.',
    source: 'Snow Leopard Trust, Physical Features',
    url: 'https://snowleopard.org/snow-leopard-facts/physical-features/',
  },
  bharal: {
    text: 'Bharal, also called blue sheep, graze near cliffs. When danger appears, the herd can head for steep, rocky slopes to escape.',
    source: 'Animal Diversity Web, Bharal',
    url: 'https://animaldiversity.org/accounts/Pseudois_nayaur/',
  },
  fox: {
    text: 'A red fox can leave what looks like a single line of tracks in snow. Its back paws often land in the prints its front paws just made.',
    source: 'Woodland Trust, Animal Tracks in Snow',
    url: 'https://www.woodlandtrust.org.uk/blog/animal-tracks-snow-print-identification',
  },
  hare: {
    text: 'A European hare pushes off with its powerful back legs. When startled in an open field, it often zigzags as it bounds away.',
    source: 'The Wildlife Trusts, Brown Hare',
    url: 'https://www.wildlifetrusts.org/wildlife-explorer/mammals/brown-hare',
  },
  kangaroo: {
    text: 'Scientists measured how much oxygen red kangaroos used on a treadmill. Hopping uphill took more energy because each hop lifted the kangaroo against gravity.',
    source: 'Kram and Dawson (1998), Energetics and Biomechanics of Locomotion by Red Kangaroos',
    url: 'https://spot.colorado.edu/~kram/kangaroo.pdf',
  },
  emu: {
    text: 'An emu runs on two long, powerful legs. Look at an emu footprint and you’ll see three toes, all pointing forward.',
    source: 'Australian Museum, Emu',
    url: 'https://australian.museum/learn/animals/birds/emu/',
  },
  jaguar: {
    text: 'Jaguars can swim across wide rivers. In South America, that lets them reach hunting grounds on both banks.',
    source: 'WWF, Amazing Facts About Jaguars',
    url: 'https://www.wwf.org.uk/gowild/amazing-facts/awesome-animals/amazing-facts-about-jaguars',
  },
  capybara: {
    text: 'A capybara paddles with partly webbed feet. Its nostrils and eyes sit high on its head, so it can breathe and look around with most of its body underwater.',
    source: 'San Diego Zoo Wildlife Alliance, Capybara',
    url: 'https://animals.sandiegozoo.org/animals/capybara',
  },
} as const

// Wild diets are field observations, independent of the simulation's mass and effort settings.
export const dietFacts = {
  squirrel: {
    text: 'Northern flying squirrels eat fungi, including truffles that grow underground.',
    title: 'U.S. Fish and Wildlife Service',
    url: 'https://www.fws.gov/species/carolina-northern-flying-squirrel-glaucomys-sabrinus-coloratus',
  },
  bat: {
    text: 'Big brown bats use strong jaws to crunch through beetles’ hard shells.',
    title: 'Washington Department of Fish and Wildlife',
    url: 'https://wdfw.wa.gov/species-habitats/species/eptesicus-fuscus',
  },
  cheetah: {
    text: 'Cheetahs chase small antelopes, including Thomson’s gazelles.',
    title: 'Cheetah Conservation Fund',
    url: 'https://cheetah.org/kids/cheetah-facts/',
  },
  gazelle: {
    text: 'Thomson’s gazelles graze on short grass and eat more leaves in the dry season.',
    title: 'Animal Diversity Web',
    url: 'https://animaldiversity.org/accounts/Eudorcas_thomsonii/',
  },
  leopard: {
    text: 'Snow leopards hunt wild sheep and goats, including bharal and ibex.',
    title: 'Snow Leopard Trust',
    url: 'https://snowleopard.org/snow-leopard-facts/prey/',
  },
  bharal: {
    text: 'Bharal eat mostly grass. In winter they also nibble shrubs.',
    title: 'Animal Diversity Web',
    url: fieldFacts.bharal.url,
  },
  fox: {
    text: 'Red foxes eat small mammals, worms and even berries.',
    title: 'The Wildlife Trusts',
    url: 'https://www.wildlifetrusts.org/wildlife-explorer/mammals/red-fox',
  },
  hare: {
    text: 'European hares graze on grass and chew bark from young trees.',
    title: 'The Wildlife Trusts',
    url: fieldFacts.hare.url,
  },
  kangaroo: {
    text: 'Red kangaroos get both food and water from the green grasses they eat.',
    title: 'Perth Zoo',
    url: 'https://perthzoo.wa.gov.au/animal/Red-Kangaroo',
  },
  emu: {
    text: 'Emus eat fruit, seeds and insects. They spread seeds as they travel.',
    title: 'Australian Museum',
    url: fieldFacts.emu.url,
  },
  jaguar: {
    text: 'Jaguars hunt animals along rivers, including capybaras and caimans.',
    title: 'Panthera',
    url: 'https://panthera.org/blog-post/giant-otters-water-jaguars-think-twice',
  },
  capybara: {
    text: 'Capybaras eat grasses and water plants. Bacteria in their gut help break down the fiber.',
    title: 'San Diego Zoo',
    url: fieldFacts.capybara.url,
  },
} as const
