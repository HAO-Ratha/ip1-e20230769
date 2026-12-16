import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { setDemoProfile } from '@/api'
import type { User } from '@/types'

const KEY = 'mrb.demo-profile'
export const demoProfiles = [
  { id: 'pisey', name: 'Pisey', role: 'USER' },
  { id: 'sokha', name: 'Sokha', role: 'USER' },
  { id: 'admin', name: 'Administrator', role: 'ADMIN' },
] satisfies User[]

function load(): User | null {
  try {
    const id = localStorage.getItem(KEY)
    return demoProfiles.find(profile => profile.id === id) ?? null
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(load())
  setDemoProfile(user.value?.id)
  const isAuthenticated = computed(() => user.value !== null)
  const firstName = computed(() => user.value?.name.split(' ')[0] ?? '')

  function signIn(id: string) {
    const profile = demoProfiles.find(candidate => candidate.id === id)
    if (!profile) return
    setDemoProfile(profile.id)
    user.value = profile
    try { localStorage.setItem(KEY, profile.id) } catch { /* ignore */ }
  }

  function signOut() {
    setDemoProfile()
    user.value = null
    try { localStorage.removeItem(KEY) } catch { /* ignore */ }
  }

  return { user, isAuthenticated, firstName, signIn, signOut }
})
