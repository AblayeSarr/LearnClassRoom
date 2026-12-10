import type { UserRole } from '../entities/user'

export function getRoleHomePath(role: UserRole): string {
  switch (role) {
    case 'admin':
      return '/admin'
    case 'teacher':
      return '/teacher'
    default:
      return '/learner'
  }
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'admin':
      return 'Administrateur'
    case 'teacher':
      return 'Enseignant'
    default:
      return 'Apprenant'
  }
}
