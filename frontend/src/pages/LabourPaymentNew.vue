<template>
	<div class="p-4 pb-24">
		<PageHeader title="New Labour Payment" back="/labour-payments" />
		<LoadingSpinner v-if="loading" />

		<template v-else>
			<label class="mb-1 block text-xs font-medium text-gray-600">Contractor</label>
			<CreatableSelect
				v-model="form.contractor"
				class="mb-4"
				:options="contractors"
				placeholder="Contractor"
				doctype="Supplier"
				name-field="supplier_name"
				:extra-fields="contractorExtraFields"
				@created="(doc) => contractors.push(doc)"
			/>

			<label class="mb-1 block text-xs font-medium text-gray-600">Project Cost Center</label>
			<CreatableSelect
				v-model="form.project_cost_center"
				class="mb-4"
				:options="costCenters"
				placeholder="Project cost center"
				doctype="Cost Center"
				name-field="cost_center_name"
				:extra-fields="costCenterExtraFields"
				@created="(doc) => costCenters.push(doc)"
			/>

			<div class="mb-4 flex gap-3">
				<div class="flex-1">
					<label class="mb-1 block text-xs font-medium text-gray-600">Work Period From</label>
					<input v-model="form.work_period_from" type="date" :max="form.work_period_to || undefined" :class="field" />
				</div>
				<div class="flex-1">
					<label class="mb-1 block text-xs font-medium text-gray-600">Work Period To</label>
					<input v-model="form.work_period_to" type="date" :min="form.work_period_from || undefined" :class="field" />
				</div>
			</div>

			<label class="mb-1 block text-xs font-medium text-gray-600">Payment Date</label>
			<input v-model="form.payment_date" type="date" :class="field + ' mb-4'" />

			<label class="mb-1 block text-xs font-medium text-gray-600">Remarks</label>
			<textarea v-model="form.remarks" rows="2" placeholder="Remarks" :class="field + ' mb-4'" />

			<div v-for="(row, idx) in rows" :key="idx" class="border-b border-line py-3.5">
				<div class="mb-2 flex items-center justify-between gap-2">
					<label class="text-xs font-medium text-gray-600">Work item</label>
					<button type="button" class="text-gray-400 hover:text-red-600" title="Remove this item" @click="rows.splice(idx, 1)">
						<Icon name="trash" class="h-4 w-4" />
					</button>
				</div>
				<input v-model="row.work_description" type="text" placeholder="Work description" :class="field + ' mb-2'" />
				<div class="mb-2 flex items-center gap-2">
					<label class="text-xs text-gray-600">Date</label>
					<input v-model="row.work_date" type="date" :class="field" />
				</div>
				<div class="flex items-center gap-2">
					<label class="text-xs text-gray-600">Qty</label>
					<input
						v-model.number="row.quantity"
						type="number"
						min="1"
						step="1"
						inputmode="numeric"
						:class="small"
						@keydown="['.', ',', 'e', '-', '+'].includes($event.key) && $event.preventDefault()"
					/>
					<select v-model="row.unit" :class="small">
						<option v-for="u in UNIT_OPTIONS" :key="u" :value="u">{{ u }}</option>
					</select>
					<label class="text-xs text-gray-600">Rate</label>
					<input v-model.number="row.rate" type="number" min="0" step="0.01" placeholder="Rate" :class="small + ' min-w-0'" />
				</div>
			</div>

			<button
				type="button"
				class="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-gray-300 py-2.5 text-sm font-medium text-gray-500"
				@click="rows.push(newRow())"
			>
				<Icon name="plus" class="h-4 w-4" />
				Add work item
			</button>

			<AppButton block size="lg" class="mt-5" :loading="saving" :disabled="!canSave" @click="create">
				{{ saving ? 'Creating…' : 'Create' }}
			</AppButton>
		</template>
	</div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import AppButton from '../components/AppButton.vue'
import LoadingSpinner from '../components/LoadingSpinner.vue'
import CreatableSelect from '../components/CreatableSelect.vue'
import Icon from '../components/Icon.vue'
import { getMyDefaults, getList, insertDoc } from '../utils/frappeApi'
import { toast } from '../utils/toast'
import { useSessionStore } from '../stores/session'

// Must match the Select options on Labour Payment Item.unit exactly.
const UNIT_OPTIONS = ['M', 'F', 'L']
const field = 'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500'
const small = 'w-24 rounded-md border border-gray-300 px-2 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500'
const today = () => new Date().toLocaleDateString('en-CA')
const newRow = () => ({ work_description: '', quantity: 1, unit: 'M', rate: null, work_date: today() })

const router = useRouter()
const session = useSessionStore()
const loading = ref(true)
const saving = ref(false)
const company = ref('')
const contractors = ref([])
const costCenters = ref([])
const form = ref({ contractor: '', project_cost_center: '', work_period_from: '', work_period_to: '', payment_date: today(), remarks: '' })
const rows = ref([newRow()])
const rootCostCenter = ref('')

// Same shape Desk needs: a new contractor is a Supplier in the labour group,
// a new site is a Cost Center under the company's root group.
const contractorExtraFields = { supplier_group: 'Contractor / Labour', supplier_type: 'Individual' }
const costCenterExtraFields = computed(() => ({ company: company.value, parent_cost_center: rootCostCenter.value }))

const canSave = computed(
	() =>
		form.value.contractor &&
		form.value.project_cost_center &&
		form.value.work_period_from &&
		form.value.work_period_to &&
		form.value.work_period_from <= form.value.work_period_to &&
		form.value.payment_date &&
		form.value.remarks.trim() &&
		rows.value.length &&
		rows.value.every((r) => r.work_description && r.work_date && Number.isInteger(r.quantity) && r.quantity > 0 && r.rate > 0),
)

onMounted(async () => {
	try {
		if (!session.user) await session.fetch().catch(() => {})
		// Server enforces create permission; this just avoids a dead-end form.
		if (!session.isSiteManager) return router.replace('/labour-payments')
		company.value = (await getMyDefaults()).company
		const [c, cc, root] = await Promise.all([
			getList('Supplier', {
				fields: ['name', 'supplier_name'],
				filters: { supplier_group: 'Contractor / Labour', disabled: 0 },
				order_by: 'supplier_name asc',
				limit_page_length: 200,
			}),
			getList('Cost Center', {
				fields: ['name'],
				filters: { is_group: 0, ...(company.value ? { company: company.value } : {}) },
				order_by: 'name asc',
				limit_page_length: 200,
			}),
			getList('Cost Center', {
				fields: ['name'],
				filters: [['company', '=', company.value], ['is_group', '=', 1], ['parent_cost_center', 'in', ['', null]]],
				limit_page_length: 1,
			}),
		])
		rootCostCenter.value = root?.[0]?.name || ''
		contractors.value = c
		costCenters.value = cc
	} catch (e) {
		toast.error(e.messages?.[0] || e.message || 'Failed to load form')
	} finally {
		loading.value = false
	}
})

async function create() {
	saving.value = true
	try {
		const doc = await insertDoc({
			doctype: 'Labour Payment Entry',
			naming_series: 'LPE-.YYYY.-.####',
			company: company.value,
			...form.value,
			work_items: rows.value,
		})
		toast.success('Created')
		router.replace(`/labour-payments/${doc.name}`)
	} catch (e) {
		toast.error(e.messages?.[0] || e.message || 'Failed to create.')
	} finally {
		saving.value = false
	}
}
</script>
