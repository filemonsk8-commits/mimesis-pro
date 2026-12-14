import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED_ORIGIN = "https://filemonsk8-commits.github.io";
const corsHeaders = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (origin && origin !== ALLOWED_ORIGIN) return json({ error: "Origem não autorizada." }, 403);
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);

  try {
    const authorization = req.headers.get("authorization") || "";
    const token = authorization.replace(/^Bearer\s+/i, "");
    if (!token || token === authorization) return json({ error: "Entre na sua conta para usar a IA." }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const publishableKeys = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
    if (!supabaseUrl || !publishableKeys) return json({ error: "Configuração do Supabase indisponível." }, 503);
    const keyMap = JSON.parse(publishableKeys);
    const publishableKey = keyMap.default;
    if (!publishableKey) return json({ error: "Chave pública do Supabase não localizada." }, 503);

    const supabase = createClient(supabaseUrl, publishableKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (userError || !userData.user) return json({ error: "Sessão inválida. Entre novamente." }, 401);

    const apiKey = Deno.env.get("OPENAI_API_KEY");
    if (!apiKey) return json({
      error: "A IA ainda não foi ativada. Falta cadastrar OPENAI_API_KEY nos Secrets do Supabase. A chave não deve ser enviada pelo chat nem colocada no GitHub.",
      code: "AI_NOT_CONFIGURED"
    }, 503);

    const body = await req.json();
    const allowed = ["subject", "grade", "theme", "skill", "duration", "approach", "context"];
    const input: Record<string, string> = {};
    for (const field of allowed) {
      const value = String(body?.[field] ?? "").trim();
      if (value.length > (field === "context" ? 1800 : 350)) {
        return json({ error: "Um dos campos ultrapassou o limite permitido." }, 400);
      }
      input[field] = value;
    }
    if (!input.theme) return json({ error: "Informe o tema da aula." }, 400);

    const model = Deno.env.get("OPENAI_MODEL") || "gpt-4.1-mini";
    const prompt = [
      "Você é um assistente pedagógico para professores da educação básica brasileira.",
      "Produza um planejamento realista, claro, aplicável e escrito em português brasileiro.",
      "Não invente códigos BNCC. Se a habilidade não for informada, escreva que precisa ser conferida pelo professor.",
      "Não invente recursos indisponíveis. Considere turma heterogênea e acessibilidade sem presumir diagnóstico de estudantes.",
      "Responda exclusivamente em JSON válido com as chaves: title, objective, objectives (array de 3 a 5 itens), methodology, assessment, resources, accessibility, notes.",
      "Metodologia deve conter etapas e tempos coerentes com a duração. Avaliação deve apresentar evidências observáveis.",
      "Não inclua nomes ou dados pessoais de estudantes."
    ].join(" ");
    const userPrompt = [
      "Dados da aula:",
      "Componente: " + (input.subject || "não informado"),
      "Série/ano: " + (input.grade || "não informado"),
      "Tema: " + input.theme,
      "Habilidade/código informado: " + (input.skill || "não informado"),
      "Duração: " + (input.duration || "50 minutos"),
      "Ênfase: " + (input.approach || "dialogada"),
      "Orientações adicionais: " + (input.context || "nenhuma")
    ].join("\n");

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        temperature: 0.5,
        max_completion_tokens: 1800,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: prompt },
          { role: "user", content: userPrompt }
        ]
      }),
      signal: AbortSignal.timeout(45000)
    });
    const result = await response.json();
    if (!response.ok) {
      console.error("OpenAI provider error:", response.status, result?.error?.type || "unknown");
      return json({ error: "O serviço de IA não conseguiu gerar o planejamento. Verifique o modelo e os créditos da conta de API." }, 502);
    }
    const content = result?.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) return json({ error: "A IA retornou uma resposta vazia. Tente novamente." }, 502);
    let plan;
    try { plan = JSON.parse(content); } catch { return json({ error: "A resposta da IA não veio em formato válido. Tente novamente." }, 502); }

    const clean = (value: unknown, max = 5000) => String(value ?? "").trim().slice(0, max);
    const objectives = Array.isArray(plan.objectives)
      ? plan.objectives.slice(0, 5).map((x: unknown) => clean(x, 500)).filter(Boolean)
      : [];
    if (!clean(plan.objective) || !clean(plan.methodology)) return json({ error: "A resposta da IA ficou incompleta. Tente novamente." }, 502);

    return json({
      plan: {
        title: clean(plan.title, 250) || input.theme,
        objective: clean(plan.objective, 1200),
        objectives,
        methodology: clean(plan.methodology, 6000),
        assessment: clean(plan.assessment, 3500),
        resources: clean(plan.resources, 2000),
        accessibility: clean(plan.accessibility, 2500),
        notes: clean(plan.notes, 2500),
        subject: input.subject,
        grade: input.grade,
        theme: input.theme,
        skill: input.skill
      },
      model,
      usage: result.usage ? {
        input_tokens: result.usage.prompt_tokens,
        output_tokens: result.usage.completion_tokens
      } : null
    });
  } catch (error) {
    console.error("Planning function error:", error instanceof Error ? error.message : "unknown");
    return json({ error: "Não foi possível concluir a geração. Tente novamente em instantes." }, 500);
  }
});