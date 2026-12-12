import SaveForm from "./SaveForm";
import { clinicDate } from "../../../../clinic.js";
import { decimal, showDate } from "../dashboard/analytics";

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

export function VitalFields({ required = false, visit }) {
  return (
    <>
      <label className="field">
        Berat badan (kg)
        <input name="weight" type="number" min="0.01" max="999" step="0.01"
          inputMode="decimal" required={required} defaultValue={visit?.weight ?? ""} />
      </label>
      <label className="field">
        Suhu (°C)
        <input name="temperature" type="number" min="35" max="42" step="0.01"
          inputMode="decimal" required={required} defaultValue={visit?.temperature ?? ""} />
      </label>
    </>
  );
}

export function VisitTypeField({ services, previousType }) {
  const previousIsActive = services.some(({ name }) => name === previousType);
  const standard = services.find(({ id }) => id === "ambulator") ?? services[0];
  return (
    <label className="field">
      Jenis kunjungan
      <select name="type" required defaultValue={previousType || standard?.name || ""}>
        {!previousType && !standard && <option value="" disabled>Belum ada layanan aktif</option>}
        {previousType && !previousIsActive && <option value={previousType}>{previousType} (riwayat)</option>}
        {services.map(({ id, name }) => <option value={name} key={id}>{name}</option>)}
      </select>
    </label>
  );
}

export function RecordForm({ pets, diagnoses, services, options, onSave, close }) {
  const queue = options.queue;
  const visit = options.record;
  const freeTextDiagnosis = visit && !visit.diagnosisId;
  return (
    <SaveForm
      close={close}
      onSave={onSave}
      label="Simpan rekam medis"
      transform={({ weight, temperature, ...fields }) => ({
        ...fields,
        ...(weight && { weight: Number(weight) }),
        ...(temperature && { temperature: Number(temperature) }),
        ...(queue && { queueId: queue.id }),
      })}
    >
      <PetSelect
        pets={pets}
        preselected={visit?.petId || queue?.petId || options.petId}
        locked={Boolean(queue || visit)}
      />
      <div className="form-grid">
        <label className="field">
          Tanggal kunjungan
          <input
            type="date"
            name="date"
            required
            defaultValue={visit?.date || options.date || clinicDate.format(new Date())}
          />
        </label>
        <VisitTypeField services={services} previousType={visit?.type} />
        <VitalFields required={!freeTextDiagnosis} visit={visit} />
      </div>
      <label className="field">
        Anamnesa & gejala
        <textarea
          name="complaint"
          defaultValue={visit?.complaint || queue?.complaint || ""}
          rows="2"
          maxLength={1000}
          required
        />
      </label>
      <label className="field">
        Diagnosis
        {freeTextDiagnosis ? (
          <input name="diagnosisText" defaultValue={visit.diagnosisText || ""} required maxLength={250} />
        ) : (
          <select name="diagnosisId" defaultValue={visit?.diagnosisId || ""} required>
            <option value="" disabled>Pilih diagnosis</option>
            {diagnoses.map((diagnosis) => (
              <option key={diagnosis.id} value={diagnosis.id}>
                {diagnosis.name}
              </option>
            ))}
          </select>
        )}
      </label>
      <label className="field">
        Terapi atau tindakan
        <textarea name="treatment" rows="2" maxLength={1000} required={!freeTextDiagnosis} defaultValue={visit?.treatment || ""} />
      </label>
      <label className="field">
        Catatan obat jika ada
        <input name="medication" maxLength={1000} defaultValue={visit?.medication || ""} />
      </label>
    </SaveForm>
  );
}

export function RecordDetail({ visit, onEdit, onRemove }) {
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
        {onRemove && <button className="btn secondary" type="button" onClick={onRemove}>Hapus kunjungan</button>}
        <button className="btn secondary" type="button" onClick={onEdit}>Ubah kunjungan</button>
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
