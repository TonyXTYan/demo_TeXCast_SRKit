# Private review guide

## Choose a view

The current 42-second live HTML and its periapsis poster are the review artifacts. Existing earlier MP4, Watch and PDF recordings are not synchronized with this revision. The recorded options below refer to newly generated matching files only.

| File | Use |
| --- | --- |
| `SRKit-Gravity.mp4` | Watch the fixed, silent film at 1280 × 720, 30 fps. |
| `SRKit-Watch.html` | Play the recorded film and pause into its matching native scene. The bound orbit and the two matched clocks continue after the film ends (requires a newly rendered matching recording). |
| `SRKit-Native.html` | Open the original two-step TeXCast deck. |
| `SRKit-Gravity.html` | Open the full-size interactive TeXCast scene in a browser. Pause to explore, reset or resume. |
| `SRKit-Gravity.pdf` | Compare the initial state with the arrival without motion. |
| `SRKit-Arrival.png` | Use the arrival as a still or poster. |
| [Visual transcript](transcript.md) | Read the sequence, the final clock readings and the model assumptions. |

## Compact player

Show a visible full-size link beside or below the player on desktop and mobile. Link separately to the interactive HTML. Keep both available while paused. At narrow widths the on-screen numbers are small. A caption associated with the video using `aria-describedby` can convey the result without requiring fine print.

> Two ships compare light clocks at 0.90 c. The Blue ship then accelerates and brakes at 1 g. The trip takes 19.93 years aboard and 28,377.54 years on Earth.

For a handoff from a freshly rendered, matching 42-second video (not the earlier recording), pause the video first. The HTML accepts a `?t=` parameter in **scene seconds** from 0 to 42. TeXCast includes an initial setup frame in the movie. For displayed frame number n counted from zero, use `min(42, max(0, (n−1)/30))`. Opening directly at `?t=20.57` shows the overtake. Playback and edits in the HTML are local to that page. For reduced motion, offer the still, transcript and paused HTML with manual stepping.

## Interpretation

- The two opening diagrams compare simultaneous events in different frames. In the cockpit, the two Seen by Blue readings come from earlier emission events.
- The changing rate label measures simulated time per screen second. Time dilation is obtained by comparing clocks in a specified frame.
- The 1 g trajectory ends at rest one astronomical unit from SGR 1806−20. A supported attitude turn and finite tangential burn enter a local Schwarzschild bound orbit. The 100 km label describes the actual periapsis. The foreground ship is illustrative, not to scale. Only Blue proper time and the matched far clock continue. See ORBIT.md.
- The band across the sky maps smoothed counts of selected OGLE stars. Star positions and aberration follow the changing observer. Stellar motions over the journey are omitted.

Keep the [catalogue attribution and data terms](GALAXY.md) accessible with the media. The [build guide](README.md), [surface model](MAGNETAR.md) and [sky projection](LENS.md) give details for review.
