import { useEffect, useRef } from 'react';
import { EditorView, basicSetup } from 'codemirror';
import { python as pythonLang } from '@codemirror/lang-python';
import { sql as sqlLang } from '@codemirror/lang-sql';
import { oneDark } from '@codemirror/theme-one-dark';
import { EditorState } from '@codemirror/state';
import { keymap } from '@codemirror/view';
import { indentWithTab } from '@codemirror/commands';

export function CodeEditor({ value, onChange, language = 'python', onRun, ariaLabel = 'Editor de código' }: {
  value: string;
  onChange: (v: string) => void;
  language?: 'python' | 'sql';
  onRun?: () => void;
  ariaLabel?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRun);
  onChangeRef.current = onChange;
  onRunRef.current = onRun;

  useEffect(() => {
    const state = EditorState.create({
      doc: value,
      extensions: [
        basicSetup,
        keymap.of([indentWithTab, { key: 'Mod-Enter', run: () => { onRunRef.current?.(); return true; } }]),
        language === 'python' ? pythonLang() : sqlLang(),
        oneDark,
        EditorState.tabSize.of(4),
        EditorView.contentAttributes.of({ 'aria-label': ariaLabel }),
        EditorView.updateListener.of((u) => { if (u.docChanged) onChangeRef.current(u.state.doc.toString()); }),
      ],
    });
    view.current = new EditorView({ state, parent: host.current! });
    return () => view.current?.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  // Sincroniza cambios externos (reiniciar, ver solución)
  useEffect(() => {
    const v = view.current;
    if (v && v.state.doc.toString() !== value) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } });
  }, [value]);

  return <div className="editor-wrap" ref={host} />;
}
