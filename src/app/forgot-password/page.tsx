import AuthShell from "@/components/AuthShell";
import ForgotForm from "./ForgotForm";
export const metadata = { title: "Reset your password — Lawgic Pilot" };
export default function Page() {
  return <AuthShell footer={<>Remembered it? <a href="/login" className="font-semibold text-[#0c2426] underline-offset-4 hover:underline">Back to sign in</a></>}><ForgotForm /></AuthShell>;
}
