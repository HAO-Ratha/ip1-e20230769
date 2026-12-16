import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { api } from '@/api'
import type { Room } from '@/types'

export const useRoomsStore = defineStore('rooms', () => {
  const rooms = ref<Room[]>([])
  const loading = ref(false)
  const error = ref('')
  const filterRoomId = ref<string>('all')

  const visibleRooms = computed(() =>
    filterRoomId.value === 'all' ? rooms.value : rooms.value.filter((r) => r.id === filterRoomId.value),
  )
  const byId = (id: string) => rooms.value.find((r) => r.id === id)

  async function load() {
    if (loading.value) return
    loading.value = true
    error.value = ''
    try {
      rooms.value = await api.listRooms()
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : 'Could not load rooms.'
    } finally {
      loading.value = false
    }
  }

  return { rooms, loading, error, filterRoomId, visibleRooms, byId, load }
})
