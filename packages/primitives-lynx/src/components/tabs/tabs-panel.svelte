<!--
  @component
  A panel displayed when the corresponding tab is active. Renders a `<view>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { TabsPanelStore } from "@sohedra/primitives-core/tabs";
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import { lynxPlatform, Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { TabsRootContext } from "./tabs-context.js";
	import type { TabsPanelProps } from "./tabs-types.js";

	// 1. Props
	let { value, keepMounted, ref = $bindable(null), ...rest }: TabsPanelProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const panel = new TabsPanelStore<LynxTypes>(() => ({ value, keepMounted }), {
		root: TabsRootContext.get("Tabs.Panel"),
		id: sohedraId(uid),
		scheduler: lynxPlatform.scheduler,
	});
	panel.connect();

	// 4. Own wiring
	// No exit animations yet: a closed panel unmounts at once.
	$effect(() => {
		if (!panel.presence.open) panel.presence.complete();
	});

	function attach(node: LynxElement) {
		// The panel stays registered while attached, so the root orders the panels.
		$effect(() =>
			panel.entry.register(node, () => ({
				hidden: panel.hidden,
				disabled: false,
				nativelyDisabled: false,
				label: undefined,
			})),
		);
	}
</script>

{#if panel.rendered}
	<Part bind:ref state={panel.state} {@attach attach} user={rest} hidden={panel.hidden} />
{/if}
