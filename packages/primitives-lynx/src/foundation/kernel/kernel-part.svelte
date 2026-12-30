<!--
  @component
  A part's view, or the user's `render` snippet, given the part's
  own props, `bind:ref`, the `user` props and `after`, merged in that order. The user's `class` goes
  in front of the part's own, their `style` after it, and the `style` of `after` after theirs.
-->
<script module lang="ts">
	import { createAttachmentKey } from "svelte/attachments";

	// Tells whether the render snippet spread `props`.
	const SPREAD_CHECK = createAttachmentKey();
</script>

<script lang="ts" generics="State extends object">
	import { mergeStyles, warn } from "@sohedra/primitives-core/foundation/kernel";
	import type { LynxElement, LynxElements } from "@sohedra/svelte-lynx";
	import { type Snippet, untrack } from "svelte";

	import { attachmentProps } from "./kernel-attachment-props.js";
	import { mergePropsN } from "./kernel-merged-props.js";
	import { lynxPlatform } from "./kernel-platform.js";
	import { attachRef } from "./kernel-ref.js";
	import { trackShown } from "./kernel-shown.js";
	import { getStateClasses } from "./kernel-state-attributes.js";
	import type {
		PartUserProps,
		Props,
		PropsInput,
		RenderProps,
		StateAttributesMapping,
	} from "./kernel-types.js";

	// The part's own props, written on the tag. An attachment among them must be a stable function
	// from the part's script: an inline arrow would detach and attach again on every merge.
	type OwnProps = Omit<LynxElements["view"], "children">;

	type PartProps = OwnProps & {
		/**
		 * The element rendered when the user gives no `render` snippet: a view, a text for a part
		 * whose content is words of its own, an image, a text field or what scrolls.
		 * @default 'view'
		 */
		tag?: "view" | "text" | "image" | "input" | "scroll-view" | undefined;
		/** The part's public state: the `render` snippet and `children` receive it. */
		state: State;
		/** The mapping from state to classes: a job's or the component's `…StateMapping`. */
		attrs?: StateAttributesMapping<State> | undefined;
		/** The user's element binding (`bind:ref`). */
		ref?: LynxElement | null | undefined;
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
		/**
		 * Whether the element is taken out of the layout, whatever the user's `style` says: from the start
		 * on a part that hides at times.
		 */
		hidden?: boolean | undefined;
	};

	let {
		tag = "view",
		state,
		attrs,
		ref = $bindable(null),
		user,
		after,
		body,
		hidden,
		...own
	}: PartProps = $props();

	// What the element holds: the part's own content when it has any, else the user's children.
	const inner = $derived(body ?? user.children);

	// `bind:ref`: set when the element attaches, cleared when it detaches unless the ref has moved
	// on to another element by then.
	const attachOwnRef = attachRef(
		(element) => (ref = element),
		() => ref,
	);
	const isHidden = untrack(() => hidden) === undefined ? null : () => hidden === true;
	// One attachment for both: each is an effect of its own.
	const refProps = attachmentProps((element) => {
		const detachRef = attachOwnRef(element);
		const untrackShown = trackShown(element, isHidden);
		return () => {
			detachRef?.();
			untrackShown();
		};
	});

	// Merged handlers are new functions on every derivation; that is fine, because a spread keeps
	// one listener per event and swaps the handler it calls.
	const partProps: Props = $derived.by(() => {
		// One copy of the user's props, which the merge reads and Svelte hands over behind a proxy.
		// Boundary: `class` and `style` are resolved right below.
		const attributes = { ...user } as Props;
		const { class: classProp, style: styleProp } = user;
		delete attributes.render;
		delete attributes.children;
		attributes.class = typeof classProp === "function" ? classProp(state) : classProp;
		attributes.style =
			(typeof styleProp === "function" ? styleProp(state) : styleProp) ?? undefined;
		const stateClasses = getStateClasses(state, attrs);
		const sources: PropsInput[] = [
			stateClasses === "" ? undefined : { class: stateClasses },
			own as Props,
			refProps as Props,
			attributes,
		];
		const merged = mergePropsN(
			Array.isArray(after) ? sources.concat(after) : [...sources, after as PropsInput],
		);
		if (hidden) {
			merged.style = mergeStyles(merged.style, "display: none");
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

	// Boundary: the merge holds the element's attributes and attachments.
	const renderProps = $derived({ ...partProps, [SPREAD_CHECK]: checkSpread } as RenderProps);

	// Only for a part rendered so from the start: an effect for every part costs a phone too much.
	if (untrack(() => user.render)) {
		// After a frame, warns when the render snippet's element did not take the props.
		$effect(() =>
			lynxPlatform.scheduler.frame(() => {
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
	<input {...partProps as LynxElements["input"]} />
{:else if tag === "image"}
	<image {...partProps as LynxElements["image"]} />
{:else if tag === "scroll-view"}
	<scroll-view {...partProps as LynxElements["scroll-view"]}
		>{@render inner?.({ state })}</scroll-view
	>
{:else if tag === "text"}
	<!-- Boundary: a text takes the attributes every element has. -->
	<text {...partProps as LynxElements["text"]}>{@render inner?.({ state })}</text>
{:else}
	<view {...partProps as RenderProps}>{@render inner?.({ state })}</view>
{/if}
