<template>
	<span class="inline-flex items-center gap-2 text-sm text-ink">
		<span class="h-2.5 w-2.5 flex-shrink-0 rounded-full" :class="dot" aria-hidden="true" />
		{{ status }}
	</span>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({ status: { type: String, default: '' } })

const MAP = {
	Draft: 'bg-[#8a8d88]',
	Cancelled: 'bg-danger',
	Stopped: 'bg-danger',
	Rejected: 'bg-danger',
	Pending: 'bg-[#e0a800]',
	'Partially Ordered': 'bg-[#e0a800]',
	'To Receive and Bill': 'bg-[#e0a800]',
	'To Receive': 'bg-[#e0a800]',
	Ordered: 'bg-[#2f7dc4]',
	'To Bill': 'bg-[#2f7dc4]',
	'Details Updated': 'bg-[#2f7dc4]',
}

const dot = computed(() => MAP[props.status] || 'bg-[#2e8b57]')
</script>
