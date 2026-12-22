import AuthForm from "../AuthForm";
import { usesTempDemoDb } from "@/lib/demo-session";
export const metadata = { title: "Sign in — Lawgic Pilot" };
export default function Page() { return <AuthForm mode="login" demo={usesTempDemoDb()} />; }
