<script setup lang="ts">
withDefaults(defineProps<{ heading?: string; description?: string }>(), {
  heading: 'Page not found',
  description: 'The page you requested does not exist.',
})
</script>

<template>
  <div class="page missing">
    <section class="card empty">
      <p class="muted">404</p>
      <h1>{{ heading }}</h1>
      <p>{{ description }}</p>
      <RouterLink class="btn btn-primary" :to="{ name: 'rooms' }">Browse rooms</RouterLink>
    </section>
  </div>
</template>

<style scoped>
.missing { max-width: 620px; margin-inline: auto; }
h1 { color: var(--ink); margin: 4px 0 8px; }
.btn { margin-top: 16px; }
</style>
