import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { ListQuery, Page } from '@/api'

export function usePagedList<T>(
  filters: string[],
  fetchPage: (query: ListQuery, signal: AbortSignal) => Promise<Page<T>>,
) {
  const route = useRoute()
  const router = useRouter()
  const query = computed(() => {
    const values: ListQuery = {}
    for (const key of ['page', 'limit', ...filters]) {
      const value = route.query[key]
      if (typeof value === 'string' && value) values[key] = value
    }
    return values
  })
  const result = shallowRef<Page<T>>({ data: [], page: 1, limit: 10, total: 0 })
  const loading = ref(true)
  const error = ref('')
  const revision = ref(0)
  watch([query, revision], async ([values], _, onCleanup) => {
    const request = new AbortController()
    onCleanup(() => request.abort())
    loading.value = true
    error.value = ''
    try {
      const page = await fetchPage(values, request.signal)
      if (!request.signal.aborted) result.value = page
    } catch (cause) {
      if (!request.signal.aborted) error.value = cause instanceof Error ? cause.message : 'Could not load this list.'
    } finally {
      if (!request.signal.aborted) loading.value = false
    }
  }, { immediate: true })

  function change(values: Record<string, string | undefined>) {
    return router.replace({ query: { ...route.query, ...values } })
  }

  return {
    query, result, loading, error,
    filter: (values: Record<string, string | undefined>) => change({ ...values, page: undefined }),
    go: (page: number) => change({ page: String(page) }),
    reload: () => { revision.value++ },
  }
}
