<!--
  Every page: a link back to the index, the marker the specs wait for, and the styles the controls
  share. The styles only make the controls visible and sized for a pointer; the primitives ship none.
-->
<script lang="ts">
	import type { Attachment } from "svelte/attachments";

	let { children } = $props();

	// Marks the page hydrated, so a spec acts only once the components handle events.
	const hydrated: Attachment<HTMLElement> = (main) => {
		main.ownerDocument.documentElement.dataset.hydrated = "";
	};
</script>

<header><a href="/">Scenarios</a></header>
<main {@attach hydrated}>{@render children()}</main>

<style>
	:global {
		body {
			font-family: system-ui, sans-serif;
			margin: 0 auto;
			max-width: 40rem;
			padding: 1rem;
		}
		form,
		section {
			display: grid;
			gap: 1rem;
		}
		.field,
		.fieldset {
			border: 0;
			display: grid;
			gap: 0.25rem;
			margin: 0;
			padding: 0;
		}
		.label,
		.item {
			align-items: center;
			display: flex;
			gap: 0.5rem;
		}
		.input {
			font: inherit;
			padding: 0.25rem 0.5rem;
		}
		.description {
			color: #555;
			font-size: 0.875rem;
			margin: 0;
		}
		.error {
			color: #a00;
			font-size: 0.875rem;
		}
		[data-invalid].input,
		[data-invalid].select-trigger {
			outline: 2px solid #a00;
		}
		.select-trigger {
			display: flex;
			font: inherit;
			gap: 0.5rem;
			justify-content: space-between;
			min-width: 12rem;
			padding: 0.25rem 0.5rem;
		}
		.select-popup {
			background: white;
			border: 1px solid #888;
			padding: 0.25rem;
		}
		.select-item {
			cursor: default;
			display: flex;
			gap: 0.5rem;
			padding: 0.25rem 0.5rem;
		}
		.select-item[data-highlighted] {
			background: #def;
		}
		.checkbox,
		.radio {
			align-items: center;
			border: 1px solid #555;
			display: inline-flex;
			height: 1.25rem;
			justify-content: center;
			width: 1.25rem;
		}
		.radio {
			border-radius: 50%;
		}
		.checkbox-indicator::after {
			content: "✓" / "";
		}
		.radio-indicator {
			background: currentColor;
			border-radius: 50%;
			height: 0.625rem;
			width: 0.625rem;
		}
		.switch {
			background: #bbb;
			border-radius: 1rem;
			display: inline-flex;
			height: 1.25rem;
			padding: 2px;
			width: 2.5rem;
		}
		.switch[data-checked] {
			background: #26a;
		}
		.switch-thumb {
			background: white;
			border-radius: 50%;
			height: 1.25rem;
			width: 1.25rem;
		}
		.switch[data-checked] .switch-thumb {
			margin-left: auto;
		}
		.actions {
			display: flex;
			gap: 0.5rem;
		}
	}
</style>
