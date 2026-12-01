// @ts-nocheck
// Dipulihkan dari hasil build Des 2025 (dist/pemira/index.js) karena source asli hilang.
// TODO: tambahin tipe TypeScript & benerin celah keamanan (lihat REKONSTRUKSI.md).
import { Hono } from "hono";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const registrations = new Hono();
registrations.post(
  "/",
  async (c) => {
    try {
      const form = await c.req.formData();
      const getText = (name) => {
        const v = form.get(name);
        return v === null ? "" : String(v);
      };
      const posisi = getText("posisi");
      const nama = getText("nama");
      const nim = getText("nim");
      const kelas = getText("kelas");
      const jurusan = getText("jurusan");
      const dapil = getText("dapil");
      const visi = getText("visi");
      const misi = getText("misi");
      const program_kerja = getText("program_kerja");
      const link_video = getText("link_video");
      async function uploadFile(fieldName) {
        const entry = form.get(fieldName);
        if (!entry) return "";
        if (entry.size > MAX_FILE_SIZE) {
          throw {
            status: 400,
            message: `${fieldName} terlalu besar (maks ${MAX_FILE_SIZE} bytes)`
          };
        }
        const sanitize = (s) => s.replace(/[/\\?%*:|"<>]+/g, "_").replace(/\s+/g, "_").replace(/_+/g, "_").replace(/^_+|_+$/g, "");
        const cleanPosisi = sanitize(posisi || "unknown");
        const cleanNama = sanitize(nama || "unknown");
        const extMatch = entry.name.match(/(\.[^\.]+)$/);
        const ext = extMatch ? extMatch[1] : "";
        const key = `registrations/${cleanPosisi}/${cleanNama}/${fieldName}${ext}`;
        const ab = await entry.arrayBuffer();
        await c.env.BUCKET.put(key, ab, {
          httpMetadata: {
            contentType: entry.type || "application/octet-stream"
          }
        });
        return key;
      }
      const ktmKey = await uploadFile("ktm");
      const suratKey = await uploadFile("surat_pernyataan");
      const cvKey = await uploadFile("cv");
      const dukunganKey = await uploadFile("formulir_pernyataan_dukungan");
      const timKey = await uploadFile("formulir_pendaftaran_tim_sukses");
      const fotoKey = await uploadFile("foto");
      const mbtiKey = await uploadFile("mbti");
      const kelengkapanKey = await uploadFile("kelengkapan");
      const analisisKey = await uploadFile("analisis_kebutuhan");
      try {
        const existing = await c.env.DB.prepare(
          "SELECT nim FROM bakal_calon WHERE nim = ? LIMIT 1"
        ).bind(nim).first();
        if (existing && existing.nim) {
          return new Response(
            JSON.stringify({ success: false, error: "NIM already registered" }),
            { status: 409, headers: { "content-type": "application/json" } }
          );
        }
      } catch (err) {
        console.error("dup check error", String(err));
        throw err;
      }
      const sql = `INSERT INTO bakal_calon (
      posisi, nama, nim, kelas, jurusan, dapil, visi, misi, program_kerja,
      pasangan, ktm, mbti, kelengkapan, analisis_kebutuhan,
      surat_pernyataan, cv, formulir_pernyataan_dukungan,
      formulir_pendaftaran_tim_sukses, link_video, foto, is_verified
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
      const stmt = c.env.DB.prepare(sql);
      const res = await stmt.bind(
        posisi,
        nama,
        nim,
        kelas,
        jurusan,
        dapil,
        visi,
        misi,
        program_kerja,
        getText("pasangan"),
        ktmKey,
        mbtiKey,
        kelengkapanKey,
        analisisKey,
        suratKey,
        cvKey,
        dukunganKey,
        timKey,
        link_video,
        fotoKey,
        0
      ).run();
      return c.json({ success: true, result: res }, 200);
    } catch (err) {
      console.error("/api/registrations error:", String(err));
      const e = err;
      if (e && e.status) {
        return new Response(
          JSON.stringify({ success: false, error: e.message || "Bad Request" }),
          {
            status: e.status,
            headers: { "content-type": "application/json" }
          }
        );
      }
      return new Response(
        JSON.stringify({ success: false, error: String(err) }),
        {
          status: 500,
          headers: { "content-type": "application/json" }
        }
      );
    }
  }
);
registrations.get(
  "/bakal_calon",
  async (c) => {
    try {
      const res = await c.env.DB.prepare(
        "SELECT * FROM bakal_calon WHERE is_verified = 1 AND ticket_number IS NOT NULL ORDER BY ticket_number, nama"
      ).all();
      return c.json({ success: true, result: res.results || [] });
    } catch (err) {
      console.error("/api/daftar/bakal_calon error:", String(err));
      return new Response(
        JSON.stringify({ success: false, error: String(err) }),
        { status: 500, headers: { "content-type": "application/json" } }
      );
    }
  }
);
registrations.get(
  "/file",
  async (c) => {
    try {
      const key = c.req.query("key");
      if (!key) return c.text("missing key", 400);
      const obj = await c.env.BUCKET.get(key);
      if (!obj) return c.text("not found", 404);
      const headers = {};
      if (obj.httpMetadata && obj.httpMetadata.contentType)
        headers["content-type"] = obj.httpMetadata.contentType;
      headers["cache-control"] = "public, max-age=3600";
      const body = await obj.arrayBuffer();
      return c.body(body, 200, headers);
    } catch (err) {
      console.error("/api/daftar/file error", String(err));
      return new Response(
        JSON.stringify({ success: false, error: String(err) }),
        {
          status: 500,
          headers: { "content-type": "application/json" }
        }
      );
    }
  }
);

export default registrations;
