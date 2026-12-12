import crypto from "node:crypto";

const COURSES = new Set(["matganda", "live"]);
const COOKIE_NAME = "matgamsa_course_session";
const MAX_BODY_BYTES = 20 * 1024;

function json(res, status, body, headers = {}) {
  res.statusCode = status;
  Object.entries({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers }).forEach(([key, value]) => res.setHeader(key, value));
  res.end(JSON.stringify(body));
}

function parseCookies(value = "") {
  return value.split(";").reduce((result, part) => {
    const index = part.indexOf("=");
    if (index > 0) result[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
    return result;
  }, {});
}

function sign(secret, value) {
  return crypto.createHmac("sha256", secret).update(value).digest("base64url");
}

function createNonce(secret, session) {
  const expires = Date.now() + 15 * 60 * 1000;
  return `${expires}.${sign(secret, `${session}.${expires}`)}`;
}

function validNonce(secret, session, token) {
  const [expiresText, signature] = String(token || "").split(".");
  const expires = Number(expiresText);
  if (!session || !expires || expires < Date.now() || expires > Date.now() + 16 * 60 * 1000 || !signature) return false;
  const expected = sign(secret, `${session}.${expires}`);
  return signature.length === expected.length && crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

function text(value, max) {
  return String(value || "").trim().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, max);
}

function attribution(value, max) {
  try {
    const u=new URL(String(value||''),'https://www.matgamsa.com');
    if(u.pathname!=='/application.html')return '';
    const q=new URLSearchParams();
    for(const k of ['course','utm_source','utm_medium','utm_campaign','utm_content','utm_term']) {
      const v=u.searchParams.get(k)||'';
      if(/^[a-zA-Z0-9_.-]{1,100}$/.test(v))q.set(k,v);
    }
    if(u.searchParams.get('landing')==='/creator-course.html')q.set('landing','/creator-course.html');
    return ('/application.html?'+q).slice(0,max);
  }catch(_){return '';}
}

function readBody(req) {
  if (req.body && typeof req.body === "object") return Promise.resolve(req.body);
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error("body_too_large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); }
      catch (_) { reject(new Error("invalid_json")); }
    });
    req.on("error", reject);
  });
}

export default async function handler(req, res) {
  const webhookUrl = process.env.COURSE_WEBHOOK_URL;
  const webhookSecret = process.env.COURSE_WEBHOOK_SECRET;
  const nonceSecret = webhookSecret;
  if (!webhookUrl || !webhookSecret || !nonceSecret) return json(res, 503, { ok: false, error: "integration_not_configured" });

  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
  const origin = req.headers.origin;
  if (origin) {
    try { if (new URL(origin).host !== host) return json(res, 403, { ok: false, error: "origin_rejected" }); }
    catch (_) { return json(res, 403, { ok: false, error: "origin_rejected" }); }
  }

  if (req.method === "GET") {
    const session = crypto.randomBytes(18).toString("base64url");
    const nonce = createNonce(nonceSecret, session);
    return json(res, 200, { ok: true, nonce }, { "Set-Cookie": `${COOKIE_NAME}=${encodeURIComponent(session)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=900` });
  }
  if (req.method !== "POST") return json(res, 405, { ok: false, error: "method_not_allowed" }, { Allow: "GET, POST" });

  const session = parseCookies(req.headers.cookie)[COOKIE_NAME];
  if (!validNonce(nonceSecret, session, req.headers["x-request-nonce"])) return json(res, 403, { ok: false, error: "invalid_nonce" });

  let body;
  try { body = await readBody(req); }
  catch (error) { return json(res, 400, { ok: false, error: error.message }); }

  const data = {
    submission_id: text(body.submission_id, 64), course: text(body.course, 20),
    name: text(body.name, 50), phone: text(body.phone, 30).replace(/[^0-9]/g, ""),
    region: text(body.region, 80), gender: text(body.gender, 20), age: text(body.age, 20),
    introduction: text(body.introduction, 500), sns_experience: text(body.sns_experience, 20),
    channel_url: text(body.channel_url, 300), motivation: text(body.motivation, 700),
    privacy_consent: body.privacy_consent === true,
    origin_page: attribution(body.origin_page, 1200),
    funnel: body.funnel && /^FV-[a-f0-9-]{36}$/i.test(body.funnel.session_id||'') ? {
      session_id:body.funnel.session_id, started_at:Number(body.funnel.started_at),
      test:body.funnel.test===true || String(body.submission_id||'').startsWith('TEST-'),
      ...Object.fromEntries(['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].filter(k=>/^[a-zA-Z0-9_.-]{1,100}$/.test(body.funnel[k]||'')).map(k=>[k,body.funnel[k]]))
    } : undefined,
  };
  if (!/^(TEST-)?EDU-[A-F0-9-]{36}$/.test(data.submission_id)) return json(res, 400, {ok:false,error:"invalid_submission_id"});
  if (!COURSES.has(data.course) || !data.name || !/^01[016789]\d{7,8}$/.test(data.phone) || !data.region || !data.privacy_consent || !(data.course==='matganda'?["있음","없음",""]:["있음","없음"]).includes(data.sns_experience) || body.website) return json(res,400,{ok:false,error:"invalid_fields"});

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "courseApplication", token: webhookSecret, data }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    const result = await response.json();
    if (!response.ok || !result.ok || !result.stored || result.submissionId !== data.submission_id || !result.rowNumber || !result.reservationNumber) throw new Error("sheet_or_alert_ack_failed");
    console.info('COURSE_RESERVATION_STORED', JSON.stringify({course:data.course,source:data.origin_page,test:data.submission_id.startsWith('TEST-'),replay:Boolean(result.replay)}));
    return json(res, 200, { ok: true, stored: true, alertSent: Boolean(result.alertSent), submissionId: result.submissionId, replay: Boolean(result.replay), reservationNumber: result.reservationNumber, reservationStatus: result.reservationStatus, courseDate: result.courseDate });
  } catch (_) {
    return json(res, 502, { ok: false, error: "sheet_unavailable" });
  }
};
