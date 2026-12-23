"use client";
import { Printer } from "lucide-react";
import { btn } from "@/components/ui";

export default function PrintButton() {
  return <button type="button" onClick={() => window.print()} className={btn.primary}><Printer size={16} aria-hidden />Print or save PDF</button>;
}
