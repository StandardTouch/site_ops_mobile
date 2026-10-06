<template>
	<div class="rounded-lg border-[1.5px] border-line-strong p-3.5">
		<p class="mb-1 font-mono text-xs uppercase tracking-[0.14em] text-muted">New item</p>
		<FlowInput v-model="form.item_code" placeholder="Item code" />
		<div class="mt-2"><FlowInput v-model="form.item_name" placeholder="Item name" /></div>
		<div class="mt-4 space-y-2">
			<CreatableSelect
				v-model="form.item_group"
				:options="itemGroups"
				placeholder="Item Group"
				doctype="Item Group"
				name-field="item_group_name"
				@created="(doc) => itemGroups.push(doc)"
			/>
			<CreatableSelect
				v-model="form.stock_uom"
				:options="uoms"
				placeholder="UOM"
				doctype="UOM"
				name-field="uom_name"
				@created="(doc) => uoms.push(doc)"
			/>
		</div>
		<p v-if="error" class="mt-2 text-sm text-danger">{{ error }}</p>
		<div class="mt-3 flex gap-2">
			<BigButton class="!h-12 flex-1 !text-base" :loading="busy" @click="submit">Create and use</BigButton>
			<BigButton variant="secondary" class="!h-12 !w-auto !text-base" @click="$emit('cancel')">Cancel</BigButton>
		</div>
	</div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue'
import { getList, insertDoc } from '../utils/frappeApi'
import BigButton from './BigButton.vue'
import FlowInput from './FlowInput.vue'
import CreatableSelect from './CreatableSelect.vue'

const props = defineProps({ initialName: { type: String, default: '' } })
const emit = defineEmits(['created', 'cancel'])

const form = reactive({ item_code: props.initialName, item_name: props.initialName, item_group: '', stock_uom: '' })
const itemGroups = ref([])
const uoms = ref([])
const busy = ref(false)
const error = ref('')

onMounted(async () => {
	;[itemGroups.value, uoms.value] = await Promise.all([
		getList('Item Group', { fields: ['name'], limit_page_length: 50 }).catch(() => []),
		getList('UOM', { fields: ['name'], limit_page_length: 100 }).catch(() => []),
	])
})

async function submit() {
	error.value = ''
	if (!form.item_code || !form.item_name || !form.item_group || !form.stock_uom) {
		error.value = 'All fields are required.'
		return
	}
	busy.value = true
	try {
		const item = await insertDoc({ doctype: 'Item', ...form })
		emit('created', item)
	} catch (e) {
		error.value = e.messages?.[0] || e.message || 'Failed to create item.'
	} finally {
		busy.value = false
	}
}
</script>
