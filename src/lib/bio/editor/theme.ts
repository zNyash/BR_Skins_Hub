import { EditorView } from "@codemirror/view";

export const bioEditorTheme = EditorView.theme({
	"&": {
		minHeight: "16rem",
		maxHeight: "70vh",
		borderRadius: "var(--radius-md, 0.5rem)",
		backgroundColor: "var(--layer-1)",
		color: "var(--text)"
	},
	"&.cm-focused": { outline: "2px solid var(--accent-color)", outlineOffset: "2px" },
	".cm-scroller": {
		overflow: "auto",
		fontFamily: "var(--font-mono, ui-monospace, monospace)",
		fontSize: "0.875rem",
		lineHeight: "1.5rem"
	},
	".cm-content": { padding: "12px 0", caretColor: "var(--text)" },
	".cm-line": { padding: "0 12px" },
	".cm-cursor": { borderLeftColor: "var(--text)" },
	// CodeMirror draws the selection (Vim's visual mode needs it); the site's own ::selection
	// colors would leave dark text with no highlight.
	".cm-selectionLayer .cm-selectionBackground, &.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground":
		{ backgroundColor: "oklch(from var(--accent-color) l c h / 0.35)" },
	".cm-content ::selection, .cm-content::selection": {
		color: "currentcolor",
		backgroundColor: "transparent"
	},
	".cm-panels": { backgroundColor: "var(--layer-2)", color: "var(--text)" },
	".cm-tooltip": {
		border: "none",
		borderRadius: "0.5rem",
		backgroundColor: "var(--layer-3)",
		color: "var(--text)",
		overflow: "hidden"
	},
	".cm-tooltip-autocomplete > ul": { fontFamily: "inherit", maxHeight: "16rem" },
	".cm-tooltip-autocomplete > ul > li": {
		display: "flex",
		alignItems: "center",
		gap: "8px",
		padding: "4px 8px"
	},
	".cm-tooltip-autocomplete > ul > li[aria-selected]": {
		backgroundColor: "var(--layer-5)",
		color: "var(--text)"
	},
	".cm-completionLabel": { fontFamily: "var(--font-mono, ui-monospace, monospace)" },
	".cm-completionDetail": {
		marginLeft: "auto",
		paddingLeft: "12px",
		fontStyle: "normal",
		color: "var(--text-muted)",
		maxWidth: "18rem",
		overflow: "hidden",
		textOverflow: "ellipsis",
		whiteSpace: "nowrap"
	},
	".cm-completionIcon": { display: "none" },
	".cm-completionInfo": {
		maxWidth: "22rem",
		padding: "12px",
		backgroundColor: "var(--layer-3)"
	},
	".bio-cm-info": { display: "flex", flexDirection: "column", gap: "8px", fontSize: "0.8125rem" },
	".bio-cm-info strong": { fontFamily: "var(--font-mono, ui-monospace, monospace)" },
	".bio-cm-info p": { margin: 0, color: "var(--text-muted)" },
	".bio-cm-info pre": {
		margin: 0,
		padding: "4px 8px",
		borderRadius: "0.25rem",
		backgroundColor: "var(--layer-4)",
		whiteSpace: "pre-wrap",
		fontFamily: "var(--font-mono, ui-monospace, monospace)",
		fontSize: "0.75rem"
	},
	".bio-cm-icon": { display: "inline-grid", placeItems: "center", width: "16px", height: "16px" },
	".bio-cm-icon svg": { width: "16px", height: "16px" },
	".bio-cm-icon img": { width: "16px", height: "12px", borderRadius: "2px" }
});
