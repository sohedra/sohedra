<script lang="ts" module>
	export type Shown = "input" | "second input" | "switch" | "checkbox";
</script>

<script lang="ts">
	import {
		Button,
		Checkbox,
		Field,
		type FieldLabelProps,
		Input,
		keepPage,
		Switch,
	} from "../../../../src/index.js";

	let {
		shown,
		isWrapping = false,
		isOff = false,
		label = {},
	}: {
		/** The controls in the field. */
		shown: readonly Shown[];
		/** Whether they are in the label, not beside it. */
		isWrapping?: boolean;
		/** Whether each of them is off by itself. */
		isOff?: boolean;
		label?: FieldLabelProps;
	} = $props();

	let helps = $state(0);
</script>

{#snippet controls()}
	{#if shown.includes("input")}<Input data-testid="input" disabled={isOff} />{/if}
	{#if shown.includes("second input")}<Input data-testid="second input" disabled={isOff} />{/if}
	{#if shown.includes("switch")}
		<Switch.Root data-testid="switch" disabled={isOff}>
			<Switch.Thumb data-testid="thumb" />
		</Switch.Root>
	{/if}
	{#if shown.includes("checkbox")}
		<Checkbox.Root data-testid="checkbox" disabled={isOff}>
			<Checkbox.Indicator><text>x</text></Checkbox.Indicator>
		</Checkbox.Root>
	{/if}
{/snippet}

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Field.Root>
		<Field.Label data-testid="label" {...label}>
			<text data-testid="words">Newsletter</text>
			<Button data-testid="help" ontap={() => (helps += 1)}>
				<text>Asked {helps} times</text>
			</Button>
			<input data-testid="own" />
			{#if isWrapping}{@render controls()}{/if}
		</Field.Label>
		{#if !isWrapping}{@render controls()}{/if}
	</Field.Root>
</scroll-view>
