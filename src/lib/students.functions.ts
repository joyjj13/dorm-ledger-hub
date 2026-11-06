import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Landlord deletes a moved-out student's account. */
export const deleteMovedOutStudent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ studentId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    // RLS: a landlord can only read students registered under their own dorm.
    const { data: student, error } = await context.supabase
      .from("profiles")
      .select("id, landlord_id, moved_out")
      .eq("id", data.studentId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!student || student.landlord_id !== context.userId) throw new Error("Student not found in your dorm");
    if (!student.moved_out) throw new Error("Mark the student as moved out first");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: delErr } = await supabaseAdmin.auth.admin.deleteUser(data.studentId);
    if (delErr) throw new Error(delErr.message);
    return { ok: true };
  });
