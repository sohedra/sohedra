/** Props a test can change after mounting: a change runs what read them. */
export function reactiveProps<Props extends Record<string, unknown>>(initial: Props): Props {
	const props = $state(initial);
	return props;
}
