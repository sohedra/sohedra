/** What a row of the list pages shows. */
export interface RowData {
	readonly id: number | string;
	readonly label: string;
	/** The row's key, when it isn't its id. */
	readonly key?: string;
	readonly wide?: boolean;
	readonly size?: number;
	readonly keeps?: boolean;
	readonly open?: boolean;
	/** The rows of a list in the row. */
	readonly inner?: readonly { readonly id: string; readonly label: string }[];
}
