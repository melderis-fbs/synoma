import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { zipSync } from "npm:fflate@0.8.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const BUCKET = "chat-attachments";
const EXPORT_BUCKET = "exportaciones";
const EXPORT_ARCHIVO = "synoma-exportacion-completa.zip";

function texto(msg: string, status: number) {
  return new Response(msg, {
    status,
    headers: { ...corsHeaders, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function sbHeaders(extra: Record<string, string> = {}) {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  return { apikey: key, Authorization: `Bearer ${key}`, ...extra };
}

async function sha256(t: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function leerConfig(clave: string): Promise<string | null> {
  const url = `${Deno.env.get("SUPABASE_URL")}/rest/v1/config?select=valor&clave=eq.${clave}&limit=1`;
  const res = await fetch(url, { headers: sbHeaders() });
  if (!res.ok) throw new Error(`config ${res.status}`);
  const rows = await res.json();
  return rows?.[0]?.valor ?? null;
}

async function listarAdjuntos(prefijo: string): Promise<string[]> {
  const res = await fetch(`${Deno.env.get("SUPABASE_URL")}/storage/v1/object/list/${BUCKET}`, {
    method: "POST",
    headers: sbHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ prefix: prefijo, limit: 1000, offset: 0 }),
  });
  if (!res.ok) throw new Error(`list ${res.status}`);
  const items = await res.json();
  const nombres: string[] = [];
  for (const it of items) {
    const ruta = prefijo ? `${prefijo}/${it.name}` : it.name;
    if (it.id) nombres.push(ruta);
    else nombres.push(...(await listarAdjuntos(ruta)));
  }
  return nombres;
}

async function bajarAdjunto(ruta: string) {
  const res = await fetch(`${Deno.env.get("SUPABASE_URL")}/storage/v1/object/${BUCKET}/${ruta}`, { headers: sbHeaders() });
  if (!res.ok) throw new Error(`adjunto ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const token = new URL(req.url).searchParams.get("t") || "";
    const hashGuardado = await leerConfig("export_token_hash");
    const expira = await leerConfig("export_token_expira");
    const valido = token.length >= 32 && hashGuardado && expira &&
      Date.now() < Date.parse(expira) && (await sha256(token)) === hashGuardado;
    if (!valido) return texto("Este enlace no es válido o ya venció.", 403);

    const params = new URL(req.url).searchParams;
    if (req.method === "GET" && params.get("parte") === "adjuntos") {
      const archivos: Record<string, Uint8Array> = {};
      for (const ruta of await listarAdjuntos("")) archivos[`adjuntos-chat/${ruta}`] = await bajarAdjunto(ruta);
      return new Response(zipSync(archivos, { level: 0 }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/zip", "Cache-Control": "no-store" },
      });
    }

    if (req.method === "POST") {
      const base = Deno.env.get("SUPABASE_URL");
      if (params.get("parte") !== "enlace") await fetch(`${base}/storage/v1/bucket`, {
        method: "POST",
        headers: sbHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ id: EXPORT_BUCKET, name: EXPORT_BUCKET, public: false }),
      });
      if (params.get("parte") !== "enlace") {
        const subida = await fetch(`${base}/storage/v1/object/${EXPORT_BUCKET}/${EXPORT_ARCHIVO}`, {
          method: "POST",
          headers: sbHeaders({ "Content-Type": "application/zip", "x-upsert": "true" }),
          body: req.body,
        });
        if (!subida.ok) throw new Error(`subida ${subida.status}`);
      }
      const firma = await fetch(`${base}/storage/v1/object/sign/${EXPORT_BUCKET}/${EXPORT_ARCHIVO}`, {
        method: "POST",
        headers: sbHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ expiresIn: 86400 }),
      });
      if (!firma.ok) throw new Error(`firma ${firma.status}`);
      const { signedURL } = await firma.json();
      return texto(`${base}/storage/v1${signedURL}&download=${EXPORT_ARCHIVO}`, 200);
    }

    return texto("Pedido no válido.", 400);
  } catch (e) {
    console.error("[exportar-datos]", e);
    return texto("No se pudo armar la exportación. Probá de nuevo en un minuto.", 500);
  }
});
