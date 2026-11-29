import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/supabase-server";
import { SignInForm } from "./SignInForm";

export default async function SignInPage() {
  if (await getCurrentUser()) redirect("/today");
  return <SignInForm />;
}
