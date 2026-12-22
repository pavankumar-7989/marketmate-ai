import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabaseReady = isSupabaseConfigured();
  let userEmail: string | null = null;
  let userName: string | null = null;

  if (supabaseReady) {
    const supabase = await createClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        redirect("/login");
      }
      userEmail = user.email ?? null;
      userName =
        (user.user_metadata?.full_name as string | undefined) ||
        (user.user_metadata?.business_name as string | undefined) ||
        null;
    }
  }

  return (
    <DashboardShell
      userEmail={userEmail}
      userName={userName}
      supabaseReady={supabaseReady}
    >
      {children}
    </DashboardShell>
  );
}
