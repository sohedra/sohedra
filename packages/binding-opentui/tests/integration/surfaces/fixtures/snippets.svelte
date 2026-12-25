<script module lang="ts">
	import type { PluginErrorEvent } from "@opentui/core";

	export { blockInText, failed, failingPlaceholder, greeting };

	function fail(): never {
		throw new Error("placeholder failed");
	}
</script>

{#snippet greeting(context: { appName: string }, props: { user: string })}
	<text>{context.appName} greets {props.user}</text>
{/snippet}

{#snippet failed(failure: PluginErrorEvent)}
	<text>{failure.pluginId} failed</text>
{/snippet}

{#snippet failingPlaceholder()}
	<text>{fail()}</text>
{/snippet}

{#snippet block()}<box />{/snippet}
{#snippet blockInText()}<text>{@render block()}</text>{/snippet}
