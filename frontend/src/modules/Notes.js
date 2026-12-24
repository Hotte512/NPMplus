// first non-empty line of the notes, shown under the name in the tables (the whole text is in the id popover)
export const firstLine = (notes) =>
	(notes ?? "")
		.split("\n")
		.map((line) => line.trim())
		.find(Boolean) ?? "";
