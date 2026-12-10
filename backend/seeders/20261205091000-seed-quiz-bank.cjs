'use strict'

const { randomUUID } = require('node:crypto')

const questions = [
  {
    technology: 'HTML',
    skill: 'Structure HTML',
    level: 'beginner',
    type: 'single',
    prompt: 'Quelle balise HTML représente le contenu principal d’une page ?',
    options: ['<header>', '<main>', '<aside>', '<footer>'],
    correctOptions: [1],
    explanation:
      'La balise <main> contient le contenu principal et unique de la page.',
  },
  {
    technology: 'CSS',
    skill: 'Mise en page CSS',
    level: 'beginner',
    type: 'single',
    prompt: 'Quelle propriété CSS active Flexbox sur un conteneur ?',
    options: ['display: flex', 'position: flex', 'flex: display', 'layout: flex'],
    correctOptions: [0],
    explanation:
      'On active Flexbox avec display: flex sur l’élément conteneur.',
  },
  {
    technology: 'JavaScript',
    skill: 'Asynchronisme JavaScript',
    level: 'intermediate',
    type: 'single',
    prompt: 'Que retourne une fonction déclarée avec async ?',
    options: ['Un tableau', 'Une promesse', 'Une chaîne', 'Rien du tout'],
    correctOptions: [1],
    explanation:
      'Une fonction async retourne toujours une Promise, même sans await.',
  },
  {
    technology: 'JavaScript',
    skill: 'Tableaux JavaScript',
    level: 'beginner',
    type: 'multiple',
    prompt: 'Quelles méthodes JavaScript créent un nouveau tableau ?',
    options: ['map', 'forEach', 'filter', 'push'],
    correctOptions: [0, 2],
    explanation:
      'map et filter renvoient un nouveau tableau ; forEach et push ne renvoient pas de nouveau tableau.',
  },
  {
    technology: 'React',
    skill: 'Composants React',
    level: 'intermediate',
    type: 'single',
    prompt: 'Quel hook React permet de mémoriser une valeur calculée ?',
    options: ['useEffect', 'useMemo', 'useRef', 'useContext'],
    correctOptions: [1],
    explanation:
      'useMemo mémorise le résultat d’un calcul et le recalcule seulement si ses dépendances changent.',
  },
  {
    technology: 'React',
    skill: 'État React',
    level: 'beginner',
    type: 'single',
    prompt: 'Quel hook déclare un état local dans un composant fonction ?',
    options: ['useState', 'useRouter', 'useFetch', 'useStyle'],
    correctOptions: [0],
    explanation: 'useState renvoie la valeur courante et sa fonction de mise à jour.',
  },
  {
    technology: 'Node.js',
    skill: 'Serveur Node.js',
    level: 'intermediate',
    type: 'single',
    prompt: 'Quel module natif de Node.js crée un serveur HTTP ?',
    options: ['fs', 'http', 'path', 'os'],
    correctOptions: [1],
    explanation: 'Le module http fournit createServer pour créer un serveur HTTP.',
  },
  {
    technology: 'Node.js',
    skill: 'Express',
    level: 'intermediate',
    type: 'single',
    prompt: 'Comment déclare-t-on une route GET avec Express ?',
    options: [
      'app.get("/route", handler)',
      'app.route("GET", "/route")',
      'app.fetch("/route")',
      'app.http.get("/route")',
    ],
    correctOptions: [0],
    explanation:
      'Express expose des méthodes comme app.get, app.post, app.patch… pour déclarer les routes.',
  },
  {
    technology: 'Python',
    skill: 'Bases Python',
    level: 'beginner',
    type: 'single',
    prompt: 'Quel type Python représente une valeur vraie ou fausse ?',
    options: ['int', 'bool', 'str', 'float'],
    correctOptions: [1],
    explanation: 'Le type bool contient les valeurs True et False.',
  },
  {
    technology: 'Python',
    skill: 'Fonctions Python',
    level: 'beginner',
    type: 'single',
    prompt: 'Quel mot-clé définit une fonction en Python ?',
    options: ['function', 'def', 'fun', 'func'],
    correctOptions: [1],
    explanation: 'En Python, une fonction se déclare avec le mot-clé def.',
  },
  {
    technology: 'MySQL',
    skill: 'Requêtes SQL',
    level: 'beginner',
    type: 'single',
    prompt: 'Quelle requête récupère toutes les lignes d’une table users ?',
    options: [
      'SELECT * FROM users',
      'GET ALL users',
      'SELECT users ALL',
      'SHOW FROM users',
    ],
    correctOptions: [0],
    explanation: 'SELECT * FROM users retourne toutes les colonnes et toutes les lignes.',
  },
  {
    technology: 'MySQL',
    skill: 'Jointures SQL',
    level: 'intermediate',
    type: 'single',
    prompt: 'Quelle jointure conserve toutes les lignes de la table de gauche ?',
    options: ['INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'CROSS JOIN'],
    correctOptions: [1],
    explanation:
      'LEFT JOIN conserve toutes les lignes de gauche, même sans correspondance à droite.',
  },
]

const quizzes = [
  {
    courseTitle: 'Développement Web avec HTML, CSS et JavaScript',
    title: 'Quiz HTML & CSS',
    description: 'Vérifiez vos bases en structure HTML et mise en page CSS.',
    passScore: 60,
    questionPrompts: [
      'Quelle balise HTML représente le contenu principal d’une page ?',
      'Quelle propriété CSS active Flexbox sur un conteneur ?',
    ],
  },
  {
    courseTitle: 'JavaScript moderne et ES2026',
    title: 'Quiz JavaScript',
    description: 'Asynchronisme, tableaux et méthodes modernes.',
    passScore: 60,
    questionPrompts: [
      'Que retourne une fonction déclarée avec async ?',
      'Quelles méthodes JavaScript créent un nouveau tableau ?',
    ],
  },
  {
    courseTitle: 'React et développement frontend',
    title: 'Quiz React',
    description: 'Composants, hooks et gestion d’état.',
    passScore: 60,
    questionPrompts: [
      'Quel hook React permet de mémoriser une valeur calculée ?',
      'Quel hook déclare un état local dans un composant fonction ?',
    ],
  },
  {
    courseTitle: 'Développement Web avec Node.js et Express',
    title: 'Quiz Node.js & Express',
    description: 'Serveur HTTP et routage Express.',
    passScore: 60,
    questionPrompts: [
      'Quel module natif de Node.js crée un serveur HTTP ?',
      'Comment déclare-t-on une route GET avec Express ?',
    ],
  },
  {
    courseTitle: 'Python',
    title: 'Quiz Python',
    description: 'Types et fonctions de base en Python.',
    passScore: 60,
    questionPrompts: [
      'Quel type Python représente une valeur vraie ou fausse ?',
      'Quel mot-clé définit une fonction en Python ?',
    ],
  },
  {
    courseTitle: 'Bases de données SQL et MySQL',
    title: 'Quiz MySQL',
    description: 'Requêtes et jointures SQL.',
    passScore: 60,
    questionPrompts: [
      'Quelle requête récupère toutes les lignes d’une table users ?',
      'Quelle jointure conserve toutes les lignes de la table de gauche ?',
    ],
  },
]

module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize

    await sequelize.transaction(async (transaction) => {
      const now = new Date()

      for (const question of questions) {
        const [existing] = await sequelize.query(
          'SELECT id FROM questions WHERE prompt = ? LIMIT 1',
          {
            replacements: [question.prompt],
            transaction,
          },
        )

        if (existing.length > 0) continue

        await sequelize.query(
          `INSERT INTO questions
             (id, technology, skill, level, type, prompt, options, correct_options,
              explanation, is_active, created_by, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NULL, ?, ?)`,
          {
            replacements: [
              randomUUID(),
              question.technology,
              question.skill,
              question.level,
              question.type,
              question.prompt,
              JSON.stringify(question.options),
              JSON.stringify(question.correctOptions),
              question.explanation,
              now,
              now,
            ],
            transaction,
          },
        )
      }

      const [questionRows] = await sequelize.query(
        'SELECT id, prompt FROM questions',
        { transaction },
      )
      const questionIdByPrompt = new Map(
        questionRows.map((row) => [row.prompt, row.id]),
      )

      for (const quiz of quizzes) {
        const [lessonRows] = await sequelize.query(
          `SELECT lessons.id
             FROM lessons
             JOIN course_modules ON course_modules.id = lessons.module_id
             JOIN courses ON courses.id = course_modules.course_id
            WHERE courses.title = ?
              AND lessons.deleted_at IS NULL
            ORDER BY course_modules.position ASC, lessons.position ASC
            LIMIT 1`,
          {
            replacements: [quiz.courseTitle],
            transaction,
          },
        )

        const lessonId = lessonRows[0]?.id
        if (!lessonId) continue

        const [existingQuiz] = await sequelize.query(
          'SELECT id FROM quizzes WHERE lesson_id = ? AND title = ? LIMIT 1',
          {
            replacements: [lessonId, quiz.title],
            transaction,
          },
        )

        const quizId = existingQuiz[0]?.id ?? randomUUID()

        if (existingQuiz.length > 0) {
          await sequelize.query(
            `UPDATE quizzes
                SET description = ?, pass_score = ?, is_published = 1, updated_at = ?
              WHERE id = ?`,
            {
              replacements: [quiz.description, quiz.passScore, now, quizId],
              transaction,
            },
          )
        } else {
          await sequelize.query(
            `INSERT INTO quizzes
               (id, lesson_id, title, description, pass_score, randomize,
                question_count, is_published, position, created_by, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, 1, NULL, 1, 0, NULL, ?, ?)`,
            {
              replacements: [
                quizId,
                lessonId,
                quiz.title,
                quiz.description,
                quiz.passScore,
                now,
                now,
              ],
              transaction,
            },
          )
        }

        await sequelize.query('DELETE FROM quiz_questions WHERE quiz_id = ?', {
          replacements: [quizId],
          transaction,
        })

        const rows = quiz.questionPrompts
          .map((prompt, index) => {
            const questionId = questionIdByPrompt.get(prompt)
            if (!questionId) return null

            return {
              id: randomUUID(),
              quiz_id: quizId,
              question_id: questionId,
              position: index,
              created_at: now,
              updated_at: now,
            }
          })
          .filter(Boolean)

        if (rows.length > 0) {
          await queryInterface.bulkInsert('quiz_questions', rows, {
            transaction,
          })
        }

        console.log(`Quiz « ${quiz.title} » prêt avec ${rows.length} questions.`)
      }
    })
  },

  async down(queryInterface) {
    const { Op } = require('sequelize')
    const titles = quizzes.map((quiz) => quiz.title)
    const prompts = questions.map((question) => question.prompt)

    await queryInterface.bulkDelete('quizzes', {
      title: { [Op.in]: titles },
    })
    await queryInterface.bulkDelete('questions', {
      prompt: { [Op.in]: prompts },
    })
  },
}
