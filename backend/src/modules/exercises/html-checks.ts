import { JSDOM } from 'jsdom'

import type { ExerciseTest } from './exercise.model.js'
import type { ExerciseTestResult } from './exercise-result.js'
import { testName } from './exercise-result.js'

export type HtmlTest = Extract<ExerciseTest, { kind: 'html' }>

function normalizeText(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim()
}

export function checkHtmlTest(
  document: Document,
  test: HtmlTest,
  index: number,
): ExerciseTestResult {
  const name = testName(test, `Test HTML #${index + 1}`)

  let elements: Element[]
  try {
    elements = Array.from(document.querySelectorAll(test.selector))
  } catch (error) {
    return {
      name,
      passed: false,
      message: `Sélecteur CSS invalide « ${test.selector} » : ${
        error instanceof Error ? error.message : String(error)
      }`,
    }
  }

  const failures: string[] = []

  if (test.count !== undefined) {
    if (elements.length !== test.count) {
      failures.push(`attendu ${test.count} élément(s), trouvé ${elements.length}`)
    }
  } else if (elements.length === 0) {
    failures.push(`aucun élément ne correspond au sélecteur « ${test.selector} »`)
  }

  const scope = test.count === 0 ? [] : elements

  if (test.text !== undefined) {
    const expected = normalizeText(test.text)
    const ok = scope.some((el) => normalizeText(el.textContent) === expected)
    if (!ok) failures.push(`aucun élément avec le texte « ${test.text} »`)
  }

  if (test.textContains !== undefined) {
    const needle = normalizeText(test.textContains)
    const ok = scope.some((el) => normalizeText(el.textContent).includes(needle))
    if (!ok) failures.push(`aucun élément ne contient le texte « ${test.textContains} »`)
  }

  if (test.attribute !== undefined) {
    const ok = scope.some((el) => el.hasAttribute(test.attribute as string))
    if (!ok) failures.push(`aucun élément n'a l'attribut « ${test.attribute} »`)
  }

  if (test.attributeValue !== undefined) {
    const attribute = test.attribute ?? ''
    const ok = scope.some((el) => el.getAttribute(attribute) === test.attributeValue)
    if (!ok) failures.push(`aucun élément avec ${attribute}="${test.attributeValue}"`)
  }

  return {
    name,
    passed: failures.length === 0,
    ...(failures.length > 0 ? { message: failures.join(' ; ') } : {}),
  }
}

export function renderHtmlDocument(html: string): Document {
  const dom = new JSDOM(html, {
    // On neutralise l'exécution de scripts : l'exercice porte sur le HTML.
    pretendToBeVisual: true,
  })
  return dom.window.document
}
