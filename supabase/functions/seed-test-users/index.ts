import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const testUsers = [
    { email: "admin@test.com", password: "Test1234!", name: "Admin User", role: "admin" },
    { email: "business@test.com", password: "Test1234!", name: "Business Owner", role: "business_owner" },
    { email: "customer@test.com", password: "Test1234!", name: "Test Customer", role: "customer" },
    { email: "delivery@test.com", password: "Test1234!", name: "Delivery Agent", role: "delivery_agent" },
  ];

  const results = [];

  for (const u of testUsers) {
    // Create auth user (the handle_new_user trigger will create profile + role)
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: u.email,
      password: u.password,
      email_confirm: true,
      user_metadata: { full_name: u.name, role: u.role },
    });

    if (error) {
      results.push({ email: u.email, error: error.message });
    } else {
      results.push({ email: u.email, id: data.user.id, role: u.role, success: true });
    }
  }

  return new Response(JSON.stringify({ results }, null, 2), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
