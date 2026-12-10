<script setup lang="ts">
import a101 from '../../resource/Room- images - Copy/Image-1.png'
import a102 from '../../resource/Room- images - Copy/Image-2.png'
import b201 from '../../resource/Room- images - Copy/Image-3.png'
import b202 from '../../resource/Room- images - Copy/Image-4.png'
import c301 from '../../resource/Room- images - Copy/Image-5.png'
import c302 from '../../resource/Room- images - Copy/Image-6.png'
import d101 from '../../resource/Room- images - Copy/Image.jpg'
import d102 from '../../resource/Room- images - Copy/Image placeholder-1.png'

defineProps<{ roomId: string }>()
const photos: Record<string, string | undefined> = { a101, a102, b201, b202, c301, c302, d101, d102 }
</script>

<template>
  <div class="room-thumb" aria-hidden="true">
    <img v-if="photos[roomId]" :src="photos[roomId]" alt="" loading="lazy" decoding="async" />
    <span v-else>{{ roomId.slice(0, 1).toUpperCase() }}</span>
  </div>
</template>

<style scoped>
img { width: 100%; height: 100%; min-height: 0; object-fit: cover; }
</style>
