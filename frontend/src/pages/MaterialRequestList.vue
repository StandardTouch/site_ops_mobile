<template>
	<div class="mx-auto max-w-md px-6 pb-6 pt-8">
		<p class="mb-2.5 font-mono text-xs uppercase tracking-[0.14em] text-muted">Material requests</p>
		<h1 class="mb-5 font-display text-[40px] font-bold leading-[1.02] tracking-tight text-ink">What do you<br />need today?</h1>
		<router-link
			to="/material-requests/new"
			class="flex h-[60px] items-center justify-between rounded-lg bg-accent px-5 text-lg font-semibold text-on-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
		>
			<span>Request materials</span>
			<Icon name="arrow-right" class="h-[22px] w-[22px]" />
		</router-link>

		<div class="-mx-3 mt-7 flex gap-1.5 text-[15px]" role="tablist">
			<button
				v-for="f in filters"
				:key="f"
				type="button"
				role="tab"
				:aria-selected="filter === f"
				class="min-h-11 border-b-2 px-3"
				:class="filter === f ? 'border-ink font-semibold text-ink' : 'border-transparent text-muted'"
				@click="filter = f"
			>
				{{ f }}
			</button>
		</div>

		<div class="border-t border-line">
			<SkeletonRows v-if="loading" />

			<div v-else-if="loadError" class="py-10 text-center">
				<p class="mb-4 text-base text-muted">Could not load your requests.</p>
				<BigButton variant="secondary" class="!w-auto" @click="load">Try again</BigButton>
			</div>

			<div v-else-if="!items.length" class="py-14">
				<p class="mb-2 font-display text-3xl font-bold leading-tight tracking-tight text-ink">Nothing requested yet.</p>
				<p class="text-[17px] text-muted">Requests you send will show here, with their status.</p>
			</div>

			<p v-else-if="!visible.length" class="py-10 text-base text-muted">No {{ filter.toLowerCase() }} requests.</p>

			<template v-else>
			<router-link
				v-for="mr in visible"
				:key="mr.name"
				:to="`/material-requests/${mr.name}`"
				class="flex min-h-[76px] items-center gap-3.5 border-b border-line focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
			>
				<div class="min-w-0 flex-1">
					<p class="truncate text-[17px] font-medium text-ink">{{ mr.project_cost_center || mr.name }}</p>
					<p class="mt-0.5 truncate text-sm text-muted">{{ mr.name }} · {{ formatDate(mr.transaction_date) }}</p>
				</div>
				<StatusDot :status="mr.status" />
			</router-link>
			</template>
		</div>
	</div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getList } from '../utils/frappeApi'
import { toast } from '../utils/toast'
import BigButton from '../components/BigButton.vue'
import StatusDot from '../components/StatusDot.vue'
import SkeletonRows from '../components/SkeletonRows.vue'
import Icon from '../components/Icon.vue'

const filters = ['All', 'Pending', 'Ordered', 'Received']
const filter = ref('All')
const items = ref([])
const loading = ref(true)
const loadError = ref(false)

const visible = computed(() => (filter.value === 'All' ? items.value : items.value.filter((m) => m.status === filter.value)))

function formatDate(iso) {
	if (!iso) return ''
	const [y, m, d] = iso.split('-').map(Number)
	return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

async function load() {
	loading.value = true
	loadError.value = false
	try {
		items.value = await getList('Material Request', {
			fields: ['name', 'status', 'transaction_date', 'project_cost_center'],
			order_by: 'creation desc',
			limit_page_length: 50,
		})
	} catch (e) {
		loadError.value = true
		toast.error(e.messages?.[0] || e.message || 'Failed to load requests')
	} finally {
		loading.value = false
	}
}

onMounted(load)
</script>
