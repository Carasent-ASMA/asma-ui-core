#!/usr/bin/env node
/**
 * Guard for the library package CSS (ASMA-9228, ASMA-9277).
 *
 * `dist/style.css` is only an `@import` pointer; the real output is `dist/asma-ui-core.css`.
 * The package build scans source without stories/tests and prefixes every utility with `ui:`, so the
 * stylesheet only matches ui-core's own markup. This script checks:
 *
 * 1. every class that is not a CSS-module class is `ui:`-prefixed or one of GLOBAL_CLASSES;
 * 2. no utility that 3.156.0 shipped unprefixed (`scripts/package-css-classes-3.156.0.txt`) is back
 *    without the prefix;
 * 3. every CSS-module class has the stable `asma-ui-core_<file>_<local>_<path hash>` name
 *    (`scripts/css-module-name.mjs`), and none has Vite's content-hashed `_name_hash_line`;
 * 4. a sample of story/test-only classes is absent;
 * 5. the complete emitted `ui:` class list equals `scripts/package-css-classes.txt`.
 *
 * Usage:
 *   node scripts/check-package-css.mjs          # verify
 *   node scripts/check-package-css.mjs --write  # regenerate the class snapshot (refused while 1–4 fail)
 */

import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { MODULE_CLASS_PREFIX } from './css-module-name.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CSS_PATH = resolve(ROOT, 'dist/asma-ui-core.css')
const CLASSES_PATH = resolve(ROOT, 'scripts/package-css-classes.txt')
const RETIRED_PATH = resolve(ROOT, 'scripts/package-css-classes-3.156.0.txt')

export const UTILITY_PREFIX = 'ui:'

/**
 * Hand-written classes that ship unprefixed on purpose: the ASMA-8210 touch primitives in
 * `src/styles/index.css`, which apps put on their own controls, and react-day-picker's caption hook
 * (`:global(.rdp-custom-caption)` in `StyledCalendarPicker.module.scss`). Add a name only for a
 * hand-written global rule, never for a Tailwind utility.
 */
export const GLOBAL_CLASSES = new Set([
    'asma-hit-area',
    'asma-pressable',
    'asma-touch-ready',
    'asma-touch-target',
    'rdp-custom-caption',
])

const DROPPED_SAMPLE = [
    'ui:m-50',
    'ui:row-39',
    'ui:size-21',
    'ui:w-[1240px]',
    'ui:grid-cols-1',
    'ui:grid-cols-3',
    'ui:gap-8',
    'ui:pt-16',
    'ui:w-48',
    'ui:w-56',
    'ui:h-14',
]

// `asma-ui-core_<file>_<local>_<path hash>` from scripts/css-module-name.mjs.
export const MODULE_CLASS = /^asma-ui-core_[\w-]+_[\w-]+_[0-9a-f]{8}$/
// Vite's default scoped name: the hash follows the file's content, so it renames on every edit.
const HASHED_MODULE_CLASS = /^_[\w-]+_[a-z0-9]{5}_\d+$/

function die(message) {
    console.error(`check-package-css: ${message}`)
    process.exit(1)
}

function unescapeClass(raw) {
    return raw
        .replace(/\\([0-9a-fA-F]{1,6}) ?/g, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
        .replace(/\\(.)/g, '$1')
}

/** Class names in selectors. At-rule preludes are skipped: `@media (width<=743.98px)` holds no class. */
export function classNames(css) {
    const names = new Set()
    for (const match of css.matchAll(/([^{}]+)\{/g)) {
        if (match[1].trim().startsWith('@')) continue
        for (const token of match[1].matchAll(/\.((?:\\.|[\w-])+)/g)) {
            names.add(unescapeClass(token[1]))
        }
    }
    return names
}

const isModuleClass = (name) => name.startsWith(MODULE_CLASS_PREFIX) || HASHED_MODULE_CLASS.test(name)

/** One message per problem: a content-hashed or malformed module class, or no stable module class at all. */
export function moduleClassErrors(names) {
    const errors = []
    const hashed = [...names].filter((name) => HASHED_MODULE_CLASS.test(name))
    if (hashed.length) {
        errors.push(
            `${hashed.length} content-hashed CSS-module class names (expected the stable ` +
                `${MODULE_CLASS_PREFIX}<file>_<local>_<hash> names from scripts/css-module-name.mjs): ` +
                hashed.slice(0, 20).join(', '),
        )
    }
    const malformed = [...names].filter((name) => name.startsWith(MODULE_CLASS_PREFIX) && !MODULE_CLASS.test(name))
    if (malformed.length) {
        errors.push(`malformed CSS-module class names: ${malformed.slice(0, 20).join(', ')}`)
    }
    if (![...names].some((name) => MODULE_CLASS.test(name))) {
        errors.push(`no ${MODULE_CLASS_PREFIX}* CSS-module class names found`)
    }
    return errors
}

/** Errors for classes that would match an app's markup: neither `ui:`, a module class nor a listed global. */
export function prefixErrors(names, retired = []) {
    const errors = []
    const unprefixed = [...names].filter(
        (name) => !name.startsWith(UTILITY_PREFIX) && !isModuleClass(name) && !GLOBAL_CLASSES.has(name),
    )
    if (unprefixed.length) {
        errors.push(
            `${unprefixed.length} classes without the ${UTILITY_PREFIX} prefix (they would match an app's own ` +
                `markup; prefix the utility or, for a hand-written global rule, add it to GLOBAL_CLASSES): ` +
                unprefixed.slice(0, 20).join(', '),
        )
    }
    const back = retired.filter((name) => !GLOBAL_CLASSES.has(name) && names.has(name))
    if (back.length) {
        errors.push(`${back.length} utilities from 3.156.0 are back without the prefix: ${back.slice(0, 20).join(', ')}`)
    }
    const missingGlobals = [...GLOBAL_CLASSES].filter((name) => !names.has(name))
    if (missingGlobals.length) {
        errors.push(`GLOBAL_CLASSES lists classes the package no longer emits: ${missingGlobals.join(', ')}`)
    }
    return errors
}

/** Everything except snapshot drift; `--write` refuses while any of these fail. */
export function structuralErrors(names, retired = []) {
    const errors = [...moduleClassErrors(names), ...prefixErrors(names, retired)]
    // An empty list would pass every other check, and `--write` would bless an empty snapshot.
    if (![...names].some((name) => name.startsWith(UTILITY_PREFIX))) {
        errors.push(`no ${UTILITY_PREFIX} utility classes found; the Tailwind prefix or import is broken`)
    }
    const presentDropped = DROPPED_SAMPLE.filter((name) => names.has(name))
    if (presentDropped.length) errors.push(`story/test-only class present: ${presentDropped.join(', ')}`)
    return errors
}

function readCss() {
    if (!existsSync(CSS_PATH)) die(`missing ${CSS_PATH}; run ASMA_UI_CORE_LIBRARY_BUILD=1 vite build first`)
    return readFileSync(CSS_PATH, 'utf8')
}

function readList(path) {
    if (!existsSync(path)) die(`missing ${path}`)
    return readFileSync(path, 'utf8').split('\n').filter(Boolean)
}

function main() {
    const emitted = classNames(readCss())
    const errors = structuralErrors(emitted, readList(RETIRED_PATH))
    const utilities = [...emitted].filter((name) => name.startsWith(UTILITY_PREFIX)).sort()
    const moduleClasses = [...emitted].filter((name) => MODULE_CLASS.test(name)).length

    if (process.argv.includes('--write')) {
        if (errors.length) die(`refusing to write the snapshot:\n  ${errors.join('\n  ')}`)
        writeFileSync(CLASSES_PATH, `${utilities.join('\n')}\n`)
        console.log(`wrote ${utilities.length} ${UTILITY_PREFIX} utility classes`)
        return
    }

    const expected = readList(CLASSES_PATH).sort()
    const added = utilities.filter((name) => !expected.includes(name))
    const removed = expected.filter((name) => !utilities.includes(name))
    if (added.length || removed.length) {
        errors.push(
            `emitted class list drifted (expected ${expected.length}, actual ${utilities.length}; ` +
                `${added.length} added, ${removed.length} removed)` +
                (added.length ? `\n  added: ${added.slice(0, 20).join(', ')}` : '') +
                (removed.length ? `\n  removed: ${removed.slice(0, 20).join(', ')}` : ''),
        )
    }

    if (errors.length) {
        for (const error of errors) console.error(`check-package-css: ${error}`)
        process.exit(1)
    }

    console.log(
        `package CSS OK: ${utilities.length} ${UTILITY_PREFIX} utility classes, 0 unprefixed utilities, ` +
            `${GLOBAL_CLASSES.size} global classes, ${moduleClasses} stable module classes, ` +
            `0/${DROPPED_SAMPLE.length} dropped samples present`,
    )
}

/**
 * True when `entry` (`process.argv[1]`) is this module. Node resolves symlinks for `import.meta.url` but not
 * for `argv[1]`, so both sides are compared as real paths: under a symlinked checkout (macOS `/tmp`) a
 * plain string compare never matched, `main()` never ran and the guard passed silently.
 */
export function isDirectEntry(entry, moduleUrl = import.meta.url) {
    if (!entry) return false
    try {
        return realpathSync(entry) === realpathSync(fileURLToPath(moduleUrl))
    } catch {
        return false
    }
}

if (isDirectEntry(process.argv[1])) main()
