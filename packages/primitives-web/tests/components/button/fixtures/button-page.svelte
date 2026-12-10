<!--
  Buttons as a page renders them: native, disabled, focusable when disabled, and a non-native
  element, enabled and disabled.
-->
<script lang="ts">
	import { Button } from "#lib/components/button/index.js";
</script>

<Button>Save</Button>
<Button disabled>Disabled</Button>
<Button disabled focusableWhenDisabled>Focusable when disabled</Button>
<Button nativeButton={false}>
	Not native
	{#snippet render({ props, children })}
		<span {...props}>{@render children?.()}</span>
	{/snippet}
</Button>
<Button nativeButton={false} disabled>
	Not native, disabled
	{#snippet render({ props, children })}
		<span {...props}>{@render children?.()}</span>
	{/snippet}
</Button>
