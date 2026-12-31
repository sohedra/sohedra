<script lang="ts">
	import { globalProps, host, initData, systemInfo } from "@sohedra/svelte-lynx";
	import type { LynxElement } from "@sohedra/svelte-lynx";
	import { getContext } from "svelte";
	import { on } from "svelte/events";

	import { doubled } from "./doubled.svelte.ts";

	let { label = "none", log = () => {} }: { label?: string; log?: (what: string) => void } =
		$props();

	const user = getContext<string | undefined>("user");
	const twice = doubled(1);
	let name = $state("");
	let isLate = $state(false);
	let moved = $state("");
	let measured = $state("");
	let field: LynxElement | null = $state.raw(null);

	$effect(() => {
		const timer = setTimeout(() => (isLate = true), 60);
		return () => {
			clearTimeout(timer);
			log("unmounted");
		};
	});
	$effect(() => on(host, "moved", (event: unknown) => (moved = JSON.stringify(event))));

	async function measure() {
		const { width } = await field!.invoke("boundingClientRect");
		measured = String(width);
	}
</script>

<text data-testid="label">{label}</text>
<text data-testid="user">{user ?? "nobody"}</text>
<text data-testid="platform">{systemInfo.platform}</text>
<text data-testid="theme">{globalProps.current.theme ?? "light"}</text>
<text data-testid="data">{initData.current.id ?? "none"}</text>
<text data-testid="moved">{moved}</text>
<text data-testid="measured">{measured}</text>
<text data-testid="twice">{twice.value}</text>
{#if isLate}<text>Late</text>{/if}
<view style="display: none"><text>Hidden</text></view>

<view
	accessibility-traits="button"
	accessibility-label="Add one"
	ontouchstart={() => log("touchstart")}
	ontouchend={() => log("touchend")}
	ontap={() => {
		log("tap");
		twice.add();
	}}
	onlongpress={() => log("longpress")}
>
	<text>+</text>
</view>
<view accessibility-traits="button" ontap={measure}><text>Measure</text></view>
<view
	accessibility-traits="button"
	accessibility-role-description="switch"
	main-thread:ontap={(event) => {
		"main thread";
		event.currentTarget.setStyleProperty("opacity", "0.5");
	}}
>
	<text>Fade</text>
</view>
<view
	accessibility-traits="button"
	ontap={() => {
		throw new Error("The app's own");
	}}
>
	<text>Break</text>
</view>

<input
	accessibility-label="Name"
	bind:this={field}
	onfocus={() => log("focus")}
	oninput={(event) => (name = event.detail.value)}
	onblur={() => log("blur")}
/>
<text data-testid="name">{name}</text>

{#each ["Ada", "Bo"] as person}
	<view data-testid="row-{person}"><text>{person}</text><text>Remove</text></view>
{/each}
