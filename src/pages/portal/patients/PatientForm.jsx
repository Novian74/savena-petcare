import { useState } from "react";
import SaveForm from "../components/SaveForm";

export default function PatientForm({ patient, owners, onSave, close }) {
  const [newOwner, setNewOwner] = useState(!patient);
  return (
    <SaveForm
      close={close}
      onSave={onSave}
      label="Simpan pasien"
    >
      <fieldset className="patient-form-group">
        <legend>Data hewan</legend>
        <div className="form-grid">
          <label className="field">
            Nama hewan
            <input
              name="name"
              defaultValue={patient?.name}
              required
              maxLength={80}
            />
          </label>
          <label className="field">
            Spesies
            <select name="species" defaultValue={patient?.species || "Kucing"}>
              {["Kucing", "Anjing", "Kelinci", "Lainnya"].map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Ras
            <input
              name="breed"
              defaultValue={patient?.breed || ""}
              maxLength={80}
            />
          </label>
          <label className="field">
            Jenis kelamin
            <select name="sex" defaultValue={patient?.sex || ""}>
              <option value="">Belum diisi</option>
              <option>Betina</option>
              <option>Jantan</option>
            </select>
          </label>
          <label className="field">
            Perkiraan tanggal lahir
            <input type="date" name="birth" defaultValue={patient?.birth || ""} />
          </label>
          <label className="field">
            Warna
            <input name="color" defaultValue={patient?.color || ""} maxLength={80} />
          </label>
        </div>
      </fieldset>
      <fieldset className="patient-form-group">
        <legend>Data pemilik</legend>
        <label className="field">
          Jenis pendaftaran pemilik
          <select value={newOwner ? "new" : "existing"} onChange={(event) => setNewOwner(event.target.value === "new")}>
            <option value="new">Daftarkan pemilik baru</option>
            <option value="existing" disabled={!owners.length}>Pilih pemilik terdaftar</option>
          </select>
        </label>
        {newOwner ? (
          <div className="form-grid">
            <label className="field">
              Nama pemilik
              <input name="ownerName" required maxLength={100} />
            </label>
            <label className="field">
              Nomor kontak
              <input name="phone" type="tel" maxLength={20} />
            </label>
            <label className="field owner-address-field">
              Alamat pemilik
              <input name="address" maxLength={250} />
            </label>
          </div>
        ) : (
          <label className="field">
            Pilih pemilik
            <select name="ownerId" required defaultValue={patient?.ownerId || ""}>
              <option value="" disabled>
                Pilih pemilik terdaftar
              </option>
              {owners.map((owner) => (
                <option key={owner.id} value={owner.id}>
                  {owner.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </fieldset>
    </SaveForm>
  );
}
