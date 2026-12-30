<script lang="ts">
	import { Button, Fieldset, Toggle, type ToggleProps } from "../../../../src/index.js";
	import ToggleStyled from "./toggle-styled.svelte";

	let {
		log = [],
		pressed: givenPressed,
		keepsPressed = false,
		star = {},
		isOff = false,
	}: {
		log?: string[];
		/** Whether the toggle is on, as the app holds it. */
		pressed?: boolean;
		/** The app drops what the toggle writes to `pressed`. */
		keepsPressed?: boolean;
		star?: Partial<ToggleProps>;
		/** Whether the fieldset around the toggles is disabled. */
		isOff?: boolean;
	} = $props();

	const pressedGiven = $derived(givenPressed);
	let pressed = $derived(pressedGiven);

	/** What the toggle last wrote to `pressed`. */
	export const pressedNow = () => pressed;
	export const setPressed = (next: boolean) => void (pressed = next);
</script>

<box id="page" width="100%" height="100%" alignItems="flex-start">
	<Button id="before"><text>Before</text></Button>
	<Fieldset.Root disabled={isOff}>
		<ToggleStyled
			id="star"
			bind:pressed={() => pressed, (next) => !keepsPressed && (pressed = next)}
			{...star}
			onPressedChange={(next, details) => {
				log.push(`${next}:${details.reason}`);
				star.onPressedChange?.(next, details);
			}}
		/>
		<Toggle disabled={star.disabled} onPressedChange={(next) => void log.push(`pin ${next}`)}>
			{#snippet render({ props, state })}
				<Button {...props} id="pin">
					{#snippet children({ state: { disabled } })}
						<text>{state.pressed ? "Pinned" : "Pin"}{disabled ? " off" : ""}</text>
					{/snippet}
				</Button>
			{/snippet}
		</Toggle>
	</Fieldset.Root>
	<Button id="after"><text>After</text></Button>
</box>
