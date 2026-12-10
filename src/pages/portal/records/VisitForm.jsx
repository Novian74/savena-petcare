import { doctorInitials } from "../../../../clinic.js";
import { VitalFields } from "../components/ClinicForms";
import SaveForm from "../components/SaveForm";
import { visitTypes } from "../dashboard/analytics";
import { jakartaDate } from "../patients/PatientProfile";

export default function VisitForm({ pet, doctor, close, onSave }) {
  return (
    <SaveForm
      close={close}
      onSave={onSave}
      label="Simpan Kunjungan"
      transform={({ weight, temperature, ...fields }) => ({
        ...fields,
        petId: pet.id,
        type: visitTypes[0],
        ...(weight && { weight: Number(weight) }),
        ...(temperature && { temperature: Number(temperature) }),
      })}
      footer={<span className="visit-form-signature">Paraf dokter <strong>{doctorInitials(doctor.name)}</strong></span>}
    >
      <p className="visit-form-patient">{pet.name} · #{pet.id}</p>
      <div className="form-grid visit-measurements">
        <label className="field">
          Tanggal
          <input type="date" name="date" defaultValue={jakartaDate.format(new Date())} required />
        </label>
        <VitalFields />
      </div>
      <label className="field">
        Anamnesa
        <textarea name="complaint" placeholder="Keluhan dan catatan pemeriksaan" rows={2} maxLength={1000} required />
      </label>
      <label className="field">
        Diagnosis
        <input name="diagnosisText" placeholder="Hasil pemeriksaan dokter" maxLength={250} required />
      </label>
      <label className="field">
        Terapi
        <textarea name="treatment" placeholder="Tindakan dan obat yang diberikan" rows={2} maxLength={1000} />
      </label>
    </SaveForm>
  );
}
