import React from "react";
import Tabel from "../../../components/MainWeb/Jadwal/Tabel";
import { Jadwals } from "../../../data/jadwalPrograms";

const Jadwal: React.FC = () => {
  const [activeId, setActiveId] = React.useState(Jadwals[0]?.id ?? "");
  const active = Jadwals.find((j) => j.id === activeId) ?? Jadwals[0];
  const rows = (active?.schedules ?? []).map((s, i) => ({
    id: i + 1,
    kelas: s.kelas,
    jadwal: s.jadwal,
  }));

  return (
    <div className="mx-auto mt-12 h-full items-center justify-center bg-[url('/src/react/assets/MainWeb/bg1.webp')] bg-cover bg-top bg-no-repeat px-4 py-16">
      <div className="rounded-t-xl bg-[#143b8a] px-6 pt-4 pb-2">
        <h2 className="text-2xl font-bold text-white">Data Jadwal Per Kelas</h2>
        <p className="mt-1 text-xs text-white">
          *Silakan melakukan pemilihan sesuai jam yg ditetapkan, tetapi jika ada
          kelas silakan menyesuaikan
        </p>
      </div>
      <div className="rounded-b-xl bg-white px-6 pb-6 shadow-lg">
        <div className="pt-4">
          <label className="text-sm font-medium text-[#002a45]" htmlFor="prodi">
            Program Studi
          </label>
          <select
            id="prodi"
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm md:w-1/2"
            value={active?.id}
            onChange={(e) => setActiveId(e.target.value)}
          >
            {Jadwals.map((j) => (
              <option key={j.id} value={j.id}>
                {j.name}
              </option>
            ))}
          </select>
        </div>
        <Tabel key={active?.id} data={rows} />
      </div>
    </div>
  );
};

export default Jadwal;
