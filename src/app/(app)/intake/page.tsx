import { Suspense } from "react";
import { requireUser, caseScope } from "@/lib/auth";
import { db } from "@/lib/db";
import { isoDay } from "@/lib/format";
import { listCases } from "@/lib/queries";
import { PRACTICE_AREAS } from "@/lib/format";
import { IntakeSkeleton } from "@/components/skeletons";
import IntakeClient from "./IntakeClient";

async function Content() {
  const user = await requireUser();
  const [cases, rows, firm] = await Promise.all([
    listCases(caseScope(user)),
    db.intakeLead.findMany({ where: { firmId: user.firm.id }, orderBy: { createdAt: "desc" }, take: 500 }),
    db.firm.findUnique({ where: { id: user.firm.id }, select: { previewFeatures: true } }),
  ]);
  const leads = rows.map((l) => ({
    id: l.id, name: l.name, email: l.email ?? "", phone: l.phone ?? undefined, area: l.practiceArea ?? "Other", otherParty: l.otherParty ?? "",
    summary: l.matter, received: isoDay(l.createdAt), status: l.status as never, followUp: l.followUpAt ? isoDay(l.followUpAt) : undefined,
    source: l.source, caseId: l.caseId ?? undefined,
  }));
  return (
    <IntakeClient leads={leads} preview={firm?.previewFeatures ?? false}
      cases={cases.map((c) => ({ id: c.id, title: c.title, client: c.client }))}
      areas={user.firm.practiceAreas.length ? user.firm.practiceAreas : [...PRACTICE_AREAS]}
      firm={user.firm.name} lawyer={user.name}
    />
  );
}

// Leads are stored per firm; the engagement letter is sent from the firm's own email or e-signature tool.
export default function Page() {
  return <Suspense fallback={<IntakeSkeleton />}><Content /></Suspense>;
}
