import type { LiveAccessMode, LiveStatus } from '../entities/live'

export type LiveTone =
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'neutral'

export function liveStatusMeta(status: LiveStatus): {
  label: string
  tone: LiveTone
} {
  if (status === 'live') return { label: 'En direct', tone: 'success' }
  if (status === 'scheduled') return { label: 'Programmé', tone: 'warning' }
  return { label: 'Terminé', tone: 'neutral' }
}

export function accessModeMeta(mode: LiveAccessMode): {
  label: string
  short: string
  description: string
} {
  if (mode === 'enrolled_only') {
    return {
      label: 'Accès direct aux inscrits',
      short: 'Inscrits',
      description:
        'Seuls les apprenants inscrits à ce cours peuvent rejoindre le live depuis leur espace.',
    }
  }

  if (mode === 'public') {
    return {
      label: 'Lien public direct',
      short: 'Public direct',
      description:
        'Toute personne disposant du lien rejoint immédiatement le live, sans validation.',
    }
  }

  return {
    label: 'Lien public avec salle d’attente',
    short: 'Salle d’attente',
    description:
      'Les invités demandent l’accès et vous validez chaque demande avant leur entrée.',
  }
}

export function formatLiveDate(value: string | null): string {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function formatLiveDuration(minutes: number | null): string {
  if (!minutes || minutes < 1) return 'Durée non précisée'

  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60

  if (hours === 0) return `${minutes} min`
  if (remainingMinutes === 0) return `${hours} h`

  return `${hours} h ${remainingMinutes} min`
}
