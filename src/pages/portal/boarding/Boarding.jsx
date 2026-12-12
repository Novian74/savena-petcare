import { useCallback, useEffect, useRef, useState } from "react";
import {
  BedDouble, Check, ChevronRight, Clock3, Download, History, LayoutGrid, Minus, PawPrint, Plus,
  Settings, TriangleAlert,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Alert, Dialog } from "../../../shared/common";
import { downloadCsv } from "../../../shared/csv";
import { downloadFile } from "../../../shared/download";
import SaveForm from "../components/SaveForm";
import { matches, SearchInput } from "../components/SearchInput";
import { decimal, showDate } from "../dashboard/analytics";
import PatientForm from "../patients/PatientForm";
import CheckInForm from "./CheckInForm";
import "./boarding.css";

const logDate = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta",
});

function Status({ tone, children }) {
  return <span className={`boarding-status ${tone}`}><i aria-hidden="true" />{children}</span>;
}

function Occupancy({ capacity, occupied, due }) {
  const percent = capacity ? 100 * occupied / capacity : 0;
  const duePercent = capacity ? 100 * due / capacity : 0;
  return (
    <section className="panel boarding-occupancy" aria-labelledby="boarding-occupancy-title">
      <div className="boarding-panel-head">
        <h2 id="boarding-occupancy-title"><BedDouble size={18} /> Okupansi Hari Ini <strong>{occupied} / {capacity} kandang terisi</strong><small>({decimal(percent)}%)</small></h2>
        {percent > 85 && <span className="boarding-warning"><TriangleAlert size={16} /> Kapasitas terbatas</span>}
      </div>
      <div className="boarding-meter" role="progressbar" aria-label="Kandang terisi"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)}
        aria-valuetext={`${occupied} dari ${capacity} kandang terisi`}>
        <span style={{ width: `${percent - duePercent}%` }} />
        <span style={{ width: `${duePercent}%` }} />
      </div>
      <div className="boarding-legend">
        <Status tone="occupied">{occupied - due} Terisi</Status>
        <Status tone="due">{due} Jatuh Tempo</Status>
        <Status tone="available">{capacity - occupied} Tersedia</Status>
      </div>
    </section>
  );
}

function CageMap({ cages, current, today, choose, show, adjust, busy }) {
  const last = cages.at(-1);
  return (
    <section className="panel boarding-cages" aria-labelledby="boarding-cages-title">
      <div className="boarding-panel-head">
        <h2 id="boarding-cages-title"><LayoutGrid size={18} /> Peta Status Kandang</h2>
        <div className="actions boarding-cage-controls" role="group" aria-label="Kapasitas kandang">
          <button className="btn secondary" disabled={busy || cages.length < 2 || current.has(last?.id)}
            title="Kurangi kandang terakhir jika kosong" onClick={() => adjust("remove")}><Minus size={14} /> Kurangi</button>
          <span>{cages.length} unit</span>
          <button className="btn secondary" disabled={busy} onClick={() => adjust("add")}><Plus size={14} /> Tambah</button>
        </div>
      </div>
      <div className="boarding-cage-grid">
        {cages.map(({ id }) => {
          const stay = current.get(id);
          const due = stay && stay.plannedEnd <= today;
          const tone = due ? "due" : stay ? "occupied" : "available";
          const Icon = due ? Clock3 : stay ? PawPrint : Check;
          return (
            <button type="button" className={`boarding-cage ${tone}`} key={id}
              onClick={() => stay ? show(stay) : choose(id)}>
              <span className="boarding-cage-title"><strong>{id}</strong><Icon size={15} aria-hidden="true" /></span>
              <span className="boarding-cage-name">{stay?.pet || "Kosong"}</span>
              <span className="boarding-cage-bottom">
                <Status tone={tone}>{due ? "Jatuh Tempo" : stay ? "Terisi" : "Tersedia"}</Status>
                {stay && !due && <small>{stay.species}</small>}
              </span>
            </button>
          );
        })}
        <button type="button" className="boarding-cage boarding-add-cage" disabled={busy} onClick={() => adjust("add")}>
          <Plus size={19} /> Tambah Kandang
        </button>
      </div>
    </section>
  );
}

function preventiveStatus(stay) {
  if (stay.vaccine === "Sudah" && stay.deworming === "Sudah") return "Vaksin & obat cacing tercatat";
  const missing = [
    stay.vaccine === "Belum" && "Belum vaksin",
    stay.deworming === "Belum" && "Belum obat cacing",
  ].filter(Boolean);
  return missing.join(" · ") || "Belum tercatat";
}

function foodLabel(food) {
  if (food === "klinik") return "Pakan klinik";
  if (food === "sendiri") return "Pakan sendiri";
  return food || "";
}

function exportStays(stays, ongoing) {
  downloadCsv(`savena-penitipan-${ongoing ? "aktif" : "riwayat"}.csv`, [
    ["ID Penitipan", "Hewan", "Pemilik", "Spesies", "Kandang", "Status Penitipan",
      "Tanggal Masuk", "Rencana Keluar", "Tanggal Keluar", "Status Vaksin", "Obat Cacing",
      "Berat Badan (kg)", "Kondisi Hewan", "Pakan", "Tarif Kandang Harian (Rp)", "Biaya Pakan Harian (Rp)"],
    ...stays.map((stay) => [
      stay.id, stay.pet, stay.owner, stay.species, stay.cageId, ongoing ? "Sedang Berjalan" : "Selesai",
      stay.start, stay.plannedEnd, stay.actualEnd, stay.vaccine, stay.deworming,
      stay.weight, stay.condition, foodLabel(stay.food), stay.roomRate, stay.foodRate,
    ]),
  ]);
}

function StayTable({ active, finished, today, checkout, show }) {
  const [tab, setTab] = useState("active");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const ongoing = tab === "active";
  const filtered = (ongoing ? active : finished).filter((stay) => matches(stay, query, ["pet", "owner", "cageId"]));
  const displayed = expanded ? filtered : filtered.slice(0, 5);
  return (
    <section className="panel boarding-stays" aria-label="Daftar penitipan">
      <div className="boarding-panel-head boarding-table-controls">
        <div className="boarding-tabs" role="group" aria-label="Status penitipan">
          <button type="button" aria-pressed={ongoing} onClick={() => { setTab("active"); setExpanded(false); }}>Sedang Berjalan ({active.length})</button>
          <button type="button" aria-pressed={!ongoing} onClick={() => { setTab("finished"); setExpanded(false); }}>Riwayat Selesai</button>
        </div>
        <div className="actions boarding-table-actions">
          <SearchInput value={query} change={(value) => { setQuery(value); setExpanded(false); }}
            label="Cari penitipan" placeholder="Cari hewan, pemilik, atau kandang…" />
          <button className="btn secondary" type="button" disabled={!filtered.length}
            aria-label={`Ekspor CSV ${ongoing ? "penitipan aktif" : "riwayat penitipan"}`}
            onClick={() => exportStays(filtered, ongoing)}><Download size={16} /> Ekspor CSV</button>
        </div>
      </div>
      <div className="table-scroll" role="region" aria-label="Tabel penitipan" tabIndex={0}>
        <table>
          <thead><tr>
            <th scope="col">Hewan &amp; Pemilik</th>
            <th scope="col">Kandang</th>
            <th scope="col">{ongoing ? "Rencana Keluar" : "Tanggal Keluar"}</th>
            <th scope="col">Status Preventif</th>
            <th scope="col">Aksi</th>
          </tr></thead>
          <tbody>
            {displayed.map((stay) => (
              <tr key={stay.id}>
                <td><button type="button" className="text-button" onClick={() => show(stay)}>{stay.pet}</button>
                  <small>{stay.owner} · {stay.species}</small></td>
                <td>{stay.cageId}</td>
                <td>{showDate(ongoing ? stay.plannedEnd : stay.actualEnd)}
                  {ongoing && stay.plannedEnd <= today && <small><Status tone="due">{stay.plannedEnd === today ? "Hari ini" : "Terlambat"}</Status></small>}</td>
                <td><Status tone={stay.vaccine === "Sudah" && stay.deworming === "Sudah" ? "occupied" : "due"}>
                  {preventiveStatus(stay)}</Status></td>
                <td>{ongoing ? <button className="btn secondary" onClick={() => checkout(stay)}>Check-Out</button>
                  : <button className="text-button" onClick={() => show(stay)}>Detail</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!displayed.length && <p className="empty">{query ? "Tidak ada penitipan yang cocok." : "Belum ada penitipan di daftar ini."}</p>}
      </div>
      <footer className="boarding-table-footer">
        <small>Menampilkan {displayed.length} dari {filtered.length} penitipan</small>
        {filtered.length > 5 && (
          <button className="text-button" onClick={() => setExpanded(!expanded)}>
            {expanded ? "Tampilkan lebih sedikit" : "Lihat Semua Penitipan"} <ChevronRight size={15} />
          </button>
        )}
      </footer>
    </section>
  );
}

function Sanitation({ cages, logs, close, onSave }) {
  return (
    <>
      <SaveForm close={close} label="Catat Sanitasi" onSave={onSave}>
        <label className="field">Kandang
          <select name="cageId" required>
            {cages.map(({ id }) => <option key={id}>{id}</option>)}
          </select>
        </label>
        <label className="field">Catatan<textarea name="note" rows={2} maxLength={500} /></label>
      </SaveForm>
      <ul className="boarding-sanitation-log">
        {logs.map((entry) => (
          <li key={entry.id}>
            <strong>{entry.cageId}</strong> <small>{logDate.format(new Date(entry.time))} · {entry.doctor}</small>
            {entry.note && <p>{entry.note}</p>}
          </li>
        ))}
      </ul>
      {!logs.length && <p>Belum ada catatan sanitasi.</p>}
    </>
  );
}

export default function Boarding({ request, pets, owners, patientsReady, registerPatient }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [recentConsent, setRecentConsent] = useState(null);
  const [pdfRequest, setPdfRequest] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [cage, setCage] = useState("");
  const [patientId, setPatientId] = useState("");
  const [capacityBusy, setCapacityBusy] = useState(false);
  const loadVersion = useRef(0);
  const reload = useCallback(async () => {
    const version = ++loadVersion.current;
    const updated = await request("/boarding");
    if (version !== loadVersion.current) return;
    setData(updated);
    setError("");
  }, [request]);

  useEffect(() => {
    reload().catch((failure) => setError(failure.message));
  }, [reload]);

  async function mutate(path, body, message) {
    setError("");
    setNotice("");
    setRecentConsent(null);
    const result = await request(path, { method: "POST", body });
    setNotice(message);
    await reload().catch((failure) => setError(failure.message));
    return result;
  }

  async function downloadConsent(id) {
    setPdfRequest({ id, busy: true });
    try {
      const file = await request(`/boarding/stays/${encodeURIComponent(id)}/consent.pdf`, { responseType: "pdf" });
      downloadFile(`savena-persetujuan-penitipan-${id}.pdf`, file);
      setPdfRequest((current) => current?.id === id ? null : current);
    } catch {
      setPdfRequest((current) => current?.id === id
        ? { id, error: "PDF persetujuan belum bisa diunduh. Coba klik Unduh PDF lagi." } : current);
    }
  }

  async function saveCheckIn(body) {
    const { id } = await mutate("/boarding/stays", body, "Check-in penitipan tersimpan.");
    setRecentConsent(id);
    void downloadConsent(id);
  }

  function consentButton(id, className) {
    const busy = pdfRequest?.id === id && pdfRequest.busy;
    return (
      <button type="button" className={className} disabled={busy} onClick={() => downloadConsent(id)}>
        <Download size={16} /> {busy ? "Menyiapkan PDF…" : "Unduh PDF"}
      </button>
    );
  }

  async function adjust(action) {
    setCapacityBusy(true);
    try {
      await mutate("/boarding/cages", { action }, action === "add" ? "Kandang ditambahkan." : "Kapasitas dikurangi.");
    } catch (failure) {
      setError(failure.message);
    } finally {
      setCapacityBusy(false);
    }
  }

  function focusForm(id) {
    if (id) setCage(id);
    document.getElementById("boarding-patient")?.focus();
  }

  function newPatient(name) {
    const matchingOwners = owners.filter((owner) => owner.name.toLocaleLowerCase("id-ID") === name.toLocaleLowerCase("id-ID"));
    setDialog({
      kind: "patient", name: matchingOwners.length ? "" : name,
      ownerId: matchingOwners.length === 1 ? matchingOwners[0].id : undefined,
    });
  }

  const close = () => setDialog(null);
  const active = data?.stays.filter((stay) => !stay.actualEnd) || [];
  const finished = data?.stays.filter((stay) => stay.actualEnd) || [];
  const current = new Map(active.map((stay) => [stay.cageId, stay]));
  const availableCages = data?.cages.filter(({ id }) => !current.has(id)) || [];
  const petsInBoarding = new Set(active.map((stay) => stay.petId));
  const patient = petsInBoarding.has(patientId) ? undefined : pets.find((pet) => pet.id === patientId);
  const selectedCage = availableCages.some(({ id }) => id === cage) ? cage : availableCages[0]?.id || "";
  const show = (stay) => setDialog({ kind: "detail", stay });

  return (
    <section className="boarding" aria-labelledby="boarding-title">
      <header className="boarding-heading">
        <div>
          <h1 id="boarding-title">Penitipan Hewan</h1>
          <p>Pantau kapasitas kandang, check-in, dan jadwal penjemputan.</p>
        </div>
        {data && (
          <div className="actions">
            <Link className="btn secondary" to="/dokter/penitipan/pengaturan"><Settings size={17} /> Pengaturan</Link>
            <button className="btn secondary" onClick={() => setDialog({ kind: "sanitation" })}><History size={17} /> Log Sanitasi</button>
            <button className="btn primary" disabled={!patientsReady || !availableCages.length} onClick={() => focusForm()}><Plus size={17} /> Check-In Baru</button>
          </div>
        )}
      </header>
      <Alert>{error}</Alert>
      {notice && (
        <div className="success-notice">
          <span role="status"><Check size={17} /> {notice}</span>
          {recentConsent && consentButton(recentConsent, "text-button")}
        </div>
      )}
      {dialog?.kind !== "detail" && <Alert>{pdfRequest?.error}</Alert>}
      {!data && (error
        ? <button className="btn secondary" onClick={() => reload().catch((failure) => setError(failure.message))}>Coba lagi</button>
        : <p role="status">Memuat data penitipan…</p>)}
      {data && (
        <>
          <Occupancy capacity={data.cages.length} occupied={active.length}
            due={active.filter((stay) => stay.plannedEnd <= data.today).length} />
          <div className="boarding-columns">
            <CageMap cages={data.cages} current={current} today={data.today}
              choose={focusForm} show={show} adjust={adjust} busy={capacityBusy} />
            <CheckInForm pets={pets} occupied={petsInBoarding} patientsReady={patientsReady}
              patient={patient} choosePatient={setPatientId} newPatient={newPatient}
              cages={availableCages} cageId={selectedCage}
              chooseCage={setCage} today={data.today} rates={data.rates}
              onSave={saveCheckIn} />
            <StayTable active={active} finished={finished} today={data.today} show={show}
              checkout={(stay) => setDialog({ kind: "checkout", stay })} />
          </div>
        </>
      )}
      {dialog?.kind === "patient" && (
        <Dialog title="Tambah Pasien Baru" close={close}>
          <PatientForm owners={owners} initialName={dialog.name} initialOwnerId={dialog.ownerId} close={close}
            onSave={async (body) => {
              setPatientId(await registerPatient(body));
              setNotice("Pasien terdaftar. Lanjutkan check-in penitipan.");
              close();
            }} />
        </Dialog>
      )}
      {dialog?.kind === "sanitation" && (
        <Dialog title="Log Sanitasi" close={close}>
          <Sanitation cages={data.cages} logs={data.sanitation} close={close}
            onSave={(body) => mutate("/boarding/sanitation", body, "Catatan sanitasi tersimpan.")} />
        </Dialog>
      )}
      {dialog?.kind === "checkout" && (
        <Dialog title="Check-Out Penitipan" close={close}>
          <SaveForm close={close} label="Konfirmasi Check-Out" onSave={async () => {
            await mutate(`/boarding/stays/${encodeURIComponent(dialog.stay.id)}/checkout`, {}, "Check-out tersimpan.");
            close();
          }}>
            <p><strong>{dialog.stay.pet}</strong> akan dicatat keluar dari kandang {dialog.stay.cageId} pada {showDate(data.today)}.</p>
          </SaveForm>
        </Dialog>
      )}
      {dialog?.kind === "detail" && (
        <Dialog title={`Penitipan ${dialog.stay.pet}`} close={close}>
          <div className="record-detail">
            <dl>
              <div><dt>Pemilik</dt><dd>{dialog.stay.owner}</dd></div>
              <div><dt>Kandang</dt><dd>{dialog.stay.cageId}</dd></div>
              <div><dt>Tanggal masuk</dt><dd>{showDate(dialog.stay.start)}</dd></div>
              <div><dt>Rencana keluar</dt><dd>{showDate(dialog.stay.plannedEnd)}</dd></div>
              {dialog.stay.actualEnd && <div><dt>Tanggal keluar</dt><dd>{showDate(dialog.stay.actualEnd)}</dd></div>}
              <div><dt>Status preventif</dt><dd>{preventiveStatus(dialog.stay)}</dd></div>
              {dialog.stay.weight != null && <div><dt>Berat badan</dt><dd>{decimal(dialog.stay.weight, 2)} kg</dd></div>}
              {dialog.stay.condition && <div><dt>Kondisi hewan</dt><dd>{dialog.stay.condition}</dd></div>}
              <div><dt>Pakan</dt><dd>{foodLabel(dialog.stay.food) || "Belum tercatat"}</dd></div>
            </dl>
          </div>
          {dialog.stay.hasConsent && (
            <>
              <Alert>{pdfRequest?.id === dialog.stay.id && pdfRequest.error}</Alert>
              <div className="dialog-actions">{consentButton(dialog.stay.id, "btn secondary")}</div>
            </>
          )}
        </Dialog>
      )}
    </section>
  );
}
