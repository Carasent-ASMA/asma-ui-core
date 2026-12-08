#!/usr/bin/env node
/**
 * Guard for the library package CSS (ASMA-9228).
 *
 * `dist/style.css` is only an `@import` pointer; the real output is `dist/asma-ui-core.css`.
 * The package build scans source without stories/tests and then adds the 14 frozen app-compat
 * utilities. This script checks:
 *
 * 1. each compat rule exists, is byte-identical to the checked-in 3.155.1 rule text, and has
 *    exactly one base rule (no duplicate later in the file or inside @media);
 * 2. the four margin utilities come after `.m-0`, `.border-2` after `.border`, and
 *    `.text-red-500` after `.text-delta-700`/`.text-delta-800`;
 * 3. a sample of story/test-only classes is absent;
 * 4. the complete emitted utility class list equals `scripts/package-css-classes.txt`;
 * 5. the 14 rows in the `## The frozen set` table of `docs/app-compat-utilities.md` match COMPAT;
 * 6. every CSS-module class has the stable `asma-ui-core_<file>_<local>_<path hash>` name
 *    (ASMA-9277, `scripts/css-module-name.mjs`), and none has Vite's content-hashed `_name_hash_line`.
 *
 * CSS-module class names are excluded from the utility class list: they are not part of the public
 * utility contract.
 *
 * Usage:
 *   node scripts/check-package-css.mjs          # verify
 *   node scripts/check-package-css.mjs --write  # regenerate both snapshots from dist
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { MODULE_CLASS_PREFIX } from './css-module-name.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CSS_PATH = resolve(ROOT, 'dist/asma-ui-core.css')
const CLASSES_PATH = resolve(ROOT, 'scripts/package-css-classes.txt')
const RULES_PATH = resolve(ROOT, 'scripts/package-css-compat-rules.txt')
const DOCS_PATH = resolve(ROOT, 'docs/app-compat-utilities.md')

const COMPAT = [
    'shadow-md',
    'mb-4',
    'mt-4',
    'ml-1',
    'mt-2',
    'border-2',
    'bg-error-500',
    'pl-5',
    'text-gray-500',
    'text-red-500',
    'text-amber-700',
    'bg-gray-100',
    'bg-gray-200',
    'border-gray-200',
]

const DROPPED_SAMPLE = [
    'm-50',
    'row-39',
    'size-21',
    'w-[1240px]',
    'grid-cols-1',
    'grid-cols-3',
    'gap-8',
    'pt-16',
    'w-48',
    'w-56',
    'h-14',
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

export function classNames(css) {
    const names = new Set()
    for (const match of css.matchAll(/([^{}]+)\{/g)) {
        for (const token of match[1].matchAll(/\.((?:\\.|[\w-])+)/g)) {
            names.add(unescapeClass(token[1]))
        }
    }
    return names
}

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

function ruleText(css, className) {
    const selector = `.${className}{`
    let index = css.indexOf(selector)
    while (index !== -1) {
        const previous = index === 0 ? '' : css[index - 1]
        if (!/[\w\\-]/.test(previous)) {
            const end = css.indexOf('}', index)
            if (end === -1) return undefined
            return css.slice(index, end + 1)
        }
        index = css.indexOf(selector, index + 1)
    }
    return undefined
}

function ruleIndices(css, className) {
    const selector = `.${className}{`
    const indices = []
    let index = css.indexOf(selector)
    while (index !== -1) {
        const previous = index === 0 ? '' : css[index - 1]
        if (!/[\w\\-]/.test(previous)) indices.push(index)
        index = css.indexOf(selector, index + 1)
    }
    return indices
}

function ruleIndex(css, className) {
    return ruleIndices(css, className)[0] ?? -1
}

function readCss() {
    if (!existsSync(CSS_PATH)) die(`missing ${CSS_PATH}; run ASMA_UI_CORE_LIBRARY_BUILD=1 vite build first`)
    return readFileSync(CSS_PATH, 'utf8')
}

function loadRules() {
    if (!existsSync(RULES_PATH)) die(`missing ${RULES_PATH}; run with --write once`)
    const rules = new Map()
    for (const line of readFileSync(RULES_PATH, 'utf8').split('\n')) {
        if (!line) continue
        const tab = line.indexOf('\t')
        if (tab === -1) die(`bad compat snapshot line: ${line}`)
        rules.set(line.slice(0, tab), line.slice(tab + 1))
    }
    return rules
}

function compatDocsRows() {
    if (!existsSync(DOCS_PATH)) die(`missing ${DOCS_PATH}`)
    const lines = readFileSync(DOCS_PATH, 'utf8').split('\n')
    const start = lines.findIndex((line) => /^## The frozen set\s*$/.test(line))
    if (start === -1) die(`${DOCS_PATH} has no "## The frozen set" section`)
    let end = lines.findIndex((line, index) => index > start && /^##\s/.test(line))
    if (end === -1) end = lines.length
    // Only the frozen-set table is the contract. A backticked first cell in another table or a
    // code fence must not be able to satisfy the docs check.
    return lines
        .slice(start + 1, end)
        .map((line) => /^\|\s*`([^`]+)`\s*\|/.exec(line)?.[1])
        .filter(Boolean)
}

function writeSnapshots(css) {
    const rules = []
    for (const className of COMPAT) {
        const text = ruleText(css, className)
        if (!text) die(`compat class .${className} is missing from dist/asma-ui-core.css`)
        rules.push(`${className}\t${text}`)
    }
    const emittedClasses = classNames(css)
    const moduleErrors = moduleClassErrors(emittedClasses)
    if (moduleErrors.length) die(moduleErrors.join('; '))
    const classes = [...emittedClasses].filter((name) => !MODULE_CLASS.test(name)).sort()
    writeFileSync(RULES_PATH, `${rules.join('\n')}\n`)
    writeFileSync(CLASSES_PATH, `${classes.join('\n')}\n`)
    console.log(`wrote ${rules.length} compat rules and ${classes.length} utility classes`)
}

function main() {
    const css = readCss()
    if (process.argv.includes('--write')) {
        writeSnapshots(css)
        return
    }

    const expectedRules = loadRules()
    if (expectedRules.size !== COMPAT.length) {
        die(`compat snapshot has ${expectedRules.size} rows, expected ${COMPAT.length}`)
    }

    const errors = []

    const docsRows = compatDocsRows()
    const docsSet = new Set(docsRows)
    const missingFromDocs = COMPAT.filter((name) => !docsSet.has(name))
    const extraInDocs = [...docsSet].filter((name) => !COMPAT.includes(name))
    if (docsRows.length !== COMPAT.length || missingFromDocs.length || extraInDocs.length) {
        const parts = [
            `compat docs table has ${docsRows.length} rows, code list has ${COMPAT.length}; ` +
                'docs/app-compat-utilities.md and COMPAT in scripts/check-package-css.mjs must match',
        ]
        if (missingFromDocs.length) parts.push(`missing from docs: ${missingFromDocs.join(', ')}`)
        if (extraInDocs.length) parts.push(`extra in docs: ${extraInDocs.join(', ')}`)
        errors.push(parts.join('; '))
    }

    // Exactly one base rule per contract class. A duplicate — even a later one with a different
    // declaration or one nested in @media — would make "the" rule ambiguous.
    for (const className of [...COMPAT, 'm-0', 'border']) {
        const indices = ruleIndices(css, className)
        if (indices.length > 1) {
            errors.push(
                `.${className} has ${indices.length} base rules; exactly one is required (offsets: ` +
                    `${indices.join(', ')})`,
            )
        }
    }

    for (const className of COMPAT) {
        const actual = ruleText(css, className)
        const expected = expectedRules.get(className)
        if (!expected) {
            errors.push(`snapshot is missing .${className}`)
        } else if (!actual) {
            errors.push(`.${className} is missing from dist/asma-ui-core.css`)
        } else if (actual !== expected) {
            errors.push(`.${className} declaration drifted\n  expected: ${expected}\n  actual:   ${actual}`)
        }
    }

    const emittedClasses = classNames(css)
    errors.push(...moduleClassErrors(emittedClasses))

    const actualClasses = [...emittedClasses].filter((name) => !MODULE_CLASS.test(name)).sort()
    const expectedClasses = readFileSync(CLASSES_PATH, 'utf8').split('\n').filter(Boolean).sort()
    const added = actualClasses.filter((name) => !expectedClasses.includes(name))
    const removed = expectedClasses.filter((name) => !actualClasses.includes(name))
    if (added.length || removed.length) {
        errors.push(
            `emitted class list drifted (expected ${expectedClasses.length}, actual ${actualClasses.length}; ` +
                `${added.length} added, ${removed.length} removed)` +
                (added.length ? `\n  added: ${added.slice(0, 20).join(', ')}` : '') +
                (removed.length ? `\n  removed: ${removed.slice(0, 20).join(', ')}` : ''),
        )
    }

    const presentDropped = DROPPED_SAMPLE.filter((name) => actualClasses.includes(name))
    if (presentDropped.length) {
        errors.push(`story/test-only class present: ${presentDropped.join(', ')}`)
    }

    const m0 = ruleIndex(css, 'm-0')
    if (m0 === -1) errors.push('.m-0 is missing from dist/asma-ui-core.css')
    for (const className of ['mb-4', 'mt-4', 'ml-1', 'mt-2']) {
        const index = ruleIndex(css, className)
        if (index === -1) {
            errors.push(`.${className} is missing from dist/asma-ui-core.css`)
        } else if (m0 !== -1 && index < m0) {
            errors.push(`.${className} is emitted before .m-0`)
        }
    }
    const border = ruleIndex(css, 'border')
    const border2 = ruleIndex(css, 'border-2')
    if (border === -1) errors.push('.border is missing from dist/asma-ui-core.css')
    if (border2 === -1) errors.push('.border-2 is missing from dist/asma-ui-core.css')
    if (border !== -1 && border2 !== -1 && border2 < border) errors.push('.border-2 is emitted before .border')

    const red = ruleIndex(css, 'text-red-500')
    for (const className of ['text-delta-700', 'text-delta-800']) {
        const competitor = ruleIndex(css, className)
        if (red === -1) {
            errors.push('.text-red-500 is missing from dist/asma-ui-core.css')
        } else if (competitor === -1) {
            errors.push(`.${className} is missing from dist/asma-ui-core.css`)
        } else if (red < competitor) {
            errors.push(`.text-red-500 is emitted before .${className}`)
        }
    }

    if (errors.length) {
        for (const error of errors) console.error(`check-package-css: ${error}`)
        process.exit(1)
    }

    const moduleClasses = emittedClasses.size - actualClasses.length
    console.log(
        `package CSS OK: ${actualClasses.length} utility classes, ${moduleClasses} stable module classes, ` +
            `${COMPAT.length} compat rules match the ` +
            `3.155.1 snapshot, docs ${docsRows.length}/${COMPAT.length} rows, ` +
            `0/${DROPPED_SAMPLE.length} dropped samples present, order m-0 < margins, border < border-2, ` +
            `text-red-500 after text-delta-700/800`,
    )
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
