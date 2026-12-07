#!/usr/bin/env node
/**
 * Guard for the library package CSS (ASMA-9228).
 *
 * `dist/style.css` is only an `@import` pointer; the real output is `dist/asma-ui-core.css`.
 * The package build scans source without stories/tests and then adds the 14 frozen app-compat
 * utilities. This script checks:
 *
 * 1. each compat rule exists and is byte-identical to the checked-in 3.155.1 rule text;
 * 2. the four margin utilities come after `.m-0`, and `.border-2` comes after `.border`;
 * 3. a sample of story/test-only classes is absent;
 * 4. the complete emitted utility class list equals `scripts/package-css-classes.txt`.
 *
 * CSS-module class names (`_name_hash_line`) are excluded from the class list: their hashes change
 * with every build and are not part of the public utility contract.
 *
 * Usage:
 *   node scripts/check-package-css.mjs          # verify
 *   node scripts/check-package-css.mjs --write  # regenerate both snapshots from dist
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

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

const MODULE_CLASS = /^_[\w-]+_[a-z0-9]{5}_\d+$/

function die(message) {
    console.error(`check-package-css: ${message}`)
    process.exit(1)
}

function unescapeClass(raw) {
    return raw
        .replace(/\\([0-9a-fA-F]{1,6}) ?/g, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
        .replace(/\\(.)/g, '$1')
}

function classNames(css) {
    const names = new Set()
    for (const match of css.matchAll(/([^{}]+)\{/g)) {
        for (const token of match[1].matchAll(/\.((?:\\.|[\w-])+)/g)) {
            names.add(unescapeClass(token[1]))
        }
    }
    return names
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

function ruleIndex(css, className) {
    const selector = `.${className}{`
    let index = css.indexOf(selector)
    while (index !== -1) {
        const previous = index === 0 ? '' : css[index - 1]
        if (!/[\w\\-]/.test(previous)) return index
        index = css.indexOf(selector, index + 1)
    }
    return -1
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
    // The documented contract is the first-column class in the compat table. Header and
    // separator rows have no backticked first cell, so they are ignored.
    return readFileSync(DOCS_PATH, 'utf8')
        .split('\n')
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
    const classes = [...classNames(css)].filter((name) => !MODULE_CLASS.test(name)).sort()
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

    const actualClasses = [...classNames(css)].filter((name) => !MODULE_CLASS.test(name)).sort()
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

    if (errors.length) {
        for (const error of errors) console.error(`check-package-css: ${error}`)
        process.exit(1)
    }

    console.log(
        `package CSS OK: ${actualClasses.length} utility classes, ${COMPAT.length} compat rules match the ` +
            `3.155.1 snapshot, docs ${docsRows.length}/${COMPAT.length} rows, ` +
            `0/${DROPPED_SAMPLE.length} dropped samples present, order m-0 < margins and border < border-2`,
    )
}

main()
