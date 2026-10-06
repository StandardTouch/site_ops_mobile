<template>
	<div class="p-4 pb-24">
		<PageHeader title="Receive" back="/purchase-orders" />

		<LoadingSpinner v-if="loading" />

		<div v-else-if="doc">
			<p class="mb-1 text-sm font-medium text-ink">{{ po }}</p>
			<p class="mb-1 text-xs text-gray-400">{{ doc.supplier }} · {{ doc.posting_date }}</p>
			<div class="mb-4 mt-3 flex gap-2 rounded-lg bg-indigo-50 p-3 text-xs text-indigo-700">
				<Icon name="alert-triangle" class="h-4 w-4 flex-shrink-0" />
				<p>Receiving the full pending quantity for each item.</p>
			</div>

			<div class="space-y-3">
				<div v-for="(row, idx) in doc.items" :key="idx" class="border-b border-line py-3.5">
					<div class="flex items-center gap-2">
						<div>
							<p class="text-sm font-medium text-ink">{{ row.item_code }}</p>
							<p class="text-xs text-gray-400">{{ row.item_name }}</p>
						</div>
					</div>
					<p class="mt-2 text-xs text-gray-400">Pending: {{ row.pendingQty }} {{ row.uom }}</p>
					<div class="mt-1.5 flex items-center gap-2">
						<label class="text-xs font-medium text-gray-700">Receiving now</label>
						<input
							:value="row.qty"
							type="number"
							readonly
							disabled
							class="w-24 rounded-md border border-gray-300 bg-gray-50 px-2 py-1 text-sm font-medium text-gray-700"
						/>
						<span class="text-xs text-gray-400">{{ row.uom }}</span>
					</div>
				</div>
			</div>

			<div class="mt-5">
				<label class="mb-2 block text-xs font-medium text-gray-600">Photo of delivery (required)</label>
				<label
					v-if="!photo"
					class="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 py-4 text-sm text-gray-500 hover:border-gray-400"
				>
					<Icon name="camera" class="h-5 w-5" />
					Take or choose a photo
					<input ref="fileInput" type="file" accept="image/*" capture="environment" class="hidden" @change="onPhotoPicked" />
				</label>
				<div v-else class="relative inline-block">
					<img :src="photoPreview" alt="Delivery photo" class="h-32 w-32 rounded-lg border border-line object-cover" />
					<button
						type="button"
						class="absolute -right-3 -top-3 flex h-11 w-11 items-center justify-center rounded-full"
						aria-label="Remove photo"
						@click="removePhoto"
					>
						<span class="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-white shadow">
							<Icon name="x" class="h-4 w-4" />
						</span>
					</button>
				</div>
				<p v-if="!photo" class="mt-2 text-xs text-gray-500">A photo of the delivery is needed to submit this receipt.</p>
				<button v-else type="button" class="mt-2 block min-h-11 text-sm font-medium text-ink underline" @click="retakePhoto">
					Choose a different photo
				</button>
				<input ref="retakeInput" type="file" accept="image/*" capture="environment" class="hidden" @change="onPhotoPicked" />
			</div>

			<div class="mt-5">
				<label for="receipt-remarks" class="mb-2 block text-xs font-medium text-gray-600">Receipt remarks (required)</label>
				<textarea
					id="receipt-remarks"
					v-model="remarks"
					rows="3"
					placeholder="Condition of goods, shortages, anything the office should know"
					class="w-full rounded-lg border border-gray-300 bg-transparent px-3 py-2.5 text-base text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink"
				/>
			</div>

			<p v-if="!canSubmit" class="mt-4 text-xs text-gray-500">Add a delivery photo and remarks to submit this receipt.</p>
			<AppButton block size="lg" class="mt-3" :loading="submitting" :disabled="!canSubmit" @click="submit">
				{{ submitting ? 'Submitting…' : 'Submit Receipt' }}
			</AppButton>
		</div>
	</div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { makePurchaseReceipt, createAndSubmit, uploadFile } from '../utils/frappeApi'
import { toast } from '../utils/toast'
import PageHeader from '../components/PageHeader.vue'
import AppButton from '../components/AppButton.vue'
import LoadingSpinner from '../components/LoadingSpinner.vue'
import Icon from '../components/Icon.vue'

const props = defineProps({ po: String })
const router = useRouter()

const doc = ref(null)
const loading = ref(true)
const submitting = ref(false)
const photo = ref(null)
const remarks = ref('')
const canSubmit = computed(() => !!photo.value && !!remarks.value.trim())
const photoPreview = ref('')
const fileInput = ref(null)
const retakeInput = ref(null)
// The photo is uploaded before the receipt is saved, because the receipt has a
// mandatory Site Photo field. Keep the uploaded url so a retry after a failed
// save does not upload the same photo again.
let uploaded = { file: null, url: '' }

function onPhotoPicked(e) {
	const file = e.target.files?.[0]
	e.target.value = ''
	if (!file) return
	if (photoPreview.value) URL.revokeObjectURL(photoPreview.value)
	photo.value = file
	photoPreview.value = URL.createObjectURL(file)
}
function removePhoto() {
	if (photoPreview.value) URL.revokeObjectURL(photoPreview.value)
	photo.value = null
	photoPreview.value = ''
	uploaded = { file: null, url: '' }
}
function retakePhoto() {
	retakeInput.value?.click()
}

onMounted(async () => {
	try {
		doc.value = await makePurchaseReceipt(props.po)
		doc.value.items.forEach((row) => {
			row.pendingQty = row.qty
		})
	} catch (e) {
		toast.error(e.messages?.[0] || e.message || 'Failed to load purchase order')
	} finally {
		loading.value = false
	}
})

async function submit() {
	if (!canSubmit.value) {
		toast.error('Add a delivery photo and remarks first.')
		return
	}
	submitting.value = true
	let saved = null
	try {
		if (uploaded.file !== photo.value) {
			const file = await uploadFile(photo.value)
			uploaded = { file: photo.value, url: file.file_url }
		}
		const payload = {
			...doc.value,
			site_photo: uploaded.url,
			receipt_remarks: remarks.value.trim(),
			items: doc.value.items.map(({ pendingQty, ...row }) => ({
				...row,
				received_qty: row.qty,
			})),
		}
		saved = await createAndSubmit(payload)
	} catch (e) {
		toast.error(e.messages?.[0] || e.message || 'Failed to submit receipt.')
		submitting.value = false
		return
	}

	toast.success('Receipt submitted')
	submitting.value = false
	router.push(`/purchase-receipts/${saved.name}`)
}
</script>
