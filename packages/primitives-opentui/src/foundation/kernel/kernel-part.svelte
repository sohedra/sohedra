<!--
  @component
  A part's box, or the user's `render` snippet, given the part's own props, `bind:ref`, the `user`
  props and `after`, merged in that order.
-->
<script module lang="ts">
	import { createAttachmentKey } from "svelte/attachments";

	// Tells whether the render snippet spread `props`.
	const SPREAD_CHECK = createAttachmentKey();
</script>

<script lang="ts" generics="State extends object">
	import { warn } from "@sohedra/primitives-core/foundation/kernel";
	import type { OpenTUIElement, OpenTUIElements } from "@sohedra/svelte-opentui/elements";
	import { type Snippet, untrack } from "svelte";

	import { attachmentProps } from "./kernel-attachment-props.js";
	import { mergePropsN } from "./kernel-merged-props.js";
	import { usePlatform } from "./kernel-platform.js";
	import { attachRef } from "./kernel-ref.js";
	import type { PartUserProps, Props, PropsInput } from "./kernel-types.js";

	// The part's own props, which a user's replace. An attachment among them must be a stable
	// function from the part's script: an inline arrow would detach and attach again on every merge.
	type OwnProps = Omit<OpenTUIElements["box"], "children"> & {
		/** The part's press, for `useButton` in `after`. */
		onPress?: ((event: never) => void) | undefined;
	};

	type PartProps = OwnProps & {
		/**
		 * The element rendered when the user gives no `render` snippet: a box, a text for a part
		 * whose content is words of its own, an image, a text field or what scrolls.
		 * @default 'box'
		 */
		tag?: "box" | "text" | "image" | "input" | "scrollbox" | undefined;
		/** The part's public state: the `render` snippet and `children` receive it. */
		state: State;
		/** The user's element binding (`bind:ref`). */
		ref?: OpenTUIElement | null | undefined;
		user: PartUserProps<State>;
		/**
		 * Props that must stay the part's, over the user's: one source or several, merged in order.
		 * A function source receives the props merged so far.
		 */
		after?: PropsInput | readonly PropsInput[];
		/**
		 * The part's own content, rendered in place of the user's `children`: a part that wraps its
		 * children in markup of its own (Popover.Viewport) renders them inside this snippet.
		 */
		body?: Snippet<[{ state: State }]> | undefined;
		/** Whether the box is taken out of the layout, whatever the user's `visible` says. */
		hidden?: boolean | undefined;
	};

	let {
		tag = "box",
		state,
		ref = $bindable(null),
		user,
		after,
		body,
		hidden = false,
		...own
	}: PartProps = $props();

	// What the box holds: the part's own content when it has any, else the user's children.
	const inner = $derived(body ?? user.children);

	// `bind:ref`: set when the box attaches, cleared when it detaches unless the ref has moved on to
	// another element by then.
	const refProps = attachmentProps(
		attachRef(
			(element) => (ref = element),
			() => ref,
		),
	);

	const partProps: Props = $derived.by(() => {
		const { render: _render, children: _children, ...attributes } = user;
		const sources: PropsInput[] = [own, refProps, attributes];
		const merged = mergePropsN(
			Array.isArray(after) ? sources.concat(after) : [...sources, after as PropsInput],
		);
		if (hidden) {
			merged.visible = false;
		}
		return merged;
	});

	let spread = false;
	function checkSpread() {
		spread = true;
		return () => {
			spread = false;
		};
	}

	// Boundary: the merge holds the options and attachments of the element the part renders.
	const renderProps = $derived({ ...partProps, [SPREAD_CHECK]: checkSpread } as never);

	const { scheduler } = usePlatform();
	if (untrack(() => user.render)) {
		// After a frame, warns when the render snippet's element did not take the props.
		$effect(() =>
			scheduler.frame(() => {
				if (user.render && !spread) {
					warn("The render snippet must spread `props` onto an element.");
				}
			}),
		);
	}
</script>

<!-- The part's content, for the render snippet to place inside its element. -->
{#snippet content()}{@render inner?.({ state })}{/snippet}

{#if user.render}
	{@render user.render({
		props: renderProps,
		state,
		children: inner ? content : undefined,
	})}
{:else if tag === "input"}
	<input {...partProps as OpenTUIElements["input"]} />
{:else if tag === "image"}
	<image {...partProps as OpenTUIElements["image"]} />
{:else if tag === "scrollbox"}
	<scrollbox {...partProps as OpenTUIElements["scrollbox"]}>{@render inner?.({ state })}</scrollbox>
{:else if tag === "text"}
	<!-- Boundary: a text takes the options of a box that place and size it. -->
	<text {...partProps as OpenTUIElements["text"]}>{@render inner?.({ state })}</text>
{:else}
	<box {...partProps as OpenTUIElements["box"]}>{@render inner?.({ state })}</box>
{/if}
