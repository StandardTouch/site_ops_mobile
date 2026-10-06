<template>
	<div aria-busy="true" aria-label="Loading">
		<div v-for="i in count" :key="i" class="flex h-[76px] items-center gap-3.5 border-b border-line">
			<div class="flex-1">
				<div class="skeleton h-4 rounded" :style="{ width: widths[i % widths.length] }" />
				<div class="skeleton mt-2.5 h-3 w-[45%] rounded" />
			</div>
			<div class="skeleton h-3.5 w-16 rounded" />
		</div>
	</div>
</template>

<script setup>
defineProps({ count: { type: Number, default: 6 } })
const widths = ['62%', '48%', '70%', '55%', '66%', '42%']
</script>

<style scoped>
.skeleton {
	background: var(--line);
	animation: pulse 1.4s ease-in-out infinite;
}
@keyframes pulse {
	0%,
	100% {
		opacity: 0.55;
	}
	50% {
		opacity: 1;
	}
}
@media (prefers-reduced-motion: reduce) {
	.skeleton {
		animation: none;
	}
}
</style>
