import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { User } from '@/types'

const KEY = 'mrb.user'

function load(): User | null {
  try {
    const raw = localStorage.getItem(KEY)
    const user = raw ? (JSON.parse(raw) as User) : null
    return user?.role === 'USER' || user?.role === 'ADMIN' ? user : null
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(load())
  const isAuthenticated = computed(() => user.value !== null)
  const firstName = computed(() => user.value?.name.split(' ')[0] ?? '')

  function signIn(name: string, role: User['role']) {
    const clean = name.trim()
    // Demo auth: id is derived from the name. Replace with a real login call.
    user.value = { id: `u-${clean.toLowerCase().replace(/\s+/g, '-')}`, name: clean, role }
    try { localStorage.setItem(KEY, JSON.stringify(user.value)) } catch { /* ignore */ }
  }

  function signOut() {
    user.value = null
    try { localStorage.removeItem(KEY) } catch { /* ignore */ }
  }

  return { user, isAuthenticated, firstName, signIn, signOut }
})
