// Writes what the copy's sample pages need beside the app: the headers of every page, and the list of files kept from earlier updates.
import fs from "node:fs";
const out = "test-copy/built/";
let h = fs.readFileSync(out + "web/_headers", "utf8").replace("X-Frame-Options: DENY", "X-Frame-Options: SAMEORIGIN").replace("frame-ancestors 'none'", "frame-ancestors 'self'").trimEnd();
const app = h.split("\n").find((l) => l.trim().startsWith("Content-Security-Policy:")).trim();
if (!app.includes("frame-ancestors 'self'")) throw new Error("The app's own policy was not found");
const add = (path, policy) => { h += `\n${path}\n  ! Content-Security-Policy\n  ${policy}`; };
const shut = "frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
add("/looks/*", `Content-Security-Policy: default-src 'none'; script-src 'sha256-nRBtQ+ClSEAjNrc1mS0AVgo8luLcPc4a6Wb/YT7GO8Y='; style-src 'unsafe-inline'; font-src 'self'; img-src 'self'; connect-src 'none'; ${shut}`);
add("/looks/phone*", `Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; frame-src 'self'; ${shut}`);
for (const page of ["close", "voice", "notices", "wide", "draft", "motion", "lotus", "world", "rooms", "next", "answers", "five"]) add(`/looks/${page}/*`, app);
fs.writeFileSync(out + "headers.txt", h + "\n");
fs.copyFileSync("test-copy/kept.txt", out + "kept.txt");
