import { isoDay, today, money as fmtMoney } from "./format";

export const money = fmtMoney;
/** Amount a client still owes: sent invoices that aren't paid or void. */
export const invoiceDue = (invoices: { status: string; amountCents: number }[]) =>
  invoices.filter((i) => i.status === "SENT" || i.status === "OVERDUE").reduce((s, i) => s + i.amountCents / 100, 0);
export const isOverdue = (i: { status: string; dueAt: Date | null }) => (i.status === "SENT" || i.status === "OVERDUE") && !!i.dueAt && isoDay(i.dueAt) < today();
