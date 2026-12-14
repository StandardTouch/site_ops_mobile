<template>
	<div class="p-4 pb-24">
		<PageHeader title="Labour Payment" back="/labour-payments" />

		<LoadingSpinner v-if="loading" />

		<template v-else-if="doc.name">
			<div class="mb-4 flex items-center justify-between">
				<h3 class="text-base font-semibold text-ink">{{ doc.name }}</h3>
				<StatusBadge :status="doc.workflow_state" />
			</div>

			<label class="mb-1 block text-xs font-medium text-gray-600">Contractor</label>
			<p class="mb-4 text-sm text-gray-700">{{ contractor }}</p>

			<label class="mb-1 block text-xs font-medium text-gray-600">Project Cost Center</label>
			<p class="mb-4 text-sm text-gray-700">{{ projectCostCenter }}</p>

			<div class="mt-5 space-y-3">
				<div v-for="(row, idx) in rows" :key="idx" class="border-b border-line py-3.5">
					<div class="mb-2 flex items-center justify-between gap-2">
						<label class="text-xs font-medium text-gray-600">Work item</label>
						<button
							v-if="canEditItems"
							type="button"
							class="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-gray-400 hover:bg-red-50 hover:text-red-600"
							title="Remove this item"
							@click="rows.splice(idx, 1)"
						>
							<Icon name="trash" class="h-4 w-4" />
						</button>
					</div>
					<input
						v-model="row.work_description"
						type="text"
						placeholder="Work description"
						:disabled="!canEditItems"
						class="mb-2 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-gray-50"
					/>
					<div class="mb-2 flex items-center gap-2">
						<label class="text-xs text-gray-600">Date</label>
						<input
							v-model="row.work_date"
							type="date"
							:disabled="!canEditItems"
							class="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-gray-50"
						/>
					</div>
					<div class="flex items-center gap-2">
						<label class="text-xs text-gray-600">Qty</label>
						<input
							v-model.number="row.quantity"
							type="number"
							min="1"
							step="1"
							inputmode="numeric"
							@keydown="['.', ',', 'e', '-', '+'].includes($event.key) && $event.preventDefault()"
							:disabled="!canEditItems"
							class="w-24 rounded-md border border-gray-300 px-2 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-gray-50"
						/>
						<select
							v-model="row.unit"
							:disabled="!canEditItems"
							class="w-24 rounded-md border border-gray-300 px-2 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-gray-50"
						>
							<option value="" disabled>Unit</option>
							<option v-for="u in UNIT_OPTIONS" :key="u" :value="u">{{ u }}</option>
						</select>
						<label class="text-xs text-gray-600">Rate</label>
						<input
							v-model.number="row.rate"
							type="number"
							min="0"
							step="0.01"
							placeholder="Rate"
							:disabled="!canEditItems"
							class="w-24 min-w-0 rounded-md border border-gray-300 px-2 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-gray-50"
						/>
					</div>
				</div>
			</div>

			<button
				v-if="canEditItems"
				type="button"
				class="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-gray-300 py-2.5 text-sm font-medium text-gray-500 hover:border-gray-400 hover:text-gray-600"
				@click="rows.push({ work_description: '', quantity: 1, unit: 'M', rate: null, work_date: today() })"
			>
				<Icon name="plus" class="h-4 w-4" />
				Add work item
			</button>

			<AppButton
				v-if="canEditItems"
				block
				size="lg"
				class="mt-5"
				:loading="saving"
				:disabled="!canSave"
				@click="save"
			>
				{{ saving ? 'Saving…' : 'Save' }}
			</AppButton>

			<AppButton
				v-for="t in transitions"
				:key="t.action"
				block
				variant="secondary"
				size="lg"
				class="mt-2.5"
				:loading="applyingWorkflow === t.action"
				:disabled="!!applyingWorkflow || !canSave"
				@click="runWorkflowAction(t.action)"
			>
				{{ applyingWorkflow === t.action ? 'Please wait…' : t.action }}
			</AppButton>
			<p v-if="transitions.length && !canSave" class="mt-1.5 text-center text-xs text-gray-400">
				Fill description, whole-number quantity and rate for every item first.
			</p>
		</template>
	</div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import PageHeader from '../components/PageHeader.vue'
import AppButton from '../components/AppButton.vue'
import StatusBadge from '../components/StatusBadge.vue'
import LoadingSpinner from '../components/LoadingSpinner.vue'
import Icon from '../components/Icon.vue'
import { getDoc, saveDoc, applyWorkflowAction, getTransitions, canEditWorkflowDoc } from '../utils/frappeApi'
import { useSessionStore } from '../stores/session'
import { toast } from '../utils/toast'

// Fieldname on the live doctype is documented but unconfirmed on this local
// bench — change here if staging reveals a different fieldname.
const PROJECT_FIELD = 'project_cost_center'

// Must match the Select options on Labour Payment Item.unit exactly.
const UNIT_OPTIONS = ['M', 'F', 'L']
const today = () => new Date().toLocaleDateString('en-CA')

// Site Manager can only open and update work_items on an existing Draft
// entry — never create one, so this page is edit-only (name is required).
const props = defineProps({ name: { type: String, required: true } })

const doc = ref({})
const loading = ref(true)
const saving = ref(false)
const applyingWorkflow = ref('')
const transitions = ref([])
const session = useSessionStore()
const contractor = ref('')
const projectCostCenter = ref('')
const rows = ref([])

// Site Managers only. Which states allow editing comes from the workflow
// (state's allow_edit roles), asked of the server so mobile matches Desk.
const SITE_ROLES = ['SRC Site Manager', 'SRC Site Engineer']
const editable = ref(false)
const canEditItems = computed(() => session.isSiteManager && editable.value)

const canSave = computed(
	() => rows.value.length && rows.value.every((r) => r.work_description && r.work_date && Number.isInteger(r.quantity) && r.quantity > 0 && r.rate > 0),
)

onMounted(async () => {
	try {
		doc.value = await getDoc('Labour Payment Entry', props.name)
		contractor.value = doc.value.contractor || ''
		projectCostCenter.value = doc.value[PROJECT_FIELD] || ''
		rows.value = (doc.value.work_items || []).map((r) => ({ ...r }))
		await loadTransitions()
	} catch (e) {
		toast.error(e.messages?.[0] || e.message || 'Failed to load labour payment entry')
	} finally {
		loading.value = false
	}
})

async function loadTransitions() {
	editable.value = await canEditWorkflowDoc('Labour Payment Entry', doc.value.name).catch(() => false)
	// Server returns only the actions the current user's roles may run.
	const list = canEditItems.value ? await getTransitions(doc.value).catch(() => []) : []
	// A user with several allowed roles gets the same action once per role.
	// Finance approvals (Approve & Submit / Reject) stay in Desk, not this screen.
	transitions.value = list.filter(
		(t, i) => SITE_ROLES.includes(t.allowed) && list.findIndex((x) => x.action === t.action) === i,
	)
}

async function persistWorkItems() {
	// Send full rows so rate / work_date / name of existing rows survive a save.
	doc.value = await saveDoc({ ...doc.value, work_items: rows.value })
}

async function save() {
	saving.value = true
	try {
		await persistWorkItems()
		toast.success('Saved')
	} catch (e) {
		toast.error(e.messages?.[0] || e.message || 'Failed to save.')
	} finally {
		saving.value = false
	}
}

async function runWorkflowAction(action) {
	if (!canSave.value) return
	applyingWorkflow.value = action
	try {
		// Persist the form first so the transition never advances stale work_items.
		await persistWorkItems()
		await applyWorkflowAction('Labour Payment Entry', doc.value.name, action)
		doc.value = await getDoc('Labour Payment Entry', doc.value.name)
		await loadTransitions()
		toast.success(`Marked as ${doc.value.workflow_state}`)
	} catch (e) {
		toast.error(e.messages?.[0] || e.message || 'Failed to update status.')
	} finally {
		applyingWorkflow.value = ''
	}
}
</script>
