import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { getBearer, verifyAdminToken } from "../_shared/jwt.ts";
import { serviceClient } from "../_shared/supabase.ts";

function csvEscape(s: string): string {
  const t = s.replaceAll("\r\n", "\n").replaceAll("\r", "\n");
  if (/[",\n]/.test(t)) return `"${t.replaceAll('"', '""')}"`;
  return t;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, { status: 405 });

  const ok = await verifyAdminToken(getBearer(req));
  if (!ok) return jsonResponse({ error: "Unauthorized" }, { status: 401 });

  const sb = serviceClient();
  const { data: parts, error } = await sb
    .from("participants")
    .select("id,full_name,submitted_at,email_sent,email_error,total_points")
    .eq("is_submitted", true)
    .order("submitted_at", { ascending: true });
  if (error) return jsonResponse({ error: error.message }, { status: 500 });

  const headers = [
    "participant_id",
    "full_name",
    "submitted_at",
    "total_points",
    "email_sent",
    "email_error",
  ];
  const lines = [headers.join(",")];
  for (const p of parts ?? []) {
    lines.push(
      [
        p.id,
        csvEscape(p.full_name ?? ""),
        p.submitted_at ?? "",
        String(p.total_points ?? 0),
        String(p.email_sent ?? false),
        csvEscape(p.email_error ?? ""),
      ].join(",")
    );
  }

  const csv = lines.join("\n");
  const headersOut = new Headers(corsHeaders);
  headersOut.set("Content-Type", "text/csv; charset=utf-8");
  headersOut.set("Content-Disposition", 'attachment; filename="vm2026-submissions.csv"');
  return new Response(csv, { headers: headersOut });
});
