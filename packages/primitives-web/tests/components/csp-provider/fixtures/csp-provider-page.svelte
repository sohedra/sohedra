<!--
  A page under a Content Security Policy: a CSPProvider with a nonce around a labelled Select,
  whose popup renders an inline style.
-->
<script lang="ts">
	import { CSPProvider } from "#lib/components/csp-provider/index.js";
	import { Select } from "#lib/components/select/index.js";
</script>

<CSPProvider nonce="abc">
	<Select.Root defaultValue="apple">
		<Select.Label>Fruit</Select.Label>
		<Select.Trigger>
			<Select.Value />
		</Select.Trigger>
		<Select.Portal>
			<Select.Positioner>
				<Select.Popup>
					<Select.Item value="apple">Apple</Select.Item>
					<Select.Item value="pear">Pear</Select.Item>
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
</CSPProvider>
