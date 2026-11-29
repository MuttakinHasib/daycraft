// iOS draws a single-line field's text below center when it has a line height; 0 leaves the font's own.
export const ONE_LINE_FIELD = { lineHeight: 0 };

/**
 * Keeps a wrapping field to one paragraph. A wrapping field stands in for a one-line one wherever long text must
 * stay readable: its Return still submits, so only pasted text can carry a line break.
 */
export const asOneParagraph = (text: string): string => text.replace(/\s*[\r\n]+\s*/g, ' ');
