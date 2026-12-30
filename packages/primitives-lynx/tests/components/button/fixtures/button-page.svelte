<script lang="ts">
	import { Button, type ButtonProps, Form, keepPage, Popover } from "../../../../src/index.js";
	import AppButton from "./app-button.svelte";

	let {
		log = [],
		isTriggerOff,
		...rest
	}: Omit<ButtonProps, "children"> & {
		/** The presses the app hears of, with the event of each. */
		log?: string[];
		/** Whether the open popover's trigger and close and a button, which are the app's too, are off. */
		isTriggerOff?: boolean;
	} = $props();

	const says = (name: string) => (event: { type: string }) =>
		void log.push(`${name} ${event.type}`);
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Form onFormSubmit={() => void log.push("submit")}>
		<AppButton data-testid="save" label="Save" ontap={says("save")} {...rest} />
		<view data-testid="row" ontap={says("row")}>
			<AppButton data-testid="delete" label="Delete" oncatchtap={says("delete")} />
		</view>
		<Button data-testid="send" disabled={isTriggerOff} focusableWhenDisabled>
			{#snippet render({ props })}<AppButton {...props} label="Send" />{/snippet}
		</Button>
		<Popover.Root
			defaultOpen={isTriggerOff !== undefined}
			onOpenChange={(open) => log.push(`popover ${open}`)}
		>
			<Popover.Trigger data-testid="trigger" disabled={isTriggerOff}>
				{#snippet render({ props })}<AppButton {...props} label="Share" type="submit" />{/snippet}
			</Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner>
					<Popover.Popup>
						<Popover.Close data-testid="close" disabled={isTriggerOff}>
							{#snippet render({ props })}<AppButton {...props} label="Done" />{/snippet}
						</Popover.Close>
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	</Form>
</scroll-view>
