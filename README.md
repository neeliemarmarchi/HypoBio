<h1><img src="branding/hypobio-logo.png" alt="HypoBio" width="420"></h1>

**Remix nature. Test the limits.**

[Play HypoBio in your browser](https://neeliemarmarchi.github.io/HypoBio/) · [Download the five-slide pitch (PowerPoint)](https://raw.githubusercontent.com/neeliemarmarchi/HypoBio/main/SIChallenge/HypoBio%20-%202027%20AI%20Illinois%20Challenge%20Pitch.pptx)

Predict how animals will move across six landscapes. Race with 18 animals and unlock five more in two-player championships. Change one condition, run the experiment, and use the results to explain what happened.

[<img src="screenshots/00-ravine-leap-settings.png" alt="Ravine leap showing the snow leopard and bharal jump paths beside the controls. The ravine is 8.5 m wide, Higher ledge is selected, and the takeoff angle is 38 degrees." width="820">](screenshots/00-ravine-leap-settings.png)

*Ravine leap with an 8.5 m gap, the Higher ledge terrain, and a 38° takeoff angle. Both animals miss in this simulation.*

## Learning in action

| Predict and test | Connect anatomy to performance |
| --- | --- |
| <img src="screenshots/01-choose-a-prediction.png" alt="The player predicts Bat only and sets the target height to 4.50 metres." width="230"> | <img src="screenshots/04-inspect-anatomy.png" alt="The Bones view labels the squirrel's gliding membrane and the bat's wing fingers." width="420"> |
| Pick an outcome and change one setting. | Explore how body structures help animals glide or fly. |

[See all six forest experiment screenshots](screenshots/README.md) · [Get the running jaguar icon](public/jaguar-run.svg) · [Get the HypoBio logo](branding/hypobio-logo.png)

## Two-player race

Play on one screen. **Win three races to become champion.** Each win fills one paw on the scoreboard.

1. Pick two animals. Player 1 chooses the event by picking first. Player 2 can choose any eligible animal, including the same species.
2. Select **Draw a terrain**. Both players get the same course. Easy, Moderate and Hard are equally likely. Skip the shuffle or use reduced motion for an instant reveal.
3. Choose an age, body profile and technique for each animal. These settings are hypothetical. Select **Start race**. The first animal to reach the goal wins. Ties and two misses earn no point.
4. Choose **Next round**, or let the losing player **Try a comeback**. Change one setting and compare the results with the original paths. Practice and slow replay leave the score alone.

**Try it on short grass.** At 100% effort, the hirola finishes 25 m in 2.95 s and Grévy’s zebra takes 3.08 s. In the comeback, change only the zebra’s effort to 120%. Its time drops to 2.81 s. What stayed the same?

### Championship rewards

Start with 18 animals. Both players can use each new species. Open the trophy row under the animal choices to see progress. The [championship](src/championship.ts) saves the current score and completed title count in this browser, separately from solo progress. With storage blocked, progress lasts for the session.

| Titles earned | New choice and field source | Event |
| --- | --- | --- |
| 1 | [Red panda](https://nationalzoo.si.edu/animals/red-panda) | Land race |
| 3 | [Maned wolf](https://nationalzoo.si.edu/animals/maned-wolf) | Land race |
| 5 | [Sunda pangolin](https://pangolinsg.org/portfolio/sunda-pangolin/) | Land race |
| 7 | [Clouded leopard](https://nationalzoo.si.edu/animals/clouded-leopard) | Ravine leap |
| 10 | [Okapi](https://animals.sandiegozoo.org/animals/okapi) | Land race |

[See the championship finish](screenshots/07-championship.png) · [See the one-setting comeback](screenshots/08-comeback.png) · [Bonus animal illustrations and prompts](docs/race-art.md)

### Six species in the starting roster

| Event | Species and conservation sources |
| --- | --- |
| Land race | [Hirola](https://www.hirolaconservation.org/hirola-facts/) and [Grévy’s zebra](https://nationalzoo.si.edu/animals/grevys-zebra) |
| Ravine leap | [Walia ibex](https://doi.org/10.2305/IUCN.UK.2026-1.RLTS.T3797A287341240.en) |
| River crossing | [Giant otter](https://www.otterspecialistgroup.org/otter-species/giant-otter-pteronura-brasiliensis/) and [Galápagos penguin](https://galapagosconservation.org.uk/species/galapagos-penguin/) |
| Forest flight | [Rodrigues flying fox](https://animals.sandiegozoo.org/animals/rodrigues-flying-fox) |

Pick a species to see its native habitat, conservation status and a source. These animals share the game’s courses for comparison. [The race data](src/raceSpecies.ts) keeps hypothetical mass and movement settings separate from the animal facts.

## GitHub Pages

The deployment workflow builds the game for this repository’s GitHub Pages URL. It uses the in-browser rule-based coach, so it needs no API key. For initial setup, a repository administrator can choose **Settings → Pages → Source → GitHub Actions**, then run **Deploy HypoBio** from the **Actions** tab. After that, pushes to `main` publish new builds automatically.

If Pages is set to **Deploy from a branch**, GitHub can briefly serve the source files during an update. The game waits for the playable build and opens it automatically. **Reload game** requests a fresh copy while keeping your saved progress.

## Run it

Use Node.js 22.12+ and npm. From this folder, run:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The simulation, illustrations, fonts, replay and rule-based coach run without a model key.

Use **Color palette** beside the speaker to switch between green and black, blue and yellow, pink and white, or teal and orange. The browser saves the palette separately from progress. The [color variables](src/palettes.css) control the interface while the animal illustrations and environments keep their natural colors.

Use the speaker beside **Progress** to mute or enable the button pops and quiet two-note chime. [sound.ts](src/sound.ts) creates both locally using Web Audio. The browser remembers your choice. A new correct prediction earns a brief [confetti burst](src/confetti.ts) beside the message. Reduced motion keeps the checkmark without the animation. Replays and saved results skip both effects.

For AI coaching, copy `.env.example` to `.env`, set `COACH_API_KEY`, and restart Vite. `COACH_ENDPOINT` is the full URL of a Chat Completions-compatible endpoint that accepts JSON responses. `COACH_MODEL` selects the model. The server sends predictions, settings, numerical outcomes, assumptions and cited facts. Only explanatory text returns to the coach panel. A missing key, timeout or invalid response selects the labeled rule-based explanation.

## Explore the six challenges

Choose a landscape at the top of the page. The game uses five regions, with the Americas represented by a northern forest and a South American wetland.

| Region | Challenge | Pair | Change the terrain |
| --- | --- | --- | --- |
| Americas · North | Forest flight | Northern flying squirrel and big brown bat | Launch from level ground, a ridge or a hollow. |
| Africa | Savanna sprint | Cheetah and Thomson’s gazelle | Compare grassland, loose sand and an uphill trail. |
| Asia | Ravine leap | Snow leopard and bharal | Compare rock, ice and a higher landing ledge. |
| Europe | Meadow dash | Red fox and European hare | Try short grass, soft mud or a hill. |
| Oceania | Outback bound | Red kangaroo and emu | Change hard earth to sand or a slope. |
| Americas · South | River crossing | Jaguar and capybara | Swim in still water, upstream or downstream. |

**Animal profiles** lets you select an age and sex independently for each animal. Reference selects the baseline mass. Female and male select two example individuals with different masses. Juveniles use 85% of adult length and 72% effort. Older adults use 84% effort. These are hypothetical presets. The model applies physical traits to motion. A result cannot establish which sex or age group performs better in nature.

**Progress** counts completed challenges, runs and correct predictions for this browser. Replays and unfinished attempts do not count. Each pair retains its two most recent settings, predictions and outcomes in local storage. The solver reconstructs these paths when you revisit a challenge. Resetting the controls preserves your record. If local storage is unavailable, progress lasts for the current visit.

[Challenge data](src/challenges.ts) contains the hypothetical individual masses, terrain effects and movement parameters. [Field notes](src/fieldFacts.ts) cite each animal fact and appear in the Field guide. On timed courses Rapier applies a forward push and speed-dependent resistance along the trail or river. Ground or water supports the animal. Hills add a backward gravity component. A swim uses speed relative to the current. A leap uses a fixed launch angle and takeoff speed followed by gravity. The body must clear the far lip within three seconds. Lanes are separated visually for comparison, and half-second dots show changes in pace.

**Who uses this number?** opens a short [career question](src/careers.ts) under the animal profiles or two-player results. Try Forest flight twice, increasing only the squirrel’s mass multiplier to 1.5× for the second run. As a wildlife biologist, could you fit both recorded heights into one landing zone? Exploring a job is optional and leaves the score unchanged.

## Animal Care

In Forest flight, put the target at 8 m and run with the starting profiles. Choose **Animal Care** below the arena. Tap each numbered sign to highlight a body region, select one of three explanations and choose **Watch care**. Pause, jump between stages or replay. With reduced motion the player advances one step at a time. If both animals miss, switch animals at the top. **Back to experiment** keeps the result, trace and progress.

The [case data](src/careCases.ts) separates the recorded endpoint from the fictional observations. The solver cannot tell whether an animal was injured. The first story depends on how the attempt ended. **Try another case** cycles through three interpretations of the same run, with new clues for each. A possible injury brings in trained professionals. Short rests and steady movement use observation from a distance. The [illustrations](src/careArt.ts) use the same anatomical landmarks as the viewer. The monitor and dressing are symbols, and the skeleton shows reference anatomy. The [page](src/care.ts) keeps the quiz and animation separate from the solver, coach and saved scores.

The [University of Illinois Wildlife Medical Clinic](https://vetmed.illinois.edu/wildlife/time-to-triage/) describes observation, clinical checks and assessing movement during recovery. The [Wildlife Center of Virginia](https://www.wildlifecenter.org/help-advice/sick-and-injured-wildlife) and [CDC](https://www.cdc.gov/rabies/prevention/bats.html) inform the safety reminders. Children should keep their distance and tell an adult.

## Animal anatomy

Open **Animal anatomy** beneath any arena. Pick **Outside**, **Muscles** or **Bones**. The numbered points pulse once in sequence when you switch layers, unless your device requests reduced motion. Drag **Reveal** to compare layers, then select a numbered point or its matching label. Each of the 24 [anatomy notes](src/anatomyNotes.ts) links to a source. The [landmarks](src/landmarks.ts) locate selected movement structures in simplified diagrams.

After an experiment, **Test one trait** reruns one animal from the last completed run. Try a 4 m target in the forest. Compare the squirrel at 50%, 100% and 150% membrane area. It can miss both below and above the zone. Use the arrow keys for small steps, Home or End for the extremes, and Escape to close.

The [trial](src/traitLab.ts) varies effective membrane area, the bat’s maximum wing force, takeoff speed, running push or paddling force. All changes are hypothetical. Rapier calculates the whole animal’s movement. It cannot single out a bone or muscle as the cause of a win in nature. The trial leaves both recorded paths, predictions, controls, progress and the coach’s evidence intact.

### Connect anatomy to race performance

Run **Savanna sprint** with its starting settings. Open **Animal anatomy**, choose **Long hind legs** under the cheetah and select **Compare terrains**. Try **120% leg push**. On the uphill trail, the cheetah goes from 44.73 m at the time limit to finishing 48 m in 3.74 s. On loose sand it still falls 1.77 m short. Try **130%** to find out whether it finishes on sand. Choose **Watch race** on any row to compare the new paths with the faint 100% traces.

The [terrain comparison](src/terrainLab.ts) repeats the last run on three surfaces. Each row compares the same animal at 100% and at the selected percentage on that surface. The other animal keeps its original traits. The slider starts at 120% unless you already changed this animal in **Test one trait**. Times show finishes and distances show unfinished races. Flights and jumps show final height, or distance traveled for a fall or timeout. The anatomy notes explain which structures relate to the modeled trait and which effects the model leaves out.

## How the forest flight works

- [model.ts](src/model.ts) runs two independent Rapier worlds with the same conditions at **120 fixed steps per second**. Both animals launch horizontally. The first recorded overlap with the target, tree or ground ends a flight. Target contact takes priority where the target meets the trunk. Flights time out after 8 s.
- The squirrel receives lift perpendicular to its air-relative velocity and drag against it. Both scale with airspeed squared and deployed area. The bat steers toward the target with powered lift and forward thrust, limited to 16 m/s² of combined wing acceleration and a requested climb speed of 2.3 m/s. These aerodynamic coefficients and controller limits are hypothetical.
- [science.ts](src/science.ts) keeps the evidence, assumptions and numerical model constants together. At size factor `s` and mass multiplier `m`, squirrel mass is `0.0927 × s³ × m` kg and estimated membrane area is `0.0154 × s²` m². This assumes constant density and unchanged proportions before applying the independent mass adjustment.
- The baseline combines measurements from several studies. In the 12 m, still-air trial, the modeled squirrel travels **1.978 m forward per metre lost**, close to the field benchmark of **1.98**. This checks one whole-flight ratio. Individual flights and animals vary. [Vernes (2001)](https://doi.org/10.1644/1545-1542(2001)082%3C1026%3AGPOTNF%3E2.0.CO%3B2)
- [scene.ts](src/scene.ts) projects metres to pixels using the same scale on both axes. It draws each recorded position and force, including during quarter-speed replay. The illustrations are enlarged for visibility. [evidence.ts](src/evidence.ts) compares the numerical records. [coach.ts](server/coach.ts) handles the model request.

The Field guide cites each measurement beside its value. The reference mass, launch-speed measurements and effective wing-area estimate come from [Bahlman et al.](https://doi.org/10.1098/rsif.2012.0794). The representative 15 g bat uses the midpoint of the reported adult means. [Chiu et al.](https://doi.org/10.1242/jeb.044818) The wing anatomy and powered-flight description follow the [National Park Service](https://www.nps.gov/subjects/bats/how-bats-fly.htm). The solver applies fresh forces each step as described in the [Rapier guide](https://rapier.rs/docs/user_guides/javascript/rigid_body_forces_and_impulses/).

## 60-second demo

| Time | Action |
| --- | --- |
| 0–10 s | Leave the target at 4 m. Predict **Both animals** and run. |
| 10–25 s | Read both results. The squirrel finishes around 3.7 m, within the 1.1 m tall target zone. |
| 25–40 s | Move only target height to **8 m**. Predict **Bat only** and run again. Follow the faint first paths. The squirrel repeats its glide and misses the raised target. |
| 40–50 s | Turn on **Force arrows** and choose **Slow replay**. Watch how the bat steers toward the higher zone. |
| 50–60 s | Select **Why did this happen?** Compare the two recorded heights, then try the coach’s one-condition follow-up. |

**Terrain demo.** Open Ravine leap and set the width to 8.5 m. Predict and run on bare rock. Change only the terrain to Higher ledge. The snow leopard follows the same path but misses the higher edge. Open Progress to see the two outcomes.

## Verify or extend

Run `npm test` for calibration, repeatability, scaling, replay sampling, terrain, profiles, progress, endpoint payload and fallback checks. Run `npx playwright install chromium` once, then `npm run test:browser` for keyboard, all six challenges, saved progress and 360 px browser tests. An installed Chrome can be used with `PW_CHANNEL=chrome npm run test:browser`. The model endpoint integration test uses a deterministic test double.

Build with `npm run build` and serve the production client and coach locally with `npm run preview`. The build also emits the self-contained Sites Worker at `dist/server/index.js`. Set the same coach variables in the hosting environment to enable AI there. To tune a classroom experiment, start with the initial settings and slider ranges in [settings.ts](src/settings.ts).
