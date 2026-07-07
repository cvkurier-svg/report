"use client";

import { useRef, useState, useTransition } from "react";
import { addAttachment } from "@/app/(app)/reports/actions";
import { Paperclip, Upload } from "lucide-react";

export function AttachmentForm({ reportId }: { reportId: string }) {
  const [pending, startTransition] = useTransition();
  const [fileName, setFileName] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      await addAttachment(reportId, formData);
      setFileName(null);
      formRef.current?.reset();
    });
  }

  return (
    <form ref={formRef} action={onSubmit} className="flex items-center gap-2">
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50">
        <Paperclip className="h-4 w-4" />
        {fileName ?? "Wybierz plik / zdjęcie"}
        <input
          type="file"
          name="file"
          className="hidden"
          onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
        />
      </label>
      <button
        type="submit"
        disabled={pending || !fileName}
        className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
      >
        <Upload className="h-4 w-4" />
        {pending ? "Wysyłanie…" : "Dodaj"}
      </button>
    </form>
  );
}
