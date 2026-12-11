import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

declare module 'vue-router' {
  interface RouteMeta { public?: boolean; admin?: boolean; title?: string }
}

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: () => import('@/views/LoginView.vue'), meta: { public: true, title: 'Sign in' } },
    { path: '/', name: 'dashboard', component: () => import('@/views/DashboardView.vue'), meta: { title: 'Dashboard' } },
    { path: '/book', name: 'book', component: () => import('@/views/BookRoomView.vue'), meta: { title: 'Book a Room' } },
    { path: '/rooms', name: 'rooms', component: () => import('@/views/RoomsView.vue'), meta: { title: 'Rooms' } },
    { path: '/rooms/:id', name: 'room-detail', component: () => import('@/views/RoomDetailView.vue'), props: true, meta: { title: 'Room Details' } },
    { path: '/bookings', name: 'bookings', component: () => import('@/views/MyBookingsView.vue'), meta: { title: 'My Bookings' } },
    { path: '/approvals', redirect: '/admin/bookings' },
    { path: '/admin/bookings', name: 'admin-bookings', component: () => import('@/views/AdminBookingsView.vue'), meta: { admin: true, title: 'Bookings & Keys' } },
    { path: '/reports', name: 'reports', component: () => import('@/views/ReportsView.vue'), meta: { admin: true, title: 'Reports' } },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFoundView.vue'), meta: { public: true, title: 'Page Not Found' } },
  ],
})

// Step 1 of the booking journey: sign in.
router.beforeEach((to) => {
  const auth = useAuthStore()
  if (!to.meta.public && !auth.isAuthenticated) return { name: 'login', query: { next: to.fullPath } }
  if (to.meta.admin && auth.user?.role !== 'ADMIN') return { name: 'dashboard' }
  if (to.name === 'login' && auth.isAuthenticated) return { name: 'dashboard' }
})
router.afterEach((to) => { document.title = `${to.meta.title ?? 'Meeting Room Booking'} · GIC` })

export default router
