# The SR showcase: an overhaul proposal

**Built (14 Dec 2026):** hook 1, "How far could you go in one lifetime?", with the ride going past the
centre of the Galaxy and ending at Andromeda (see the slide table and "The route" in README.md). The
energy slide was cut; the distance ladder opens and closes the talk. The rest of this file is the
proposal as written before, kept for the reasons behind it.

A proposal, not a plan: nothing here is built yet. It looks at the 15 slides as they stand, then
proposes one hook the whole talk hangs on, an arc with one idea per slide, a visual language, and
what TeXCast would need for it.

## What the current 15 slides do

**What lands**

- *Fly into the stars* (8) and *Across the Galaxy* (9): real stars, real numbers, and a picture
  that changes as you watch. This is the part people will remember.
- *All of spacetime in a diamond* (11): the squeeze is a genuine reveal, best of all on the slider.
- *One ride, four charts* (7): the morphs are striking, and they show that a chart is a choice.
- The light clock (2): one idea, simply drawn, with a slider that makes it felt.

**What is flat**

- The title says "Everything moves at the speed of light", but nothing asks a question, so the
  audience has nothing to hold on to. The payoff (14) comes after a detour into energy (13), when
  the talk has already peaked on the Penrose diamond.
- Slides 3 to 5 are three abstract geometry slides in a row (interval, simultaneity, rapidity)
  before anything happens to anyone. The first moment of wonder is slide 8.
- *Speeds don't add* (5) and *Mass is energy at rest* (13) are good on their own but serve no
  thread here.
- Four charts in one slide (7) is a lot for a general audience: two would carry the point.
- The spacetime slides share one generic dark backdrop; it carries no meaning, while the sky
  slides' backdrop is the physics itself.

**Pacing**: heavy, heavy, heavy, then a run of spectacle, then two endings (the diamond and the
four-velocity). One climax, placed late, would serve better.

## Three hooks

A hook is one line the opening sets up, every part comes back to, and the ending pays off.

1. **"How far could you go in one lifetime?"** The opening asks it over the night sky. The
   obvious answer (nowhere: the stars are hundreds of light-years away and nothing outruns light)
   is the setup. Time dilation is the loophole; the twins are the price; flying and the Galaxy
   are the answer (across it in 22 years). Then the turn: you can go anywhere, but home moves on
   without you, and the Penrose diagram shows why you can never come back to the same world.
   The ending returns to the opening sky. *Restructures*: the journey becomes the spine; geometry
   slides are cut to what the journey needs.
2. **"You are always moving at the speed of light, mostly through time."** The opening claims it
   as a paradox (we are sitting still). Each part spends some of that motion: the light clock
   shows moving clocks run slow, the twins show the straight path keeps the most time, the sky
   shows what spending it on space looks like. The ending is the four-velocity hyperbola: the
   claim was literally true. *Restructures*: the four-velocity moves to the climax, energy goes,
   the Penrose diamond becomes the last stop before the reveal.
3. **"Even forever has an edge."** The opening shows light that never catches a ship (today's
   slide 10) as a riddle. The talk builds the tools (spacetime, simultaneity, the twins, the
   flight) and ends on the diamond, where infinity is a line you can point at. *Restructures*:
   the most abstract of the three; best for a physics audience, harder to hold a general one.

**My pick is the first.** It is a question anyone can hold, the answer is surprising twice
(yes, across the Galaxy; and no, you can't come home), and every slide we already have answers
part of it. The second hook still fits inside it as the final reveal ("and here is why").

## The arc for hook 1 (one idea per slide)

1. Cold open, the night sky: "How far could you go in one lifetime?"
2. The rule: nothing outruns light. The nearest star is 4.2 years away even for light; the
   Galaxy, 100,000. It looks hopeless.
3. The loophole: a clock made of light. Moving clocks run slow.
4. How slow: γ, on a slider. It starts gently and then runs away.
5. The price: the twins to Proxima. The straight path is the longest.
6. "Now" isn't shared: when you are out there, "what is home doing now?" has no single answer.
7. Fly: what you would see on the way (the sky at 0.5, 0.9, 0.99, 0.999 c).
8. The answer: across the Galaxy in 22 years on board.
9. The turn: 100,002 years at home. What you left is gone.
10. Light that never catches you: a horizon follows you.
11. All of spacetime in a diamond.
12. Your whole ride in the diamond: you and home, and why there is no going back.
13. The reveal: you were always moving at the speed of light, and you spent it on space.
14. Close on the opening sky, as it would look when you got back; credits.

## Visual language

- **Two worlds, one hand-off.** The sky is "what you see"; the spacetime diagram is "what is
  true". Every move between them is one carried scene: the sky narrows to the ship's point, which
  becomes the ship on the diagram, and back. Never a cut.
- **Colours never change meaning**: home, ship, light, "now" and invariants keep their colours
  from slide 2 to the end.
- **Backdrops carry information or stay black.** No decorative glows: on the spacetime slides,
  a faint rest grid; on the sky slides, the stars as they are.
- **One control per slide at most**, and only where moving it is the point (γ, the squeeze, speed).
- **The hook is visible**: a small odometer of ship time and home time that appears from the
  twins onward and runs to the end, so the audience watches the gap grow.

## What TeXCast would need

- Per-key durations within one step (gap 12), so a slow glide and a quick switch can share a step.
  *(Possible already: write `at=` twice for the step, each with its own `duration`.)*
- A carried hand-off between two different components (sky to diagram), not only between two of
  the same kind.
- A persistent overlay across slides (the odometer), with its values tweened per step.
- Rehearsal timing in the presenter window: time per slide against a target.
- Number checks as a built-in step: a script that checks the numbers in the source against the
  physics engine before a build counts as passing (the showcase does this by hand in numbers.js).
