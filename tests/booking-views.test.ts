// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, expect, test, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { api } from '@/api'
import { useAuthStore } from '@/stores/auth'
import { useRoomsStore } from '@/stores/rooms'
import type { Booking } from '@/types'
import BookRoomView from '@/views/BookRoomView.vue'
import MyBookingsView from '@/views/MyBookingsView.vue'
import { shiftDate, todayISO } from '@/utils/time'

afterEach(() => vi.restoreAllMocks())

async function setup(path: string, query = {}) {
  const pinia = createPinia()
  setActivePinia(pinia)
  useRoomsStore().rooms = [{ id: 'r1', name: 'Lotus Room', floor: 'Building A', capacity: 12, amenities: [] }]
  const router = createRouter({
    history: createMemoryHistory(),
    routes: ['/book', '/rooms', '/bookings'].map(value => ({
      path: value, name: value.slice(1), component: MyBookingsView,
    })),
  })
  await router.push({ path, query })
  return { global: { plugins: [pinia, router] } }
}

test('the booking form rejects a three-hour slot before sending a booking request', async () => {
  const options = await setup('/book', {
    room: 'r1', date: shiftDate(todayISO(), 2), start: '10:00', end: '11:00',
  })
  const create = vi.spyOn(api, 'createBooking')
  const wrapper = mount(BookRoomView, options)
  await wrapper.get('#booking-length').setValue('180')
  await wrapper.get('form').trigger('submit')
  expect(wrapper.get('[role="alert"]').text()).toContain('Booking cannot be longer than 2 hours')
  expect(create).not.toHaveBeenCalled()
  wrapper.unmount()
})

test('personal booking rows offer cancellation only for the upcoming confirmed booking', async () => {
  const options = await setup('/bookings')
  useAuthStore().user = { id: 'owner', name: 'Owner', role: 'USER' }
  const booking: Booking = {
    id: 'open', roomId: 'r1', title: 'Upcoming meeting', date: shiftDate(todayISO(), 2),
    start: '10:00', end: '11:00', organizerId: 'owner', organizerName: 'Owner', status: 'CONFIRMED', tone: 'blue',
  }
  vi.spyOn(api, 'bookingsPage').mockResolvedValue({
    data: [booking, { ...booking, id: 'cancelled', title: 'Cancelled meeting', status: 'CANCELLED' }],
    total: 2, page: 1, limit: 10,
  })
  const wrapper = mount(MyBookingsView, options)
  await flushPromises()
  const rows = wrapper.findAll('.booking-card')
  expect(rows[0].get('button').text()).toContain('Cancel booking')
  expect(rows[1].text()).toContain('Cancelled')
  expect(rows[1].find('button').exists()).toBe(false)
  wrapper.unmount()
})
