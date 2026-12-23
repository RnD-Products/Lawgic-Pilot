"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { restoreDeleted, purgeDeleted } from "@/app/actions/cases";
import { ConfirmButton, btn, toast } from "@/components/ui";

export default function DeletedActions({ kind, id, name, canRestore, canPurge }: { kind: "document" | "meeting"; id: string; name: string; canRestore: boolean; canPurge: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) => start(async () => {
    const r = await fn();
    toast(r.ok ? `${name}: ${(r.message ?? "Done").toLowerCase()}` : r.error ?? "Something went wrong", r.ok ? {} : { tone: "error" });
    router.refresh();
  });
  return (
    <span className="inline-flex items-center gap-3">
      {canRestore && <button type="button" disabled={pending} onClick={() => run(() => restoreDeleted(kind, id))} className={btn.secondary}><RotateCcw size={15} aria-hidden />Restore</button>}
      {canPurge && <ConfirmButton onConfirm={() => run(() => purgeDeleted(kind, id))} disabled={pending} confirmLabel="Delete for good (can't be undone)">Delete now</ConfirmButton>}
    </span>
  );
}
