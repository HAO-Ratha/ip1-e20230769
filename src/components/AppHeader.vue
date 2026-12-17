<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Building2, CalendarDays, CalendarPlus, ChevronDown, DoorOpen, KeyRound } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { useBookingFlowStore } from '@/stores/bookingFlow'

defineProps<{ demo?: boolean }>()

const auth = useAuthStore()
const flow = useBookingFlowStore()
const route = useRoute()
const router = useRouter()
const menuOpen = ref(false)
const initials = computed(() => auth.user?.name.trim().split(/\s+/).slice(0, 2)
  .map((name) => name[0]).join('').toUpperCase())
const isAdmin = computed(() => auth.user?.role === 'ADMIN')
const links = computed(() => [
  { name: 'rooms', label: 'Rooms', icon: DoorOpen },
  { name: 'book', label: 'Book a Room', icon: CalendarPlus },
  isAdmin.value
    ? { name: 'admin-bookings', label: 'Bookings & Keys', icon: KeyRound }
    : { name: 'bookings', label: 'My Bookings', icon: CalendarDays },
] as const)

watch(() => route.fullPath, () => { menuOpen.value = false })

function closeMenuOnExit(event: FocusEvent) {
  if (event.currentTarget instanceof HTMLElement &&
      !(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) {
    menuOpen.value = false
  }
}

function signOut() {
  menuOpen.value = false
  flow.reset()
  auth.signOut()
  void router.push({ name: 'login' })
}
</script>

<template>
  <header class="header">
    <div class="header-inner">
      <RouterLink v-if="!demo" :to="{ name: 'rooms' }" class="brand">
        <span class="brand-icon"><Building2 :size="21" aria-hidden="true" /></span>
        Campus Booking
      </RouterLink>
      <div v-else class="brand">
        <span class="brand-icon"><Building2 :size="21" aria-hidden="true" /></span>
        Campus Booking
      </div>

      <span v-if="demo" class="demo-label muted">Campus accounts</span>
      <template v-else>
        <nav class="navigation" aria-label="Main navigation">
          <RouterLink v-for="link in links" :key="link.name" :to="{ name: link.name }"
            :class="{ 'router-link-active': link.name === 'rooms' && route.name === 'room-detail' }">
            <component :is="link.icon" :size="19" aria-hidden="true" />
            <span>{{ link.label }}</span>
          </RouterLink>
        </nav>

        <div class="account" @keydown.esc="menuOpen = false" @focusout="closeMenuOnExit">
          <button class="account-toggle" type="button" :aria-label="'Account for ' + auth.user?.name"
            :aria-expanded="menuOpen" aria-controls="account-options" @click="menuOpen = !menuOpen">
            <span class="avatar" aria-hidden="true">{{ initials }}</span>
            <span class="account-name">{{ auth.user?.name }}</span>
            <ChevronDown class="account-name" :size="15" aria-hidden="true" />
          </button>
          <div v-show="menuOpen" id="account-options" class="card account-options">
            <RouterLink :to="{ name: 'dashboard' }">Dashboard</RouterLink>
            <template v-if="isAdmin">
              <RouterLink :to="{ name: 'bookings' }">My Bookings</RouterLink>
              <RouterLink :to="{ name: 'reports' }">Reports</RouterLink>
            </template>
            <button type="button" @click="signOut">Sign out</button>
          </div>
        </div>
      </template>
    </div>
  </header>
</template>

<style scoped>
.header { position: sticky; top: 0; z-index: 20; background: var(--surface); border-bottom: 1px solid var(--line); }
.header-inner { display: flex; align-items: center; gap: 28px; max-width: var(--content-width); min-height: 64px; padding: 0 20px; margin-inline: auto; }
.brand { display: inline-flex; flex: none; align-items: center; gap: 12px; font-size: 17px; font-weight: 700; }
.brand-icon { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 8px; background: var(--navy-700); color: white; }
.demo-label, .account { margin-left: auto; }
.demo-label { font-size: 12px; }
.navigation { display: flex; align-items: center; gap: 6px; }
.navigation a { display: flex; min-height: 44px; align-items: center; gap: 8px; padding: 0 14px; border-radius: 8px; font-size: 14px; font-weight: 600; }
.navigation a:hover { background: var(--bg); }
.navigation a.router-link-active { color: var(--navy-700); background: var(--blue-100); }
.account { position: relative; }
.account-toggle { display: flex; min-height: 44px; align-items: center; gap: 8px; padding: 3px 10px 3px 4px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); font-size: 14px; font-weight: 600; }
.account-name { max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.avatar { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; background: var(--navy-700); color: white; font-size: 12px; }
.account-options { position: absolute; right: 0; top: calc(100% + 8px); min-width: 172px; padding: 4px; }
.account-options a, .account-options button { display: block; width: 100%; padding: 10px 12px; text-align: left; border: 0; border-radius: 6px; background: transparent; }
.account-options a:hover, .account-options button:hover { background: var(--bg); }
@media (max-width: 900px) {
  .header-inner { gap: 12px; padding-inline: 16px; }
  .account-toggle { padding: 4px; min-width: 44px; justify-content: center; }
  .account-name { display: none; }
  .navigation { position: fixed; inset: auto 0 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0; padding-bottom: env(safe-area-inset-bottom); background: var(--surface); border-top: 1px solid var(--line); }
  .navigation a { min-height: 64px; flex-direction: column; justify-content: center; gap: 4px; padding: 4px; border-radius: 0; font-size: 12px; }
  .navigation a.router-link-active { background: var(--blue-50); }
}
</style>
