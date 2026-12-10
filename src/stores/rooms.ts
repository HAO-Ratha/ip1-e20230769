import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { api } from '@/services/api'
import type { Room } from '@/types'

export const useRoomsStore = defineStore('rooms', () => {
  const rooms = ref<Room[]>([])
  const loading = ref(false)
  const filterRoomId = ref<string>('all')

  const visibleRooms = computed(() =>
    filterRoomId.value === 'all' ? rooms.value : rooms.value.filter((r) => r.id === filterRoomId.value),
  )
  const byId = (id: string) => rooms.value.find((r) => r.id === id)

  async function load() {
    loading.value = true
    try { rooms.value = await api.listRooms() } finally { loading.value = false }
  }

  return { rooms, loading, filterRoomId, visibleRooms, byId, load }
})
