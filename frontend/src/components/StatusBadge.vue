<template>
	<StatusDot :status="status" />
</template>

<script setup>
import StatusDot from './StatusDot.vue'

defineProps({ status: { type: String, default: '' } })
</script>
