<script lang="ts">
	import { Button } from "@sohedra/primitives-lynx/button";
	import { Field } from "@sohedra/primitives-lynx/field";
	import { Form } from "@sohedra/primitives-lynx/form";
	import { Input } from "@sohedra/primitives-lynx/input";
	import { Switch } from "@sohedra/primitives-lynx/switch";

	let sent = $state("");
	const isAddress = (value: unknown) => (String(value).includes("@") ? null : "That is no address");
	const button = "margin-top: 8px; padding: 12px; border-radius: 8px; background-color:";
</script>

<Form onFormSubmit={(values) => (sent = JSON.stringify(values))}>
	<Field.Root name="name" style="margin-bottom: 16px">
		<Field.Label><text>Name</text></Field.Label>
		<Input class="field" required placeholder="Ada" accessibility-label="Name" />
		<Field.Error class="error" match="valueMissing">Enter your name</Field.Error>
	</Field.Root>
	<Field.Root name="email" validate={isAddress} style="margin-bottom: 16px">
		<Field.Label><text>Email</text></Field.Label>
		<Input class="field" type="email" accessibility-label="Email" />
		<Field.Error class="error" />
	</Field.Root>
	<Field.Root name="terms" style="margin-bottom: 16px">
		<Field.Label style="display: flex; flex-direction: row; align-items: center">
			<Switch.Root class="switch" required accessibility-label="I accept the terms">
				<Switch.Thumb class="thumb" />
			</Switch.Root>
			<text>I accept the terms</text>
		</Field.Label>
		<Field.Error class="error" match="valueMissing">Accept the terms to go on</Field.Error>
	</Field.Root>
	<Button type="submit" style={`${button} #ff3e00`}>
		<text style="color: #ffffff">Send</text>
	</Button>
	<Button type="reset" style={`${button} #f5f5f5`}><text>Clear</text></Button>
</Form>
<text style="margin-top: 12px">{sent || "Nothing sent"}</text>

<style>
	:global(.field) {
		height: 44px;
		margin-top: 4px;
		padding: 0 12px;
		border: 1px solid #a3a3a3;
		border-radius: 8px;
	}
	:global(.field.ui-invalid) {
		border-color: #dc2626;
	}
	:global(.error) {
		margin-top: 4px;
		color: #dc2626;
	}
	:global(.switch) {
		width: 50px;
		height: 30px;
		margin-right: 8px;
		padding: 2px;
		border-radius: 15px;
		background-color: #a3a3a3;
	}
	:global(.switch.ui-checked) {
		background-color: #15803d;
	}
	:global(.thumb) {
		width: 26px;
		height: 26px;
		border-radius: 13px;
		background-color: #ffffff;
	}
	:global(.thumb.ui-checked) {
		margin-left: 20px;
	}
</style>
