import { EndedLivesView } from '../../components/lives/EndedLivesView'

export function TeacherEndedLives() {
  return (
    <EndedLivesView
      eyebrow="Espace enseignant"
      title="Lives terminés"
      description="Consultez l’historique de vos sessions, recherchez par titre et filtrez par durée."
      scopeLabel="Vos lives terminés"
      backTo="/teacher/lives"
      backLabel="Tous les lives"
    />
  )
}
