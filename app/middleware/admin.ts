import { useWalletStore } from '../stores/wallet'
import { workspaceModulesConfig } from '../config/workspaceModules'
import { hasWorkspaceLevel } from '../utils/workspaceAccess'

export default defineNuxtRouteMiddleware(() => {
  const wallet = useWalletStore()
  if (!hasWorkspaceLevel(wallet.isConnected, wallet.userInfo.level, workspaceModulesConfig.admin.levels)) {
    return navigateTo('/blockMain', { replace: true })
  }
})
