<template>
	<div class="min-h-screen bg-paper font-body text-ink">
	<div class="mx-auto flex min-h-screen max-w-md flex-col">
		<div class="flex-shrink-0 px-6 pt-5" style="padding-top: max(1.25rem, env(safe-area-inset-top))">
			<StepProgress :total="4" :current="phase" />
			<div class="flex h-9 items-center justify-between">
				<button
					v-if="canBack"
					type="button"
					class="-ml-3 flex h-11 w-11 items-center justify-center text-ink"
					aria-label="Back"
					@click="goBack"
				>
					<Icon name="chevron-left" class="h-6 w-6" />
				</button>
				<span v-else class="w-11" />
				<span class="font-mono text-xs uppercase tracking-[0.14em] text-muted">{{ phaseLabel }}</span>
				<button
					type="button"
					class="-mr-3 flex h-11 w-11 items-center justify-center text-muted"
					aria-label="Close"
					@click="close"
				>
					<Icon name="x" class="h-5 w-5" />
				</button>
			</div>
		</div>

		<LoadingSpinner v-if="!ready" class="flex-1" />
		<template v-else>
			<div :key="step" class="step-enter flex min-h-0 flex-1 flex-col px-6 pb-7 pt-4" :class="direction">
				<!-- blocked: no warehouse -->
				<template v-if="blocked">
					<div class="flex-1">
						<QuestionHeader title="Your account has no warehouse yet." helper="You can not send requests until an admin gives you a warehouse. Send them the details below." />
						<div class="rounded-lg border-[1.5px] border-line-strong px-4 py-3.5 text-[15px] leading-relaxed">
							<p class="text-muted">User</p>
							<p>{{ session.user }}</p>
							<p class="mt-2 text-muted">Missing</p>
							<p>Warehouse User Permission</p>
						</div>
					</div>
					<div class="space-y-2.5">
						<BigButton @click="copyAdminDetails">Copy details for admin</BigButton>
						<BigButton variant="secondary" @click="close">Back to requests</BigButton>
					</div>
				</template>

				<!-- 1 project -->
				<template v-else-if="step === 'project'">
					<div class="flex-1 overflow-y-auto">
						<QuestionHeader number="01" title="Which site is this for?" helper="Choose the project cost center." />
						<FlowInput v-if="costCenters.length > 8" v-model="projectQuery" placeholder="Search sites" class="mb-4" />
						<div class="space-y-2.5">
							<ChoiceButton
								v-for="(c, i) in visibleCostCenters"
								:key="c.name"
								:letter="letter(i)"
								:label="c.name"
								:selected="projectCostCenter === c.name"
								@click="pickProject(c.name)"
							/>
							<p v-if="projectQuery && !visibleCostCenters.length" class="text-base text-muted">No site matches.</p>
							<InlineCreate
								label="Create a new project"
								placeholder="Project name"
								doctype="Cost Center"
								name-field="cost_center_name"
								:extra-fields="costCenterExtraFields"
								@created="onCostCenterCreated"
							/>
						</div>
					</div>
				</template>

				<!-- 2 date -->
				<template v-else-if="step === 'date'">
					<div class="flex-1 overflow-y-auto">
						<QuestionHeader number="02" title="When does it need to be on site?" helper="Applies to every item in this request." />
						<div class="space-y-2.5">
							<ChoiceButton
								v-for="(d, i) in dateChoices"
								:key="d.label"
								:letter="letter(i)"
								:label="d.label"
								:hint="d.hint"
								:selected="scheduleDate === d.value"
								@click="pickDate(d.value)"
							/>
							<div class="pt-2">
								<label class="mb-1 block font-mono text-xs uppercase tracking-[0.14em] text-muted">Or pick a date</label>
								<input
									v-model="scheduleDate"
									type="date"
									:min="today"
									class="h-14 w-full rounded-lg border-[1.5px] border-line-strong bg-transparent px-4 text-lg text-ink focus:border-accent focus:outline-none"
								/>
							</div>
						</div>
					</div>
					<BigButton class="mt-4" :disabled="!scheduleDate" @click="go('item')">Next</BigButton>
				</template>

				<!-- 3 item search -->
				<template v-else-if="step === 'item'">
					<div class="flex-1 overflow-y-auto">
						<QuestionHeader number="03" :title="rows.length ? 'What else do you need?' : 'What do you need?'" />
						<FlowInput v-model="itemQuery" large placeholder="Type an item name" label="Search items" @update:model-value="searchItems" />
						<p class="mb-1 mt-6 font-mono text-xs uppercase tracking-[0.14em] text-muted">{{ itemQuery.trim() ? 'Matches' : recentItems.length ? 'Recently used' : 'Latest items' }}</p>
						<LoadingSpinner v-if="itemsLoading && !itemResults.length" />
						<div v-else>
							<button
								v-for="it in itemResults"
								:key="it.item_code"
								type="button"
								class="flex min-h-14 w-full items-center justify-between border-b border-line py-2 text-left"
								@click="startItem(it)"
							>
								<span class="min-w-0">
									<span class="block truncate text-lg">{{ it.item_name || it.item_code }}</span>
									<span v-if="it.item_name && it.item_name !== it.item_code" class="block truncate font-mono text-xs text-muted">{{ it.item_code }}</span>
								</span>
								<span class="ml-3 flex-shrink-0 text-sm text-muted">{{ it.stock_uom }}</span>
							</button>
						</div>
						<p v-if="itemQuery.trim() && !itemsLoading && !itemResults.length" class="mt-4 text-base text-muted">Nothing matches.</p>
						<div class="mt-4">
							<ItemCreateForm
								v-if="creatingItem"
								:initial-name="itemQuery.trim()"
								@created="onItemCreated"
								@cancel="creatingItem = false"
							/>
							<button
								v-else
								type="button"
								class="min-h-11 text-base font-semibold text-ink underline"
								@click="creatingItem = true"
							>
								{{ itemQuery.trim() ? `Create "${itemQuery.trim()}" as a new item` : 'Create a new item' }}
							</button>
						</div>
					</div>
					<BigButton v-if="rows.length" variant="secondary" class="mt-4" @click="go('cart')">
						Back to my list ({{ rows.length }})
					</BigButton>
				</template>

				<!-- 4 qty + warehouse -->
				<template v-else-if="step === 'qty' && draftItem">
					<div class="flex-1 overflow-y-auto">
						<QuestionHeader number="04" :title="`How much ${draftItem.item_name || draftItem.item_code}?`" :helper="`Counted in ${draftItem.uom}.`" />
						<QtyStepper v-model="draftItem.qty" />
						<p class="mb-2.5 mt-8 font-mono text-xs uppercase tracking-[0.14em] text-muted">Deliver to</p>
						<div class="space-y-2">
							<ChoiceButton
								v-for="w in visibleWarehouses"
								:key="w.name"
								:label="w.name"
								:hint="w.name === lastWarehouse ? 'last used' : ''"
								:selected="draftItem.warehouse === w.name"
								class="!min-h-[52px] !text-base"
								@click="draftItem.warehouse = w.name"
							/>
							<button
								v-if="!showAllWarehouses && sortedWarehouses.length > visibleWarehouses.length"
								type="button"
								class="min-h-11 text-base font-semibold text-ink underline"
								@click="showAllWarehouses = true"
							>
								Show all {{ sortedWarehouses.length }} warehouses
							</button>
							<InlineCreate
								label="Add a new warehouse"
								placeholder="Warehouse name"
								doctype="Warehouse"
								name-field="warehouse_name"
								:extra-fields="warehouseExtraFields"
								@created="onWarehouseCreated"
							/>
						</div>
					</div>
					<BigButton class="mt-4" :disabled="!draftValid" @click="commitItem">
						{{ editingIdx === null ? 'Add to request' : 'Save changes' }}
					</BigButton>
				</template>

				<!-- 5 cart -->
				<template v-else-if="step === 'cart'">
					<div class="flex-1 overflow-y-auto">
						<QuestionHeader number="05" :title="rows.length === 1 ? 'One item so far.' : `${rows.length} items so far.`" helper="Tap an item to change it." />
						<div>
							<div v-for="(row, idx) in rows" :key="idx" class="flex min-h-16 items-center gap-3 border-b border-line">
								<button type="button" class="min-w-0 flex-1 py-3 text-left" @click="editItem(idx)">
									<p class="truncate text-lg">{{ row.item_name || row.item_code }}</p>
									<p class="mt-0.5 truncate text-sm text-muted">{{ row.qty }} {{ row.uom }} · {{ row.warehouse }}</p>
								</button>
								<button type="button" class="flex h-11 w-11 items-center justify-center text-muted" aria-label="Remove item" @click="removeRow(idx)">
									<Icon name="x" class="h-[18px] w-[18px]" />
								</button>
							</div>
						</div>
					</div>
					<div class="mt-4 space-y-2.5">
						<BigButton variant="secondary" @click="go('item')">Add another item</BigButton>
						<BigButton @click="go('review')">That is everything</BigButton>
					</div>
				</template>

				<!-- 6 review -->
				<template v-else-if="step === 'review'">
					<div class="flex-1 overflow-y-auto">
						<QuestionHeader number="06" title="Ready to send?" />
						<button type="button" class="flex w-full justify-between border-t border-line py-3 text-left" @click="go('project')">
							<span class="text-muted">Site</span><span>{{ projectCostCenter }}</span>
						</button>
						<button type="button" class="flex w-full justify-between border-t border-line py-3 text-left" @click="go('date')">
							<span class="text-muted">Needed by</span><span>{{ formatDate(scheduleDate) }}</span>
						</button>
						<button type="button" class="block w-full border-y border-line py-3 text-left" @click="go('cart')">
							<span class="mb-2 block text-muted">{{ itemCountLabel }}</span>
							<span v-for="(row, idx) in rows" :key="idx" class="flex justify-between gap-3 py-1">
								<span>{{ row.item_name || row.item_code }}</span>
								<span class="whitespace-nowrap text-muted">{{ row.qty }} {{ row.uom }}</span>
							</span>
						</button>
						<p class="mb-1 mt-6 font-mono text-xs uppercase tracking-[0.14em] text-muted">Note for the office (optional)</p>
						<FlowInput v-model="siteRemarks" placeholder="Add a note" label="Site remarks" />
					</div>
					<p v-if="submitError" class="mt-3 rounded-lg bg-danger-soft px-3.5 py-3 text-[15px] text-danger-ink">{{ submitError }}</p>
					<BigButton class="mt-4" :loading="submitting" :disabled="!canSubmit" @click="submit">
						{{ submitError ? 'Try again' : submitting ? 'Sending' : 'Send request' }}
					</BigButton>
				</template>

				<!-- 7 done -->
				<template v-else>
					<div class="flex flex-1 flex-col justify-center">
						<div class="mb-7 flex h-16 w-16 items-center justify-center rounded-full bg-accent text-on-accent">
							<Icon name="check" class="h-8 w-8" />
						</div>
						<h1 class="font-display text-[44px] font-bold leading-[1.02] tracking-tight">Request sent.</h1>
						<p class="mt-3 text-[17px] text-muted">{{ doneSummary }}</p>
						<p v-if="sentName" class="mt-1.5 font-mono text-sm">{{ sentName }}</p>
					</div>
					<div class="space-y-2.5">
						<BigButton variant="secondary" @click="makeAnother">Make another request</BigButton>
						<BigButton @click="close">Back to requests</BigButton>
					</div>
				</template>
			</div>
		</template>
	</div>
	</div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import BigButton from '../components/BigButton.vue'
import ChoiceButton from '../components/ChoiceButton.vue'
import FlowInput from '../components/FlowInput.vue'
import QtyStepper from '../components/QtyStepper.vue'
import QuestionHeader from '../components/QuestionHeader.vue'
import StepProgress from '../components/StepProgress.vue'
import InlineCreate from '../components/InlineCreate.vue'
import ItemCreateForm from '../components/ItemCreateForm.vue'
import LoadingSpinner from '../components/LoadingSpinner.vue'
import Icon from '../components/Icon.vue'
import { getMyDefaults, getList, createAndSubmit } from '../utils/frappeApi'
import { toast } from '../utils/toast'
import { saveDraft, loadDraft, clearDraft } from '../utils/draft'
import { useSessionStore } from '../stores/session'

const router = useRouter()
const session = useSessionStore()
const draftKey = computed(() => `site_ops_mobile:mr_draft:${session.user || 'anon'}`)
const recentKey = computed(() => `site_ops_mobile:mr_recent_items:${session.user || 'anon'}`)
const lastWarehouseKey = computed(() => `site_ops_mobile:mr_last_warehouse:${session.user || 'anon'}`)

const STEPS = ['project', 'date', 'item', 'qty', 'cart', 'review', 'done']
const PHASES = { project: 0, date: 1, item: 2, qty: 2, cart: 2, review: 3, done: 3 }
const PHASE_LABELS = ['Site', 'Date', 'Items', 'Review']
const BACK = { date: 'project', item: 'date', qty: 'item', cart: 'item', review: 'cart' }

const isoDate = (d) => {
	const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
	return z.toISOString().slice(0, 10)
}
const today = isoDate(new Date())

const step = ref('project')
const direction = ref('slide-left')
const scheduleDate = ref(isoDate(new Date(Date.now() + 86400000)))
const projectCostCenter = ref('')
const siteRemarks = ref('')
const rows = ref([])
const submitting = ref(false)
const submitError = ref('')
const sentName = ref('')
const sentSummary = ref('')
const defaults = ref({})
const defaultsLoaded = ref(false)
const warehouses = ref([])
const costCenters = ref([])
const rootWarehouse = ref('')
const rootCostCenter = ref('')
const lastWarehouse = ref('')
const recentItems = ref([])
const projectQuery = ref('')
const itemQuery = ref('')
const itemResults = ref([])
const itemsLoading = ref(false)
const creatingItem = ref(false)
const draftItem = ref(null)
const editingIdx = ref(null)
const showAllWarehouses = ref(false)
let restoringDraft = true
const ready = ref(false)

const phase = computed(() => PHASES[step.value])
const phaseLabel = computed(() => (step.value === 'done' ? 'Done' : PHASE_LABELS[phase.value]))
const canBack = computed(() => !!BACK[step.value] && !blocked.value)
const blocked = computed(() => defaultsLoaded.value && !warehouses.value.length)
const letter = (i) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i] || ''

const warehouseExtraFields = computed(() => ({
	company: defaults.value.company,
	parent_warehouse: rootWarehouse.value,
}))
const costCenterExtraFields = computed(() => ({
	company: defaults.value.company,
	parent_cost_center: rootCostCenter.value,
}))

const visibleCostCenters = computed(() => {
	const q = projectQuery.value.trim().toLowerCase()
	const list = q ? costCenters.value.filter((c) => c.name.toLowerCase().includes(q)) : costCenters.value
	return q ? list : list.slice(0, 12)
})

const dateChoices = computed(() => {
	const day = (n) => isoDate(new Date(Date.now() + n * 86400000))
	return [
		{ label: 'Today', value: day(0) },
		{ label: 'Tomorrow', value: day(1) },
		{ label: 'In 3 days', value: day(3) },
		{ label: 'In a week', value: day(7) },
	].map((d) => ({ ...d, hint: formatDate(d.value) }))
})

function formatDate(iso) {
	if (!iso) return ''
	const [y, m, d] = iso.split('-').map(Number)
	return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

const sortedWarehouses = computed(() => {
	const pref = [lastWarehouse.value, defaults.value.warehouse].filter(Boolean)
	return [...warehouses.value].sort((a, b) => {
		const ai = pref.indexOf(a.name)
		const bi = pref.indexOf(b.name)
		return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi)
	})
})
const visibleWarehouses = computed(() => {
	if (showAllWarehouses.value) return sortedWarehouses.value
	const top = sortedWarehouses.value.slice(0, 4)
	const sel = draftItem.value?.warehouse
	if (sel && !top.some((w) => w.name === sel)) {
		const hit = sortedWarehouses.value.find((w) => w.name === sel)
		if (hit) top.push(hit)
	}
	return top
})

const itemCountLabel = computed(() => (rows.value.length === 1 ? '1 item' : `${rows.value.length} items`))
const doneSummary = computed(() => sentSummary.value)
const draftValid = computed(() => draftItem.value && draftItem.value.qty > 0 && draftItem.value.warehouse)
const canSubmit = computed(
	() =>
		warehouses.value.length &&
		projectCostCenter.value &&
		scheduleDate.value &&
		rows.value.length &&
		rows.value.every((r) => r.item_code && r.qty > 0 && r.warehouse),
)

function go(name) {
	const from = STEPS.indexOf(step.value)
	const to = STEPS.indexOf(name)
	direction.value = to < from ? 'slide-right' : 'slide-left'
	step.value = name
}
function goBack() {
	const target = BACK[step.value]
	if (target) go(target)
}
function close() {
	router.push('/material-requests')
}
async function copyAdminDetails() {
	const text = `Please give ${session.user} a Warehouse User Permission so they can raise material requests.`
	try {
		await navigator.clipboard.writeText(text)
		toast.success('Copied. Paste it to your admin.')
	} catch (e) {
		toast.error('Could not copy. Tell your admin your user id: ' + session.user)
	}
}

function pickProject(name) {
	projectCostCenter.value = name
	setTimeout(() => go('date'), 200)
}
function pickDate(value) {
	scheduleDate.value = value
	setTimeout(() => go('item'), 200)
}
function onCostCenterCreated(doc) {
	costCenters.value.push(doc)
	pickProject(doc.name)
}
function onWarehouseCreated(doc) {
	warehouses.value.push(doc)
	if (draftItem.value) draftItem.value.warehouse = doc.name
}

let searchTimer = null
let searchSeq = 0
function searchItems() {
	clearTimeout(searchTimer)
	searchTimer = setTimeout(loadItems, 250)
}
async function loadItems() {
	const q = itemQuery.value.trim()
	if (!q && recentItems.value.length) {
		itemResults.value = recentItems.value
		return
	}
	const seq = ++searchSeq
	itemsLoading.value = true
	try {
		const opts = {
			fields: ['item_code', 'item_name', 'stock_uom'],
			limit_page_length: q ? 12 : 8,
		}
		if (q) {
			opts.or_filters = [
				['item_code', 'like', `%${q}%`],
				['item_name', 'like', `%${q}%`],
			]
		} else {
			opts.order_by = 'modified desc'
		}
		const list = await getList('Item', opts)
		if (seq === searchSeq) itemResults.value = list
	} catch (e) {
		if (seq === searchSeq) itemResults.value = []
	} finally {
		if (seq === searchSeq) itemsLoading.value = false
	}
}

function startItem(item) {
	draftItem.value = {
		item_code: item.item_code,
		item_name: item.item_name,
		uom: item.stock_uom,
		stock_uom: item.stock_uom,
		conversion_factor: 1,
		qty: 1,
		warehouse: defaultWarehouse(),
	}
	editingIdx.value = null
	showAllWarehouses.value = false
	itemQuery.value = ''
	creatingItem.value = false
	go('qty')
}
function onItemCreated(item) {
	startItem({ item_code: item.item_code || item.name, item_name: item.item_name, stock_uom: item.stock_uom })
}
function editItem(idx) {
	draftItem.value = { ...rows.value[idx] }
	editingIdx.value = idx
	go('qty')
}
function commitItem() {
	if (!draftValid.value) return
	if (editingIdx.value === null) rows.value.push({ ...draftItem.value })
	else rows.value[editingIdx.value] = { ...draftItem.value }
	lastWarehouse.value = draftItem.value.warehouse
	saveDraft(lastWarehouseKey.value, lastWarehouse.value)
	rememberItem(draftItem.value)
	draftItem.value = null
	editingIdx.value = null
	go('cart')
}
function removeRow(idx) {
	rows.value.splice(idx, 1)
	if (!rows.value.length) go('item')
}
function rememberItem(row) {
	const entry = { item_code: row.item_code, item_name: row.item_name, stock_uom: row.stock_uom }
	recentItems.value = [entry, ...recentItems.value.filter((i) => i.item_code !== row.item_code)].slice(0, 8)
	saveDraft(recentKey.value, recentItems.value)
}
function defaultWarehouse() {
	const known = (n) => n && warehouses.value.some((w) => w.name === n)
	if (known(lastWarehouse.value)) return lastWarehouse.value
	if (known(defaults.value.warehouse)) return defaults.value.warehouse
	if (warehouses.value.length === 1) return warehouses.value[0].name
	return ''
}

function makeAnother() {
	rows.value = []
	siteRemarks.value = ''
	sentName.value = ''
	submitError.value = ''
	direction.value = 'slide-right'
	step.value = 'project'
	projectCostCenter.value = ''
}

onMounted(async () => {
	if (!session.user) await session.fetch().catch(() => {})
	const draft = loadDraft(draftKey.value)
	if (draft) {
		if (draft.scheduleDate && draft.scheduleDate >= today) scheduleDate.value = draft.scheduleDate
		projectCostCenter.value = draft.projectCostCenter || ''
		siteRemarks.value = draft.siteRemarks || ''
		if (Array.isArray(draft.rows) && draft.rows.length) rows.value = draft.rows.filter((r) => r.item_code)
		let wanted = typeof draft.step === 'string' && STEPS.includes(draft.step) ? draft.step : ''
		if (wanted === 'done') wanted = ''
		if (wanted === 'qty') wanted = rows.value.length ? 'cart' : 'item'
		if (!wanted) wanted = rows.value.length ? 'review' : projectCostCenter.value ? 'date' : 'project'
		// never land on a step whose data is missing
		if (!projectCostCenter.value) wanted = 'project'
		else if (['cart', 'review'].includes(wanted) && !rows.value.length) wanted = 'item'
		step.value = wanted
		if (draft.copiedFrom) toast.success(`Copied from ${draft.copiedFrom}. Check the date and quantities.`)
		else if (rows.value.length || projectCostCenter.value) toast.success('Restored your unsaved draft')
	}
	recentItems.value = loadDraft(recentKey.value) || []
	lastWarehouse.value = loadDraft(lastWarehouseKey.value) || ''
	restoringDraft = false
	ready.value = true
	loadItems()

	defaults.value = session.defaults?.company ? session.defaults : await getMyDefaults().catch(() => ({}))
	const company = defaults.value.company
	const companyFilter = (extra = []) => (company ? [['company', '=', company], ...extra] : extra)

	const [warehouseList, costCenterList, rootWh, rootCc] = await Promise.all([
		getList('Warehouse', {
			filters: companyFilter([['is_group', '=', 0]]),
			fields: ['name'],
			limit_page_length: 100,
		}).catch(() => []),
		getList('Cost Center', {
			filters: companyFilter([['is_group', '=', 0]]),
			fields: ['name'],
			limit_page_length: 100,
		}).catch(() => []),
		company
			? getList('Warehouse', {
					filters: [
						['company', '=', company],
						['is_group', '=', 1],
						['parent_warehouse', 'in', ['', null]],
					],
					fields: ['name'],
					limit_page_length: 1,
				}).catch(() => [])
			: Promise.resolve([]),
		company
			? getList('Cost Center', {
					filters: [
						['company', '=', company],
						['is_group', '=', 1],
						['parent_cost_center', 'in', ['', null]],
					],
					fields: ['name'],
					limit_page_length: 1,
				}).catch(() => [])
			: Promise.resolve([]),
	])
	warehouses.value = warehouseList
	costCenters.value = costCenterList
	rootWarehouse.value = rootWh?.[0]?.name || ''
	rootCostCenter.value = rootCc?.[0]?.name || ''
	defaultsLoaded.value = true
})

watch(
	[scheduleDate, projectCostCenter, siteRemarks, rows, step],
	() => {
		if (restoringDraft || step.value === 'done') return
		saveDraft(draftKey.value, {
			scheduleDate: scheduleDate.value,
			projectCostCenter: projectCostCenter.value,
			siteRemarks: siteRemarks.value,
			rows: rows.value,
			step: step.value,
		})
	},
	{ deep: true },
)

async function submit() {
	submitting.value = true
	submitError.value = ''
	try {
		const doc = await createAndSubmit({
			doctype: 'Material Request',
			material_request_type: 'Purchase',
			transaction_date: isoDate(new Date()),
			company: defaults.value.company,
			project_cost_center: projectCostCenter.value,
			site_remarks: siteRemarks.value || undefined,
			items: rows.value.map((r) => ({
				item_code: r.item_code,
				qty: r.qty,
				uom: r.uom,
				stock_uom: r.stock_uom,
				conversion_factor: r.conversion_factor,
				schedule_date: scheduleDate.value,
				warehouse: r.warehouse,
			})),
		})
		sentName.value = doc?.name || ''
		sentSummary.value = `${itemCountLabel.value} for ${projectCostCenter.value}, needed ${formatDate(scheduleDate.value)}.`
		clearDraft(draftKey.value)
		go('done')
	} catch (e) {
		submitError.value = !navigator.onLine
			? 'You are offline. Your items are saved on this phone. Try again when you have signal.'
			: e.messages?.[0] || e.message || 'Could not send the request. Your items are still here.'
	} finally {
		submitting.value = false
	}
}
</script>

<style scoped>
.step-enter {
	animation: step-in-left 0.28s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
.step-enter.slide-right {
	animation-name: step-in-right;
}
@keyframes step-in-left {
	from {
		opacity: 0;
		transform: translateX(22px);
	}
}
@keyframes step-in-right {
	from {
		opacity: 0;
		transform: translateX(-22px);
	}
}
@media (prefers-reduced-motion: reduce) {
	.step-enter {
		animation: none;
	}
}
</style>
