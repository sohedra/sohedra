<!--
  Not rendered: `pnpm check` types it, so Button's public types accept these uses. The demo can't
  hold the type-only lines.
-->
<script lang="ts">
	import { Button, type ButtonProps } from "#lib/index.js";

	const props: Button.Props = { focusableWhenDisabled: true };
	const flatProps: ButtonProps = props;
	const state: Button.State = { disabled: false };
	void [flatProps, state];
</script>

<Button />
<Button type="submit" form="form-id" name="action" />

<Button nativeButton={false}>
	{#snippet render({ props })}<span {...props}></span>{/snippet}
</Button>
<Button nativeButton={false}>
	{#snippet render({ props })}<div {...props}></div>{/snippet}
</Button>
<Button nativeButton={false} disabled>
	{#snippet render({ props })}<span {...props}></span>{/snippet}
</Button>

<Button nativeButton={false} type="submit" />
