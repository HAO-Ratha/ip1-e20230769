// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, expect, test, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { api } from '@/api'
import { useAuthStore } from '@/stores/auth'
import { useBookingsStore } from '@/stores/bookings'
import { useRoomsStore } from '@/stores/rooms'
import type { Booking } from '@/types'
import BookRoomView from '@/views/BookRoomView.vue'
import MyBookingsView from '@/views/MyBookingsView.vue'
import ReportsView from '@/views/ReportsView.vue'
import RoomDetailView from '@/views/RoomDetailView.vue'
import RoomsView from '@/views/RoomsView.vue'
import { shiftDate, todayISO } from '@/utils/time'

afterEach(() => vi.restoreAllMocks())

async function setup(path: string, query = {}) {
  const pinia = createPinia()
  setActivePinia(pinia)
  useRoomsStore().rooms = [{ id: 'r1', name: 'Lotus Room', floor: 'Building A', capacity: 12, amenities: [] }]
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [...['/book', '/rooms', '/bookings'].map(value => ({
      path: value, name: value.slice(1), component: MyBookingsView,
    })), { path: '/rooms/:id', name: 'room-detail', component: RoomsView }],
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

test('room cards stay visible when the separate availability request fails', async () => {
  const options = await setup('/rooms')
  vi.spyOn(api, 'roomsPage').mockResolvedValue({
    data: useRoomsStore().rooms, total: 1, page: 1, limit: 10,
  })
  useBookingsStore().scheduleErrors[todayISO()] = 'Availability request failed'
  const wrapper = mount(RoomsView, options)
  await flushPromises()
  expect(wrapper.get('.room-card').text()).toContain('Lotus Room')
  expect(wrapper.get('.room-card').text()).toContain('Availability unknown')
  expect(wrapper.get('[role="alert"]').text()).toContain('Room availability could not be loaded')
  wrapper.unmount()
})

test('room detail shows a valid occupied slot as unavailable', async () => {
  const options = await setup('/rooms')
  const check = vi.spyOn(api, 'roomAvailability').mockResolvedValue({ available: false })
  const wrapper = mount(RoomDetailView, { ...options, props: { id: 'r1' } })
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  expect(check).toHaveBeenCalled()
  expect(wrapper.get('[role="status"]').text()).toBe('Unavailable for this time')
  wrapper.unmount()
})

test('administrator reports display booking counts by room and status', async () => {
  const options = await setup('/rooms')
  vi.spyOn(api, 'bookingStats').mockResolvedValue({
    total: 3, overdue: 0,
    byStatus: { CONFIRMED: 2, KEY_ISSUED: 0, COMPLETED: 1, CANCELLED: 0 },
    byRoom: [{ id: 'r1', name: 'Lotus Room', total: 3 }],
  })
  const wrapper = mount(ReportsView, options)
  await flushPromises()
  expect(wrapper.get('dl[aria-label="Bookings by room"] div').text()).toMatch(/Lotus Room\s*3/)
  expect(wrapper.get('dl[aria-label="Bookings by status"] div').text()).toMatch(/Confirmed\s*2/)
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
  expect(rows[0].findAll('button').map(button => button.text())).toContain('Cancel booking')
  expect(rows[1].text()).toContain('Cancelled')
  expect(rows[1].find('button').exists()).toBe(false)
  wrapper.unmount()
})
