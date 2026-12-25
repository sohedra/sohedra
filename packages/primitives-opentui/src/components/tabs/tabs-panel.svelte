<!--
  @component
  A panel displayed when the corresponding tab is active. Renders a `<box>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { TabsPanelStore } from "@sohedra/primitives-core/tabs";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { usePlatform, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { TabsRootContext } from "./tabs-context.js";
	import type { TabsPanelProps } from "./tabs-types.js";

	// 1. Props
	let { value, keepMounted, children, ...rest }: TabsPanelProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const panel = new TabsPanelStore<OpenTUITypes>(() => ({ value, keepMounted }), {
		root: TabsRootContext.get("Tabs.Panel"),
		id: sohedraId(uid),
		scheduler: usePlatform().scheduler,
	});
	panel.connect();

	// 4. Own wiring
	// A terminal has no exit animations: a closed panel unmounts at once.
	$effect(() => {
		if (!panel.presence.open) panel.presence.complete();
	});

	function attach(node: OpenTUIElement) {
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
	<box {...rest} visible={!panel.hidden} {@attach attach}
		>{@render children?.({ state: panel.state })}</box
	>
{/if}
