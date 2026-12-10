<!-- Checked by `pnpm check`: the public types resolve and have the expected shapes. -->
<script lang="ts">
	import { Toggle, type ToggleProps } from "#lib/index.js";

	const props: Toggle.Props<"bold" | "italic"> = { value: "bold", defaultPressed: true };
	const flatProps: ToggleProps = props;
	const toggleState: Toggle.State = { pressed: true, disabled: false };
	const reason: Toggle.ChangeEventReason = "none";
	let pressed = $state(false);

	function onPressedChange(next: boolean, details: Toggle.ChangeEventDetails) {
		if (details.reason === reason && next) {
			details.cancel();
		}
	}

	// @ts-expect-error `value` must be one of the toggle's values
	const wrong: Toggle.Props<"bold"> = { value: "italic" };
	void [flatProps, toggleState, wrong];
</script>

<Toggle {...props} {onPressedChange} />
<Toggle value="underline" bind:pressed class={(s: Toggle.State) => s.pressed && "on"} />
