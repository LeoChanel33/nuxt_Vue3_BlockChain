import { computed, ref, watch } from 'vue'
import { useWalletStore } from '../stores/wallet'
import { workspaceModulesConfig, type WorkspaceModuleId } from '../config/workspaceModules'
import { canAccessWorkspaceModule, hasWorkspaceLevel } from '../utils/workspaceAccess'

export function useWorkspaceModules() {
  const wallet = useWalletStore()
  // 每個工作空間持有自己的視窗狀態，避免跨 SSR 請求共用。
  const activeModuleId = ref<WorkspaceModuleId | null>(null)
  const registeredModules = workspaceModulesConfig.modules
  const canAccessAdmin = computed(() => hasWorkspaceLevel(
    wallet.isConnected, wallet.userInfo.level, workspaceModulesConfig.admin.levels
  ))
  const canOpenModule = (id: string) => {
    const module = registeredModules.find(item => item.id === id)
    return !!module && canAccessWorkspaceModule(
      module, wallet.isConnected, wallet.moduleAccess, workspaceModulesConfig.defaultAccess,
      wallet.userInfo.level
    )
  }
  const availableModules = computed(() => registeredModules.filter(module => canOpenModule(module.id)))
  const globalModules = computed(() => availableModules.value.filter(module => module.placement === 'global'))
  const navigationModules = computed(() => registeredModules.filter(module =>
    module.placement === 'workspace' && module.enabled && (!wallet.isConnected || canOpenModule(module.id))
  ))
  const activeModule = computed(() =>
    availableModules.value.find(module => module.id === activeModuleId.value) ?? null
  )

  function closeModule() {
    activeModuleId.value = null
  }

  function openModule(id: string): boolean {
    if (!registeredModules.some(module => module.id === id && module.placement === 'workspace') || !canOpenModule(id)) return false
    activeModuleId.value = id as WorkspaceModuleId
    return true
  }

  // 登出或收回權限時銷毀整個功能，包含其二次確認與明細視窗。
  watch(activeModule, module => {
    if (!module) closeModule()
  }, { flush: 'sync' })

  return {
    canAccessAdmin,
    navigationModules,
    availableModules,
    globalModules,
    activeModule,
    canOpenModule,
    openModule,
    closeModule
  }
}
