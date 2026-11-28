/** The generated id for a part: `$props.id()` with the brand prefix. */
export function sohedraId(uid: string, suffix?: string): string {
	return suffix ? `sohedra-${uid}-${suffix}` : `sohedra-${uid}`;
}

/**
 * The id a part renders and other elements name: the user's `id` prop, or `generatedId` when the
 * prop is `undefined` or `null`, so a part passed an empty prop keeps the id it is named by.
 */
export function partId(id: string | null | undefined, generatedId: string): string {
	return id ?? generatedId;
}
