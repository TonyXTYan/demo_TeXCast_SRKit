# Private review guide

## Choose a view

| File | Use |
| --- | --- |
| `SRKit-Gravity.mp4` | Watch the fixed, silent film at 1280 × 720, 30 fps. |
| `SRKit-Watch.html` | Play the recorded film and pause into its matching native scene. The live orbit follows after the film ends. |
| `SRKit-Native.html` | Open the original two-step TeXCast deck. |
| `SRKit-Gravity.html` | Open the full-size interactive TeXCast scene in a browser. Pause to explore, reset or resume. |
| `SRKit-Gravity.pdf` | Compare the initial state with the arrival without motion. |
| `SRKit-Arrival.png` | Use the arrival as a still or poster. |
| [Visual transcript](transcript.md) | Read the sequence, the final clock readings and the model assumptions. |

## Compact player

Show a visible full-size link beside or below the player on desktop and mobile. Link separately to the interactive HTML. Keep both available while paused. At narrow widths the on-screen numbers are small. A caption associated with the video using `aria-describedby` can convey the result without requiring fine print.

> Two ships compare light clocks at 0.90 c. The Blue ship then accelerates and brakes at 1 g. The trip takes 19.93 years aboard and 28,377.54 years on Earth.

For a handoff from a video player, pause the video first. The HTML accepts a `?t=` parameter in **scene seconds** from 0 to 39.3 for the film, and on from there for the live orbit, up to a day. TeXCast includes an initial setup frame in the movie. For displayed frame number n counted from zero, use `min(39.3, max(0, (n−1)/30))`. Opening directly at `?t=20.57` shows the overtake. Playback and edits in the HTML are local to that page. For reduced motion, offer the still, transcript and paused HTML with manual stepping.

## Interpretation

- The two opening diagrams compare simultaneous events in different frames. In the cockpit, the two Seen by Blue readings come from earlier emission events.
- The changing rate label measures simulated time per screen second. Time dilation is obtained by comparing clocks in a specified frame.
- The 1 g trajectory ends at rest 180 km from the centre of SGR 1806−20. It leaves the star's pull out. The live version then shows a free orbit in the star's field. The ship and its clock are not to scale with the star.
- The sky is one map from start to end: measured stars where Earth can see them, a model of the Galaxy for the rest. At the destination every star is a model star. Positions and aberration follow the changing observer. Stellar motions over the journey are omitted.

Keep the [catalogue attribution and data terms](GALAXY.md) accessible with the media. The [build guide](README.md), [surface model](MAGNETAR.md) and [sky projection](LENS.md) give details for review.
