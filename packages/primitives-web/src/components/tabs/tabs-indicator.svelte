<!--
  @component
  A visual indicator that can be styled to match the position of the currently active tab.
  Renders a `<span>` element.
-->
<script lang="ts">
	import { TabsIndicatorStore } from "@sohedra/primitives-core/tabs";
	import { BROWSER } from "esm-env";
	import type { Attachment } from "svelte/attachments";

	import {
		attachmentProps,
		CspContext,
		DEFAULT_CSP,
		Part,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { tabsIndicatorCssVariables, tabsIndicatorStateMapping } from "./tabs-attributes.js";
	import { TabsListContext } from "./tabs-context.js";
	import { measureActiveTab } from "./tabs-indicator-measure.js";
	import { prehydrationScriptTag } from "./tabs-indicator-script.js";
	import type { TabsIndicatorProps } from "./tabs-types.js";

	// 1. Props
	let {
		renderBeforeHydration = false,
		ref = $bindable(null),
		...rest
	}: TabsIndicatorProps = $props();

	// 2. Store and context
	const list = TabsListContext.get("Tabs.Indicator");
	const root = list.root;
	const csp = CspContext.getOr(DEFAULT_CSP);
	const indicator = new TabsIndicatorStore<WebTypes>({ list });

	// 4. Own wiring
	const attachMeasure: Attachment<HTMLElement> = () => {
		// Measures the active tab again after every change that can move it: the selection, the
		// tabs, a resize of the list or a tab.
		$effect(() => {
			// A resize of the list or a tab, and a selection's direction beside its value.
			void list.layoutVersion;
			void root.tabActivationDirection;
			const listElement = list.element as HTMLElement | null;
			const tab = root.value == null ? null : (root.tabElement(root.value) as HTMLElement | null);
			indicator.measured(tab && listElement ? measureActiveTab(tab, listElement) : null);
		});
	};
	const measure = attachmentProps(attachMeasure);
	// The active tab's position and size, as CSS variables.
	const style = $derived.by(() => {
		const variables = tabsIndicatorCssVariables(
			indicator.activeTabPosition,
			indicator.activeTabSize,
		);
		return variables
			? Object.entries(variables)
					.map(([name, value]) => `${name}: ${value}`)
					.join("; ")
			: undefined;
	});
</script>

<!--
  The server's script runs before hydration, which then removes it (the browser renders none). No
  whitespace between the elements: it would render text beside the indicator.
-->
{#if indicator.rendered}<Part
		tag="span"
		bind:ref
		state={indicator.state}
		attrs={tabsIndicatorStateMapping}
		role="presentation"
		{style}
		hidden={!indicator.displayed}
		{...measure}
		user={rest}
	/>{#if !BROWSER && renderBeforeHydration}{@html prehydrationScriptTag(csp.nonce)}{/if}{/if}
