<script setup lang="ts">
import { BarChart3, CalendarCheck, CalendarDays, CalendarPlus, KeyRound, DoorOpen, HelpCircle, LayoutDashboard } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { computed } from 'vue'

const auth = useAuthStore()
const items = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/book', label: 'Book a Room', icon: CalendarPlus },
  { to: '/rooms', label: 'Rooms', icon: DoorOpen },
  { to: '/bookings', label: 'My Bookings', icon: CalendarDays },
  { to: '/admin/bookings', label: 'Bookings & Keys', icon: KeyRound, admin: true },
  { to: '/reports', label: 'Reports', icon: BarChart3, admin: true },
]
const visibleItems = computed(() => items.filter((item) => !item.admin || auth.user?.role === 'ADMIN'))
</script>

<template>
  <aside class="side">
    <div class="brand">
      <CalendarCheck :size="30" color="#2563eb" />
      <strong>Meeting Room<br />Booking</strong>
    </div>
    <nav aria-label="Sections">
      <RouterLink v-for="i in visibleItems" :key="i.to" :to="i.to" active-class="is-active">
        <component :is="i.icon" :size="20" />
        <span>{{ i.label }}</span>
      </RouterLink>
    </nav>
    <hr />
    <a class="help" href="#" @click.prevent><HelpCircle :size="20" /> Help &amp; Support</a>
  </aside>
</template>

<style scoped>
.side { background: var(--surface); border-right: 1px solid var(--line); padding: 24px 16px; position: sticky; top: 64px; height: calc(100vh - 64px); }
.brand { display: flex; align-items: center; gap: 12px; padding: 0 8px 24px; line-height: 1.2; }
nav { display: grid; gap: 4px; }
nav a, .help { display: flex; align-items: center; gap: 12px; height: 46px; padding: 0 14px; border-radius: 10px; color: #2b3856; font-weight: 500; }
nav a:hover, .help:hover { background: var(--bg); }
nav a.is-active { background: var(--blue-100); color: var(--navy-700); font-weight: 600; }
.count { margin-left: auto; min-width: 22px; height: 22px; padding: 0 6px; border-radius: 999px; background: var(--red-600); color: #fff; font-style: normal; font-size: 12px; font-weight: 700; display: grid; place-items: center; }
hr { border: 0; border-top: 1px solid var(--line); margin: 20px 8px; }
@media (max-width: 1000px) {
  .side { position: static; height: auto; padding: 6px 16px; border-right: 0; border-bottom: 1px solid var(--line); }
  .brand, hr, .help { display: none; }
  nav { display: flex; flex-wrap: wrap; }
  nav a { padding-inline: 10px; }
}
@media (max-width: 600px) {
  nav { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  nav a { height: auto; min-height: 44px; gap: 8px; font-size: 14px; }
  nav a svg { flex: none; }
}
</style>
