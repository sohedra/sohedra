<script lang="ts">
	import {
		Button,
		type CheckboxIndicatorProps,
		type CheckboxRootProps,
		Field,
		type FieldRootProps,
		Form,
		type FormProps,
		keepPage,
	} from "../../../../src/index.js";
	import AppCheckbox from "./app-checkbox.svelte";

	let {
		log = [],
		checked = $bindable(),
		declines = false,
		field = {},
		form = {},
		indicator = {},
		hasCheckbox = true,
		...checkbox
	}: Omit<CheckboxRootProps, "children"> & {
		/** What the app is told: each change with its reason, and each submit with the values. */
		log?: string[];
		/** Whether the app's binding takes no change. */
		declines?: boolean;
		field?: FieldRootProps;
		form?: FormProps;
		indicator?: CheckboxIndicatorProps;
		hasCheckbox?: boolean;
	} = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Form
		onFormSubmit={(values: object) => void log.push(`submit ${JSON.stringify(values)}`)}
		{...form}
	>
		<Field.Root name="terms" {...field}>
			{#snippet children({ state })}
				{#if hasCheckbox}
					<AppCheckbox
						bind:checked={
							() => checked,
							(next) => {
								if (!declines) {
									checked = next;
								}
							}
						}
						{indicator}
						{...checkbox}
						onCheckedChange={(next, details) => {
							log.push(`${next} ${details.reason}`);
							checkbox.onCheckedChange?.(next, details);
						}}
					>
						{#snippet words()}<text data-testid="words">I accept the terms</text>{/snippet}
					</AppCheckbox>
				{/if}
				<Field.Error data-testid="missing" match="valueMissing">Accept them</Field.Error>
				<Field.Error data-testid="error" match="customError" />
				<text data-testid="state"
					>{(["touched", "dirty", "filled", "focused"] as const)
						.filter((name) => state[name])
						.concat(state.valid === null ? [] : ((state.valid ? "valid" : "invalid") as never))
						.join(" ")}</text
				>
			{/snippet}
		</Field.Root>
		<Button data-testid="submit" type="submit"><text>Send</text></Button>
		<Button data-testid="reset" type="reset"><text>Clear</text></Button>
	</Form>
	<text data-testid="value">{String(checked)}</text>
</scroll-view>
