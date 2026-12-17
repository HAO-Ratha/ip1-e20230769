// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, expect, test, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { shiftDate, todayISO, campusInstant } from '@/utils/time'
import MyBookingsView from '@/views/MyBookingsView.vue'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

test('an owner edits a confirmed booking and the list displays the saved title', async () => {
  const date = shiftDate(todayISO(), 2)
  const startTime = campusInstant(date, '10:00').toISOString()
  const endTime = campusInstant(date, '11:00').toISOString()
  const original = {
    id: 'booking-1', roomId: 'r1', userId: 'owner', title: 'Original meeting',
    startTime, endTime, status: 'CONFIRMED', keyIssuedAt: null, returnedAt: null,
  }
  let saved = original
  const request = vi.fn(async (url: string, options?: RequestInit) => {
    if (url.endsWith('/bookings/booking-1') && options?.method === 'PATCH') {
      saved = { ...saved, ...JSON.parse(String(options.body)) }
      return Response.json(saved)
    }
    return Response.json({ data: [saved, { ...original, id: 'cancelled', status: 'CANCELLED' }], total: 2, page: 1, limit: 10 })
  })
  vi.stubGlobal('fetch', request)
  vi.stubEnv('VITE_API_URL', 'http://campus-api.test')
  const pinia = createPinia()
  setActivePinia(pinia)
  useAuthStore().user = { id: 'owner', name: 'Owner', role: 'USER' }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: ['/bookings', '/book'].map(path => ({ path, name: path.slice(1), component: MyBookingsView })),
  })
  await router.push('/bookings')
  const view = mount(MyBookingsView, { global: { plugins: [pinia, router] } })
  try {
    await flushPromises()
    const [upcoming, cancelled] = view.findAll('.booking-card')
    expect(cancelled.text()).not.toContain('Edit booking')
    const edit = upcoming.findAll('button').find(button => button.text() === 'Edit booking')
    expect(edit).toBeDefined()
    await edit?.trigger('click')
    await view.get('#edit-booking-title').setValue('Updated meeting')
    await view.get('#edit-booking-form').trigger('submit')
    await flushPromises()
    expect(request).toHaveBeenCalledWith('http://campus-api.test/bookings/booking-1',
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ title: 'Updated meeting', startTime, endTime }) }))
    expect(view.get('.booking-card').text()).toContain('Updated meeting')
  } finally {
    view.unmount()
  }
})
