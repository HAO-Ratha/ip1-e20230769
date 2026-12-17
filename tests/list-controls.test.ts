// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { expect, test, vi } from 'vitest'
import { defineComponent } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import BookingStatusFilter from '@/components/BookingStatusFilter.vue'
import ListPagination from '@/components/ListPagination.vue'
import { usePagedList } from '@/utils/usePagedList'

test('pagination emits the next page and disables impossible navigation', async () => {
  const wrapper = mount(ListPagination, { props: { page: 1, limit: 10, total: 21 } })
  const [previous, next] = wrapper.findAll('button')
  expect(previous.element.disabled).toBe(true)
  await next.trigger('click')
  expect(wrapper.emitted('change')).toEqual([[2]])
  await wrapper.setProps({ page: 3 })
  expect(next.element.disabled).toBe(true)
})

test('the booking status selector emits the API status and clears the filter', async () => {
  const wrapper = mount(BookingStatusFilter, { props: { modelValue: '' } })
  await wrapper.get('select').setValue('KEY_ISSUED')
  await wrapper.setProps({ modelValue: 'KEY_ISSUED' })
  expect(wrapper.get('select').element.value).toBe('KEY_ISSUED')
  await wrapper.get('select').setValue('')
  expect(wrapper.emitted('update:modelValue')).toEqual([['KEY_ISSUED'], ['']])
})

test('a bookmarked list sends its URL filters and page, and editing a filter resets the page', async () => {
  const fetch = vi.fn(async () => ({ data: [], page: 1, limit: 10, total: 0 }))
  const page = defineComponent({
    setup: () => usePagedList(['status'], fetch),
    template: '<button @click="filter({ status: \'CANCELLED\' })">Filter</button>',
  })
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/bookings', component: page }] })
  await router.push('/bookings?status=CONFIRMED&page=2')
  const wrapper = mount(page, { global: { plugins: [router] } })
  await flushPromises()
  expect(fetch).toHaveBeenLastCalledWith({ status: 'CONFIRMED', page: '2' }, expect.any(AbortSignal))
  await wrapper.get('button').trigger('click')
  await flushPromises()
  expect(router.currentRoute.value.query).toEqual({ status: 'CANCELLED' })
  expect(fetch).toHaveBeenLastCalledWith({ status: 'CANCELLED' }, expect.any(AbortSignal))
  wrapper.unmount()
})
