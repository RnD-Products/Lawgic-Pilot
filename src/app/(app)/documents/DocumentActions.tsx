"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Eye, EyeOff, Trash2 } from "lucide-react";
import { setDocumentShared, deleteDocument } from "@/app/actions/cases";
import { Menu, ConfirmDialog, toast } from "@/components/ui";

export default function DocumentActions({ id, name, shared }: { id: string; name: string; shared: boolean }) {
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  return (
    <>
      <Menu label={`Actions for ${name}`} items={[
        { label: "Open", icon: ExternalLink, onSelect: () => window.open(`/api/documents/${id}`, "_blank", "noopener") },
        { label: shared ? "Stop sharing with client" : "Share with client", icon: shared ? EyeOff : Eye, onSelect: async () => {
          const r = await setDocumentShared(id, !shared);
          toast(r.ok ? (shared ? "No longer shared with the client" : "Shared with the client") : r.error, { tone: r.ok ? "ok" : "error" });
          router.refresh();
        } },
        "divider",
        { label: "Delete", icon: Trash2, danger: true, onSelect: () => setAsk(true) },
      ]} />
      {ask && <ConfirmDialog danger title={`Delete ${name}?`} confirmLabel="Delete document" onClose={() => setAsk(false)}
        body="The file is removed from the case and from any client share links. You can restore it from Recently deleted for 30 days."
        onConfirm={async () => { const r = await deleteDocument(id); if (r.ok) { toast(r.message ?? "Deleted"); router.refresh(); return { ok: true }; } return { ok: false, error: r.error }; }} />}
    </>
  );
}
