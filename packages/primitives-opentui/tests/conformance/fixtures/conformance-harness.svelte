<!--
  The conformance suite's harness: the part with the props, render snippet and attachment a case
  asks for, inside the setup's wrapper when it has one. Each value `bind:ref` takes goes in `refs`.
  `controls` lets a test change what is shown.
-->
<script lang="ts">
	import type { OpenTUIElement, OpenTUIElements } from "@sohedra/svelte-opentui/elements";
	import type { Component } from "svelte";

	import type { RenderSnippetProps } from "../../../src/foundation/kernel/index.js";
	import type { ConformanceControls, ConformanceWrapperProps } from "../conformance-part.js";

	let {
		part: Part,
		wrapper: Wrapper,
		partProps = {},
		stateProps = {},
		isOn,
		render,
		attach,
		isText = false,
		refs,
		controls,
	}: {
		part: Component<Record<string, unknown>>;
		wrapper?: Component<ConformanceWrapperProps> | undefined;
		partProps?: Record<string, unknown>;
		/** What turns the state on: the wrapper's when there is one, else the part's. */
		stateProps?: Record<string, unknown>;
		isOn: (state: unknown) => boolean;
		render?: "scrollbox" | "ignore-props" | undefined;
		attach?: ((element: OpenTUIElement) => void) | undefined;
		/** Whether the part renders a text, which holds words alone. */
		isText?: boolean | undefined;
		refs: (OpenTUIElement | null)[];
		controls: ConformanceControls;
	} = $props();

	let shown = $state(true);
	let ref: OpenTUIElement | null = $state.raw(null);
	// svelte-ignore state_referenced_locally
	controls.hide = () => (shown = false);
	// The refs a test reads, in the order the binding took them.
	$effect(() => void refs.push(ref));

	const wordsOf = (state: unknown): string => (isOn(state) ? "is on" : "is off");
</script>

{#snippet asScrollBox({ props, state, children }: RenderSnippetProps<unknown>)}
	<!-- A scrollbox takes a box's options. -->
	<scrollbox {...props as OpenTUIElements["scrollbox"]}>
		<text>{isOn(state) ? "rendered on" : "rendered off"}</text>{@render children?.()}
	</scrollbox>
{/snippet}

{#snippet ignoringProps()}<text>ignored props</text>{/snippet}

{#snippet partElement()}
	{#if shown}
		<Part
			id="part"
			{...Wrapper ? {} : stateProps}
			{...partProps}
			bind:ref
			{@attach attach}
			render={
				render === "scrollbox" ? asScrollBox : render === "ignore-props" ? ignoringProps : undefined
			}
		>
			{#snippet children({ state }: { state: unknown })}
				{#if isText && !render}{wordsOf(state)}{:else}<text>{wordsOf(state)}</text>{/if}
			{/snippet}
		</Part>
	{/if}
{/snippet}

{#if Wrapper}
	<Wrapper {stateProps}>{@render partElement()}</Wrapper>
{:else}
	{@render partElement()}
{/if}
