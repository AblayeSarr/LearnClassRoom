import type { LearningPathSlug } from '../learning-paths/learning-path.model.js'

export interface CourseDomains {
  frontend: boolean
  backend: boolean
  mobile: boolean
}

export interface CourseTrackSource {
  title: string
  description?: string | null
  technologies?: string[] | null
  skills?: string[] | null
  objectives?: string[] | null
  prerequisites?: string[] | null
}

const FRONTEND_KEYWORDS = [
  'html',
  'css',
  'sass',
  'scss',
  'tailwind',
  'bootstrap',
  'javascript',
  'typescript',
  'react',
  'reactjs',
  'next.js',
  'nextjs',
  'vue',
  'vuejs',
  'nuxt',
  'angular',
  'svelte',
  'frontend',
  'front-end',
  'front end',
  'dom',
  'responsive',
  'accessibilite',
  'figma',
]

const BACKEND_KEYWORDS = [
  'node',
  'node.js',
  'nodejs',
  'express',
  'nest',
  'nestjs',
  'php',
  'laravel',
  'symfony',
  'python',
  'django',
  'flask',
  'fastapi',
  'spring',
  'spring boot',
  'ruby',
  'rails',
  'sql',
  'mysql',
  'postgresql',
  'postgres',
  'mongodb',
  'database',
  'base de donnees',
  'api',
  'rest',
  'graphql',
  'jwt',
  'authentication',
  'authentification',
  'backend',
  'back-end',
  'back end',
  'architecture',
  'design patterns',
  'poo',
  'orientee objet',
  'devops',
  'docker',
  'deploiement',
]

const MOBILE_KEYWORDS = [
  'mobile',
  'dart',
  'flutter',
  'react native',
  'swift',
  'swiftui',
  'kotlin',
  'android',
  'ios',
  'xamarin',
  'ionic',
  'capacitor',
]

const FULLSTACK_KEYWORDS = ['fullstack', 'full stack', 'full-stack']

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function buildSearchText(course: CourseTrackSource): string {
  const parts: string[] = [course.title, course.description ?? '']

  for (const list of [
    course.technologies,
    course.skills,
    course.objectives,
    course.prerequisites,
  ]) {
    if (list) {
      parts.push(...list)
    }
  }

  return normalize(parts.join(' '))
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function containsKeyword(text: string, keyword: string): boolean {
  const pattern = new RegExp(
    `(?<![a-z])${escapeRegExp(keyword)}(?![a-z])`,
  )

  return pattern.test(text)
}

function matchesAny(text: string, keywords: string[]): boolean {
  return keywords.some((keyword) => containsKeyword(text, keyword))
}

export function classifyCourseDomains(
  course: CourseTrackSource,
): CourseDomains {
  const text = buildSearchText(course)

  const isFullstack = matchesAny(text, FULLSTACK_KEYWORDS)

  let frontend = matchesAny(text, FRONTEND_KEYWORDS)
  let backend = matchesAny(text, BACKEND_KEYWORDS)
  const mobile = matchesAny(text, MOBILE_KEYWORDS)

  if (isFullstack) {
    frontend = true
    backend = true
  }

  return { frontend, backend, mobile }
}

export function resolveLearningPaths(
  domains: CourseDomains,
): LearningPathSlug[] {
  const slugs = new Set<LearningPathSlug>()

  if (domains.frontend) {
    slugs.add('frontend')
    slugs.add('fullstack')
  }

  if (domains.backend) {
    slugs.add('backend')
    slugs.add('fullstack')
  }

  if (domains.mobile) {
    slugs.add('mobile')
  }

  return [...slugs]
}
