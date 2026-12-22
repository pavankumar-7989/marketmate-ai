import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { AuditRecord } from "@/lib/audit/types";
import { AuditHistoryClient } from "@/components/audit/audit-history-client";

export const dynamic = "force-dynamic";

export default async function AuditsHistoryPage() {
  let audits: AuditRecord[] = [];

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from("audits")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(50);
        audits = (data ?? []) as AuditRecord[];
      }
    }
  }

  return <AuditHistoryClient initialAudits={audits} />;
}
