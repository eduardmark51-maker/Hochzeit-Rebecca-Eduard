const COOKIE = "wedding_admin";
const COOKIE_TTL = 60 * 60 * 12;

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
  });
}
function b64(bytes) {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
async function sign(value, secret) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), {name:"HMAC", hash:"SHA-256"}, false, ["sign"]);
  return b64(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
}
async function validAdmin(request, env) {
  if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) return false;
  const raw = request.headers.get("Cookie") || "";
  const token = raw.split(";").map(x=>x.trim()).find(x=>x.startsWith(COOKIE+"="))?.slice(COOKIE.length+1);
  if (!token) return false;
  const [expires, sig] = token.split(".");
  if (!expires || !sig || Number(expires) < Math.floor(Date.now()/1000)) return false;
  return (await sign(expires, env.SESSION_SECRET)) === sig;
}
function cookie(value, maxAge) {
  return `${COOKIE}=${value}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`;
}
async function constantTimeEqual(a,b) {
  const aa = new TextEncoder().encode(a), bb = new TextEncoder().encode(b);
  if (aa.length !== bb.length) return false;
  let diff = 0; for (let i=0;i<aa.length;i++) diff |= aa[i]^bb[i];
  return diff === 0;
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/rsvp" && request.method === "POST") {
      let body;
      try { body = await request.json(); } catch { return json({error:"Ungültige Anfrage."},400); }
      const name = String(body.name || "").trim().slice(0,100);
      const attending = body.attending === true;
      const songTitle = String(body.songTitle || "").trim().slice(0,120);
      const songArtist = String(body.songArtist || "").trim().slice(0,120);
      if (!name || typeof body.attending !== "boolean") return json({error:"Bitte Name und Zu- oder Absage angeben."},400);
      if (songTitle && !songArtist) return json({error:"Bitte auch den Interpreten zum Musikwunsch angeben."},400);
      if (songArtist && !songTitle) return json({error:"Bitte auch den Titel zum Musikwunsch angeben."},400);
      await env.DB.prepare("INSERT INTO rsvps (name, attending, song_title, song_artist) VALUES (?, ?, ?, ?)")
        .bind(name, attending ? 1 : 0, songTitle || null, songArtist || null).run();
      return json({ok:true});
    }
    if (url.pathname === "/api/admin/login" && request.method === "POST") {
      let body; try { body = await request.json(); } catch { return json({error:"Ungültige Anfrage."},400); }
      if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) return json({error:"Admin-Zugang ist noch nicht eingerichtet."},503);
      if (!await constantTimeEqual(String(body.password || ""), env.ADMIN_PASSWORD)) return json({error:"Das Passwort stimmt nicht."},401);
      const expires = String(Math.floor(Date.now()/1000) + COOKIE_TTL);
      const sig = await sign(expires, env.SESSION_SECRET);
      return json({ok:true},200,{ "set-cookie": cookie(`${expires}.${sig}`, COOKIE_TTL) });
    }
    if (url.pathname === "/api/admin/logout" && request.method === "POST") {
      return json({ok:true},200,{"set-cookie":cookie("",0)});
    }
    if (url.pathname === "/api/admin/rsvps" && request.method === "GET") {
      if (!await validAdmin(request, env)) return json({error:"Nicht angemeldet."},401);
      const {results} = await env.DB.prepare("SELECT id,name,attending,song_title,song_artist,created_at FROM rsvps ORDER BY created_at DESC, id DESC").all();
      return json({results});
    }
    if (url.pathname === "/admin" || url.pathname === "/admin.html") {
  const asset = await env.ASSETS.fetch(
    new Request(new URL("/admin.html", request.url), request)
  );
  const headers = new Headers(asset.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.delete("Content-Disposition");
  return new Response(asset.body, {
    status: asset.status,
    headers
  });
}
if (url.pathname === "/test") {
  return new Response("Der Worker funktioniert!", {
    headers: {
      "Content-Type": "text/plain; charset=utf-8"
    }
  });
}
if (url.pathname === "/" || url.pathname === "/index.html") {
  const asset = await env.ASSETS.fetch(
    new Request(new URL("/index.html", request.url), request)
  );
  const headers = new Headers(asset.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.delete("Content-Disposition");
  return new Response(asset.body, {
    status: asset.status,
    headers
  });
}

return env.ASSETS.fetch(request);
  }
};
