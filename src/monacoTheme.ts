import type { editor } from 'monaco-editor';

export const CERALUMINUM_DARK: editor.IStandaloneThemeData = {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: '', foreground: 'F0E8DA', background: '1A1612' },
    { token: 'comment', foreground: '7C7060', fontStyle: 'italic' },
    { token: 'keyword', foreground: 'C9A961' },
    { token: 'keyword.control', foreground: 'C9A961' },
    { token: 'string', foreground: 'A8B373' },
    { token: 'string.escape', foreground: 'D9B26F' },
    { token: 'number', foreground: 'D08770' },
    { token: 'regexp', foreground: 'D08770' },
    { token: 'type', foreground: 'B5A78D' },
    { token: 'type.identifier', foreground: 'B5A78D' },
    { token: 'identifier', foreground: 'F0E8DA' },
    { token: 'function', foreground: 'E0B978' },
    { token: 'variable', foreground: 'F0E8DA' },
    { token: 'variable.predefined', foreground: 'C9B194' },
    { token: 'constant', foreground: 'C9B194' },
    { token: 'delimiter', foreground: 'B5A78D' },
    { token: 'operator', foreground: 'C9A961' },
    { token: 'tag', foreground: 'C9A961' },
    { token: 'attribute.name', foreground: 'E0B978' },
    { token: 'attribute.value', foreground: 'A8B373' }
  ],
  colors: {
    'editor.background': '#1A1612',
    'editor.foreground': '#F0E8DA',
    'editor.lineHighlightBackground': '#25201A',
    'editor.lineHighlightBorder': '#25201A',
    'editorLineNumber.foreground': '#5C5040',
    'editorLineNumber.activeForeground': '#C9B194',
    'editorCursor.foreground': '#C9B194',
    'editor.selectionBackground': '#3D352A',
    'editor.inactiveSelectionBackground': '#322B22',
    'editor.findMatchBackground': '#5C5040',
    'editor.findMatchHighlightBackground': '#3D352A',
    'editorIndentGuide.background': '#322B22',
    'editorIndentGuide.activeBackground': '#4A4135',
    'editorWhitespace.foreground': '#322B22',
    'editorWidget.background': '#25201A',
    'editorWidget.border': '#4A4135',
    'editorSuggestWidget.background': '#25201A',
    'editorSuggestWidget.border': '#4A4135',
    'editorSuggestWidget.selectedBackground': '#3D352A',
    'editorHoverWidget.background': '#25201A',
    'editorHoverWidget.border': '#4A4135',
    'editorGutter.background': '#1A1612',
    'scrollbarSlider.background': '#3D352A80',
    'scrollbarSlider.hoverBackground': '#4A4135AA',
    'scrollbarSlider.activeBackground': '#5C5040CC'
  }
};

export const CERALUMINUM_THEME_NAME = 'ceraluminum-dark';
