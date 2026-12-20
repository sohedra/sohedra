/** A message as it arrives: `mount` is the number of the mount that sent it. */
export interface Received {
	readonly mount: number;
	readonly [key: string]: unknown;
}
