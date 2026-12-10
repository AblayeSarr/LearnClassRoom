// ============================================
// Quiz et banque de questions
// ============================================

export type QuestionType = 'single' | 'multiple'
export type QuestionLevel = 'beginner' | 'intermediate' | 'advanced'

export const QUESTION_LEVEL_LABELS: Record<QuestionLevel, string> = {
  beginner: 'Débutant',
  intermediate: 'Intermédiaire',
  advanced: 'Avancé',
}

export interface Question {
  id: string
  technology: string
  skill: string
  level: QuestionLevel
  type: QuestionType
  prompt: string
  options: string[]
  correct_options?: number[]
  explanation?: string | null
  is_active?: boolean
  created_by?: string | null
  created_at?: string
  updated_at?: string
}

export interface QuizSummary {
  id: string
  lesson_id: string
  title: string
  description: string | null
  pass_score: number
  randomize: boolean
  question_count: number | null
  is_published: boolean
  position: number
  created_by?: string | null
  created_at?: string
  updated_at?: string
}

export interface LearnerQuiz {
  quiz: QuizSummary
  question_count: number
  questions: Question[]
}

export interface QuizEditorDetails extends QuizSummary {
  question_ids: string[]
  questions: Question[]
}

export interface QuizQuestionResult {
  question_id: string
  prompt: string
  options: string[]
  selected_options: number[]
  correct_options: number[]
  is_correct: boolean
  explanation: string | null
  skill: string
  technology: string
}

export interface QuizSkillResult {
  skill: string
  correct: number
  total: number
  percentage: number
}

export interface QuizAttempt {
  id: string
  quiz_id: string
  user_id: string
  question_ids: string[]
  answers: Record<string, number[]>
  correct_count: number
  total: number
  score: number
  passed: boolean
  results: QuizQuestionResult[] | null
  skill_results: QuizSkillResult[]
  started_at: string
  completed_at: string | null
  created_at: string
  updated_at: string
  quiz?: {
    id: string
    title: string
    lesson_id?: string
    pass_score?: number
  } | null
}

export interface QuizAttemptSummary {
  id: string
  quiz_id: string
  user_id: string
  total: number
  score: number
  passed: boolean
  started_at: string
  completed_at: string | null
}

export interface StartQuizAttemptResult {
  attempt: QuizAttemptSummary
  quiz: QuizSummary
  questions: Question[]
}

export interface SubmitQuizAttemptResult {
  attempt: QuizAttempt
  quiz: QuizSummary
  results: QuizQuestionResult[]
  skill_results: QuizSkillResult[]
  score: number
  correct_count: number
  total: number
  passed: boolean
  progress?: {
    lesson_id: string
    completed: boolean
    completed_at: string | null
  } | null
}

export interface SkillStats {
  attempts: number
  correct: number
  total: number
  percentage: number
  skills: QuizSkillResult[]
}

export interface CreateQuestionPayload {
  technology: string
  skill: string
  level?: QuestionLevel
  type?: QuestionType
  prompt: string
  options: string[]
  correctOptions: number[]
  explanation?: string | null
  isActive?: boolean
}

export interface UpdateQuestionPayload {
  technology?: string
  skill?: string
  level?: QuestionLevel
  type?: QuestionType
  prompt?: string
  options?: string[]
  correctOptions?: number[]
  explanation?: string | null
  isActive?: boolean
}

export interface CreateQuizPayload {
  lessonId: string
  title: string
  description?: string | null
  passScore?: number
  randomize?: boolean
  questionCount?: number | null
  isPublished?: boolean
  position?: number
  questionIds: string[]
}

export interface UpdateQuizPayload {
  title?: string
  description?: string | null
  passScore?: number
  randomize?: boolean
  questionCount?: number | null
  isPublished?: boolean
  position?: number
  questionIds?: string[]
}
