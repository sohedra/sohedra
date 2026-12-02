<!-- A Provider, a Viewport with a list and, given `options`, a button that adds a toast with them. -->
<script lang="ts">
	import type { Component } from "svelte";

	import { Toast, type ToastManagerAddOptions } from "#lib/components/toast/index.js";

	import PartAddButton from "./toast-add-button.svelte";
	import ToastList from "./toast-list.svelte";

	let {
		options,
		list: List = ToastList,
		listProps = {},
		timeout,
		toastManager,
	}: {
		options?: ToastManagerAddOptions<object>;
		// oxlint-disable-next-line typescript/no-explicit-any -- each list fixture has its own props
		list?: Component<any>;
		listProps?: Record<string, unknown>;
		timeout?: number;
		toastManager?: Toast.Provider.Props["toastManager"];
	} = $props();
</script>

<Toast.Provider {timeout} {toastManager}>
	<Toast.Viewport>
		<List {...listProps} />
	</Toast.Viewport>
	{#if options}<PartAddButton {options} />{/if}
</Toast.Provider>
