<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, Info } from 'lucide-vue-next'
import AppHeader from '@/components/AppHeader.vue'
import { demoProfiles, useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const profileId = ref('pisey')

function submit() {
  auth.signIn(profileId.value)
  const next = route.query.next
  void router.push(typeof next === 'string' && /^\/(?!\/)/.test(next) ? next : { name: 'rooms' })
}
</script>

<template>
  <AppHeader demo />
  <main class="login">
    <form class="card login-card" @submit.prevent="submit">
      <div>
        <h1 class="page-title">Sign in</h1>
        <p class="page-sub">Access campus meeting room search and reservations.</p>
      </div>
      <p class="demo-note"><Info :size="20" aria-hidden="true" /> Choose a seeded profile to use the local demo.</p>
      <div class="field">
        <label for="demo-profile">Demo profile</label>
        <select id="demo-profile" v-model="profileId" class="control">
          <option v-for="profile in demoProfiles" :key="profile.id" :value="profile.id">
            {{ profile.role === 'ADMIN' ? profile.name : `${profile.name} (campus user)` }}
          </option>
        </select>
      </div>
      <button class="btn btn-primary" type="submit">Sign in <ArrowRight :size="18" aria-hidden="true" /></button>
    </form>
  </main>
</template>

<style scoped>
.login { min-height: calc(100dvh - 64px); display: grid; place-items: center; padding: 24px 16px; }
.login-card { width: min(100%, 448px); padding: 32px; display: grid; gap: 16px; }
.demo-note { display: flex; align-items: flex-start; gap: 10px; padding: 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--muted); font-size: 14px; }
.demo-note svg { flex: none; color: var(--navy-700); }
@media (max-width: 600px) { .login-card { padding: 24px; } }
</style>
