import postcss, { type Declaration, type Root, type Rule } from 'postcss'

import type { ExerciseTest } from './exercise.model.js'
import type { ExerciseTestResult } from './exercise-result.js'
import { testName } from './exercise-result.js'

export type CssTest = Extract<ExerciseTest, { kind: 'css' }>

function normalizeSelector(selector: string): string {
  return selector
    .split(',')
    .map((part) => part.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
    .join(',')
    .toLowerCase()
}

function normalizeValue(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\s*!important\s*$/i, '')
    .trim()
    .toLowerCase()
}

function selectorMatches(ruleSelector: string, wanted: string): boolean {
  const wantedNormalized = normalizeSelector(wanted)
  const candidates = ruleSelector
    .split(',')
    .map((part) => part.trim().replace(/\s+/g, ' ').toLowerCase())
  return candidates.some((candidate) => candidate === wantedNormalized)
}

export function checkCssTest(root: Root, test: CssTest, index: number): ExerciseTestResult {
  const name = testName(test, `Test CSS #${index + 1}`)
  const property = test.property.trim().toLowerCase()

  const rules: Rule[] = []
  root.walkRules((rule) => {
    if (selectorMatches(rule.selector, test.selector)) rules.push(rule)
  })

  if (rules.length === 0) {
    return { name, passed: false, message: `aucune règle CSS pour le sélecteur « ${test.selector} »` }
  }

  const declarations: Declaration[] = rules.flatMap((rule) =>
    (rule.nodes ?? [])
      .filter((node): node is Declaration => node.type === 'decl')
      .filter((decl) => decl.prop.trim().toLowerCase() === property),
  )

  if (declarations.length === 0) {
    return { name, passed: false, message: `la propriété « ${test.property} » est absente pour « ${test.selector} »` }
  }

  const values = declarations.map((decl) => normalizeValue(decl.value))
  let passed = true
  const failures: string[] = []

  if (test.value !== undefined) {
    const wanted = normalizeValue(test.value)
    passed = values.some((value) => value === wanted)
    if (!passed) {
      failures.push(`valeur attendue « ${test.value} », trouvé « ${declarations.map((d) => d.value).join(' » / « ')} »`)
    }
  }

  if (test.valueContains !== undefined) {
    const needle = normalizeValue(test.valueContains)
    const ok = values.some((value) => value.includes(needle))
    passed = passed && ok
    if (!ok) failures.push(`aucune valeur ne contient « ${test.valueContains} »`)
  }

  return { name, passed, ...(failures.length > 0 ? { message: failures.join(' ; ') } : {}) }
}

export function parseCss(css: string): { root?: Root; error?: string } {
  try {
    return { root: postcss.parse(css) }
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) }
  }
}
