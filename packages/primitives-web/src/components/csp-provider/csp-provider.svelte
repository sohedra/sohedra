<!--
  @component
  Provides a default Content Security Policy (CSP) configuration for Sohedra components that
  require inline `<style>` or `<script>` tags. Doesn't render its own HTML element.
-->
<script lang="ts">
	import { CSPContext, CSPSettings } from "../../foundation/kernel/index.js";
	import type { CSPProviderProps } from "./csp-provider-types.js";

	// 1. Props
	let { nonce, disableStyleElements, children }: CSPProviderProps = $props();

	// 2. Store and context
	CSPContext.set(new CSPSettings(() => ({ nonce, disableStyleElements })));
</script>

{@render children?.()}
