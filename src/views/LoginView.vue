<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import type { User } from '@/types'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const name = ref('Pisey')
const role = ref<User['role']>('USER')

function submit() {
  if (!name.value.trim()) return
  auth.signIn(name.value, role.value)
  router.push(typeof route.query.next === 'string' ? route.query.next : '/')
}
</script>

<template>
  <div class="wrap">
    <form class="card box" @submit.prevent="submit">
      <div class="logo">GIC</div>
      <h1>Meeting Room Booking</h1>
      <p class="muted">Sign in to find and book a room.</p>
      <label class="field"><span>Your name</span>
        <input v-model="name" class="control" autocomplete="name" required />
      </label>
      <label class="field"><span>Demo role</span>
        <select v-model="role" class="control">
          <option value="USER">Campus user</option>
          <option value="ADMIN">Administrator</option>
        </select>
      </label>
      <button class="btn btn-primary" type="submit">Sign in</button>
      <p class="muted note">Demo sign-in uses your name and selected role.</p>
    </form>
  </div>
</template>

<style scoped>
.wrap { min-height: 100%; display: grid; place-items: center; padding: 24px; background: linear-gradient(180deg, var(--navy-900) 0 38%, var(--bg) 38%); }
.box { width: min(400px, 100%); padding: 32px; display: grid; gap: 16px; }
.logo { width: 52px; height: 40px; border-radius: 8px; background: var(--navy-900); color: #fff; display: grid; place-items: center; font-weight: 800; }
h1 { font-size: 24px; }
.note { font-size: 13px; }
</style>
