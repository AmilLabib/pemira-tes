// @ts-nocheck
// Dipulihkan dari hasil build Des 2025 (dist/pemira/index.js) karena source asli hilang.
// TODO: tambahin tipe TypeScript & benerin celah keamanan (lihat REKONSTRUKSI.md).
import { Hono } from "hono";
import requireAdmin, { createSessionCookie } from "../auth";

const admin = new Hono();
admin.get("/bakal_calon", async (c) => {
  const unauth = await requireAdmin(c);
  if (unauth) return unauth;
  try {
    const res = await c.env.DB.prepare(
      "SELECT * FROM bakal_calon ORDER BY nama"
    ).all();
    return c.json({ success: true, result: res.results || [] });
  } catch (err) {
    console.error("admin list error", String(err));
    return c.json({ success: false, error: String(err) }, { status: 500 });
  }
});
admin.get("/verify", async (c) => {
  const unauth = await requireAdmin(c);
  if (unauth) return unauth;
  return c.json({ success: true });
});
admin.post("/login", async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const username = typeof body.username === "string" ? body.username : "";
    const password = typeof body.password === "string" ? body.password : "";
    const env = c.env;
    const expectedUser = env.ADMIN_USERNAME || "admin";
    const expectedPass = env.ADMIN_PASSWORD || "";
    if (username !== expectedUser || password !== expectedPass) {
      return c.json({ success: false, error: "invalid credentials" }, 401);
    }
    const cookie = await createSessionCookie(env, username);
    return c.json({ success: true }, { headers: { "Set-Cookie": cookie } });
  } catch (err) {
    console.error("login error", String(err));
    return c.json({ success: false, error: String(err) }, { status: 500 });
  }
});
admin.post("/logout", async (c) => {
  try {
    const cookie = `admin_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`;
    return c.json({ success: true }, { headers: { "Set-Cookie": cookie } });
  } catch (err) {
    console.error("logout error", String(err));
    return c.json({ success: false, error: String(err) }, { status: 500 });
  }
});
admin.post(
  "/bakal_calon/:nim/verify",
  async (c) => {
    const unauth = await requireAdmin(c);
    if (unauth) return unauth;
    try {
      const nim = c.req.param("nim");
      const row = await c.env.DB.prepare(
        "SELECT is_verified FROM bakal_calon WHERE nim = ?"
      ).bind(nim).first();
      if (!row) return c.json({ success: false, error: "Not found" }, 404);
      const newVal = row.is_verified ? 0 : 1;
      await c.env.DB.prepare(
        "UPDATE bakal_calon SET is_verified = ? WHERE nim = ?"
      ).bind(newVal, nim).run();
      return c.json({ success: true, nim, is_verified: newVal });
    } catch (err) {
      console.error("verify error", String(err));
      return c.json({ success: false, error: String(err) }, { status: 500 });
    }
  }
);
admin.post(
  "/bakal_calon/:nim/assign_number",
  async (c) => {
    const unauth = await requireAdmin(c);
    if (unauth) return unauth;
    try {
      const nim = c.req.param("nim");
      const body = await c.req.json().catch(() => ({}));
      const num = typeof body.number === "number" ? body.number : null;
      const row = await c.env.DB.prepare(
        "SELECT posisi FROM bakal_calon WHERE nim = ?"
      ).bind(nim).first();
      if (!row) return c.json({ success: false, error: "Not found" }, 404);
      const r = row;
      const posisi = r.posisi;
      await c.env.DB.prepare(
        "UPDATE bakal_calon SET ticket_number = ? WHERE nim = ?"
      ).bind(num, nim).run();
      if ((posisi === "presma" || posisi === "wapresma") && num !== null) {
        const pairRow = await c.env.DB.prepare(
          "SELECT nim FROM bakal_calon WHERE posisi != ? AND formulir_pendaftaran_tim_sukses = (SELECT formulir_pendaftaran_tim_sukses FROM bakal_calon WHERE nim = ?) LIMIT 1"
        ).bind(posisi, nim).first();
        if (pairRow && pairRow.nim) {
          await c.env.DB.prepare(
            "UPDATE bakal_calon SET ticket_number = ? WHERE nim = ?"
          ).bind(num, pairRow.nim).run();
        }
      }
      return c.json({ success: true, nim, number: num });
    } catch (err) {
      console.error("assign number error", String(err));
      return c.json({ success: false, error: String(err) }, { status: 500 });
    }
  }
);
admin.delete(
  "/bakal_calon/:nim",
  async (c) => {
    const unauth = await requireAdmin(c);
    if (unauth) return unauth;
    try {
      const nim = c.req.param("nim");
      const row = await c.env.DB.prepare(
        "SELECT * FROM bakal_calon WHERE nim = ?"
      ).bind(nim).first();
      if (!row) return c.json({ success: false, error: "Not found" }, 404);
      const keys = [
        row.ktm,
        row.surat_pernyataan,
        row.cv,
        row.formulir_pernyataan_dukungan,
        row.formulir_pendaftaran_tim_sukses,
        row.foto,
        row.mbti,
        row.kelengkapan,
        row.analisis_kebutuhan
      ].filter(Boolean);
      for (const k of keys) {
        try {
          await c.env.BUCKET.delete(k);
        } catch (err) {
          console.error("failed to delete r2 object", k, String(err));
        }
      }
      await c.env.DB.prepare("DELETE FROM bakal_calon WHERE nim = ?").bind(nim).run();
      return c.json({ success: true, nim });
    } catch (err) {
      console.error("delete error", String(err));
      return c.json({ success: false, error: String(err) }, { status: 500 });
    }
  }
);
admin.put("/bakal_calon/:nim", async (c) => {
  const unauth = await requireAdmin(c);
  if (unauth) return unauth;
  try {
    const nim = c.req.param("nim");
    const existing = await c.env.DB.prepare(
      "SELECT * FROM bakal_calon WHERE nim = ?"
    ).bind(nim).first();
    if (!existing) return c.json({ success: false, error: "Not found" }, 404);
    const body = await c.req.json().catch(() => ({}));
    const allowed = [
      "posisi",
      "nama",
      "kelas",
      "jurusan",
      "dapil",
      "visi",
      "misi",
      "program_kerja",
      "ktm",
      "surat_pernyataan",
      "cv",
      "formulir_pernyataan_dukungan",
      "formulir_pendaftaran_tim_sukses",
      "link_video",
      "foto",
      "ticket_number"
    ];
    const sets = [];
    const binds = [];
    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(body, key)) {
        sets.push(`${key} = ?`);
        binds.push(body[key]);
      }
    }
    if (sets.length === 0) {
      return c.json({ success: false, error: "no fields to update" }, 400);
    }
    const sql = `UPDATE bakal_calon SET ${sets.join(", ")} WHERE nim = ?`;
    binds.push(nim);
    await c.env.DB.prepare(sql).bind(...binds).run();
    const updated = await c.env.DB.prepare(
      "SELECT * FROM bakal_calon WHERE nim = ?"
    ).bind(nim).first();
    return c.json({ success: true, result: updated || null });
  } catch (err) {
    console.error("update candidate error", String(err));
    return c.json({ success: false, error: String(err) }, { status: 500 });
  }
});
admin.post(
  "/bakal_calon/:nim/upload",
  async (c) => {
    const unauth = await requireAdmin(c);
    if (unauth) return unauth;
    try {
      const nim = c.req.param("nim");
      const existing = await c.env.DB.prepare(
        "SELECT * FROM bakal_calon WHERE nim = ?"
      ).bind(nim).first();
      if (!existing) return c.json({ success: false, error: "Not found" }, 404);
      const form = await c.req.formData();
      const MAX_FILE_SIZE2 = 10 * 1024 * 1024;
      const sanitize = (s) => s.replace(/[/\\?%*:|"<>]+/g, "_").replace(/\s+/g, "_").replace(/_+/g, "_").replace(/^_+|_+$/g, "");
      const now = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-");
      const cleanPosisi = sanitize(String(existing.posisi || "unknown"));
      const cleanNama = sanitize(String(existing.nama || "unknown"));
      const cleanNim = sanitize(String(existing.nim || "unknown"));
      const fileFields = [
        "foto",
        "ktm",
        "surat_pernyataan",
        "cv",
        "formulir_pernyataan_dukungan",
        "formulir_pendaftaran_tim_sukses",
        "mbti",
        "kelengkapan",
        "analisis_kebutuhan"
      ];
      const updates = {};
      for (const field of fileFields) {
        const entry = form.get(field);
        if (!entry) continue;
        if (entry.size > MAX_FILE_SIZE2) {
          return c.json(
            { success: false, error: `${field} terlalu besar` },
            400
          );
        }
        const extMatch = entry.name.match(/(\.[^\.]+)$/);
        const ext = extMatch ? extMatch[1] : "";
        const key = `registrations/${cleanPosisi}/${field}/${now}_${cleanNim}_${cleanNama}${ext}`;
        const ab = await entry.arrayBuffer();
        await c.env.BUCKET.put(key, ab, {
          httpMetadata: {
            contentType: entry.type || "application/octet-stream"
          }
        });
        try {
          const old = existing[field];
          if (old) await c.env.BUCKET.delete(old);
        } catch (err) {
          console.error("failed to delete old r2 object", field, String(err));
        }
        updates[field] = key;
      }
      if (Object.keys(updates).length === 0) {
        return c.json({ success: false, error: "no files uploaded" }, 400);
      }
      const sets = [];
      const binds = [];
      for (const k of Object.keys(updates)) {
        sets.push(`${k} = ?`);
        binds.push(updates[k]);
      }
      binds.push(nim);
      const sql = `UPDATE bakal_calon SET ${sets.join(", ")} WHERE nim = ?`;
      await c.env.DB.prepare(sql).bind(...binds).run();
      const updated = await c.env.DB.prepare(
        "SELECT * FROM bakal_calon WHERE nim = ?"
      ).bind(nim).first();
      return c.json({ success: true, result: updated || null });
    } catch (err) {
      console.error("upload files error", String(err));
      return c.json({ success: false, error: String(err) }, { status: 500 });
    }
  }
);
admin.get("/file", async (c) => {
  const unauth = await requireAdmin(c);
  if (unauth) return unauth;
  try {
    const key = c.req.query("key");
    if (!key) return c.text("missing key", 400);
    const obj = await c.env.BUCKET.get(key);
    if (!obj) return c.text("not found", 404);
    const body = await obj.arrayBuffer();
    const headers = {};
    if (obj.httpMetadata && obj.httpMetadata.contentType)
      headers["content-type"] = obj.httpMetadata.contentType;
    return c.body(body, 200, headers);
  } catch (err) {
    console.error("file proxy error", String(err));
    return c.json({ success: false, error: String(err) }, { status: 500 });
  }
});
admin.get("/voters", async (c) => {
  const unauth = await requireAdmin(c);
  if (unauth) return unauth;
  try {
    const search = c.req.query("search");
    const jurusan = c.req.query("jurusan");
    const kelas = c.req.query("class");
    const status = c.req.query("status");
    const where = [];
    const binds = [];
    if (search) {
      where.push(
        "(lower(name) LIKE ? OR lower(nim) LIKE ? OR lower(token) LIKE ?)"
      );
      const s = `%${search.toLowerCase()}%`;
      binds.push(s, s, s);
    }
    if (jurusan && !/all/i.test(jurusan)) {
      where.push("jurusan LIKE ?");
      binds.push(`%${jurusan}%`);
    }
    if (kelas && !/all/i.test(kelas)) {
      where.push("kelas LIKE ?");
      binds.push(`%${kelas}%`);
    }
    if (status && !/all/i.test(status)) {
      where.push("status = ?");
      binds.push(status);
    }
    const sql = `SELECT * FROM voters${where.length ? " WHERE " + where.join(" AND ") : ""} ORDER BY name`;
    const res = await c.env.DB.prepare(sql).bind(...binds).all();
    return c.json({ success: true, result: res.results || [] });
  } catch (err) {
    console.error("list voters error", String(err));
    return c.json({ success: false, error: String(err) }, { status: 500 });
  }
});
admin.post("/voters/import", async (c) => {
  const unauth = await requireAdmin(c);
  if (unauth) return unauth;
  try {
    let parseCSV = function(text2) {
      const rows2 = [];
      let cur = "";
      let inQuotes = false;
      for (let i = 0; i < text2.length; i++) {
        const ch = text2[i];
        if (ch === '"') {
          if (inQuotes && text2[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
          continue;
        }
        if (ch === "\n" && !inQuotes) {
          rows2.push(cur);
          cur = "";
          continue;
        }
        cur += ch;
      }
      if (cur) rows2.push(cur);
      const parsed = rows2.map(
        (r) => r.split(/,(?=(?:[^\"]*\"[^\"]*\")*[^\"]*$)/).map((c2) => c2.replace(/^\"|\"$/g, "").trim())
      );
      if (!parsed.length) return [];
      const headers = parsed[0].map(
        (h) => h.toLowerCase().replace(/\s+/g, "_")
      );
      return parsed.slice(1).map((cols) => {
        const obj = {};
        headers.forEach((h, i) => obj[h] = cols[i] ?? "");
        return obj;
      });
    }, buildMultiInsertSql = function(numRows) {
      const placeholders = new Array(numRows).fill(`(${upsertColumns.map(() => "?").join(", ")})`).join(", ");
      const sql = `INSERT INTO voters (${upsertColumns.join(",")}) VALUES ${placeholders} ON CONFLICT(nim) DO UPDATE SET ${[
        "external_id=excluded.external_id",
        "name=excluded.name",
        "token=excluded.token",
        "jurusan=excluded.jurusan",
        "dapil=excluded.dapil",
        "absent_number=excluded.absent_number",
        "gender=excluded.gender",
        "angkatan=excluded.angkatan",
        "kelas=excluded.kelas",
        "status=excluded.status",
        "extra=excluded.extra",
        "updated_at=CURRENT_TIMESTAMP"
      ].join(", ")};`;
      return sql;
    };
    const form = await c.req.formData();
    const file = form.get("file");
    if (!file) return c.json({ success: false, error: "no file" }, 400);
    const text = await file.text();
    const rows = parseCSV(text);
    if (!rows.length) return c.json({ success: true, inserted: 0, updated: 0 });
    let inserted = 0;
    let updated = 0;
    const diagnostics = [];
    const BATCH_SIZE = 1e3;
    const upsertColumns = [
      "external_id",
      "name",
      "token",
      "nim",
      "jurusan",
      "dapil",
      "absent_number",
      "gender",
      "angkatan",
      "pasangan",
      "mbti",
      "kelengkapan",
      "analisis_kebutuhan",
      "kelas",
      "status",
      "extra"
    ];
    let rowIndex = 0;
    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
      const batchRows = rows.slice(i, i + BATCH_SIZE);
      const batchValues = [];
      const batchNims = [];
      const batchRowIndices = [];
      for (let j = 0; j < batchRows.length; j++) {
        rowIndex++;
        const r = batchRows[j];
        const nim = String(r.nim ?? r["nim"] ?? r["NIM"] ?? "").trim();
        if (!nim) {
          diagnostics.push({ row: rowIndex, ok: false, error: "missing nim" });
          continue;
        }
        const external_id = r.id ?? r["id"] ?? null;
        const name = r.name ?? "";
        const token = r.token ?? "";
        const jurusan = r.jurusan ?? "";
        const dapil = r.dapil ?? "";
        const absent_number = String(
          r.absent ?? r["absent"] ?? r.absent_number ?? ""
        );
        const gender = r.gender ?? "";
        const angkatan = r.angkatan ?? r["angkatan"] ?? "";
        const kelas = r.kelas ?? "";
        const statusVal = r.status ?? "";
        batchValues.push(
          external_id,
          name,
          token,
          nim,
          jurusan,
          dapil,
          absent_number,
          gender,
          angkatan,
          kelas,
          statusVal,
          JSON.stringify(r)
        );
        batchNims.push(nim);
        batchRowIndices.push(rowIndex);
      }
      if (!batchNims.length) continue;
      try {
        const q = `SELECT nim FROM voters WHERE nim IN (${batchNims.map(() => "?").join(",")})`;
        const existingRes = await c.env.DB.prepare(q).bind(...batchNims).all();
        const existingSet = new Set(
          (existingRes.results || []).map((r) => String(r.nim))
        );
        const sql = buildMultiInsertSql(batchNims.length);
        await c.env.DB.prepare(sql).bind(...batchValues).run();
        for (let k = 0; k < batchNims.length; k++) {
          const nim = batchNims[k];
          const idx = batchRowIndices[k];
          if (existingSet.has(nim)) {
            updated++;
          } else {
            inserted++;
          }
          diagnostics.push({ row: idx, nim, ok: true });
        }
      } catch (err) {
        console.error("batch upsert error", String(err));
        for (let k = 0; k < batchNims.length; k++) {
          const nim = batchNims[k];
          const idx = batchRowIndices[k];
          const r = batchRows[k];
          try {
            const external_id = r.id ?? r["id"] ?? null;
            const name = r.name ?? "";
            const token = r.token ?? "";
            const jurusan = r.jurusan ?? "";
            const dapil = r.dapil ?? "";
            const absent_number = String(
              r.absent ?? r["absent"] ?? r.absent_number ?? ""
            );
            const gender = r.gender ?? "";
            const angkatan = r.angkatan ?? r["angkatan"] ?? "";
            const kelas = r.kelas ?? "";
            const statusVal = r.status ?? "";
            const upsertSql = `INSERT INTO voters (external_id,name,token,nim,jurusan,dapil,absent_number,gender,angkatan,kelas,status,extra) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(nim) DO UPDATE SET external_id=excluded.external_id, name=excluded.name, token=excluded.token, jurusan=excluded.jurusan, dapil=excluded.dapil, absent_number=excluded.absent_number, gender=excluded.gender, angkatan=excluded.angkatan, kelas=excluded.kelas, status=excluded.status, extra=excluded.extra, updated_at=CURRENT_TIMESTAMP;`;
            const exist = await c.env.DB.prepare(
              "SELECT nim FROM voters WHERE nim = ?"
            ).bind(nim).first();
            await c.env.DB.prepare(upsertSql).bind(
              external_id,
              name,
              token,
              nim,
              jurusan,
              dapil,
              absent_number,
              gender,
              angkatan,
              kelas,
              statusVal,
              JSON.stringify(r)
            ).run();
            if (exist) updated++;
            else inserted++;
            diagnostics.push({ row: idx, nim, ok: true });
          } catch (err2) {
            diagnostics.push({ row: idx, nim, ok: false, error: String(err2) });
            console.error("upsert row fallback error", String(err2));
          }
        }
      }
    }
    return c.json({ success: true, inserted, updated, diagnostics });
  } catch (err) {
    console.error("import voters error", String(err));
    return c.json({ success: false, error: String(err) }, { status: 500 });
  }
});
admin.post("/voters/reset", async (c) => {
  const unauth = await requireAdmin(c);
  if (unauth) return unauth;
  try {
    await c.env.DB.prepare("DELETE FROM voters").run();
    return c.json({ success: true });
  } catch (err) {
    console.error("reset voters error", String(err));
    return c.json({ success: false, error: String(err) }, { status: 500 });
  }
});
admin.get("/voters/count", async (c) => {
  const unauth = await requireAdmin(c);
  if (unauth) return unauth;
  try {
    const cntRes = await c.env.DB.prepare(
      "SELECT COUNT(*) as cnt FROM voters"
    ).first();
    const cnt = cntRes && cntRes.cnt || 0;
    const sample = await c.env.DB.prepare(
      "SELECT nim, name, status FROM voters ORDER BY created_at DESC LIMIT 10"
    ).all();
    return c.json({ success: true, count: cnt, sample: sample.results || [] });
  } catch (err) {
    console.error("voters count error", String(err));
    return c.json({ success: false, error: String(err) }, { status: 500 });
  }
});

export default admin;
