# Showcase v2: the storyboard

The first showcase ([`../showcase/`](../showcase/)) stays as it is. This is a second telling of the
same story, "How far could you go in one lifetime?", reworked to flow the way a 3Blue1Brown or
Veritasium video does. It reuses most of the first version's scenes; what changed is the order,
what each slide is for, and how little text sits on screen.

## What those videos do, and what we take from them

1. **They open on a question you already have an answer to, and ask you to commit to it.**
   "Pause and guess." Once you have guessed, you want to know whether you were right. Here:
   *could you reach Andromeda in your lifetime?* with three answers on screen and a show of hands.
2. **The gut answer is wrong, and they say so early.** The rest of the video is "how can that be?"
   Here the second slide gives the answer straight away (yes, in 28.6 years, with no faster-than-light
   tricks) and puts it next to the fact that makes it look impossible (light takes 2.5 million years).
   The talk is then one long resolution of that clash.
3. **Every scene answers the question the last one raised, and ends by raising the next.** No slide
   exists because the topic is in a syllabus. Each slide here ends with its hand-off question in the
   caption (in amber), and the next slide's title is that question. Spacetime "now", charts and
   four-velocity, which the first version taught for their own sake, are used only where the story
   needs them, or cut.
4. **One picture at a time, built on screen, with words kept to a subtitle.** A video's narration
   carries the detail; the screen carries one idea. Each slide here is one full-bleed live scene with
   a one- or two-sentence caption per step along the bottom, like a subtitle. The full narration is in
   the speaker notes, which are public on the site as a reading guide.
5. **A picture you learn to read once and that keeps coming back.** Here the distance ladder (distance
   across on a log scale, years up) opens the talk with a single impossible-looking dot and closes it
   with the curve that reaches the dot.
6. **Name an idea after the viewer has it.** Rapidity is shown as an angle that keeps adding before it
   gets its name; the horizon is seen before it is named.
7. **Real numbers and a person in the story.** Every number is SR Kit's; the traveller is "you".
8. **A twist near the end that changes how the start reads.** You can reach anywhere, but you can
   never come back to the same "now": the twins, then the horizon and the Penrose diamond show that
   the universe you left goes on without you, and part of it you will never hear from again.
9. **Alternate wonder and explanation.** Explanation (clock, road, speed), then spectacle (the sky,
   the trip), then explanation (twins), then wonder (horizon, diamond), then the payoff.

## The chain of questions

| # | Title (the question it answers) | Scene | What it shows, one idea per step | The question it ends on |
|---|---|---|---|---|
| 1 | Could you reach Andromeda in your lifetime? | the real sky facing Andromeda | the smudge is a galaxy of a trillion stars, 2.5 million light-years away; the question; three answers to pick from | (the guess) |
| 2 | Yes: in 29 years | the distance ladder | light's line never gets past a few dozen light-years in a lifetime; Andromeda is 2.5 million years away for light; and yet here is you, there in 28.6 years, at an ordinary 1 g | How can your clock read 29 years for a trip that takes light 2.5 million? |
| 3 | How can a clock run slow? | the light clock | a clock made of light; the same clock passing at 0.6 c ticks 4 times to our 5; the triangle gives gamma | How does the trip look to you, whose clock seems normal? |
| 4 | How far is it, for you? | the road to Andromeda, as the Galaxy measures it and as you do | at rest the road is 2.5 million light-years; at 0.9 c and 0.99 c it is shorter by gamma; halfway, at gamma 1.3 million, the rest of it is 0.97 light-years, the same for any destination at 1 g | To get gamma of a million you must get within 0.09 mm/s of light. Can a rocket? |
| 5 | How do you get that fast? | boosts of 0.5 c drawn as hyperbolic angles | speeds stall below c, but the angles (rapidities) add; at 1 g you add 1.03 of rapidity a year, for ever, so gamma doubles every 0.67 years | What would you see out of the window? |
| 6 | What would you see? | the real sky at 0, 0.5, 0.9, 0.99 and 0.999 c | aberration crowds the stars ahead, Doppler turns them blue, then they dim into the ultraviolet | Let's go. |
| 7 | Let's go: the long way round | the sky and a map of the route, together | out at 1 g to the centre of the Galaxy, through it at 0.51 c while turning 119 degrees, on to Andromeda: 48.1 years on board, 2.54 million in the Galaxy | Why did you age 48 years and the Galaxy 2.5 million? From your seat, the Galaxy moved, not you. |
| 8 | Who really aged? | the twins' round trip to Proxima, with the ship's "now" | the trip and both clocks; your "now" lines while you push away: home's clock seems to freeze; while you turn round they swing, and home's clock races years ahead; the straight path is the longest | What if you never stop pushing? |
| 9 | What if you never stop? | the ship holding 1 g for ever, with home's flashes | the first flashes catch you; any sent after 0.97 years never will; a horizon follows you | Where does that line go? What does "for ever" look like? |
| 10 | What does for ever look like? | the same picture, squeezed into a Penrose diamond | squeeze light's coordinates; all of spacetime fits a diamond; your ride ends on its edge, and the light that ends with you is the horizon | So, how far could you go? |
| 11 | So, how far could you go? | the distance ladder again | the curve that reaches the dot from slide 2: ten times further every 4.46 years on board; the long way round, 48.1; there and back, 57 years for you and 5 million for home | |
| 12 | (close and credits) | the sky facing Andromeda again | "As far as you like. Just not back to the same now." | |

## Visual language (kept from the first version, tightened)

- **Every slide is one full-bleed live scene** behind the LaTeX, with the title at the top and a
  subtitle-style caption at the bottom; no side panels of text.
- **Colours never change meaning**: light amber, you and anything moving cyan, home green, "now"
  magenta, invariants violet. The hand-off question at the end of each slide is set in amber too.
- **Backgrounds carry information or stay dark**: the real sky, the rest grid of a spacetime diagram,
  the ladder's own axes. The scenes' decorative off-centre glow is gone.
- **Scenes of the same kind carry over** from slide to slide (TeXCast carries a backdrop of the same
  kind), so the sky keeps flying from slide 6 into 7, and the spacetime diagram runs on from the twins
  through the horizon into the diamond.
- **Labels on the pictures are LaTeX** (`\Label`), and every number on screen is checked against SR
  Kit by `numbers.js`.

## What was cut from the first version, and why

- *Spacetime has a shape*, *"Now" depends on how you move*: the "now" idea moved into the twins slide,
  where it is the answer to a question the audience is actually asking.
- *One ride, four charts*, *The whole ride in one diamond*, *Everything moves at the speed of light*:
  good on their own, but each is a detour from the question. They stay in the first version.
- The two route slides became one.
