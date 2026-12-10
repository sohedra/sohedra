<!--
  A Field.Label after any number of Field.Controls, rendered as a `<label>`, through a `render`
  snippet, or inside a Field.Item: the demo has one control, before a plain label.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";

	type ControlSpec = Record<string, unknown> & { key?: string };

	let {
		label = {},
		renderAs,
		controls = [{ "data-testid": "control" }],
		item,
	}: {
		label?: Record<string, unknown>;
		/**
		 * `div`: a `<div>` render snippet; `empty`: a render snippet
		 * that renders nothing; `nested-button`: a `<div>` holding a button whose content includes a
		 * shadow root with a `shadow-target` span.
		 */
		renderAs?: "div" | "empty" | "nested-button";
		/** A Field.Control for each entry, keyed by `key`. */
		controls?: ControlSpec[];
		/** Wraps the label in a Field.Item with these props. */
		item?: Record<string, unknown>;
	} = $props();

	function attachShadowTarget(host: HTMLElement) {
		if (!host.shadowRoot) {
			const target = document.createElement("span");
			target.dataset.testid = "shadow-target";
			host.attachShadow({ mode: "open" }).appendChild(target);
		}
	}
</script>

{#snippet labelPart()}
	{#if renderAs === "div"}
		<Field.Label data-testid="label" {...label}>
			{#snippet render({ props })}
				<div {...props}>Label</div>
			{/snippet}
		</Field.Label>
	{:else if renderAs === "empty"}
		<Field.Label data-testid="label" {...label}>
			{#snippet render()}{/snippet}
		</Field.Label>
	{:else if renderAs === "nested-button"}
		<Field.Label data-testid="label" {...label}>
			{#snippet render({ props })}
				<div {...props}>
					Label
					<button type="button">
						Action
						<span {@attach attachShadowTarget}></span>
					</button>
				</div>
			{/snippet}
		</Field.Label>
	{:else}
		<Field.Label data-testid="label" {...label}>Label</Field.Label>
	{/if}
{/snippet}

<Field.Root data-testid="root">
	{#each controls as { key, ...control }, index (key ?? index)}
		<Field.Control {...control} />
	{/each}
	{#if item}
		<Field.Item {...item}>{@render labelPart()}</Field.Item>
	{:else}
		{@render labelPart()}
	{/if}
</Field.Root>
