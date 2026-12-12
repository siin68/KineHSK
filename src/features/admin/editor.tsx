"use client";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import type { JSONContent } from "@tiptap/core";
export default function Editor({
  value,
  change,
}: {
  value?: JSONContent;
  change: (v: JSONContent) => void;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        link: false,
        heading: false,
        codeBlock: false,
        bulletList: false,
        orderedList: false,
        blockquote: false,
        strike: false,
        underline: false,
        code: false,
        horizontalRule: false,
        hardBreak: false,
      }),
    ],
    content: value ?? "",
    editorProps: {
      attributes: {
        class: "rounded-xl border p-4 min-h-24",
        "aria-label": "Ghi chú biên tập",
      },
    },
    onUpdate: ({ editor }) => change(editor.getJSON()),
  });
  return (
    <div className="stack">
      <div className="rail">
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          <b>Đậm</b>
        </button>
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          <i>Nghiêng</i>
        </button>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
