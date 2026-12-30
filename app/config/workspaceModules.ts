import type { WorkspaceModuleDefinition } from '../types/workspace'

/** workspace 功能加入導覽；global 功能登入後由全站容器掛載。 */
export const workspaceModulesConfig = {
  // 僅在登入資料完全未提供 permissions / roles 時使用；目前預設全開。
  defaultAccess: 'all' as 'all' | 'restricted',
  admin: {
    levels: [0] as readonly number[]
  },
  modules: [
    {
      id: 'transactionHistory',
      label: '交易紀錄',
      icon: 'history',
      placement: 'workspace',
      enabled: true,
      levels: [0, 1],
      permissions: ['transactions:read'],
      roles: ['admin'],
      load: () => import('../components/TransactionHistoryModal.vue')
    },
    {
      id: 'accountManagement',
      label: '帳戶管理',
      icon: 'wallet',
      placement: 'workspace',
      enabled: true,
      levels: [0, 1],
      permissions: ['accounts:manage'],
      roles: ['admin'],
      load: () => import('../components/AccountEditModal.vue')
    },
    {
      id: 'partnerAccounts',
      label: '合作帳戶',
      icon: 'users',
      placement: 'workspace',
      enabled: true,
      levels: [0, 1],
      permissions: ['partners:manage'],
      roles: ['admin'],
      load: () => import('../components/SpecialStoreModal.vue')
    },
    {
      id: 'aiChat',
      label: 'AI 聊天室',
      icon: 'chat',
      placement: 'global',
      enabled: true,
      levels: [0, 1],
      permissions: ['chat:use'],
      roles: ['admin'],
      load: () => import('../components/AiChatModule.vue')
    },
    {
      id: 'accountRegistration',
      label: '註冊帳號',
      icon: 'plus',
      placement: 'workspace',
      enabled: true,
      public: true,
      levels: [],
      permissions: [],
      roles: [],
      load: () => import('../components/AccountRegistrationModal.vue')
    }
  ] as const satisfies readonly WorkspaceModuleDefinition[]
}

export type WorkspaceModuleId = typeof workspaceModulesConfig.modules[number]['id']
