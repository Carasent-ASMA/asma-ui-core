/**
 * Setup for the `interaction` vitest project (ASMA-8139).
 *
 * Mirrors the parts of `.storybook/preview.ts` that change how a component *behaves* under test,
 * without importing it — `.storybook/` is ASMA-8136's file and these tests deliberately hold no
 * stories. Two things matter here:
 *
 *  1. The stylesheets. Several assertions in this suite are about WCAG 2.4.7 (focus visible), which
 *     is a question about computed style. Without ui-core's CSS every element reports the UA
 *     default and a focus-indicator assertion would be meaningless — or worse, accidentally green.
 *  2. `data-theme`, which preview.ts sets via `withThemeByDataAttribute`. Set it explicitly so
 *     the suite exercises the default theme even where token families also have :root fallbacks.
 */
/* Read-only import of ASMA-8136's file — this suite reads `.storybook/`, it never edits it. The
 * normalize reset changes computed metrics (margins, box-sizing, button font), so leaving it out
 * would make these measurements disagree with Storybook and VRT for no good reason. */
import '../../.storybook/normalize.css'
import '../styles/index.css'
import { beforeEach } from 'vitest'
import { cdp } from 'vitest/browser'

document.documentElement.setAttribute('data-theme', 'default')

/*
 * ASMA-9003 — park the real pointer outside the page before every test. Trusted input (the CDP
 * helpers in `pressedInteraction.ts`, and vitest's own `userEvent.hover`/`click`, which drive
 * Playwright's mouse) moves the browser's one pointer, and it stays where the last test left it.
 * When the next test happens to mount a control under that spot, the control renders hovered:
 * `StyledRadio.shape.interaction.test.tsx` then measured the 40px hover circle and the darker ring
 * as a dot 0.27–0.38 device px off centre, in 2 of 5 shuffled nightly runs. (-1, -1) is outside
 * the runner page, so nothing is under it; (0, 0) is still inside the test frame and keeps
 * content there hovered.
 */
beforeEach(async () => {
    await cdp().send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1, button: 'none', buttons: 0 })
})
