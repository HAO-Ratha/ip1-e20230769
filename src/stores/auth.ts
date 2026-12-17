import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { api, setAuthorization } from '@/api'
import type { User } from '@/types'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const isAuthenticated = computed(() => user.value !== null)
  const firstName = computed(() => user.value?.name.split(' ')[0] ?? '')
  let expiration: ReturnType<typeof setTimeout> | undefined

  async function signIn(email: string, password: string, name?: string) {
    const session = await api.authenticate(email, password, name)
    clearTimeout(expiration)
    setAuthorization(session.accessToken, signOut)
    user.value = session.user
    expiration = setTimeout(signOut, session.expiresIn * 1000)
  }

  function signOut() {
    clearTimeout(expiration)
    setAuthorization()
    user.value = null
  }

  return { user, isAuthenticated, firstName, signIn, signOut }
})
