import { useState } from "react";
import SaveForm from "../components/SaveForm";

export default function PatientForm({ patient, owners, initialName, initialOwnerId, onSave, onRemove, close }) {
  const [ownerMode, setOwnerMode] = useState(patient || initialOwnerId ? "existing" : "new");
  const editingOwner = ownerMode === "edit";
  return (
    <SaveForm
      close={close}
      onSave={onSave}
      label="Simpan pasien"
      transform={(body) => editingOwner ? { ...body, updateOwner: true } : body}
      footer={onRemove && ((busy) => (
        <button className="btn secondary" type="button" disabled={busy} onClick={onRemove}>Hapus pasien</button>
      ))}
    >
      <fieldset className="patient-form-group">
        <legend>Data hewan</legend>
        <div className="form-grid">
          <label className="field">
            Nama hewan
            <input
              name="name"
              defaultValue={patient?.name ?? initialName}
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
          <select value={ownerMode} onChange={(event) => setOwnerMode(event.target.value)}>
            <option value="new">Daftarkan pemilik baru</option>
            <option value="existing" disabled={!owners.length}>Pilih pemilik terdaftar</option>
            {patient && <option value="edit">Ubah data pemilik saat ini</option>}
          </select>
        </label>
        {ownerMode !== "existing" ? (
          <div className="form-grid" key={ownerMode}>
            {editingOwner && <input type="hidden" name="ownerId" value={patient.ownerId} />}
            <label className="field">
              Nama pemilik
              <input name="ownerName" defaultValue={editingOwner ? patient.owner : ""} required maxLength={100} />
            </label>
            <label className="field">
              Nomor kontak
              <input name="phone" type="tel" defaultValue={editingOwner ? patient.phone || "" : ""} maxLength={20} />
            </label>
            <label className="field owner-address-field">
              Alamat pemilik
              <input name="address" defaultValue={editingOwner ? patient.address || "" : ""} maxLength={250} />
            </label>
          </div>
        ) : (
          <label className="field">
            Pilih pemilik
            <select name="ownerId" required defaultValue={patient?.ownerId || initialOwnerId || ""}>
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
