import CodeMirror from '@uiw/react-codemirror'
import { html } from '@codemirror/lang-html'
import { css } from '@codemirror/lang-css'
import { javascript } from '@codemirror/lang-javascript'
import { python } from '@codemirror/lang-python'
import { php } from '@codemirror/lang-php'
import type { Extension } from '@codemirror/state'

import type { ExerciseLanguage } from '../../entities/exercise'

function languageExtension(language: ExerciseLanguage | string): Extension[] {
  switch (language) {
    case 'html':
      return [html()]
    case 'css':
      return [css()]
    case 'javascript':
      return [javascript({ jsx: true })]
    case 'typescript':
      return [javascript({ typescript: true, jsx: true })]
    case 'python':
      return [python()]
    case 'php':
      return [php()]
    default:
      return []
  }
}

export interface CodeEditorProps {
  value: string
  onChange: (value: string) => void
  language: ExerciseLanguage | string
  id?: string
  placeholder?: string
  minHeight?: string
  readOnly?: boolean
  ariaLabel?: string
}

/** Éditeur de code multi-syntaxes (CodeMirror 6) : reconnaît le langage et applique la coloration adaptée. */
export function CodeEditor({
  value,
  onChange,
  language,
  id,
  placeholder,
  minHeight = '180px',
  readOnly = false,
  ariaLabel,
}: CodeEditorProps) {
  return (
    <div id={id} className="code-editor" aria-label={ariaLabel}>
      <CodeMirror
        value={value}
        onChange={onChange}
        extensions={languageExtension(language)}
        placeholder={placeholder}
        readOnly={readOnly}
        basicSetup={{
          lineNumbers: true,
          highlightActiveLineGutter: true,
          bracketMatching: true,
          closeBrackets: true,
          autocompletion: true,
          indentOnInput: true,
          foldGutter: true,
          tabSize: 2,
        }}
        style={{ fontSize: '0.9rem', minHeight }}
        height="auto"
        theme="light"
      />
    </div>
  )
}
