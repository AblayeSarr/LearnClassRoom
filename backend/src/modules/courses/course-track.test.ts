import { describe, expect, it } from 'vitest'
import {
  classifyCourseDomains,
  resolveLearningPaths,
} from './course-track.js'

describe('classifyCourseDomains', () => {
  it('détecte une formation frontend', () => {
    const domains = classifyCourseDomains({
      title: 'Introduction à React',
      technologies: ['React', 'TypeScript', 'HTML', 'CSS'],
    })

    expect(domains).toEqual({
      frontend: true,
      backend: false,
      mobile: false,
    })

    expect(resolveLearningPaths(domains)).toEqual(['frontend', 'fullstack'])
  })

  it('détecte une formation backend', () => {
    const domains = classifyCourseDomains({
      title: 'API REST avec Express',
      technologies: ['Node.js', 'Express', 'MySQL'],
    })

    expect(domains).toEqual({
      frontend: false,
      backend: true,
      mobile: false,
    })

    expect(resolveLearningPaths(domains)).toEqual(['backend', 'fullstack'])
  })

  it('classe une formation frontend + backend en fullstack', () => {
    const domains = classifyCourseDomains({
      title: 'Application web complète',
      technologies: ['React', 'Node.js', 'PostgreSQL'],
    })

    expect(domains).toEqual({
      frontend: true,
      backend: true,
      mobile: false,
    })

    expect(resolveLearningPaths(domains)).toEqual([
      'frontend',
      'fullstack',
      'backend',
    ])
  })

  it('reconnaît le mot-clé fullstack', () => {
    const domains = classifyCourseDomains({
      title: 'Devenir développeur Full Stack',
    })

    expect(domains).toEqual({
      frontend: true,
      backend: true,
      mobile: false,
    })
  })

  it('détecte une formation mobile', () => {
    const domains = classifyCourseDomains({
      title: 'Introduction à la programmation avec Dart',
      technologies: ['Dart', 'Flutter'],
    })

    expect(domains).toEqual({
      frontend: false,
      backend: false,
      mobile: true,
    })

    expect(resolveLearningPaths(domains)).toEqual(['mobile'])
  })

  it('ne rattache rien quand le contenu est indétectable', () => {
    const domains = classifyCourseDomains({ title: 'Module 1' })

    expect(domains).toEqual({
      frontend: false,
      backend: false,
      mobile: false,
    })

    expect(resolveLearningPaths(domains)).toEqual([])
  })

  it('ne confond pas un mot contenant un mot-clé', () => {
    const domains = classifyCourseDomains({
      title: 'Réactivité et performances',
    })

    expect(domains.frontend).toBe(false)
  })
})
