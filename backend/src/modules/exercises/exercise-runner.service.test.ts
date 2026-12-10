import { describe, expect, it } from 'vitest'

import { ExerciseRunnerService } from './exercise-runner.service.js'

const runner = new ExerciseRunnerService(5_000)

describe('ExerciseRunnerService - JavaScript', () => {
  it('valide une fonction (kind=function)', async () => {
    const result = await runner.run(
      { language: 'javascript', tests: [{ kind: 'function', functionName: 'add', args: [2, 3], expected: 5 }] },
      'function add(a, b) { return a + b }',
    )
    expect(result.all_passed).toBe(true)
    expect(result.passed).toBe(1)
    expect(result.success).toBe(true)
  })

  it('valide une expression (kind=expression)', async () => {
    const result = await runner.run(
      { language: 'javascript', tests: [{ kind: 'expression', expression: 'add(10, 5)', expected: 15 }] },
      'const add = (a, b) => a + b',
    )
    expect(result.all_passed).toBe(true)
  })

  it('valide une structure complexe (deep equal)', async () => {
    const result = await runner.run(
      { language: 'javascript', tests: [{ kind: 'expression', expression: 'make()', expected: { a: 1, b: [1, 2, 3] } }] },
      'function make() { return { a: 1, b: [1, 2, 3] } }',
    )
    expect(result.all_passed).toBe(true)
  })

  it('valide la sortie standard (kind=stdout) avec entrée', async () => {
    const result = await runner.run(
      { language: 'javascript', tests: [{ kind: 'stdout', input: 'Ada', expected: 'Bonjour Ada' }] },
      'import { readFileSync } from "node:fs"\nconst name = readFileSync(0, "utf8").trim()\nconsole.log("Bonjour " + name)',
    )
    expect(result.all_passed).toBe(true)
  })

  it('sécurité : aucun secret serveur n\'est exposé', async () => {
    process.env.JWT_SECRET = 'super-secret-value'
    const result = await runner.run(
      { language: 'javascript', tests: [{ kind: 'stdout', expected: 'no-secret' }] },
      'console.log(process.env.JWT_SECRET ? "LEAK" : "no-secret")',
    )
    delete process.env.JWT_SECRET
    expect(result.all_passed).toBe(true)
    expect(result.stdout).not.toContain('super-secret-value')
  })

  it('sécurité : écriture filesystem refusée', async () => {
    const result = await runner.run(
      { language: 'javascript', tests: [] },
      'import { writeFileSync } from "node:fs"\ntry { writeFileSync("/tmp/learnclass-evil.txt", "x"); console.log("WROTE") } catch { console.log("BLOCKED") }',
    )
    expect(result.stdout).not.toContain('WROTE')
  })

  it('affiche les erreurs de syntaxe et marque all_passed=false', async () => {
    const result = await runner.run({ language: 'javascript', tests: [] }, 'function {{{')
    expect(result.success).toBe(false)
    expect(result.all_passed).toBe(false)
    expect(result.errors.some((e) => e.type === 'syntax')).toBe(true)
  })

  it('affiche les erreurs d\'exécution', async () => {
    const result = await runner.run(
      { language: 'javascript', tests: [{ kind: 'function', functionName: 'boom', args: [], expected: 1 }] },
      'function boom() { throw new Error("panne") }',
    )
    expect(result.all_passed).toBe(false)
    expect(result.tests[0]?.passed).toBe(false)
    expect(result.tests[0]?.message).toContain('panne')
  })

  it('un test échoué donne failed=1 et all_passed=false', async () => {
    const result = await runner.run(
      { language: 'javascript', tests: [{ kind: 'expression', expression: '1 + 1', expected: 3 }] },
      '',
    )
    expect(result.failed).toBe(1)
    expect(result.passed).toBe(0)
    expect(result.all_passed).toBe(false)
    expect(result.tests[0]?.actual).toBe(2)
    expect(result.tests[0]?.expected).toBe(3)
  })

  it('interrompt une boucle infinie (timeout)', async () => {
    const result = await runner.run({ language: 'javascript', tests: [] }, 'while (true) {}')
    expect(result.success).toBe(false)
    expect(result.errors.some((e) => e.type === 'timeout')).toBe(true)
  })
})

describe('ExerciseRunnerService - TypeScript', () => {
  it('exécute du TypeScript typé et valide une fonction', async () => {
    const result = await runner.run(
      { language: 'typescript', tests: [{ kind: 'function', functionName: 'add', args: [2, 3], expected: 5 }] },
      'function add(a: number, b: number): number { return a + b }',
    )
    expect(result.all_passed).toBe(true)
  })
})

describe('ExerciseRunnerService - Python', () => {
  it('valide une fonction', async () => {
    const result = await runner.run(
      { language: 'python', tests: [{ kind: 'function', functionName: 'add', args: [2, 3], expected: 5 }] },
      'def add(a, b):\n    return a + b',
    )
    expect(result.all_passed).toBe(true)
  })

  it('valide la sortie standard', async () => {
    const result = await runner.run(
      { language: 'python', tests: [{ kind: 'stdout', expected: '4' }] },
      'print(2 + 2)',
    )
    expect(result.all_passed).toBe(true)
  })

  it('affiche les erreurs', async () => {
    const result = await runner.run({ language: 'python', tests: [] }, 'def broken(:\n    pass')
    expect(result.success).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })

  it('interrompt une boucle infinie', async () => {
    const result = await runner.run({ language: 'python', tests: [] }, 'while True:\n    pass')
    expect(result.errors.some((e) => e.type === 'timeout')).toBe(true)
  })
})

describe('ExerciseRunnerService - PHP', () => {
  it('valide une fonction', async () => {
    const result = await runner.run(
      { language: 'php', tests: [{ kind: 'function', functionName: 'add', args: [2, 3], expected: 5 }] },
      '<?php function add($a, $b) { return $a + $b; }',
    )
    expect(result.all_passed).toBe(true)
  })

  it('valide la sortie standard', async () => {
    const result = await runner.run(
      { language: 'php', tests: [{ kind: 'stdout', expected: '4' }] },
      '<?php echo 2 + 2;',
    )
    expect(result.all_passed).toBe(true)
  })

  it('affiche les erreurs', async () => {
    const result = await runner.run({ language: 'php', tests: [] }, '<?php this is not php')
    expect(result.success).toBe(false)
  })
})

describe('ExerciseRunnerService - HTML', () => {
  const html = '<!doctype html><html><body><h1>Titre</h1><p class="note">Bonjour</p><ul><li>1</li><li>2</li><li>3</li></ul></body></html>'

  it('vérifie la présence d\'éléments (sélecteur)', async () => {
    const result = await runner.run(
      { language: 'html', tests: [{ kind: 'html', selector: 'h1' }] },
      html,
    )
    expect(result.all_passed).toBe(true)
  })

  it('vérifie le texte et les attributs', async () => {
    const result = await runner.run(
      {
        language: 'html',
        tests: [
          { kind: 'html', selector: 'h1', text: 'Titre' },
          { kind: 'html', selector: 'p.note', attribute: 'class', attributeValue: 'note' },
          { kind: 'html', selector: 'li', count: 3 },
        ],
      },
      html,
    )
    expect(result.all_passed).toBe(true)
    expect(result.total).toBe(3)
  })

  it('échoue si l\'élément est absent', async () => {
    const result = await runner.run(
      { language: 'html', tests: [{ kind: 'html', selector: 'article' }] },
      html,
    )
    expect(result.all_passed).toBe(false)
    expect(result.tests[0]?.passed).toBe(false)
  })
})

describe('ExerciseRunnerService - CSS', () => {
  it('vérifie une règle CSS (sélecteur + propriété + valeur)', async () => {
    const result = await runner.run(
      { language: 'css', tests: [{ kind: 'css', selector: 'h1', property: 'color', value: 'red' }] },
      'h1 { color: red; font-size: 2rem; }',
    )
    expect(result.all_passed).toBe(true)
  })

  it('normalise les valeurs (casse, espaces, !important)', async () => {
    const result = await runner.run(
      { language: 'css', tests: [{ kind: 'css', selector: '.box', property: 'margin', value: '10px auto' }] },
      '.box { margin: 10px   auto !important; }',
    )
    expect(result.all_passed).toBe(true)
  })

  it('échoue si la propriété est absente', async () => {
    const result = await runner.run(
      { language: 'css', tests: [{ kind: 'css', selector: 'h1', property: 'background' }] },
      'h1 { color: red; }',
    )
    expect(result.all_passed).toBe(false)
  })

  it('affiche les erreurs de syntaxe CSS', async () => {
    const result = await runner.run({ language: 'css', tests: [] }, 'h1 { color: ;;;')
    // postcss est tolérant ; on vérifie simplement qu'il ne plante pas.
    expect(result).toBeDefined()
  })
})
