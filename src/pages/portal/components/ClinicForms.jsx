import SaveForm from "./SaveForm";
import { decimal, showDate, visitTypes } from "../dashboard/analytics";

function PetSelect({ pets, preselected, locked = false }) {
  const selected = pets.find((pet) => pet.id === preselected);
  if (locked && selected)
    return (
      <label className="field">
        Pasien
        <input value={`${selected.name} · ${selected.owner}`} readOnly />
        <input type="hidden" name="petId" value={selected.id} />
      </label>
    );
  return (
    <label className="field">
      Pasien
      <select name="petId" required defaultValue={preselected || ""}>
        <option value="" disabled>
          Pilih pasien
        </option>
        {pets.map((pet) => (
          <option key={pet.id} value={pet.id}>
            {pet.name} · {pet.species} · {pet.owner}
          </option>
        ))}
      </select>
    </label>
  );
}

export function QueueForm({ pets, onSave, close }) {
  return (
    <SaveForm close={close} onSave={onSave} label="Masukkan antrean">
      <PetSelect pets={pets} />
      <label className="field">
        Tujuan kunjungan
        <textarea name="complaint" required rows="3" maxLength={500} />
      </label>
    </SaveForm>
  );
}

export function VitalFields({ required = false }) {
  return (
    <>
      <label className="field">
        Berat badan (kg)
        <input name="weight" type="number" min="0.01" max="999" step="0.01"
          inputMode="decimal" required={required} />
      </label>
      <label className="field">
        Suhu (°C)
        <input name="temperature" type="number" min="35" max="42" step="0.01"
          inputMode="decimal" required={required} />
      </label>
    </>
  );
}

export function RecordForm({ pets, diagnoses, options, onSave, close }) {
  const queue = options.queue;
  return (
    <SaveForm
      close={close}
      onSave={onSave}
      label="Simpan rekam medis"
      transform={(data) => ({
        ...data,
        weight: Number(data.weight),
        temperature: Number(data.temperature),
        ...(queue && { queueId: queue.id }),
      })}
    >
      <PetSelect
        pets={pets}
        preselected={queue?.petId || options.petId}
        locked={Boolean(queue)}
      />
      <div className="form-grid">
        <label className="field">
          Tanggal kunjungan
          <input
            type="date"
            name="date"
            required
            defaultValue={options.date || "2026-11-28"}
          />
        </label>
        <label className="field">
          Jenis kunjungan
          <select name="type">
            {visitTypes.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </label>
        <VitalFields required />
      </div>
      <label className="field">
        Anamnesa & gejala
        <textarea
          name="complaint"
          defaultValue={queue?.complaint || ""}
          rows="2"
          maxLength={1000}
          required
        />
      </label>
      <label className="field">
        Diagnosis
        <select name="diagnosisId" defaultValue="" required>
          <option value="" disabled>
            Pilih diagnosis demo
          </option>
          {diagnoses.map((diagnosis) => (
            <option key={diagnosis.id} value={diagnosis.id}>
              {diagnosis.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        Terapi atau tindakan
        <textarea name="treatment" rows="2" maxLength={1000} required />
      </label>
      <label className="field">
        Catatan obat jika ada
        <input name="medication" maxLength={1000} />
      </label>
    </SaveForm>
  );
}

export function RecordDetail({ visit }) {
  return (
    <div className="record-detail">
      <p className="muted">
        {visit.id} · {showDate(visit.date)}
      </p>
      <dl>
        <div>
          <dt>Pasien</dt>
          <dd>
            {visit.pet} · {visit.species}
          </dd>
        </div>
        <div>
          <dt>Pemilik</dt>
          <dd>{visit.owner}</dd>
        </div>
        <div>
          <dt>Jenis kunjungan</dt>
          <dd>{visit.type}</dd>
        </div>
        <div>
          <dt>Berat / suhu</dt>
          <dd>
            {visit.weight == null ? "—" : `${decimal(visit.weight, 2)} kg`}
            {" / "}
            {visit.temperature == null ? "—" : `${decimal(visit.temperature, 2)} °C`}
          </dd>
        </div>
        <div>
          <dt>Anamnesa</dt>
          <dd>{visit.complaint}</dd>
        </div>
        <div>
          <dt>Diagnosis</dt>
          <dd>{visit.diagnosis || "—"}</dd>
        </div>
        <div>
          <dt>Tindakan</dt>
          <dd>{visit.treatment || "—"}</dd>
        </div>
        <div>
          <dt>Catatan obat</dt>
          <dd>{visit.medication || "—"}</dd>
        </div>
      </dl>
      <div className="dialog-actions">
        <button
          className="btn primary"
          type="button"
          onClick={() => window.print()}
        >
          Cetak rekam medis
        </button>
      </div>
    </div>
  );
}
