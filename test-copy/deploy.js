// Runs in Cloudflare's own API console tool, not in Node. Finds everything by its test name and touches nothing else.
// Step 1: STEP = "open", COMMIT = the pushed commit. Then open the copy's /api/load address in a browser, and each address it names, until it says "Collected".
// Step 2: STEP = "publish", FILES_SHA256 = sha256 of test-copy/built/files.json on your own computer.
async () => {
  const STEP = "open", COMMIT = "", FILES_SHA256 = "";
  const A = `/accounts/${accountId}`;
  const api = async (method, path, rest = {}) => (await cloudflare.request({ method, path: A + path, ...rest })).result;
  const one = (list, what) => { if (list.length !== 1) throw new Error(`Expected one test ${what}, found ${list.length}`); return list[0]; };
  const name = one((await api("GET", "/workers/scripts")).filter((s) => s.id.startsWith("geeta-ai-test-")), "Worker").id;
  const ops = one((await api("GET", "/d1/database")).filter((d) => d.name === "geeta-ai-test-ops"), "database").uuid;
  const S = `/workers/scripts/${name}`;
  const setCommit = async (commit) => {
    const now = (await api("GET", `${S}/settings`)).bindings.filter((b) => b.name !== "LOAD_COMMIT").map((b) => ({ name: b.name, type: "inherit" }));
    const form = new FormData();
    const bindings = commit ? [...now, { type: "plain_text", name: "LOAD_COMMIT", text: commit }] : now;
    form.append("settings", new Blob([JSON.stringify({ bindings })], { type: "application/json" }));
    await api("PATCH", `${S}/settings`, { body: form });
  };
  if (STEP === "open") { await setCommit(COMMIT); return "Now open /api/load."; }

  const sql = async (q) => (await api("POST", `/d1/database/${ops}/query`, { body: { sql: q } }))[0].results;
  const read = async (p) => new TextEncoder().encode((await sql(`SELECT body FROM _files WHERE path = '${p}'`))[0]?.body ?? "");
  const sha = async (b) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map((x) => x.toString(16).padStart(2, "0")).join("");
  const listBytes = await read("files.json");
  if ((await sha(listBytes)) !== FILES_SHA256) throw new Error("files.json is not the one you built");
  const files = [];
  for (const f of JSON.parse(new TextDecoder().decode(listBytes))) {
    const bytes = await read(f.path);
    if ((await sha(bytes)) !== f.sha256) throw new Error(`${f.path} does not match`);
    const packed = f.path.endsWith(".b64");
    files.push({
      path: packed ? f.path.slice(0, -4) : f.path, hash: f.sha256.slice(0, 32),
      bytes: packed ? Uint8Array.from(atob(new TextDecoder().decode(bytes)), (c) => c.charCodeAt(0)) : bytes,
    });
  }
  // Every file only creates what is missing, so running them all again is safe.
  for (const f of files.filter((f) => f.path.startsWith("migrations/"))) await sql(new TextDecoder().decode(f.bytes));
  const web = files.filter((f) => f.path.startsWith("web/") && f.path !== "web/_headers");
  const pageHeaders = new TextDecoder().decode(files.find((f) => f.path === "web/_headers").bytes);
  const type = (p) => ({ js: "text/javascript", css: "text/css", html: "text/html", webmanifest: "application/manifest+json", woff2: "font/woff2", svg: "image/svg+xml", png: "image/png", avif: "image/avif", webp: "image/webp", txt: "text/plain" })[p.split(".").pop()] ?? "application/json";
  const b64 = (b) => { let s = ""; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
  const session = await api("POST", `${S}/assets-upload-session`, { body: { manifest: Object.fromEntries(web.map((f) => [f.path.slice(3), { hash: f.hash, size: f.bytes.length }])) } });
  let jwt = session.jwt;
  for (const bucket of session.buckets ?? []) {
    const form = new FormData();
    for (const h of bucket) { const f = web.find((x) => x.hash === h); form.append(h, new Blob([b64(f.bytes)], { type: type(f.path) }), h); }
    jwt = (await api("POST", "/workers/assets/upload", { query: { base64: true }, headers: { Authorization: `Bearer ${session.jwt}` }, body: form }))?.jwt ?? jwt;
  }
  const keep = (await api("GET", `${S}/settings`)).bindings.filter((b) => b.name !== "LOAD_COMMIT").map((b) => ({ name: b.name, type: "inherit" }));
  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify({
    main_module: "worker.js", compatibility_date: "2026-12-24", bindings: keep,
    assets: { jwt, config: { not_found_handling: "none", _headers: pageHeaders } },
    observability: { enabled: true, logs: { enabled: true, invocation_logs: false }, traces: { enabled: false } },
  })], { type: "application/json" }));
  form.append("worker.js", new Blob([files.find((f) => f.path === "worker.js").bytes], { type: "application/javascript+module" }), "worker.js");
  await api("PUT", S, { body: form });
  await sql("DROP TABLE _files");
  return "Published.";
}
