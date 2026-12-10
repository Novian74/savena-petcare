import { useState } from "react";
import { ClipboardPlus } from "lucide-react";
import { boardingDays, boardingRates } from "../../../../clinic.js";
import { Alert } from "../../../shared/common";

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

export default function CheckInForm({ pets, cages, cageId, chooseCage, today, onSave }) {
  const [start, setStart] = useState(today);
  const [plannedEnd, setPlannedEnd] = useState(() =>
    new Date(Date.parse(today) + 86_400_000).toISOString().slice(0, 10),
  );
  const [food, setFood] = useState("sendiri");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const days = boardingDays(start, plannedEnd);
  const foodRate = food === "klinik" ? boardingRates.clinicFood : 0;
  const estimate = days >= 0 ? rupiah.format(Math.max(1, days) * (boardingRates.room + foodRate)) : "—";

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const form = event.currentTarget;
    try {
      const body = Object.fromEntries(new FormData(form));
      await onSave({ ...body, accepted: body.accepted === "on" });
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
        <label className="field">
          Pasien (Hewan / Pemilik)
          <select id="boarding-patient" name="petId" required defaultValue="">
            <option value="" disabled>{pets.length ? "Pilih pasien terdaftar…" : "Tidak ada pasien yang tersedia"}</option>
            {pets.map((pet) => <option key={pet.id} value={pet.id}>{pet.name} · {pet.owner}</option>)}
          </select>
        </label>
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
            <span>Pakan klinik<small>+ {rupiah.format(boardingRates.clinicFood)} per hari</small></span>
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
        <button className="btn primary" type="submit" disabled={busy || !pets.length || !cages.length || !(days >= 0)}>
          {busy ? "Menyimpan…" : "Simpan Check-In Penitipan"}
        </button>
      </form>
    </section>
  );
}
