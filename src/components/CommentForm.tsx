"use client";

import { useRef, useState, useTransition } from "react";
import { addComment } from "@/app/(app)/reports/actions";
import { Send } from "lucide-react";

export function CommentForm({ reportId }: { reportId: string }) {
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const [value, setValue] = useState("");

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      await addComment(reportId, formData);
      setValue("");
      formRef.current?.reset();
    });
  }

  return (
    <form ref={formRef} action={onSubmit} className="flex items-end gap-2">
      <textarea
        name="body"
        required
        rows={2}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Dodaj komentarz…"
        className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
      />
      <button
        type="submit"
        disabled={pending || !value.trim()}
        className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-3.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
      >
        <Send className="h-4 w-4" />
        Wyślij
      </button>
    </form>
  );
}
