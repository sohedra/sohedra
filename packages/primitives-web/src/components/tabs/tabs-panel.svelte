<!--
  @component
  A panel displayed when the corresponding tab is active. Renders a `<div>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { TabsPanelStore } from "@sohedra/primitives-core/tabs";

	import { attachCollectionItem } from "../../foundation/collection/index.js";
	import {
		attachmentProps,
		mergePropsN,
		Part,
		webScheduler,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { attachPresenceExit } from "../../foundation/presence/index.js";
	import { TabsPanelDataAttributes, tabsPanelStateMapping } from "./tabs-attributes.js";
	import { TabsRootContext } from "./tabs-context.js";
	import type { TabsPanelProps } from "./tabs-types.js";

	// 1. Props
	let { value, keepMounted, ref = $bindable(null), ...rest }: TabsPanelProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const panel = new TabsPanelStore<WebTypes>(() => ({ value, keepMounted }), {
		root: TabsRootContext.get("Tabs.Panel"),
		id: sohedraId(uid),
		scheduler: webScheduler,
	});
	panel.connect();

	// 4. Own wiring
	const registration = attachmentProps(attachCollectionItem(panel.entry, () => undefined));
	const exit = attachmentProps(attachPresenceExit(panel.presence));
	const own = $derived(
		mergePropsN([
			registration,
			exit,
			{
				"aria-labelledby": panel.tabId,
				hidden: panel.hidden,
				id: panel.id,
				role: "tabpanel",
				tabindex: panel.open ? 0 : -1,
				inert: !panel.open || undefined,
				[TabsPanelDataAttributes.index]: panel.entry.index,
			},
		]),
	);
</script>

{#if panel.rendered}
	<Part tag="div" bind:ref state={panel.state} attrs={tabsPanelStateMapping} {...own} user={rest} />
{/if}
