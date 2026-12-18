import type { ChallengeId } from './challenges'

export type Puzzle = {
  clue: string
  question: string
  choices: [string, string, string]
  answer: 0 | 1 | 2
  why: string
}

type Profession = {
  title: string
  mission: string
  work: string
  source: string
  url: string
  practice: Puzzle
}

// These short, fictional cases work before a first run. The links describe real work.
export const professions = {
  wildlife: {
    title: 'Wildlife biologist',
    mission: 'Help squirrels cross a road',
    work: 'Wildlife biologists track how animals move between habitats. They can check whether squirrels use crossing poles to get over a road.',
    source: 'U.S. Fish & Wildlife Service · Squirrel crossings (PDF)',
    url: 'https://ecos.fws.gov/docs/tess/species_nonpublish/3681.pdf#page=15',
    practice: {
      clue: 'A camera records 12 visits to a pole, 8 takeoffs and 6 complete crossings.',
      question: 'What fraction of takeoffs ended in a crossing?',
      choices: ['6 out of 12', '6 out of 8', '8 out of 12'],
      answer: 1,
      why: 'Start with the 8 takeoffs. Six made it across, so the crossing rate was 75%. The same squirrel could have visited twice.',
    },
  },
  recovery: {
    title: 'Wildlife rehabilitator',
    mission: 'Check an owl’s recovery',
    work: 'Wildlife rehabilitators care for injured animals and track their recovery. A team can watch an owl’s practice flights to see how it lands over time.',
    source: 'Wildlife Center of Virginia · A barn owl’s first flights',
    url: 'https://wildlifecenter.org/news-events/news/2023/2023-year-review-mac-rehabilitation-team-lead',
    practice: {
      clue: 'A barn owl lands smoothly on 3 of 4 flights on Monday and 5 of 8 on Tuesday.',
      question: 'Which day had a higher share of smooth landings?',
      choices: ['Monday', 'Tuesday', 'The shares were equal'],
      answer: 0,
      why: 'Monday was 75% and Tuesday was 62.5%. Tuesday had more smooth landings, but also twice as many tries. Two days alone can’t decide when to release an owl.',
    },
  },
  sound: {
    title: 'Bioacoustics scientist',
    mission: 'Listen for a hunting bat',
    work: 'These scientists record animal sounds. A burst of closely spaced calls can be a clue that a bat is closing in on prey.',
    source: 'National Park Service · Hear bat calls',
    url: 'https://www.nps.gov/subjects/bats/echolocation.htm',
    practice: {
      clue: 'A bat makes 3 calls in half a second, then 15 in the next half second.',
      question: 'What can you say from the recording?',
      choices: ['The bat caught dinner', 'The call rate tripled', 'The call rate grew fivefold'],
      answer: 2,
      why: 'The time windows are equal. Divide 15 by 3 to get 5. The recording alone can’t tell you if the insect escaped.',
    },
  },
  motion: {
    title: 'Biomechanics researcher',
    mission: 'Spot a change in the lead',
    work: 'These researchers study how bodies move. Tracking a cheetah at short intervals reveals when it speeds up, slows down or turns.',
    source: 'Biology Letters · Tracking wild cheetahs',
    url: 'https://pubmed.ncbi.nlm.nih.gov/24004493/',
    practice: {
      clue: 'At one second, cheetah A has gone 7 m and B has gone 5 m. At two seconds, A has gone 11 m and B has gone 12 m.',
      question: 'Who covered more ground between seconds 1 and 2?',
      choices: ['A', 'B', 'They covered the same distance'],
      answer: 1,
      why: 'Subtract each runner’s first reading from its second. A covered 4 m and B covered 7 m. B passed A somewhere in that interval.',
    },
  },
  city: {
    title: 'Urban ecologist',
    mission: 'Find the busiest fox trail',
    work: 'Urban ecologists study how wildlife uses city spaces. Cameras can reveal which paths foxes visit when people are away.',
    source: 'Lincoln Park Zoo · Chicago Wildlife Watch',
    url: 'https://www.lpzoo.org/science-project/chicago-wildlife-watch/',
    practice: {
      clue: 'Each park has one trail camera. Oak Park records 12 fox visits in 6 nights. Pine Park records 15 visits in 15 nights.',
      question: 'Which park averages more visits per night?',
      choices: ['Oak Park', 'Pine Park', 'They have the same rate'],
      answer: 0,
      why: 'Oak Park averages 2 visits per night. Pine Park averages 1. One fox could trigger a camera several times.',
    },
  },
  data: {
    title: 'Conservation data scientist',
    mission: 'Catch a mistake in an AI fox finder',
    work: 'These scientists check computer predictions against wildlife photos that people have identified. A useful model has to find the animals of interest.',
    source: 'Wildlife Insights · Identifying animals with AI',
    url: 'https://www.wildlifeinsights.org/about-wildlife-insights-ai',
    practice: {
      clue: 'Of 20 photos, 18 are empty and 2 show foxes. An AI calls every photo empty. It gets 90% of the labels right.',
      question: 'How many of the fox photos did the AI find?',
      choices: ['Both', 'One', 'Neither'],
      answer: 2,
      why: 'All 18 correct labels came from empty photos. The AI found 0 of 2 fox photos. That fraction is called recall.',
    },
  },
  fish: {
    title: 'Fisheries biologist',
    mission: 'Help fish swim under a road',
    work: 'Fisheries biologists study fish and their habitats. They work with engineers to check whether a tunnel under a road lets fish travel upstream.',
    source: 'U.S. Fish & Wildlife Service · Fish migration',
    url: 'https://www.fws.gov/education-programs/fish-need-move-fish-migration',
    practice: {
      clue: 'A fish swims at 0.9 m/s through water. In tunnel A the current pushes back at 0.6 m/s. In B it pushes back at 1.1 m/s.',
      question: 'Where can the fish move upstream at that speed?',
      choices: ['Tunnel B only', 'Tunnel A only', 'Both tunnels'],
      answer: 1,
      why: 'In A the fish gains 0.3 m each second. In B it drifts back 0.2 m each second. Both speeds assume a steady current.',
    },
  },
  movement: {
    title: 'Movement ecologist',
    mission: 'Map an elk’s mystery stop',
    work: 'Movement ecologists follow animal routes using location records. They look for places animals may stop to rest or feed.',
    source: 'U.S. Geological Survey · Western Migrations',
    url: 'https://www.usgs.gov/tools/western-migrations',
    practice: {
      clue: 'An elk’s GPS tag puts it by the creek at 8, beside the same oak at 9 and 10, and up on a ridge at 11.',
      question: 'What belongs in the field notes?',
      choices: ['It slept for an hour', 'It never left the oak between 9 and 10', 'It was at the oak at both checks'],
      answer: 2,
      why: 'The elk could have left and returned between checks. A reading away from the oak at 9:30 would rule out a full hour there.',
    },
  },
  welfare: {
    title: 'Animal welfare scientist',
    mission: 'Test a shady spot for a gorilla',
    work: 'Animal welfare scientists watch how animals spend their time. Their observations can help a care team decide what to change in a habitat.',
    source: 'Lincoln Park Zoo · Studying primate behavior',
    url: 'https://www.lpzoo.org/science-project/monitoring-primate-behavior/',
    practice: {
      clue: 'A gorilla uses a platform in 4 of 20 checks. After a shade roof goes up, it uses it in 11 of 20 checks. The second day was hotter.',
      question: 'What would make the comparison fairer?',
      choices: ['Compare days with similar weather', 'Count only visits on hot afternoons', 'Keep just the busiest day'],
      answer: 0,
      why: 'Use rose from 20% to 55% of checks. Compare similar temperatures and times of day before giving the roof all the credit.',
    },
  },
  robotics: {
    title: 'Robotics engineer',
    mission: 'Build wings for a robot bat',
    work: 'Robotics engineers study how animals move and test which parts of that motion a machine can copy. One team built a robot with folding bat wings.',
    source: 'University of Illinois · Bat Bot',
    url: 'https://experts.illinois.edu/en/publications/bat-bot-b2-a-biologically-inspired-flying-machine/',
    practice: {
      clue: 'A robot must clear at least 4 hoops using at most 8 energy points. Wing A clears 4 with 7 points. Wing B clears 5 with 10.',
      question: 'Which wing meets both goals?',
      choices: ['Both wings', 'Wing A only', 'Wing B only'],
      answer: 1,
      why: 'A clears enough hoops and stays under budget. B would have to save at least 2 energy points.',
    },
  },
} satisfies Record<string, Profession>

export type Job = keyof typeof professions
export const jobs = Object.keys(professions) as Job[]
export const jobFor: Record<ChallengeId, Job> = {
  forest: 'wildlife', savanna: 'motion', meadow: 'city',
  alpine: 'robotics', outback: 'movement', river: 'fish',
}
