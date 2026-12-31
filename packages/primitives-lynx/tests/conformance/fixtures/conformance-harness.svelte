<!--
  The conformance suite's harness: the part with the props, render snippet and attachment a case
  asks for, inside the setup's wrapper when it has one. Each value `bind:ref` takes goes in `refs`.
-->
<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";
	import type { Component } from "svelte";

	import type { RenderSnippetProps } from "../../../src/foundation/kernel/index.js";
	import * as primitives from "../../../src/index.js";
	import AccordionItemWrapper from "../../components/accordion/fixtures/accordion-item-wrapper.svelte";
	import AccordionWrapper from "../../components/accordion/fixtures/accordion-wrapper.svelte";
	import AlertDialogWrapper from "../../components/alert-dialog/fixtures/alert-dialog-wrapper.svelte";
	import AvatarWrapper from "../../components/avatar/fixtures/avatar-wrapper.svelte";
	import CheckboxWrapper from "../../components/checkbox/fixtures/checkbox-wrapper.svelte";
	import CollapsibleWrapper from "../../components/collapsible/fixtures/collapsible-wrapper.svelte";
	import ComboboxWrapper from "../../components/combobox/fixtures/combobox-wrapper.svelte";
	import ContextMenuWrapper from "../../components/context-menu/fixtures/context-menu-wrapper.svelte";
	import DialogWrapper from "../../components/dialog/fixtures/dialog-wrapper.svelte";
	import DrawerWrapper from "../../components/drawer/fixtures/drawer-wrapper.svelte";
	import FieldWrapper from "../../components/field/fixtures/field-wrapper.svelte";
	import FieldsetWrapper from "../../components/fieldset/fixtures/fieldset-wrapper.svelte";
	import MenuCheckedWrapper from "../../components/menu/fixtures/menu-checked-wrapper.svelte";
	import MenuWrapper from "../../components/menu/fixtures/menu-wrapper.svelte";
	import MeterWrapper from "../../components/meter/fixtures/meter-wrapper.svelte";
	import NumberFieldWrapper from "../../components/number-field/fixtures/number-field-wrapper.svelte";
	import OtpFieldWrapper from "../../components/otp-field/fixtures/otp-field-wrapper.svelte";
	import PasswordFieldWrapper from "../../components/password-field/fixtures/password-field-wrapper.svelte";
	import PopoverWrapper from "../../components/popover/fixtures/popover-wrapper.svelte";
	import ProgressWrapper from "../../components/progress/fixtures/progress-wrapper.svelte";
	import RadioGroupWrapper from "../../components/radio-group/fixtures/radio-group-wrapper.svelte";
	import RadioWrapper from "../../components/radio/fixtures/radio-wrapper.svelte";
	import ScrollAreaViewportWrapper from "../../components/scroll-area/fixtures/scroll-area-viewport-wrapper.svelte";
	import ScrollAreaWrapper from "../../components/scroll-area/fixtures/scroll-area-wrapper.svelte";
	import SelectWrapper from "../../components/select/fixtures/select-wrapper.svelte";
	import SliderWrapper from "../../components/slider/fixtures/slider-wrapper.svelte";
	import SwitchThumbWrapper from "../../components/switch/fixtures/switch-thumb-wrapper.svelte";
	import TabsWrapper from "../../components/tabs/fixtures/tabs-wrapper.svelte";
	import ToastWrapper from "../../components/toast/fixtures/toast-wrapper.svelte";
	import ToolbarWrapper from "../../components/toolbar/fixtures/toolbar-wrapper.svelte";
	import type { ConformanceWrapper, ConformanceWrapperProps } from "../conformance-part.js";

	// Each of Lynx's threads has its own copy of a component, so a test names the part and the
	// wrapper, and the harness imports them.
	const WRAPPERS: Record<ConformanceWrapper, Component<ConformanceWrapperProps>> = {
		accordion: AccordionWrapper,
		"accordion-item": AccordionItemWrapper,
		avatar: AvatarWrapper,
		checkbox: CheckboxWrapper,
		collapsible: CollapsibleWrapper,
		field: FieldWrapper,
		fieldset: FieldsetWrapper,
		meter: MeterWrapper,
		progress: ProgressWrapper,
		radio: RadioWrapper,
		"radio-group": RadioGroupWrapper,
		"number-field": NumberFieldWrapper,
		slider: SliderWrapper,
		toast: ToastWrapper,
		drawer: DrawerWrapper,
		menu: MenuWrapper,
		select: SelectWrapper,
		combobox: ComboboxWrapper,
		"context-menu": ContextMenuWrapper,
		"menu-checked": MenuCheckedWrapper,
		"scroll-area": ScrollAreaWrapper,
		"scroll-area-viewport": ScrollAreaViewportWrapper,
		dialog: DialogWrapper,
		"alert-dialog": AlertDialogWrapper,
		"otp-field": OtpFieldWrapper,
		"password-field": PasswordFieldWrapper,
		popover: PopoverWrapper,
		"switch-thumb": SwitchThumbWrapper,
		tabs: TabsWrapper,
		toolbar: ToolbarWrapper,
	};

	let {
		part,
		wrapper,
		partProps = {},
		stateProps = {},
		isOn = () => false,
		render,
		shown = true,
		attach,
		refs = [],
	}: {
		/** The part's public name, as `Switch.Root`. */
		part: string;
		wrapper?: ConformanceWrapper;
		partProps?: Record<string, unknown>;
		/** What turns the state on or off: the wrapper's when there is one, else the part's. */
		stateProps?: Record<string, unknown>;
		isOn?: (state: unknown) => boolean;
		render?: "scroll-view" | "ignore-props";
		shown?: boolean;
		attach?: (element: LynxElement) => void | (() => void);
		refs?: (LynxElement | null)[];
	} = $props();

	const Part = $derived.by(() => {
		const [component = "", name] = part.split(".");
		// Boundary: the package's entry exports each component, or a namespace of its parts.
		const namespaces = primitives as unknown as Record<string, Record<string, unknown>>;
		const found = namespaces[component]!;
		return (name === undefined ? found : found[name]) as Component<Record<string, unknown>>;
	});
	const Wrapper = $derived(wrapper && WRAPPERS[wrapper]);

	let ref: LynxElement | null = $state.raw(null);
	// The refs a test reads, in the order the binding took them.
	$effect(() => void refs.push(ref));
</script>

{#snippet asScrollView({ props, state, children }: RenderSnippetProps<unknown>)}
	<scroll-view {...props} data-on={String(isOn(state))}>{@render children?.()}</scroll-view>
{/snippet}

{#snippet ignoringProps()}<text>ignored props</text>{/snippet}

{#snippet partElement()}
	{#if shown}
		<Part
			data-testid="part"
			{...Wrapper ? {} : stateProps}
			{...partProps}
			bind:ref
			{@attach attach}
			render={
				render === "scroll-view"
					? asScrollView
					: render === "ignore-props"
						? ignoringProps
						: undefined
			}
		>
			{#snippet children({ state }: { state: unknown })}
				<text>{isOn(state) ? "on" : "off"}</text>
			{/snippet}
		</Part>
	{/if}
{/snippet}

{#if Wrapper}
	<Wrapper {stateProps}>{@render partElement()}</Wrapper>
{:else}
	{@render partElement()}
{/if}
