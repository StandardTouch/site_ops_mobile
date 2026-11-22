<template>
	<div class="flex min-h-screen flex-col bg-paper font-body text-ink">
		<header
			v-if="!focusMode"
			class="flex items-center justify-between border-b border-line bg-paper px-6 py-3"
			style="padding-top: max(0.75rem, env(safe-area-inset-top))"
		>
			<h1 class="font-mono text-xs uppercase tracking-[0.14em] text-muted">Site Procure</h1>
			<div ref="menuRoot" class="relative">
				<button
					type="button"
					class="-mr-1 flex h-11 w-11 items-center justify-center rounded-full font-mono text-xs text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
					aria-label="Account menu"
					@click="menuOpen = !menuOpen"
				>
					<span class="flex h-8 w-8 items-center justify-center rounded-full border border-line-strong">{{ initials }}</span>
				</button>

				<div
					v-if="menuOpen"
					class="absolute right-0 z-20 mt-1 w-56 overflow-hidden rounded-lg border border-line-strong bg-paper shadow-lg"
				>
					<div class="border-b border-line px-4 py-3">
						<p class="truncate text-sm text-ink">{{ session.user }}</p>
					</div>
					<a href="/app" class="flex min-h-11 items-center gap-3 px-4 text-[15px] text-ink hover:bg-soft">
						<Icon name="desktop" class="h-4 w-4 text-muted" />
						Switch to Desk
					</a>
					<button
						type="button"
						class="flex min-h-11 w-full items-center gap-3 px-4 text-left text-[15px] text-ink hover:bg-soft"
						@click="logout"
					>
						<Icon name="logout" class="h-4 w-4 text-muted" />
						Log out
					</button>
				</div>
			</div>
		</header>

		<div
			v-if="offline"
			role="status"
			class="flex items-center gap-2.5 bg-soft px-6 py-3 text-[15px] text-ink"
		>
			<Icon name="alert-triangle" class="h-[18px] w-[18px] flex-shrink-0" />
			You are offline. Changes will not save until you are back online.
		</div>

		<main class="flex-1 overflow-y-auto" :class="focusMode ? '' : 'pb-24'">
			<div class="mx-auto w-full max-w-md">
				<router-view v-if="session.ready && session.user" />
				<div v-else-if="session.ready" class="px-6 py-16 text-center">
					<p class="text-muted">Could not connect.</p>
					<button type="button" class="mt-4 rounded-lg border border-ink px-5 py-3" @click="session.fetch()">Try again</button>
				</div>
			</div>
		</main>

		<nav
			v-if="!focusMode"
			class="fixed inset-x-0 bottom-0 flex justify-around border-t border-line bg-paper px-2"
			style="padding-bottom: env(safe-area-inset-bottom)"
		>
			<router-link
				v-for="tab in tabs"
				:key="tab.to"
				:to="lastPath[tab.key]"
				class="flex min-h-14 items-center border-b-2 px-2.5 text-[15px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
				:class="isActive(tab.match) ? 'border-accent font-semibold text-ink' : 'border-transparent text-muted'"
			>
				{{ tab.label }}
			</router-link>
		</nav>

		<AppToasts />
	</div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, reactive, watch } from 'vue'
import { useRoute } from 'vue-router'
import { call } from 'frappe-ui'
import Icon from './components/Icon.vue'
import AppToasts from './components/AppToasts.vue'
import { useSessionStore } from './stores/session'

const session = useSessionStore()
onMounted(() => session.fetch())

const offline = ref(typeof navigator !== 'undefined' ? !navigator.onLine : false)
const setOnline = () => (offline.value = false)
const setOffline = () => (offline.value = true)
onMounted(() => {
	window.addEventListener('online', setOnline)
	window.addEventListener('offline', setOffline)
})
onUnmounted(() => {
	window.removeEventListener('online', setOnline)
	window.removeEventListener('offline', setOffline)
})

const menuOpen = ref(false)
const menuRoot = ref(null)

function onDocumentClick(e) {
	if (menuOpen.value && menuRoot.value && !menuRoot.value.contains(e.target)) {
		menuOpen.value = false
	}
}
onMounted(() => document.addEventListener('click', onDocumentClick))
onUnmounted(() => document.removeEventListener('click', onDocumentClick))

const initials = computed(() => {
	const user = session.user
	if (!user || user === 'Guest') return '?'
	return user
		.split(/[\s@.]+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((p) => p[0].toUpperCase())
		.join('')
})

async function logout() {
	await call('logout')
	window.location.href = '/login'
}

const route = useRoute()
const focusMode = computed(() => !!route.meta.focus)
const tabs = computed(() => {
	const base = [
		{ key: 'requests', label: 'Requests', to: '/material-requests', match: '/material-requests', icon: 'clipboard-list' },
		{ key: 'receive', label: 'Receive', to: '/purchase-orders', match: '/purchase-', icon: 'truck' },
		{ key: 'items', label: 'Items', to: '/items', match: '/items', icon: 'cube' },
	]
	if (session.isSiteManager) {
		base.push(
			{ key: 'issue', label: 'Issue', to: '/material-issues', match: '/material-issues', icon: 'archive' },
			{ key: 'labour', label: 'Labour', to: '/labour-payments', match: '/labour-payments', icon: 'users' },
		)
	}
	return base
})
function isActive(match) {
	return route.path.startsWith(match)
}

// Each tab remembers the last page you were on within it (e.g. the New
// Material Request form, not just the list) so switching tabs and coming
// back doesn't strand an in-progress form behind the list view.
const lastPath = reactive(Object.fromEntries(tabs.value.map((t) => [t.key, t.to])))
watch(
	tabs,
	(newTabs) => {
		for (const t of newTabs) {
			if (!(t.key in lastPath)) lastPath[t.key] = t.to
		}
	},
	{ immediate: true },
)
watch(
	() => route.fullPath,
	(fullPath) => {
		const tab = tabs.value.find((t) => route.path.startsWith(t.match))
		if (tab) lastPath[tab.key] = fullPath
	},
	{ immediate: true },
)
</script>
