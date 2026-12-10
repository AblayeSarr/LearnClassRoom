import { EndedLivesView } from '../../components/lives/EndedLivesView'

export function AdminEndedLives() {
  return (
    <EndedLivesView
      eyebrow="Administration"
      title="Lives terminés"
      description="Historique de toutes les sessions terminées de la plateforme."
      scopeLabel="Les lives terminés de la plateforme"
      backTo="/admin"
      backLabel="Vue d’ensemble"
    />
  )
}
