# AGENTS.md

@.ai/coding-workspace.md
@.ai/user_profile.md

Notes for coding agents (Claude Code reads this through `CLAUDE.md`). `README.md` has the lessons, the build, how the pieces fit and the related repositories; `showcase/README.md` covers the talk.

- A first course in special relativity built with SRKit (`vendor/SRKit`) and TeXCast (`vendor/TeXCast`), both git submodules. Run `git submodule update --init` after cloning.
- Branches: `main` is published to GitHub Pages (https://tonyxtyan.github.io/demo_TeXCast_SRKit/) on every push; `showcase/<name>` branches get previews. Work on a branch; nothing is pushed or merged to `main` until Tony says it is ready. He has said the course merge waits until SRKit's docs and gravity module are in (15 Dec 2026).
- The Navigator pages and `srkit-views.js` still come from `vendor/SRKit/navigator/` at the pinned SRKit commit. SRKit's `main` no longer has that folder (it moved to `TonyXTYan/demo_SRKit_Navigator` on 15 Dec 2026), so moving `vendor/SRKit` to SRKit's `main` breaks `build.sh` until the Navigator comes from its own repository (prepared on the branch `claude/navigator-repo-2026-12-15`).
- `./build.sh` must pass, with `-S`: no text or figure may overflow its slide. Figures must stay deterministic (CI compares them).
- Every number the slides quote comes from SR Kit (`showcase/numbers.js` checks the talk's). Say when a claim is inferred rather than tested. SRKit's gravity module is "a gravity patch to SR, not GR" (Tony): never call it general relativity.

## Writing and decision records

- Write docs, comments and other text in British English.
- Settled decisions go in `.ai/memory/results/<topic>.md`, opening with front matter `date: YYYY-MM-DD` and `status: settled`, then a one-line summary, then the decision. Record one only when Tony asks or accepts it; not mid-discussion work.
- When a result is superseded, move it to `.ai/memory/deprecated/` and prepend `> DEPRECATED YYYY-MM-DD: superseded by results/<new-file>.md: <reason>`. Never delete deprecated files.

## AI workspace links

`.ai/coding-workspace.md` and `.ai/user_profile.md` are symbolic links to Tony's local `ai-common` folder (`~/Documents/GitHub/ai-common/` on his Mac). They resolve only on that machine; elsewhere the two imports above load nothing.
