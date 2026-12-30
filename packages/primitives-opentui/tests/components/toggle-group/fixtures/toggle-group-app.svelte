<script lang="ts" module>
	import type { ToggleProps } from "../../../../src/index.js";

	/** A toggle of the app: its name, which is its id and its value unless its props have another. */
	export interface AppToggle {
		name: string;
		props?: Partial<ToggleProps>;
	}
</script>

<script lang="ts">
	import {
		Button,
		DirectionProvider,
		Toggle,
		ToggleGroup,
		type TextDirection,
		type ToggleGroupProps,
		type ToggleGroupState,
	} from "../../../../src/index.js";

	let {
		log = [],
		value: givenValue,
		keepsValue = false,
		group = {},
		toggles = [{ name: "Left" }, { name: "Center" }, { name: "Right" }],
		direction,
		states = [],
	}: {
		log?: string[];
		/** The names of the toggles that are on, as the app holds them. */
		value?: readonly string[];
		/** The app drops what the group writes to `value`. */
		keepsValue?: boolean;
		group?: Partial<ToggleGroupProps>;
		toggles?: AppToggle[];
		direction?: TextDirection;
		/** Each state the group was given. */
		states?: ToggleGroupState[];
	} = $props();

	const valueGiven = $derived(givenValue);
	let value = $derived(valueGiven);

	export const setValue = (next: readonly string[]) => void (value = next);
	/** What the group last wrote to `value`. */
	export const valueNow = () => value;

	function keep(state: ToggleGroupState) {
		states.push({ ...state });
		return "";
	}
</script>

<box id="page" width="100%" height="100%" alignItems="flex-start">
	<Button id="before"><text>Before</text></Button>
	<DirectionProvider {direction}>
		<ToggleGroup
			id="group"
			bind:value={() => value, (next) => !keepsValue && (value = next)}
			{...group}
			onValueChange={(next, details) => {
				log.push(`${next.join("+") || "none"}:${details.reason}`);
				group.onValueChange?.(next, details);
			}}
		>
			{#snippet children({ state: groupState })}
				{#if keep(groupState)}<text></text>{/if}
				{#each toggles as { name, props } (name)}
					<Toggle id={name} value={name} paddingRight={1} {...props}>
						{#snippet children({ state })}
							<text fg={state.disabled ? "gray" : "white"}>{state.pressed ? "*" : " "}{name}</text>
						{/snippet}
					</Toggle>
				{/each}
			{/snippet}
		</ToggleGroup>
	</DirectionProvider>
	<Button id="after"><text>After</text></Button>
</box>
