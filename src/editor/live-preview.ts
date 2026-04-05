import * as vscode from 'vscode';

// ─── Decoration types ────────────────────────────────────────────────────────

const hidden = vscode.window.createTextEditorDecorationType({
  opacity: '0',
  letterSpacing: '-1em',
});

const bold = vscode.window.createTextEditorDecorationType({ fontWeight: '700' });
const italic = vscode.window.createTextEditorDecorationType({ fontStyle: 'italic' });
const strikethrough = vscode.window.createTextEditorDecorationType({ textDecoration: 'line-through' });

// fontSize/fontFamily은 DecorationRenderOptions 미지원 → 색상+배경으로 대체
const inlineCode = vscode.window.createTextEditorDecorationType({
  backgroundColor: new vscode.ThemeColor('textCodeBlock.background'),
  border: '1px solid',
  borderColor: new vscode.ThemeColor('editorWidget.border'),
  borderRadius: '3px',
});

const headingDecos = [
  vscode.window.createTextEditorDecorationType({  // h1 — bold + border via textDecoration
    fontWeight: '700',
    color: new vscode.ThemeColor('editor.foreground'),
    textDecoration: 'none; border-bottom: 1px solid var(--vscode-editorWidget-border)',
  }),
  vscode.window.createTextEditorDecorationType({  // h2
    fontWeight: '700',
    color: new vscode.ThemeColor('descriptionForeground'),
  }),
  vscode.window.createTextEditorDecorationType({  // h3
    fontWeight: '600',
    color: new vscode.ThemeColor('descriptionForeground'),
  }),
];

const wikilinkDeco = vscode.window.createTextEditorDecorationType({
  color: new vscode.ThemeColor('textLink.foreground'),
  textDecoration: 'underline dotted',
});

const checkboxDone = vscode.window.createTextEditorDecorationType({
  color: new vscode.ThemeColor('disabledForeground'),
  textDecoration: 'line-through',
});

// ─── Regex patterns ──────────────────────────────────────────────────────────

const PATTERNS = {
  bold:          /\*\*(.+?)\*\*/g,
  italic:        /(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g,
  strikethrough: /~~(.+?)~~/g,
  inlineCode:    /`([^`]+)`/g,
  h1:            /^(# )(.+)$/gm,
  h2:            /^(## )(.+)$/gm,
  h3:            /^(### )(.+)$/gm,
  wikilink:      /\[\[([^\]]+)\]\]/g,
  checkboxDone:  /^(\s*- \[x\] )(.+)$/gim,
  checkboxOpen:  /^(\s*- \[ \] )/gim,
};

// ─── Core update function ────────────────────────────────────────────────────

interface DecoRanges {
  hidden: vscode.Range[];
  bold: vscode.Range[];
  italic: vscode.Range[];
  strikethrough: vscode.Range[];
  inlineCode: vscode.Range[];
  headings: [vscode.Range[], vscode.Range[], vscode.Range[]];
  wikilink: vscode.Range[];
  checkboxDone: vscode.Range[];
}

function buildDecorations(editor: vscode.TextEditor): DecoRanges {
  const doc = editor.document;
  const text = doc.getText();
  const cursorOffset = doc.offsetAt(editor.selection.active);

  const ranges: DecoRanges = {
    hidden: [],
    bold: [],
    italic: [],
    strikethrough: [],
    inlineCode: [],
    headings: [[], [], []],
    wikilink: [],
    checkboxDone: [],
  };

  const addIfOutside = (
    from: number,
    to: number,
    cb: (start: vscode.Position, end: vscode.Position) => void
  ) => {
    if (cursorOffset < from || cursorOffset > to) {
      cb(doc.positionAt(from), doc.positionAt(to));
    }
  };

  // Bold
  for (const m of text.matchAll(PATTERNS.bold)) {
    const [start, end] = [m.index!, m.index! + m[0].length];
    addIfOutside(start, end, (s, e) => {
      ranges.hidden.push(new vscode.Range(s, doc.positionAt(start + 2)));
      ranges.hidden.push(new vscode.Range(doc.positionAt(end - 2), e));
      ranges.bold.push(new vscode.Range(doc.positionAt(start + 2), doc.positionAt(end - 2)));
    });
  }

  // Italic
  for (const m of text.matchAll(PATTERNS.italic)) {
    const [start, end] = [m.index!, m.index! + m[0].length];
    addIfOutside(start, end, (s, e) => {
      ranges.hidden.push(new vscode.Range(s, doc.positionAt(start + 1)));
      ranges.hidden.push(new vscode.Range(doc.positionAt(end - 1), e));
      ranges.italic.push(new vscode.Range(doc.positionAt(start + 1), doc.positionAt(end - 1)));
    });
  }

  // Strikethrough
  for (const m of text.matchAll(PATTERNS.strikethrough)) {
    const [start, end] = [m.index!, m.index! + m[0].length];
    addIfOutside(start, end, (s, e) => {
      ranges.hidden.push(new vscode.Range(s, doc.positionAt(start + 2)));
      ranges.hidden.push(new vscode.Range(doc.positionAt(end - 2), e));
      ranges.strikethrough.push(new vscode.Range(doc.positionAt(start + 2), doc.positionAt(end - 2)));
    });
  }

  // Inline code
  for (const m of text.matchAll(PATTERNS.inlineCode)) {
    const [start, end] = [m.index!, m.index! + m[0].length];
    addIfOutside(start, end, (s, e) => {
      ranges.hidden.push(new vscode.Range(s, doc.positionAt(start + 1)));
      ranges.hidden.push(new vscode.Range(doc.positionAt(end - 1), e));
      ranges.inlineCode.push(new vscode.Range(doc.positionAt(start + 1), doc.positionAt(end - 1)));
    });
  }

  // Headings h1/h2/h3
  const headingPatterns = [PATTERNS.h1, PATTERNS.h2, PATTERNS.h3];
  headingPatterns.forEach((pattern, level) => {
    for (const m of text.matchAll(pattern)) {
      const markerLen = level + 2; // "# " = 2, "## " = 3, "### " = 4
      const [start, end] = [m.index!, m.index! + m[0].length];
      addIfOutside(start, end, (s) => {
        ranges.hidden.push(new vscode.Range(s, doc.positionAt(start + markerLen)));
        ranges.headings[level].push(
          new vscode.Range(doc.positionAt(start + markerLen), doc.positionAt(end))
        );
      });
    }
  });

  // Wikilinks
  for (const m of text.matchAll(PATTERNS.wikilink)) {
    const [start, end] = [m.index!, m.index! + m[0].length];
    addIfOutside(start, end, (s, e) => {
      ranges.hidden.push(new vscode.Range(s, doc.positionAt(start + 2)));
      ranges.hidden.push(new vscode.Range(doc.positionAt(end - 2), e));
      ranges.wikilink.push(new vscode.Range(doc.positionAt(start + 2), doc.positionAt(end - 2)));
    });
  }

  // Checkbox done
  for (const m of text.matchAll(PATTERNS.checkboxDone)) {
    const [start, end] = [m.index!, m.index! + m[0].length];
    addIfOutside(start, end, () => {
      ranges.checkboxDone.push(new vscode.Range(doc.positionAt(start), doc.positionAt(end)));
    });
  }

  return ranges;
}

function applyDecorations(editor: vscode.TextEditor, ranges: DecoRanges) {
  editor.setDecorations(hidden, ranges.hidden);
  editor.setDecorations(bold, ranges.bold);
  editor.setDecorations(italic, ranges.italic);
  editor.setDecorations(strikethrough, ranges.strikethrough);
  editor.setDecorations(inlineCode, ranges.inlineCode);
  editor.setDecorations(headingDecos[0], ranges.headings[0]);
  editor.setDecorations(headingDecos[1], ranges.headings[1]);
  editor.setDecorations(headingDecos[2], ranges.headings[2]);
  editor.setDecorations(wikilinkDeco, ranges.wikilink);
  editor.setDecorations(checkboxDone, ranges.checkboxDone);
}

function clearDecorations(editor: vscode.TextEditor) {
  editor.setDecorations(hidden, []);
  editor.setDecorations(bold, []);
  editor.setDecorations(italic, []);
  editor.setDecorations(strikethrough, []);
  editor.setDecorations(inlineCode, []);
  headingDecos.forEach(d => editor.setDecorations(d, []));
  editor.setDecorations(wikilinkDeco, []);
  editor.setDecorations(checkboxDone, []);
}

// ─── Public API ──────────────────────────────────────────────────────────────

export function updateLivePreview(editor: vscode.TextEditor): void {
  const config = vscode.workspace.getConfiguration('obsidianBridge');
  if (!config.get<boolean>('livePreview.enabled')) {
    clearDecorations(editor);
    return;
  }
  if (editor.document.languageId !== 'markdown') return;

  const ranges = buildDecorations(editor);
  applyDecorations(editor, ranges);
}

let _registered = false;

export function registerLivePreview(context: vscode.ExtensionContext): void {
  // config 재로드 시 중복 등록 방지
  if (_registered) {
    if (vscode.window.activeTextEditor) updateLivePreview(vscode.window.activeTextEditor);
    return;
  }
  _registered = true;

  const update = (editor: vscode.TextEditor | undefined) => {
    if (editor) updateLivePreview(editor);
  };

  context.subscriptions.push(
    vscode.window.onDidChangeTextEditorSelection(({ textEditor }) => update(textEditor)),
    vscode.window.onDidChangeActiveTextEditor(update),
    vscode.workspace.onDidChangeTextDocument(e => {
      const editor = vscode.window.activeTextEditor;
      if (editor && editor.document === e.document) update(editor);
    })
  );

  // 이미 열려 있는 모든 에디터에 즉시 적용
  vscode.window.visibleTextEditors.forEach(update);
}
