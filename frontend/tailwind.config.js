import defaultTheme from 'tailwindcss/defaultTheme'

export default {
	content: [
		'./index.html',
		'./src/**/*.{vue,js,ts,jsx,tsx}',
		'./node_modules/frappe-ui/src/components/**/*.{vue,js,ts,jsx,tsx}',
	],
	theme: {
		extend: {
			fontFamily: {
				sans: ['InterVariable', ...defaultTheme.fontFamily.sans],
				display: ['"Bricolage Grotesque Variable"', ...defaultTheme.fontFamily.sans],
				body: ['"Instrument Sans Variable"', ...defaultTheme.fontFamily.sans],
				mono: ['"JetBrains Mono"', ...defaultTheme.fontFamily.mono],
			},
			colors: {
				// Legacy palette names remapped so screens not yet rebuilt on
				// the new tokens still match the redesigned ones.
				gray: {
					50: '#fbfaf7',
					100: '#efede6',
					200: '#e3e1da',
					300: '#b9b8b0',
					400: '#7d807b',
					500: '#656963',
					600: '#585c58',
					700: '#3a3d3a',
					800: '#26282a',
					900: '#16181a',
				},
				indigo: {
					50: '#fff3c4',
					100: '#fbe79a',
					200: '#f5c518',
					400: '#7a5c00',
					500: '#16181a',
					600: '#16181a',
					700: '#2a2d2f',
					800: '#000000',
				},
				paper: 'var(--bg)',
				ink: 'var(--ink)',
				muted: 'var(--muted)',
				line: 'var(--line)',
				'line-strong': 'var(--line-strong)',
				selected: 'var(--selected)',
				accent: 'var(--accent)',
				'accent-ink': 'var(--accent-ink)',
				'on-accent': 'var(--on-accent)',
				danger: 'var(--danger)',
				'danger-soft': 'var(--danger-soft)',
				'danger-ink': 'var(--danger-ink)',
				soft: 'var(--soft)',
			},
		},
	},
	plugins: [],
}
