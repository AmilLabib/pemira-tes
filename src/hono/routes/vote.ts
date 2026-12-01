// @ts-nocheck
// Dipulihkan dari hasil build Des 2025 (dist/pemira/index.js) karena source asli hilang.
// TODO: tambahin tipe TypeScript & benerin celah keamanan (lihat REKONSTRUKSI.md).
import { Hono } from "hono";

const vote = new Hono();
vote.post("/me", async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const nim = (body.nim || "").toString().trim();
    if (!nim) return c.json({ success: false, error: "missing nim" }, 400);
    const row = await c.env.DB.prepare(
      "SELECT * FROM voters WHERE lower(nim) = lower(?) LIMIT 1"
    ).bind(nim).first();
    if (!row) return c.json({ success: false, error: "voter not found" }, 404);
    const safe = { ...row };
    if (safe.token) delete safe.token;
    return c.json({ success: true, voter: safe });
  } catch (err) {
    console.error("/api/vote/me error", String(err));
    return c.json({ success: false, error: String(err) }, { status: 500 });
  }
});
vote.get(
  "/summary/unvoted_by_class",
  async (c) => {
    try {
      const stmt = `
      SELECT kelas as kelas, COUNT(*) AS total
      FROM voters
      WHERE (status IS NULL OR lower(status) <> 'voted') AND (kelas IS NOT NULL AND kelas <> '')
      GROUP BY kelas
      UNION ALL
      SELECT json_extract(extra, '$.kelas') AS kelas, COUNT(*) AS total
      FROM voters
      WHERE (status IS NULL OR lower(status) <> 'voted') AND extra IS NOT NULL AND json_extract(extra, '$.kelas') IS NOT NULL AND json_extract(extra, '$.kelas') <> ''
      GROUP BY json_extract(extra, '$.kelas')
    `;
      const rows = await c.env.DB.prepare(stmt).all();
      const agg = {};
      for (const r of rows.results) {
        const k = String(r.kelas ?? "").trim();
        if (!k) continue;
        agg[k] = (agg[k] ?? 0) + Number(r.total ?? 0);
      }
      const data = Object.entries(agg).map(([kelas, total]) => ({ kelas, total })).filter((x) => x.total > 0);
      return c.json({ success: true, data });
    } catch (err) {
      console.error("/api/vote/summary/unvoted_by_class error", String(err));
      return c.json({ success: false, error: String(err) }, { status: 500 });
    }
  }
);
vote.post("/login", async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const nim = (body.nim || "").toString().trim();
    const token = (body.token || "").toString().trim();
    if (!nim || !token) {
      return c.json({ success: false, error: "missing nim or token" }, 400);
    }
    const row = await c.env.DB.prepare(
      "SELECT nim, name, jurusan, kelas, angkatan, status, token FROM voters WHERE lower(nim) = lower(?) LIMIT 1"
    ).bind(nim).first();
    if (!row)
      return c.json({ success: false, error: "invalid credentials" }, 401);
    const storedToken = String(row.token || "").trim();
    if (storedToken !== token) {
      return c.json({ success: false, error: "invalid credentials" }, 401);
    }
    const voter = {
      nim: row.nim,
      name: row.name,
      jurusan: row.jurusan,
      kelas: row.kelas,
      angkatan: row.angkatan,
      status: row.status
    };
    return c.json({ success: true, voter });
  } catch (err) {
    console.error("vote login error", String(err));
    return c.json({ success: false, error: String(err) }, { status: 500 });
  }
});
vote.post("/submit", async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const nim = (body.nim || "").toString().trim();
    const presma = body.presma;
    const dpm = body.dpm;
    if (!nim) return c.json({ success: false, error: "missing nim" }, 400);
    const row = await c.env.DB.prepare(
      "SELECT nim, status, has_voted, extra FROM voters WHERE lower(nim) = lower(?) LIMIT 1"
    ).bind(nim).first();
    if (!row) return c.json({ success: false, error: "voter not found" }, 404);
    const already = row.has_voted === 1 || String(row.status || "").toLowerCase() === "voted";
    if (already) {
      return c.json({ success: false, error: "already_voted" }, 409);
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    let updated = false;
    try {
      await c.env.DB.prepare(
        "UPDATE voters SET presmawapresma_voted = ?, dpm_voted = ?, status = ?, has_voted = 1, voted_at = ? WHERE lower(nim) = lower(?)"
      ).bind(
        presma == null ? null : String(presma),
        dpm == null ? null : String(dpm),
        "Voted",
        now,
        nim
      ).run();
      updated = true;
    } catch (e) {
    }
    if (!updated) {
      let extraObj = {};
      try {
        extraObj = row.extra ? JSON.parse(row.extra) : {};
      } catch (e) {
        extraObj = {};
      }
      extraObj.presmawapresma_voted = presma == null ? null : presma;
      extraObj.dpm_voted = dpm == null ? null : dpm;
      await c.env.DB.prepare(
        "UPDATE voters SET extra = ?, status = ?, has_voted = 1, voted_at = ? WHERE lower(nim) = lower(?)"
      ).bind(JSON.stringify(extraObj), "Voted", now, nim).run();
    }
    return c.json({ success: true, nim });
  } catch (err) {
    console.error("/api/vote/submit error", String(err));
    return c.json({ success: false, error: String(err) }, { status: 500 });
  }
});
vote.get(
  "/onsite_count",
  async (c) => {
    try {
      const row = await c.env.DB.prepare(
        "SELECT COUNT(*) as total_voted FROM voters WHERE status = 'Voted'"
      ).first();
      const total = row ? Number(row.total_voted ?? 0) : 0;
      return c.json({
        success: true,
        total_voted: Number.isFinite(total) ? total : 0
      });
    } catch (err) {
      console.error("/api/vote/onsite_count error", String(err));
      return c.json({ success: false, error: String(err) }, { status: 500 });
    }
  }
);
vote.get(
  "/summary/presma",
  async (c) => {
    try {
      const stmt = `
  SELECT presmawapresma_voted AS candidate, COUNT(*) AS total
  FROM voters
  WHERE status = 'Voted' AND presmawapresma_voted IS NOT NULL AND presmawapresma_voted <> '' AND presmawapresma_voted <> '0'
      GROUP BY presmawapresma_voted
      UNION ALL
      SELECT json_extract(extra, '$.presmawapresma_voted') AS candidate, COUNT(*) AS total
      FROM voters
  WHERE status = 'Voted' AND extra IS NOT NULL AND json_extract(extra, '$.presmawapresma_voted') IS NOT NULL AND json_extract(extra, '$.presmawapresma_voted') <> '' AND json_extract(extra, '$.presmawapresma_voted') <> '0'
      GROUP BY json_extract(extra, '$.presmawapresma_voted')
    `;
      const rows = await c.env.DB.prepare(stmt).all();
      const map = {};
      for (const r of rows.results) {
        const key = String(r.candidate ?? "").trim();
        if (!key) continue;
        map[key] = (map[key] ?? 0) + Number(r.total ?? 0);
      }
      const data = Object.entries(map).map(([candidate, total]) => ({
        candidate,
        total
      }));
      return c.json({ success: true, data });
    } catch (err) {
      console.error("/api/vote/summary/presma error", String(err));
      return c.json({ success: false, error: String(err) }, { status: 500 });
    }
  }
);
vote.get(
  "/summary/dpm",
  async (c) => {
    try {
      const stmt = `
      SELECT dapil AS dapil, dpm_voted AS candidate, COUNT(*) AS total
      FROM voters
      WHERE status = 'Voted' AND dpm_voted IS NOT NULL AND dpm_voted <> '' AND dpm_voted <> '0'
      GROUP BY dapil, dpm_voted
      UNION ALL
      SELECT 
        COALESCE(dapil, json_extract(extra, '$.dapil')) AS dapil,
        json_extract(extra, '$.dpm_voted') AS candidate,
        COUNT(*) AS total
      FROM voters
      WHERE status = 'Voted' AND extra IS NOT NULL AND json_extract(extra, '$.dpm_voted') IS NOT NULL AND json_extract(extra, '$.dpm_voted') <> '' AND json_extract(extra, '$.dpm_voted') <> '0'
      GROUP BY COALESCE(dapil, json_extract(extra, '$.dapil')), json_extract(extra, '$.dpm_voted')
    `;
      const rows = await c.env.DB.prepare(stmt).all();
      const map = {};
      for (const r of rows.results) {
        const dapil = String(r.dapil ?? "").trim();
        const candidate = String(r.candidate ?? "").trim();
        if (!candidate) continue;
        const key = `${dapil}||${candidate}`;
        const prev = map[key];
        const total = Number(r.total ?? 0);
        if (prev) prev.total += total;
        else map[key] = { dapil, candidate, total };
      }
      const data = Object.values(map);
      return c.json({ success: true, data });
    } catch (err) {
      console.error("/api/vote/summary/dpm error", String(err));
      return c.json({ success: false, error: String(err) }, { status: 500 });
    }
  }
);

export default vote;
