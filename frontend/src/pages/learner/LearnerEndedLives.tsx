import { EndedLivesView } from '../../components/lives/EndedLivesView'

export function LearnerEndedLives() {
  return (
    <EndedLivesView
      eyebrow="Mon parcours"
      title="Lives terminés"
      description="Retrouvez l’historique des sessions en direct auxquelles vous avez participé."
      scopeLabel="Les lives terminés de vos cours"
      backTo="/learner/lives"
      backLabel="Tous les lives"
    />
  )
}
