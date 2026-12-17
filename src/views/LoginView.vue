<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight } from 'lucide-vue-next'
import AppHeader from '@/components/AppHeader.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const registering = ref(false)
const name = ref('')
const email = ref('')
const password = ref('')
const error = ref('')
const pending = ref(false)

async function submit() {
  if (pending.value) return
  pending.value = true
  error.value = ''
  try {
    await auth.signIn(email.value.trim(), password.value, registering.value ? name.value.trim() : undefined)
    const next = route.query.next
    await router.replace(typeof next === 'string' && /^\/(?![/\\])/.test(next) ? next : { name: 'rooms' })
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Try again.'
  } finally {
    pending.value = false
  }
}

function toggle() {
  registering.value = !registering.value
  password.value = ''
  error.value = ''
}
</script>

<template>
  <AppHeader demo />
  <main class="login">
    <form class="card login-card" @submit.prevent="submit">
      <h1 class="page-title">{{ registering ? 'Create an account' : 'Sign in' }}</h1>
      <p v-if="error" class="alert" role="alert">{{ error }}</p>
      <label v-if="registering" class="field">
        <span>Name</span>
        <input v-model="name" class="control" autocomplete="name" maxlength="100" required />
      </label>
      <label class="field">
        <span>Email</span>
        <input v-model="email" class="control" type="email" autocomplete="username" required />
      </label>
      <label class="field">
        <span>Password</span>
        <input v-model="password" class="control" type="password" minlength="8" maxlength="72"
          :autocomplete="registering ? 'new-password' : 'current-password'" required />
      </label>
      <button class="btn btn-primary" type="submit" :disabled="pending">
        {{ registering ? 'Register' : 'Sign in' }} <ArrowRight :size="18" aria-hidden="true" />
      </button>
      <button class="btn" type="button" :disabled="pending" @click="toggle">
        {{ registering ? 'Back to sign in' : 'Create an account' }}
      </button>
    </form>
  </main>
</template>

<style scoped>
.login { min-height: calc(100dvh - 64px); display: grid; place-items: center; padding: 24px 16px; }
.login-card { width: min(100%, 448px); padding: 32px; display: grid; gap: 16px; }
@media (max-width: 600px) { .login-card { padding: 24px; } }
</style>
