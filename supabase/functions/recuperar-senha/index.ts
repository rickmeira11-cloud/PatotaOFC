import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

async function enviarEmailResend(para: string, link: string): Promise<void> {
  const apiKey = Deno.env.get("RESEND_API_KEY") ?? ""

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "PatotaOFC <onboarding@resend.dev>",
      to: [para],
      subject: "Redefinir sua senha - PatotaOFC",
      html: `
        <div style="font-family:system-ui,sans-serif;max-width:440px;margin:0 auto;padding:2rem;">
          <div style="text-align:center;margin-bottom:1.5rem;">
            <div style="font-size:1.4rem;font-weight:800;letter-spacing:0.05em;">
              <span style="color:#1a1a1a;">PATOTA</span><span style="color:#F5C800;">OFC</span>
            </div>
            <div style="font-size:0.65rem;letter-spacing:0.2em;color:#888;margin-top:0.2rem;">
              GESTÃO DO SEU FUTEBOL
            </div>
          </div>
          <h2 style="color:#1a1a1a;font-size:1.1rem;">Redefinição de senha</h2>
          <p style="color:#444;font-size:0.92rem;line-height:1.5;">
            Recebemos um pedido para redefinir a senha da sua conta. Clique no botão abaixo para
            escolher uma nova senha:
          </p>
          <div style="text-align:center;margin:1.75rem 0;">
            <a href="${link}" style="background:#F5C800;color:#1a1a1a;font-weight:700;text-decoration:none;padding:0.8rem 1.8rem;border-radius:8px;display:inline-block;">
              Redefinir senha
            </a>
          </div>
          <p style="color:#888;font-size:0.8rem;line-height:1.5;">
            Se você não pediu essa redefinição, pode ignorar este e-mail — sua senha atual continua
            valendo. O link expira em algumas horas.
          </p>
        </div>
      `,
    }),
  })

  if (!res.ok) {
    const err = await res.json()
    throw new Error(`Resend error: ${JSON.stringify(err)}`)
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  try {
    const { email, redirectTo } = await req.json()

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return new Response(
        JSON.stringify({ error: "E-mail inválido." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      )
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    )

    const { data, error } = await supabase.auth.admin.generateLink({
      type: "recovery",
      email,
      options: redirectTo ? { redirectTo } : undefined,
    })

    // Não revela se o e-mail existe ou não (evita enumeração de usuários):
    // em qualquer caso de erro ao gerar o link, responde sucesso do mesmo jeito.
    if (error || !data?.properties?.action_link) {
      return new Response(
        JSON.stringify({ sucesso: true }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      )
    }

    await enviarEmailResend(email, data.properties.action_link)

    return new Response(
      JSON.stringify({ sucesso: true }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    )
  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    )
  }
})
