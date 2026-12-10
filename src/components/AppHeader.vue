<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { KeyRound, CalendarDays, ChevronDown, DoorOpen, HelpCircle, Home, Search } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const query = ref('')
const menuOpen = ref(false)

const links = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/rooms', label: 'Rooms', icon: DoorOpen },
  { to: '/bookings', label: 'My Bookings', icon: CalendarDays },
]

function search() {
  const q = query.value.trim()
  router.push({ path: '/rooms', query: q ? { q } : {} })
}
function signOut() {
  menuOpen.value = false
  auth.signOut()
  router.push('/login')
}
</script>

<template>
  <header class="hdr">
    <RouterLink to="/" class="logo" aria-label="GIC home">GIC</RouterLink>
    <nav class="hdr-nav" aria-label="Primary">
      <RouterLink v-for="l in links" :key="l.to" :to="l.to" active-class="is-active">
        <component :is="l.icon" :size="18" /> {{ l.label }}
      </RouterLink>
    </nav>
    <form class="hdr-search" role="search" @submit.prevent="search">
      <Search :size="18" />
      <input v-model="query" type="search" placeholder="Search rooms by name or floor" aria-label="Search rooms" />
    </form>
    <div class="hdr-right">
      <RouterLink v-if="auth.user?.role === 'ADMIN'" to="/admin/bookings" class="icon-btn" aria-label="Bookings and keys">
        <KeyRound :size="20" />
      </RouterLink>
      <button class="icon-btn" type="button" aria-label="Help"><HelpCircle :size="20" /></button>
      <button class="lang" type="button" aria-label="Language: English">EN <ChevronDown :size="14" /></button>
      <div class="user">
        <button class="avatar-btn" type="button" :aria-expanded="menuOpen" @click="menuOpen = !menuOpen">
          <span class="avatar">{{ auth.firstName.charAt(0).toUpperCase() }}</span><ChevronDown :size="14" />
        </button>
        <div v-if="menuOpen" class="menu card">
          <p class="muted">Signed in as {{ auth.user?.name }}</p>
          <button class="btn btn-sm" type="button" @click="signOut">Sign out</button>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.hdr { display: flex; align-items: center; gap: 20px; padding: 0 24px; background: var(--navy-900); color: #fff; position: sticky; top: 0; z-index: 20; }
.logo { width: 44px; height: 36px; display: grid; place-items: center; border-radius: 8px; background: #fff; color: var(--navy-900); font-weight: 800; letter-spacing: .02em; }
.hdr-nav { display: flex; gap: 6px; margin-left: 12px; }
.hdr-nav a { display: flex; align-items: center; gap: 8px; height: 64px; padding: 0 16px; color: #c9d4ee; font-weight: 500; border-bottom: 3px solid transparent; }
.hdr-nav a:hover { color: #fff; }
.hdr-nav a.is-active { color: #fff; background: rgba(255, 255, 255, .1); border-bottom-color: #5b8dff; }
.hdr-search { flex: 1; max-width: 420px; margin-left: auto; display: flex; align-items: center; gap: 8px; height: 42px; padding: 0 14px; background: #fff; color: var(--muted); border-radius: 10px; }
.hdr-search input { flex: 1; border: 0; outline: 0; background: transparent; color: var(--ink); }
.hdr-right { display: flex; align-items: center; gap: 10px; }
.icon-btn { position: relative; width: 40px; height: 40px; display: grid; place-items: center; border-radius: 10px; border: 0; background: transparent; color: #fff; }
.icon-btn:hover { background: rgba(255, 255, 255, .1); }
.dot { position: absolute; top: 8px; right: 9px; width: 9px; height: 9px; border-radius: 50%; background: var(--red-600); border: 2px solid var(--navy-900); }
.lang { display: flex; align-items: center; gap: 6px; height: 38px; padding: 0 12px; border-radius: 10px; background: transparent; color: #fff; border: 1px solid rgba(255, 255, 255, .35); }
.user { position: relative; }
.avatar-btn { display: flex; align-items: center; gap: 6px; background: transparent; border: 0; color: #fff; }
.avatar { width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; background: var(--purple-600); font-weight: 700; }
.menu { position: absolute; right: 0; top: 48px; padding: 14px; display: grid; gap: 10px; min-width: 200px; color: var(--ink); }
@media (max-width: 1100px) { .hdr-nav, .hdr-search { display: none; } .hdr-right { margin-left: auto; } }
@media (max-width: 600px) {
  .hdr { padding-inline: 16px; gap: 10px; }
  .hdr-right { gap: 6px; }
  .icon-btn, .lang, .avatar-btn { min-height: 44px; }
}
</style>
