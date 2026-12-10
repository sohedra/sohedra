<!-- Checked by `pnpm check`: the namespaced and flat types are
	the same, and `onOpenChange` gets the open state and the change details. -->
<script lang="ts">
	import {
		Collapsible,
		type CollapsiblePanelProps,
		type CollapsiblePanelState,
		type CollapsibleRootChangeEventDetails,
		type CollapsibleRootChangeEventReason,
		type CollapsibleRootProps,
		type CollapsibleRootState,
		type CollapsibleTriggerProps,
		type CollapsibleTriggerState,
	} from "#lib/index.js";

	const rootProps: CollapsibleRootProps = {} as Collapsible.Root.Props;
	const triggerProps: CollapsibleTriggerProps = {} as Collapsible.Trigger.Props;
	const panelProps: CollapsiblePanelProps = {} as Collapsible.Panel.Props;
	const rootState: CollapsibleRootState = {} as Collapsible.Root.State;
	const triggerState: CollapsibleTriggerState = {} as Collapsible.Trigger.State;
	const panelState: CollapsiblePanelState = {} as Collapsible.Panel.State;
	const changeReason: CollapsibleRootChangeEventReason =
		"trigger-press" as Collapsible.Root.ChangeEventReason;
	void [rootProps, triggerProps, panelProps, rootState, triggerState, panelState, changeReason];

	const handleOpenChange: NonNullable<Collapsible.Root.Props["onOpenChange"]> = (
		open: boolean,
		eventDetails: CollapsibleRootChangeEventDetails,
	) => {
		if (open && eventDetails.reason === "none") {
			eventDetails.cancel();
		}
	};
	let open = $state(false);
</script>

<Collapsible.Root onOpenChange={handleOpenChange} bind:open>
	<Collapsible.Trigger />
	<Collapsible.Panel
		hiddenUntilFound
		keepMounted
		style={(state) => `opacity: ${state.open ? 1 : 0}`}
	/>
</Collapsible.Root>
