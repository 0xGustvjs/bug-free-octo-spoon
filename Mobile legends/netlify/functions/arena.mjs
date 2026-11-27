export default async (req, context) => {
  const url = new URL(req.url);
  const path = url.searchParams.get("path"); // Ex: /cards ou /player/2PP

  if (!path) {
    return new Response(JSON.stringify({ error: "Parâmetro 'path' obrigatório" }), {
      status: 400,
      headers: { "Content-Type": "application/json" }
    });
  }

  // Garante que a tag não tenha '#' duplicado ou mal formatado
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const targetUrl = `https://arena.rone.dev/api${cleanPath}`;

  // Define tempo de cache: 24h para dados fixos, 5 min para jogadores/clãs
  const isStaticData = cleanPath.startsWith("/cards") || cleanPath.startsWith("/arenas");
  const cacheTime = isStaticData ? 86400 : 300;

  try {
    const response = await fetch(targetUrl, {
      headers: {
        "Accept": "application/json",
        "User-Agent": "ArenaPortal/1.0"
      }
    });

    const data = await response.json();

    return new Response(JSON.stringify(data), {
      status: response.status,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Netlify-CDN-Cache-Control": `public, max-age=${cacheTime}, stale-while-revalidate=60`
      }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: "Erro ao conectar com arena.rone.dev", details: err.message }), {
      status: 502,
      headers: { "Content-Type": "application/json" }
    });
  }
};

export const config = {
  path: "/api/arena"
};