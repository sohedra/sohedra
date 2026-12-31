<script lang="ts">
	import { Button, Input, type InputProps } from "../../../../src/index.js";

	let { value = $bindable(), ref = $bindable(null), ...rest }: InputProps = $props();
</script>

<view class="box">
	<Input
		data-testid="input"
		bind:value
		bind:ref
		class={({ focused, valid }) =>
			`input${focused ? " is-used" : ""}${valid === false ? " is-wrong" : ""}`
		}
		{...rest}
	/>
	{#if value}
		<Button data-testid="clear" ignore-focus ontap={() => (value = "")}><text>Clear</text></Button>
	{/if}
</view>

<style>
	:global {
		.box {
			flex-direction: row;
			border: 1px solid #ced4da;
		}
		.input {
			flex: 1;
			height: 44px;
		}
		.is-wrong {
			color: #c92a2a;
		}
	}
</style>
