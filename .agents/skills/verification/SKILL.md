---
name: verification
description: Prove how code behaves before reporting it. Use before implementing a bug fix, and before claiming that a change works, fails or is needed, in particular on another platform than the one you run on (like Windows from macOS), and before posting visual diffs in a PR.
---

# Verification

Report what you proved, not what you inferred. Don't present the result of reading the code, or of a local simulation, as a fact: run the code. Until you can, report it as unverified.

## Bug fixes

Before implementing a bug fix, produce a real reproduction of the bug:

- It uses an input a Docusaurus user can provide (site content like Markdown or front matter, site config, a plugin API call) and runs it end to end (a site build or dev server, a dogfood page).
- A unit test calling an internal function with hand-crafted inputs is welcome in addition, but it is not a reproduction: if no real usage provides those inputs, it tests something theoretical.
- If no real input reaches the failure, report the bug as theoretical instead of fixing it.
- Check the fix on the same reproduction, not only on the unit test: a build that passes can still produce a broken page.

## Other platforms

You can't prove locally how code behaves on a platform you don't run on. For example, faking `process.platform` on macOS proves nothing about Windows: Node.js and third-party libraries still behave like on macOS.

Prove it on the real platform instead. For Windows, push a commit to a PR (a temporary one if needed, reverted afterwards) and let the Windows CI confirm or refute your assumption. It runs `pnpm test` and builds the website on Windows, but only when the PR changes a file matching its `paths` filter (see `.github/workflows/tests-windows.yml`).

The same goes for how a page renders or behaves on an OS or browser you don't run locally (fonts, layout, text rendering, browser-specific CSS). Argos doesn't prove it either: it only screenshots headless Chromium on a Linux runner. Before claiming anything, take screenshots and measurements on the real platforms with a temporary GitHub Actions workflow:

- Push it (like `.github/workflows/tmp-<topic>.yml`) in a commit titled `DO NOT MERGE: …`, on the PR or on a temporary branch. Trigger it on `pull_request` or `push`: `workflow_dispatch` only runs workflows that exist on the default branch.
- Run a matrix of Linux, Windows and macOS runners, and drive the browsers with Playwright (Chrome, Edge, Firefox, WebKit).
- Upload the screenshots as artifacts, and print measured values in the log, like the fonts that the Chrome DevTools Protocol `CSS.getPlatformFontsForNode` reports for a node.
- Download the artifacts with `gh run download`, look at the screenshots yourself before reporting, and link the run.
- Delete the workflow afterwards with a normal commit, never a force-push.

A runner can't change every OS setting. For example, a Windows display language only applies after a new sign-in: simulate it through the setting the code reads (like the UI fonts that the `SystemParametersInfo` Win32 API sets), and report it as a simulation.

## Visual diffs in PRs

When a PR changes how pages render, post a visual diff in it. It matters most when the diff:

- Isn't captured by Argos.
- Can't be seen on the deploy preview from the maintainer's macOS computer.
- Can't easily be tested locally either.

Take the screenshots with a local headless browser (like Playwright), never with the maintainer's own browser (Claude in Chrome): it disrupts their usage. For other OSes like Windows and Linux, take them with a temporary workflow (see [Other platforms](#other-platforms)), then download its artifacts to process them locally.

Post the images inline in a PR comment, as native GitHub comment images: not links, artifacts or committed files. GitHub has no API to upload them, so this is the only exception: upload them through the maintainer's browser, in a new tab. Like Argos, crop them and show them in a before/after table when it makes sense. When the diff isn't obvious, highlight it or comment it.
