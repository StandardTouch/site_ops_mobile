<template>
	<div class="px-6 pb-6 pt-6">
		<PageHeader title="Receive Goods">
			<template #action>
				<router-link to="/purchase-receipts" class="text-sm font-medium text-indigo-600">
					History
				</router-link>
			</template>
		</PageHeader>

		<LoadingSpinner v-if="loading" />
		<EmptyState
			v-else-if="!orders.length"
			icon="truck"
			title="Nothing pending receipt"
			subtitle="Purchase Orders awaiting delivery will show up here"
		/>

		<div v-else class="border-t border-line">
			<router-link
				v-for="po in orders"
				:key="po.name"
				:to="`/purchase-receipts/new/${po.name}`"
				class="block border-b border-line py-3.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
			>
				<div class="flex items-center justify-between gap-2">
					<span class="font-medium text-ink">{{ po.name }}</span>
					<span class="inline-flex items-center gap-2 whitespace-nowrap text-sm text-ink">
						<span class="h-2.5 w-2.5 rounded-full bg-[#e0a800]" aria-hidden="true" />
						{{ Math.round(po.per_received) }}% received
					</span>
				</div>
				<p class="mt-1 text-xs text-gray-400">{{ po.supplier }} · {{ po.transaction_date }}</p>
			</router-link>
		</div>
	</div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getList } from '../utils/frappeApi'
import { toast } from '../utils/toast'
import PageHeader from '../components/PageHeader.vue'
import EmptyState from '../components/EmptyState.vue'
import LoadingSpinner from '../components/LoadingSpinner.vue'

const orders = ref([])
const loading = ref(true)

onMounted(async () => {
	try {
		orders.value = await getList('Purchase Order', {
			filters: [
				['docstatus', '=', 1],
				['per_received', '<', 100],
				['status', 'not in', ['Closed', 'Cancelled']],
			],
			fields: ['name', 'supplier', 'transaction_date', 'per_received'],
			order_by: 'transaction_date desc',
			limit_page_length: 50,
		})
	} catch (e) {
		toast.error(e.messages?.[0] || e.message || 'Failed to load purchase orders')
	} finally {
		loading.value = false
	}
})
</script>
