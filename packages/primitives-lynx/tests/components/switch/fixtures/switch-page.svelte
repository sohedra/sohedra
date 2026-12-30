<script lang="ts">
	import {
		Button,
		Field,
		type FieldRootProps,
		Form,
		type FormProps,
		keepPage,
		type SwitchRootProps,
	} from "../../../../src/index.js";
	import AppSwitch from "./app-switch.svelte";

	let {
		log = [],
		checked = $bindable(),
		declines = false,
		field = {},
		form = {},
		hasSwitch = true,
		...rest
	}: Omit<SwitchRootProps, "children"> & {
		/** What the app is told: each change with its reason, and each submit with the values. */
		log?: string[];
		/** Whether the app's binding takes no change. */
		declines?: boolean;
		field?: FieldRootProps;
		form?: FormProps;
		hasSwitch?: boolean;
	} = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Form
		onFormSubmit={(values: object) => void log.push(`submit ${JSON.stringify(values)}`)}
		{...form}
	>
		<Field.Root name="wifi" {...field}>
			{#snippet children({ state })}
				<Field.Label data-testid="label"><text>Wi-Fi</text></Field.Label>
				{#if hasSwitch}
					<AppSwitch
						bind:checked={
							() => checked,
							(next) => {
								if (!declines) {
									checked = next;
								}
							}
						}
						{...rest}
						onCheckedChange={(next, details) => {
							log.push(`${next} ${details.reason}`);
							rest.onCheckedChange?.(next, details);
						}}
					/>
				{/if}
				<Field.Error data-testid="missing" match="valueMissing">Turn it on</Field.Error>
				<Field.Error data-testid="error" match="customError" />
				<text data-testid="state"
					>{(["touched", "dirty", "filled", "focused"] as const)
						.filter((name) => state[name])
						.concat(state.valid === null ? [] : ((state.valid ? "valid" : "invalid") as never))
						.join(" ")}</text
				>
			{/snippet}
		</Field.Root>
		<Button data-testid="submit" type="submit"><text>Save</text></Button>
		<Button data-testid="reset" type="reset"><text>Undo</text></Button>
	</Form>
	<text data-testid="value">{String(checked)}</text>
</scroll-view>
