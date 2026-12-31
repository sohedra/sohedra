<script lang="ts">
	import { keepPage, Select, type SelectItems } from "../../../../src/index.js";

	let {
		items,
		value,
		multiple = false,
		hasStyledLabels = false,
		hasPlaceholder = true,
		hasStyledPlaceholder = false,
		hasOwnText = false,
	}: {
		items?: SelectItems | undefined;
		value?: unknown;
		multiple?: boolean;
		/** Whether each label is drawn in its own font. */
		hasStyledLabels?: boolean;
		hasPlaceholder?: boolean;
		hasStyledPlaceholder?: boolean;
		/** Whether the app writes the value itself. */
		hasOwnText?: boolean;
	} = $props();

	const styled = [
		{ value: "sans", label: sans },
		{ value: "mono", label: mono },
	];
	const textOf = (chosen: unknown) =>
		Array.isArray(chosen) ? chosen.join(" + ") || "nothing yet" : String(chosen ?? "none");
	const placeholder = $derived(hasPlaceholder ? "Font" : undefined);
</script>

{#snippet sans()}<text class="sans" data-testid="styled-sans">Sans-serif</text>{/snippet}
{#snippet mono()}<text class="mono" data-testid="styled-mono">Monospace</text>{/snippet}
{#snippet styledPlaceholder()}
	<text class="hint" data-testid="placeholder">Pick a font</text>
{/snippet}

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Select.Root items={hasStyledLabels ? styled : items} {value} {multiple}>
		<Select.Trigger class="trigger" data-testid="trigger" accessibility-label="Font">
			{#if hasOwnText}
				<Select.Value data-testid="value" {placeholder}>
					{#snippet children(chosen)}Aa {textOf(chosen)}{/snippet}
				</Select.Value>
			{:else}
				<Select.Value
					data-testid="value"
					placeholder={hasStyledPlaceholder ? styledPlaceholder : placeholder}
				/>
			{/if}
		</Select.Trigger>
	</Select.Root>
</scroll-view>

<style>
	:global {
		.trigger {
			height: 40px;
			padding: 0 12px;
		}
		.sans {
			font-family: sans-serif;
		}
		.mono {
			font-family: monospace;
		}
		.hint {
			color: #7b8794;
		}
	}
</style>
