<script setup lang="ts">
defineProps<{ loading: boolean; label: string; error: string }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="card empty">
    <p v-if="loading" role="status">{{ label }}</p>
    <template v-else>
      <p role="alert">{{ error }}</p>
      <button class="btn" type="button" @click="$emit('retry')">Try again</button>
    </template>
  </div>
</template>

<style scoped>
.btn { margin-top: 12px; }
</style>
