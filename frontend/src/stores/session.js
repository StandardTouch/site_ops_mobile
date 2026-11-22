import { defineStore } from 'pinia'
import { call } from 'frappe-ui'
import { getMyDefaults } from '../utils/frappeApi'

export function redirectToLogin() {
	const back = window.location.pathname + window.location.search
	window.location.href = '/login?redirect-to=' + encodeURIComponent(back)
}

export const useSessionStore = defineStore('session', {
	state: () => ({
		user: null,
		roles: [],
		defaults: {},
		loading: false,
		ready: false,
		error: null,
	}),
	getters: {
		isSiteManager: (state) => state.roles.includes('SRC Site Manager'),
	},
	actions: {
		async fetch() {
			this.loading = true
			this.error = null
			try {
				const [user, defaults] = await Promise.all([
					call('frappe.auth.get_logged_user'),
					getMyDefaults().catch(() => ({})),
				])
				if (user === 'Guest') {
					redirectToLogin()
					return
				}
				this.user = user
				this.defaults = defaults
				this.roles = defaults.roles || []
			} catch (e) {
				if ([401, 403].includes(e?.httpStatus) || /Guest|not permitted|Login to access/i.test(e?.message || '')) {
					redirectToLogin()
					return
				}
				this.error = e
			} finally {
				this.loading = false
				this.ready = true
			}
		},
	},
})
