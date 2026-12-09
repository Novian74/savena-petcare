import { useState } from "react";
import {
  Activity, ArrowRight, BellRing, CalendarDays, CircleHelp, ClipboardPlus,
  Download, Eye, FileText, PawPrint, Plus, Printer, RotateCcw, Stethoscope, TrendingUp,
} from "lucide-react";
import { IconTile } from "../../../shared/common";
import { matches, SearchInput } from "../components/SearchInput";
import {
  countsBy, decimal, exportRecords, palette, ServiceChart, showDate, showMonth, VisitChart,
} from "./analytics";

const initialMonth = "2026-11";
const labels = {
  menunggu: "Menunggu antrean",
  diperiksa: "Sedang diperiksa",
  selesai: "Selesai konsultasi",
};

function RecordsTable({ rows, show }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>ID / Tanggal</th>
            <th>Pasien & Spesies</th>
            <th>Pemilik</th>
            <th>Anamnesa & Gejala</th>
            <th>Diagnosis Dokter</th>
            <th>Terapi / Tindakan</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((visit) => (
            <tr key={visit.id}>
              <td>
                <strong>{visit.id}</strong>
                <small>{showDate(visit.date)}</small>
              </td>
              <td>
                <strong>{visit.pet}</strong>
                <small>
                  {visit.species} {visit.breed}
                </small>
              </td>
              <td>
                {visit.owner}
                <small>{visit.phone}</small>
              </td>
              <td className="table-snippet">{visit.complaint}</td>
              <td>
                <span
                  className={`diagnosis-badge diagnosis-${visit.diagnosisId || "LAIN"}`}
                >
                  {visit.diagnosis || "—"}
                </span>
              </td>
              <td className="table-snippet">{visit.treatment}</td>
              <td>
                <button
                  className="icon-button"
                  aria-label={`Lihat rekam medis ${visit.pet} ${visit.id}`}
                  onClick={() => show(visit)}
                >
                  <Eye size={18} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <p className="empty">Tidak ada rekam medis yang cocok.</p>
      )}
    </div>
  );
}

function QueuePanel({ queue, open, call, busy, seeRecords }) {
  const [expanded, setExpanded] = useState(false);
  const active = queue.some((entry) => entry.status === "diperiksa");
  const waiting = queue.some((entry) => entry.status === "menunggu");
  return (
    <section className="panel queue-panel">
      <div className="panel-heading">
        <div>
          <h2>
            Antrean Pasien{" "}
            <span className="mini-badge">
              <i /> Shift demo
            </span>
          </h2>
          <p>Ruang periksa utama</p>
        </div>
        <div className="actions">
          <button
            className="btn soft"
            onClick={() => call()}
            disabled={active || !waiting || busy}
          >
            Panggil Berikutnya
          </button>
          <button
            className="btn primary"
            onClick={() => open({ kind: "queue" })}
          >
            <Plus size={16} /> Daftar Cepat
          </button>
        </div>
      </div>
      <div className="queue-list">
        {(expanded ? queue : queue.slice(0, 3)).map((entry) => (
          <article key={entry.id} className={`queue-item ${entry.status}`}>
            <span className="queue-no">
              #{String(entry.id).padStart(2, "0")}
            </span>
            <div className="queue-details">
              <h3>
                {entry.pet}{" "}
                <span>
                  {entry.species} {entry.breed}
                </span>
              </h3>
              <span className={`queue-state ${entry.status}`}>
                {labels[entry.status]}
              </span>
              <p>{entry.complaint}</p>
              <small>
                Pemilik {entry.owner} · Masuk {entry.time} WIB
              </small>
            </div>
            <div className="queue-actions">
              {entry.status === "diperiksa" && (
                <button
                  className="btn primary"
                  onClick={() => open({ kind: "record", queue: entry })}
                >
                  <ClipboardPlus size={15} /> Input Ambulator
                </button>
              )}
              {entry.status === "menunggu" && (
                <button
                  className="btn soft"
                  disabled={active || busy}
                  onClick={() => call(entry.id)}
                >
                  <BellRing size={15} /> Panggil Masuk
                </button>
              )}
              {entry.status === "selesai" && entry.recordId && (
                <button
                  className="btn soft"
                  onClick={() =>
                    open({ kind: "record-by-id", id: entry.recordId })
                  }
                >
                  <FileText size={15} /> Lihat Catatan
                </button>
              )}
              <button
                className="text-button"
                onClick={() => seeRecords(entry.petId)}
              >
                Lihat Histori Rekam
              </button>
            </div>
          </article>
        ))}
      </div>
      {!queue.length && (
        <p className="empty">Belum ada pasien dalam antrean.</p>
      )}
      <div className="queue-bottom">
        <small>
          Menampilkan {expanded ? queue.length : Math.min(queue.length, 3)} dari{" "}
          {queue.length} antrean
        </small>
        {queue.length > 3 && (
          <button
            className="text-button"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "Ringkas antrean" : "Buka semua antrean"}{" "}
            <ArrowRight size={15} />
          </button>
        )}
      </div>
    </section>
  );
}

export default function Dashboard({ data, open, call, calling, logFilter, seeRecords }) {
  const [month, setMonth] = useState(initialMonth);
  const [species, setSpecies] = useState("");
  const [search, setSearch] = useState("");
  const months = [
    ...new Set([
      initialMonth,
      ...data.records.map((record) => record.date.slice(0, 7)),
    ]),
  ]
    .sort()
    .reverse();
  const pets = data.pets.filter((pet) => !species || pet.species === species);
  const records = data.records.filter(
    (visit) =>
      visit.date.startsWith(month) && (!species || visit.species === species),
  );
  const diagnoses = countsBy(records, "category");
  const firstSpecies = countsBy(pets, "species").slice(0, 3);
  const followUp = records.filter(
    (record) => record.type === "Kontrol / Booster",
  ).length;
  const average = (key) =>
    records.length
      ? decimal(
          records.reduce((total, item) => total + item[key], 0) /
            records.length,
        )
      : "—";
  const [logExpanded, setLogExpanded] = useState(false);
  const relatedPet = data.pets.find((pet) => pet.id === logFilter);
  const allRecords = logExpanded || Boolean(logFilter);
  const logRecords = allRecords ? data.records : records;
  const recordsMatching = logRecords.filter(
    (visit) =>
      (!logFilter || visit.petId === logFilter) &&
      matches(visit, search, ["id", "pet", "owner", "diagnosis"]),
  );
  const latestDay = countsBy(records, "date")[0];
  const stats = [
    {
      label: "Total Pasien Terdaftar",
      value: decimal(pets.length),
      desc: "Pasien unik dalam basis data demo",
      icon: ClipboardPlus,
      footer:
        firstSpecies
          .map(([label, count]) => `${count} ${label}`)
          .join("  ·  ") || "Belum ada pasien",
    },
    {
      label: "Kunjungan Bulan Ini",
      value: decimal(records.length),
      desc: "Pemeriksaan dan layanan tercatat",
      icon: Stethoscope,
      tone: "cyan",
      footer: showMonth(month),
    },
    {
      label: "Rasio Kunjungan Ulang",
      value: records.length
        ? `${decimal((100 * followUp) / records.length)}%`
        : "—",
      desc: "Proporsi kontrol dan booster",
      icon: RotateCcw,
      tone: "amber",
      footer: `${followUp} kunjungan kontrol`,
    },
    {
      label: "Fisiologis Rata-rata",
      value: records.length ? `${average("temperature")}°C` : "—",
      desc: "Suhu pada kunjungan tercatat",
      icon: Activity,
      suffix: records.length ? `/ ${average("weight")} kg` : "",
      footer: "Rata-rata berat dan suhu demo",
    },
  ];
  return (
    <>
      <div className="dashboard-heading">
        <div>
          <h1>Ringkasan Klinik</h1>
          <p>
            Pantau tren pasien, diagnosis, kunjungan ambulator, dan antrean
            SAVENA PETCARE Gedangan.
          </p>
        </div>
        <div
          className="dashboard-filters"
          role="group"
          aria-label="Filter dan ekspor laporan"
        >
          <label>
            <CalendarDays size={17} aria-hidden="true" />
            <select
              aria-label="Bulan laporan"
              value={month}
              onChange={(event) => setMonth(event.target.value)}
            >
              {months.map((value) => (
                <option key={value} value={value}>
                  {showMonth(value)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <PawPrint size={17} aria-hidden="true" />
            <select
              aria-label="Spesies"
              value={species}
              onChange={(event) => setSpecies(event.target.value)}
            >
              <option value="">Semua Spesies</option>
              {countsBy(data.pets, "species").map(([name]) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <button
            className="btn primary"
            onClick={() => exportRecords(records)}
          >
            <Download size={16} /> Ekspor Rekap (CSV)
          </button>
        </div>
      </div>
      <div className="stats-grid">
        {stats.map(({ label, value, desc, footer, icon, tone, suffix }) => (
          <article className="panel stat-card" key={label}>
            <div>
              <span>{label}</span>
              <IconTile icon={icon} tone={tone || "blue"} />
            </div>
            <strong>
              {value} {suffix && <small>{suffix}</small>}
            </strong>
            <p>{desc}</p>
            <footer>{footer}</footer>
          </article>
        ))}
      </div>
      <div className="analytics-grid">
        <section className="panel trend-panel">
          <div className="panel-heading">
            <div>
              <h2>Tren Kunjungan Harian & Beban Pasien</h2>
              <p>Volume kunjungan per dua hari berdasarkan jenis pemeriksaan</p>
            </div>
            <span className="month-tag">{showMonth(month)}</span>
          </div>
          <div className="chart-key">
            <span>
              <i /> Kunjungan lainnya
            </span>
            <span>
              <i /> Kontrol / booster
            </span>
          </div>
          <VisitChart records={records} month={month} />
          <div className="chart-callout">
            <TrendingUp size={19} />
            <div>
              {latestDay ? (
                <>
                  Hari tersibuk tercatat pada <b>{showDate(latestDay[0])}</b>{" "}
                  dengan <b>{latestDay[1]} kunjungan</b>.
                </>
              ) : (
                "Tidak ada kunjungan pada filter ini."
              )}
              <a className="text-button" href="#rekam-medis">
                Detail log kunjungan
              </a>
            </div>
          </div>
        </section>
        <section className="panel diagnoses-panel">
          <div className="panel-heading">
            <div>
              <h2>Kategori Diagnosis Teratas</h2>
              <p>Distribusi hasil pemeriksaan pasien</p>
            </div>
            <Activity size={19} />
          </div>
          <div className="diagnoses-list">
            {diagnoses.map(([label, count], index) => {
              const percent = Math.round((100 * count) / records.length);
              return (
                <div
                  key={label}
                  className="diagnosis-row"
                  style={{ "--series": palette[index % palette.length] }}
                >
                  <div>
                    <span>
                      <i />
                      {label}
                    </span>
                    <b>
                      {percent}% <small>({count})</small>
                    </b>
                  </div>
                  <div className="progress-track">
                    <span style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
            {!diagnoses.length && <p className="empty">Belum ada diagnosis.</p>}
          </div>
          <footer>
            Total kasus terdata <strong>{records.length} Rekam Medis</strong>
          </footer>
        </section>
      </div>
      <div className="secondary-grid">
        <section className="panel services-panel">
          <div className="panel-heading">
            <div>
              <h2>Proporsi Jenis Layanan</h2>
              <p>Perbandingan layanan pada filter pilihan</p>
            </div>
            <CircleHelp size={19} />
          </div>
          <ServiceChart records={records} />
        </section>
        <QueuePanel
          queue={data.queue}
          open={open}
          call={call}
          busy={calling}
          seeRecords={seeRecords}
        />
      </div>
      <section className="panel log-panel" id="rekam-medis">
        <div className="panel-heading">
          <div>
            <h2>
              {relatedPet
                ? `Riwayat Rekam Medis · ${relatedPet.name}`
                : "Log Rekam Medis (Ambulator Terakhir)"}
            </h2>
            <p>Riwayat pemeriksaan, diagnosis, dan tindakan.</p>
          </div>
          <div className="actions">
            <SearchInput
              value={search}
              change={setSearch}
              placeholder="Cari pasien, pemilik, atau ID…"
            />
            <button
              className="btn primary"
              onClick={() =>
                open({
                  kind: "record",
                  petId: logFilter,
                  date: month === initialMonth ? "2026-11-28" : `${month}-01`,
                })
              }
            >
              <Plus size={16} /> Entri Rekam Medis Baru
            </button>
          </div>
        </div>
        <RecordsTable
          rows={
            allRecords || search ? recordsMatching : recordsMatching.slice(0, 3)
          }
          show={(record) => open({ kind: "detail", record })}
        />
        <div className="log-footer">
          <button
            type="button"
            className="text-button"
            onClick={() => {
              if (logFilter) seeRecords("");
              else setLogExpanded(!logExpanded);
            }}
          >
            {logFilter
              ? "Tampilkan semua pasien"
              : logExpanded
                ? "Tampilkan tiga catatan terakhir"
                : "Buka semua rekam medis"}{" "}
            <ArrowRight size={15} />
          </button>
          <button className="btn soft" onClick={() => window.print()}>
            <Printer size={16} /> Cetak Ringkasan (PDF)
          </button>
        </div>
      </section>
    </>
  );
}
