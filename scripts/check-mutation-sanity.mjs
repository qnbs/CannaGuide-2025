#!/usr/bin/env node
/**
 * Tells a broken mutation run apart from weak tests. Stryker 9.6.1 ran against Vitest 5 for months
 * detecting almost nothing (0.90% on 2026-12-20), which read like a test-quality result. A score
 * this low across every file means the tool is not working, whatever the break threshold says.
 */
import { existsSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const MIN_PLAUSIBLE_SCORE = 10

export function assessReport(report) {
    const mutants = Object.values(report?.files ?? {}).flatMap((file) => file.mutants ?? [])
    const count = (...statuses) => mutants.filter((m) => statuses.includes(m.status)).length
    const detected = count('Killed', 'Timeout')
    const valid = detected + count('Survived', 'NoCoverage')
    const score = valid === 0 ? 0 : (detected / valid) * 100
    return { detected, valid, score, plausible: score >= MIN_PLAUSIBLE_SCORE }
}

function main(path) {
    if (!path || !existsSync(path)) {
        console.error(
            `::error::Mutation tool failure: no report at ${path}. Stryker did not finish.`,
        )
        return 1
    }
    const { detected, valid, score, plausible } = assessReport(
        JSON.parse(readFileSync(path, 'utf8')),
    )
    const summary = `${detected} of ${valid} mutants detected (${score.toFixed(2)}%)`
    if (!plausible) {
        console.error(
            `::error::Mutation tool failure: ${summary}. Below ${MIN_PLAUSIBLE_SCORE}% across all files the runner is not detecting mutants; this says nothing about test quality.`,
        )
        return 1
    }
    console.log(`[OK] Mutation run is plausible: ${summary}.`)
    return 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    process.exitCode = main(process.argv[2])
}
