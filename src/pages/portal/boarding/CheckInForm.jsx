import { useState } from "react";
import { ClipboardPlus } from "lucide-react";
import { boardingDays } from "../../../../clinic.js";
import { Alert } from "../../../shared/common";
import PatientPicker from "./PatientPicker";

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency", currency: "IDR", maximumFractionDigits: 0,
});

function PreventiveChoice({ title, name }) {
  return (
    <fieldset className="boarding-choice">
      <legend>{title}</legend>
      <div>
        {["Sudah", "Belum"].map((value) => (
          <label key={value}><input type="radio" name={name} value={value} required /> {value}</label>
        ))}
      </div>
    </fieldset>
  );
}

export default function CheckInForm({
  pets, occupied, patientsReady, patient, choosePatient, newPatient,
  cages, cageId, chooseCage, today, rates, onSave,
}) {
  const [start, setStart] = useState(today);
  const [plannedEnd, setPlannedEnd] = useState(() =>
    new Date(Date.parse(today) + 86_400_000).toISOString().slice(0, 10),
  );
  const [food, setFood] = useState("sendiri");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const days = boardingDays(start, plannedEnd);
  const foodRate = food === "klinik" ? rates.clinicFood : 0;
  const estimate = days >= 0 ? rupiah.format(Math.max(1, days) * (rates.room + foodRate)) : "—";

  async function submit(event) {
    event.preventDefault();
    if (busy || !patient) return;
    setBusy(true);
    setError("");
    const form = event.currentTarget;
    try {
      const body = Object.fromEntries(new FormData(form));
      await onSave({ ...body, petId: patient.id, accepted: body.accepted === "on" });
      choosePatient("");
      form.reset();
      setFood("sendiri");
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel boarding-checkin" aria-labelledby="boarding-checkin-title">
      <h2 id="boarding-checkin-title"><ClipboardPlus size={19} /> Check-In Penitipan Baru</h2>
      <form className="clinic-form" onSubmit={submit}>
        <PatientPicker pets={pets} occupied={occupied} patient={patient} onSelect={choosePatient}
          onCreate={newPatient} disabled={busy || !patientsReady} />
        <label className="field">
          <span className="boarding-label-row">Nomor Kandang <small>{cages.length} tersedia</small></span>
          <select name="cageId" required value={cageId} onChange={(event) => chooseCage(event.target.value)}>
            <option value="" disabled>Pilih kandang tersedia…</option>
            {cages.map(({ id }) => <option key={id} value={id}>{id}</option>)}
          </select>
        </label>
        <div className="form-grid boarding-dates">
          <label className="field">
            Tanggal Masuk
            <input type="date" name="start" max={today} value={start}
              onChange={(event) => {
                const value = event.target.value;
                setStart(value);
                if (plannedEnd < value) setPlannedEnd(value);
              }} required />
          </label>
          <label className="field">
            Rencana Keluar
            <input type="date" name="plannedEnd" min={start} value={plannedEnd}
              onChange={(event) => setPlannedEnd(event.target.value)} required />
          </label>
        </div>
        <p className="boarding-duration">{days >= 0 ? `Durasi ${days} hari` : "Pilih rentang tanggal"}</p>
        <div className="form-grid">
          <PreventiveChoice title="Status Vaksin" name="vaccine" />
          <PreventiveChoice title="Obat Cacing" name="deworming" />
        </div>
        <label className="field">
          Berat badan (kg, opsional)
          <input name="weight" type="number" min="0.01" max="999" step="0.01" inputMode="decimal" />
        </label>
        <label className="field">
          Kondisi hewan (opsional)
          <textarea name="condition" rows={2} maxLength={500}
            placeholder="Kondisi umum, kutu, birahi, kehamilan, atau perilaku" />
        </label>
        <fieldset className="boarding-choice boarding-food">
          <legend>Opsi Pakan Harian</legend>
          <label>
            <input type="radio" name="food" value="sendiri" checked={food === "sendiri"}
              onChange={(event) => setFood(event.target.value)} />
            <span>Bawa pakan sendiri<small>Tanpa biaya pakan</small></span>
          </label>
          <label>
            <input type="radio" name="food" value="klinik" checked={food === "klinik"}
              onChange={(event) => setFood(event.target.value)} />
            <span>Pakan klinik<small>+ {rupiah.format(rates.clinicFood)} per hari</small></span>
          </label>
        </fieldset>
        <label className="boarding-consent">
          <input type="checkbox" name="accepted" required />
          <span>Pemilik menyetujui ketentuan penitipan.</span>
        </label>
        <div className="boarding-estimate">
          <div>Estimasi Biaya<small>{foodRate ? "Penitipan + pakan klinik" : "Penitipan"}</small></div>
          <strong>{estimate}</strong>
        </div>
        <Alert>{error}</Alert>
        <button className="btn primary" type="submit" disabled={busy || !patient || !cages.length || !(days >= 0)}>
          {busy ? "Menyimpan…" : "Simpan Check-In Penitipan"}
        </button>
        <p className="boarding-download-note">PDF persetujuan diunduh setelah check-in tersimpan.</p>
      </form>
    </section>
  );
}
