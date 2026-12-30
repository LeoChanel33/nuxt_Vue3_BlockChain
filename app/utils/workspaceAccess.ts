import type { WorkspaceAccess, WorkspaceModuleDefinition } from '../types/workspace'

export function hasWorkspaceLevel(
  connected: boolean,
  level: number | null,
  allowedLevels: readonly number[]
): boolean {
  return connected && level !== null && allowedLevels.includes(level)
}

export function canAccessWorkspaceModule(
  module: WorkspaceModuleDefinition,
  connected: boolean,
  access: WorkspaceAccess,
  defaultAccess: 'all' | 'restricted',
  level: number | null
): boolean {
  if (!module.enabled) return false
  if (module.public) return true
  if (!hasWorkspaceLevel(connected, level, module.levels)) return false
  if (access.permissions === undefined && access.roles === undefined) {
    return defaultAccess === 'all'
  }

  const permissions = access.permissions ?? []
  const roles = access.roles ?? []
  return permissions.includes('*')
    || (module.permissions.length > 0 && module.permissions.every(permission => permissions.includes(permission)))
    || module.roles.some(role => roles.includes(role))
    || (module.permissions.length === 0 && module.roles.length === 0)
}
