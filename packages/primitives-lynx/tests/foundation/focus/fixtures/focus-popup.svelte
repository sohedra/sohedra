<!-- A popover with a title, a text field and one nested in it, beside a button of the page. -->
<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import { Button, Popover, type PopoverPopupProps } from "../../../../src/index.js";

	let {
		modal = false,
		toField = false,
		pressed = [],
		...popup
	}: {
		modal?: boolean | "trap-focus";
		/** Whether the text field takes focus as the popover opens. */
		toField?: boolean;
		pressed?: string[];
	} & Pick<PopoverPopupProps, "initialFocus" | "finalFocus"> = $props();

	let field: LynxElement | null = $state.raw(null);
</script>

<Popover.Root {modal}>
	<Popover.Trigger data-testid="trigger"><text>Open</text></Popover.Trigger>
	<Popover.Portal>
		<Popover.Positioner>
			<Popover.Popup data-testid="popup" {...toField ? { initialFocus: () => field } : popup}>
				<Popover.Title><text data-testid="title">Rename</text></Popover.Title>
				<input data-testid="field" bind:this={field} />
				<Popover.Root>
					<Popover.Trigger data-testid="inner-trigger"><text>More</text></Popover.Trigger>
					<Popover.Portal>
						<Popover.Positioner>
							<Popover.Popup data-testid="inner"><text>Inner</text></Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>
				<Popover.Close data-testid="close"><text>Close</text></Popover.Close>
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
<Button data-testid="page" ontap={() => void pressed.push("page")}><text>Page</text></Button>
