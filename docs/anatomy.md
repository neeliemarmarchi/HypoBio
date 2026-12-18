# Anatomy in HypoBio

## Try a comparison

Open **Animal anatomy** in Forest flight. On the squirrel, choose **Close-up → Wrist support**. Follow the turquoise cartilage from the front paw toward the edge of the membrane. Move **Reveal** to see the same spot on the animal’s outside.

[![Squirrel wrist with the styliform cartilage marked behind the front paw.](../screenshots/10-squirrel-wrist.png)](../screenshots/10-squirrel-wrist.png)

Choose **Back to pair**. Open the bat’s **Close-up → Thumb**. Find the small thumb, then trace the two fingers that run close together at the front of the wing. Can you find the other two long fingers?

[![Bat wing with the short thumb and long finger bones.](../screenshots/11-bat-thumb.png)](../screenshots/11-bat-thumb.png)

Choose a region to center it again after dragging. With a keyboard, focus the enlarged drawing and use the arrow keys to move around. **Hide label** clears the pointer while you inspect the tissue beneath it.

## What the drawings show

Each [pose](../src/landmarks.ts) follows the original artwork. The three layers share a scale and position within each animal. Across the pair, each animal is sized to fit the panel. The diagrams use approximate positions and selected structures. Joint angles, proportions and the number of ribs, vertebrae, teeth or visible toes are illustrative. In a side view, some structures overlap or are left out.

The **Bones** layer shows selected bones in ivory, with dimmer structures farther from the viewer. **Muscles** shows groups of fibres in red with pale tendons. Some underlying supports remain visible, especially in the bat wing. The same skeleton appears in the illustrated exam in Animal Care. All artwork is drawn locally from the original animal illustrations and [drawing code](../src/anatomyArt.ts).

The game simulates whole-body motion. Moving a label, changing the layer or opening a close-up has no effect on a run. **Test one trait** uses hypothetical changes to the model. It cannot measure the force of a specific muscle in a real animal.

## References for the drawings

| Structure | What to look for | Reference |
| --- | --- | --- |
| Skull and jaw | Compare the positions of the eye socket, muzzle and lower jaw. | [Smithsonian National Museum of Natural History](https://naturalhistory.si.edu/education/teaching-resources/featured-collections/how-read-mammal-skull) |
| Shoulder and foreleg | Follow the shoulder blade to the upper arm and elbow. | [University of Minnesota, carnivore forelimb](https://vanat.ahc.umn.edu/carnLabs/Lab03/Lab03.html) and [Hudson and colleagues, cheetah forelimb](https://pmc.ncbi.nlm.nih.gov/articles/PMC3077521/) |
| Hind limb | Find the thigh, knee and ankle. Compare how muscle narrows into tendon. | [University of Minnesota, pelvic limb](https://vanat.ahc.umn.edu/carnLabs/Lab07/Lab07.html), [hare anatomy](https://pmc.ncbi.nlm.nih.gov/articles/PMC2100287/) and [kangaroo muscle and tendon anatomy](https://pmc.ncbi.nlm.nih.gov/articles/PMC2408984/) |
| Flying squirrel | A wrist cartilage supports the edge of the gliding membrane. | [Thorington, Darrow and Anderson, Journal of Mammalogy](https://doi.org/10.2307/1382860) |
| Bat | Four elongated fingers support the wing, leaving a short thumb free. | [Smithsonian, Bat Facts](https://www.si.edu/spotlight/bats/batfacts) and [University of Illinois, How Do I Compare to a Bat?](https://www.igb.illinois.edu/sites/default/files/uploads/How%20Do%20I%20Compare%20To%20A%20Bat.pdf) |
| Gazelle and bharal | Two principal toes support a split hoof. The horns have a bony core. | [St. George’s University, comparative anatomy](https://catalog.sgu.edu/courses/biol-303/syllabus) and [University of Michigan, horns and antlers](https://animaldiversity.org/collections/mammal_anatomy/horns_and_antlers/) |
| Emu | Compare the reduced wing with the long leg and three forward toes. | [Emu wing development](https://pmc.ncbi.nlm.nih.gov/articles/PMC5168868/), [emu pelvic limb anatomy](https://pmc.ncbi.nlm.nih.gov/articles/PMC4277488/) and [Smithsonian’s National Zoo](https://nationalzoo.si.edu/animals/emu) |
| Capybara | Compare the four front toes with the three hind toes and look for the partial webbing. | [Buffalo Zoo](https://buffalozoo.org/animal/capybara/) |

The [outline test](../tests/atlas-check.spec.ts) samples the mapped limb, finger, spine, face and tail segments against the original silhouettes. The [viewer tests](../tests/atlas.spec.ts) check drawing, zoom, panning, phone layouts and the return to a trial. These checks verify alignment and behavior. They do not establish anatomical accuracy for an individual animal.
