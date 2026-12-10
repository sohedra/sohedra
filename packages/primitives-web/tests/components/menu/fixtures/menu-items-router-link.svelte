<!--
  A stand-in for react-router's `<Link>`: an `<a href={to}>` whose click calls the given
  `onclick`, then, unless that prevented it, navigates in memory instead of loading the page.
-->
<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";

	let {
		to,
		navigate,
		onclick,
		children,
		...rest
	}: HTMLAttributes<HTMLElement> & { to: string; navigate: (to: string) => void } = $props();

	function handleClick(event: MouseEvent & { currentTarget: EventTarget & HTMLElement }) {
		onclick?.(event);
		if (
			event.defaultPrevented ||
			event.button !== 0 ||
			event.metaKey ||
			event.altKey ||
			event.ctrlKey ||
			event.shiftKey
		) {
			return;
		}
		event.preventDefault();
		navigate(to);
	}
</script>

<a {...rest} href={to} onclick={handleClick}>{@render children?.()}</a>
