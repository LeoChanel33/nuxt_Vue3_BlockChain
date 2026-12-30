import type { Component } from 'vue'

/** 登入成功後由認證回應提供；未提供權限時採用 Config 的 defaultAccess。 */
export interface WorkspaceAccess {
  permissions?: string[]
  roles?: string[]
}

export interface WorkspaceModuleDefinition {
  id: string
  label: string
  icon: string
  placement: 'workspace' | 'global'
  enabled: boolean
  /** 公開模組不檢查登入、level、permissions 或 roles。 */
  public?: boolean
  levels: readonly number[]
  permissions: readonly string[]
  roles: readonly string[]
  load: () => Promise<{ default: Component }>
}
