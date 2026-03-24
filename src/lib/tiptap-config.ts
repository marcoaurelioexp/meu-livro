// tiptap-config.ts — NÃO tem server-only (importado por Client Components)

import { StarterKit } from '@tiptap/starter-kit'
import { Heading } from '@tiptap/extension-heading'

export const TIPTAP_EXTENSIONS = [
  StarterKit.configure({
    // Heading desativado no StarterKit — usamos extensão separada para controle de levels
    heading: false,
    // BulletList, OrderedList, Blockquote, HorizontalRule já incluídos no StarterKit
  }),
  Heading.configure({ levels: [1, 2, 3] }),
]
