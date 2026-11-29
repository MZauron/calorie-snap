import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/supabase-server";

// The front door (also where the Home Screen icon opens): Today when signed in, else sign in.
export default async function Home() {
  redirect((await getCurrentUser()) ? "/today" : "/sign-in");
}
