<script lang="ts">
	import {
		Fieldset,
		Form,
		keepPage,
		Popover,
		type ToggleChangeEventDetails,
		type ToggleProps,
	} from "../../../../src/index.js";
	import AppToggle from "./app-toggle.svelte";

	let {
		log = [],
		pressed = $bindable(),
		declines = false,
		isFieldsetOff = false,
		...rest
	}: Omit<ToggleProps, "children"> & {
		/** What the app is told. */
		log?: string[];
		/** Whether the app's binding takes no change. */
		declines?: boolean;
		isFieldsetOff?: boolean;
	} = $props();

	const says = (name: string) => (next: boolean, details: ToggleChangeEventDetails) => {
		log.push(`${name} ${next} ${details.reason}`);
	};
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Form onFormSubmit={() => void log.push("submit")}>
		<Fieldset.Root disabled={isFieldsetOff}>
			<AppToggle
				data-testid="bold"
				bind:pressed={
					() => pressed,
					(next) => {
						if (!declines) {
							pressed = next;
						}
					}
				}
				{...rest}
				onPressedChange={(next, details) => {
					says("bold")(next, details);
					rest.onPressedChange?.(next, details);
				}}
			>
				Bold
			</AppToggle>
			<Popover.Root defaultOpen>
				<Popover.Portal>
					<Popover.Positioner>
						<Popover.Popup>
							<AppToggle data-testid="wrap" onPressedChange={says("wrap")}>Wrap</AppToggle>
						</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		</Fieldset.Root>
	</Form>
	<text data-testid="value">{String(pressed)}</text>
</scroll-view>
