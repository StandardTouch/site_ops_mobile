<template>
	<div class="mx-auto max-w-md px-6 pb-8 pt-4">
		<router-link
			to="/material-requests"
			class="-ml-3 flex h-11 w-11 items-center justify-center text-ink"
			aria-label="Back to requests"
		>
			<Icon name="chevron-left" class="h-6 w-6" />
		</router-link>

		<LoadingSpinner v-if="loading" />

		<div v-else-if="loadError" class="py-10">
			<p class="mb-4 font-display text-3xl font-bold leading-tight tracking-tight text-ink">Could not load this request.</p>
			<BigButton variant="secondary" @click="load">Try again</BigButton>
		</div>

		<div v-else-if="doc" class="pt-2">
			<p class="mb-2.5 font-mono text-xs uppercase tracking-[0.14em] text-muted">{{ doc.name }}</p>
			<h1 class="font-display text-4xl font-bold leading-[1.06] tracking-tight text-ink">{{ doc.project_cost_center || 'Material request' }}</h1>
			<div class="mb-6 mt-3"><StatusDot :status="doc.status" /></div>

			<div class="flex justify-between border-t border-line py-3"><span class="text-muted">Raised</span><span>{{ formatDate(doc.transaction_date) }}</span></div>
			<div v-if="doc.company" class="flex justify-between border-t border-line py-3"><span class="text-muted">Company</span><span>{{ doc.company }}</span></div>
			<div v-if="doc.site_remarks" class="border-t border-line py-3">
				<p class="mb-1 text-muted">Note</p>
				<p>{{ doc.site_remarks }}</p>
			</div>

			<p class="mb-1 mt-6 border-t border-line pt-4 font-mono text-xs uppercase tracking-[0.14em] text-muted">{{ doc.items.length === 1 ? '1 item' : `${doc.items.length} items` }}</p>
			<div v-for="row in doc.items" :key="row.name" class="border-b border-line py-3">
				<div class="flex items-baseline justify-between gap-3">
					<p class="text-lg text-ink">{{ row.item_name || row.item_code }}</p>
					<p class="whitespace-nowrap text-ink">{{ row.qty }} {{ row.uom }}</p>
				</div>
				<p class="mt-0.5 text-sm text-muted">
					<span v-if="row.item_name && row.item_name !== row.item_code" class="font-mono text-xs">{{ row.item_code }} · </span>{{ row.warehouse }}
				</p>
			</div>

			<BigButton variant="secondary" class="mt-6" @click="requestAgain">Request again</BigButton>
		</div>
	</div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import BigButton from '../components/BigButton.vue'
import { saveDraft } from '../utils/draft'
import { useSessionStore } from '../stores/session'
import { getDoc } from '../utils/frappeApi'
import { toast } from '../utils/toast'
import StatusDot from '../components/StatusDot.vue'
import LoadingSpinner from '../components/LoadingSpinner.vue'
import Icon from '../components/Icon.vue'

const props = defineProps({ name: String })

const router = useRouter()
const session = useSessionStore()
const doc = ref(null)
const loading = ref(true)
const loadError = ref(false)

function formatDate(iso) {
	if (!iso) return ''
	const [y, m, d] = iso.split('-').map(Number)
	return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

async function load() {
	loading.value = true
	loadError.value = false
	try {
		doc.value = await getDoc('Material Request', props.name)
	} catch (e) {
		loadError.value = true
		toast.error(e.messages?.[0] || e.message || 'Failed to load request')
	} finally {
		loading.value = false
	}
}
onMounted(load)

async function requestAgain() {
	if (!session.user) await session.fetch().catch(() => {})
	saveDraft(`site_ops_mobile:mr_draft:${session.user || 'anon'}`, {
		scheduleDate: '',
		projectCostCenter: doc.value.project_cost_center || '',
		siteRemarks: doc.value.site_remarks || '',
		rows: doc.value.items.map((r) => ({
			item_code: r.item_code,
			item_name: r.item_name,
			uom: r.uom,
			stock_uom: r.stock_uom,
			conversion_factor: r.conversion_factor || 1,
			qty: r.qty,
			warehouse: r.warehouse,
		})),
		step: 'review',
		copiedFrom: doc.value.name,
	})
	router.push('/material-requests/new')
}
</script>
