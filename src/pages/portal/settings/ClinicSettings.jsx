import { useState } from "react";
import { BedDouble, Check, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Alert, Dialog } from "../../../shared/common";
import SaveForm from "../components/SaveForm";
import "./settings.css";

const boardingSettingsPath = "/dokter/pengaturan/penitipan";
const currency = new Intl.NumberFormat("id-ID", {
  style: "currency", currency: "IDR", maximumFractionDigits: 0,
});

function ServiceForm({ service, close, onSave }) {
  return (
    <SaveForm close={close} onSave={onSave} label="Simpan layanan">
      <div className="form-grid">
        <label className="field">Nama layanan
          <input name="name" defaultValue={service?.name} maxLength={90} required />
        </label>
        <label className="field">Kategori
          <input name="category" defaultValue={service?.category} maxLength={60} placeholder="Contoh: Pemeriksaan" />
        </label>
        {service?.id !== "penitipan" && (
          <>
            <label className="field">Harga layanan (Rp)
              <input name="price" type="number" min="0" max="999999999" step="1" inputMode="numeric"
                defaultValue={service?.price ?? ""} />
            </label>
            <label className="field">Satuan harga
              <input name="unit" defaultValue={service?.unit} maxLength={40} placeholder="Contoh: per kunjungan" />
            </label>
          </>
        )}
      </div>
      {service?.id === "penitipan" && <p>Tarif kandang dan pakan tersedia di bagian Tarif Penitipan.</p>}
      <label className="field">Keterangan
        <textarea name="note" defaultValue={service?.note} maxLength={500} rows={3} />
      </label>
    </SaveForm>
  );
}

export default function ClinicSettings({ services, error, reload, request, onChange }) {
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState("");
  const close = () => setDialog(null);
  const editing = dialog?.service;

  async function saveService(body) {
    const service = await request(editing ? `/services/${encodeURIComponent(editing.id)}` : "/services", {
      method: editing ? "PUT" : "POST", body,
    });
    onChange(service);
    setNotice(editing ? "Layanan diperbarui." : "Layanan ditambahkan.");
    close();
  }

  async function removeService() {
    const service = await request(`/services/${encodeURIComponent(editing.id)}`, { method: "DELETE" });
    onChange(service, true);
    setNotice("Layanan dihapus dari daftar aktif.");
    close();
  }

  return (
    <section className="clinic-settings" aria-labelledby="clinic-settings-title">
      <header className="dashboard-heading">
        <div>
          <h1 id="clinic-settings-title">Pengaturan</h1>
          <p>Kelola layanan dan tarif klinik.</p>
        </div>
      </header>
      <section className="panel settings-panel" aria-labelledby="service-settings-title">
        <header className="settings-panel-heading">
          <h2 id="service-settings-title">Layanan &amp; Harga</h2>
          <button type="button" className="btn primary" disabled={!services} onClick={() => setDialog({})}>
            <Plus size={17} /> Tambah Layanan
          </button>
        </header>
        <Alert>{error}</Alert>
        {notice && <p className="success-notice" role="status"><Check size={17} /> {notice}</p>}
        {!services && (error ? (
          <button type="button" className="btn secondary" onClick={reload}>Coba lagi</button>
        ) : <p className="empty" role="status">Memuat layanan…</p>)}
        {services?.length === 0 && <p className="empty">Belum ada layanan aktif.</p>}
        {services?.length > 0 && (
          <div className="table-scroll" role="region" aria-label="Daftar layanan" tabIndex={0}>
            <table className="settings-service-table">
              <thead><tr><th scope="col">Layanan</th><th scope="col">Kategori</th><th scope="col">Harga</th><th scope="col">Aksi</th></tr></thead>
              <tbody>
                {services.map((service) => (
                  <tr key={service.id}>
                    <td><strong>{service.name}</strong>{service.note && <small>{service.note}</small>}</td>
                    <td>{service.category || "—"}</td>
                    <td>{service.id === "penitipan" ? (
                      <Link className="text-button" to={boardingSettingsPath}>Tarif Penitipan</Link>
                    ) : service.price == null ? "Belum diatur" : (
                      <><strong>{currency.format(service.price)}</strong>{service.unit && <small>{service.unit}</small>}</>
                    )}</td>
                    <td>
                      <div className="actions settings-service-actions">
                        <button type="button" className="btn secondary" aria-label={`Edit ${service.name}`}
                          onClick={() => setDialog({ service })}><Pencil size={14} /> Edit</button>
                        <button type="button" className="btn secondary settings-remove" aria-label={`Hapus ${service.name}`}
                          onClick={() => setDialog({ service, removing: true })}><Trash2 size={14} /> Hapus</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <Link className="panel settings-boarding-link" to={boardingSettingsPath}>
        <BedDouble size={21} aria-hidden="true" />
        <span><strong>Tarif Penitipan</strong><small>Harga kandang dan pakan klinik per hari</small></span>
        <ChevronRight size={18} aria-hidden="true" />
      </Link>
      {dialog && (
        <Dialog title={dialog.removing ? "Hapus Layanan" : editing ? "Edit Layanan" : "Tambah Layanan"} close={close}>
          {dialog.removing ? (
            <SaveForm close={close} onSave={removeService} label="Hapus layanan">
              <p>Hapus <strong>{editing.name}</strong> dari pilihan kunjungan baru? Riwayat kunjungan tetap tersimpan.</p>
            </SaveForm>
          ) : <ServiceForm service={editing} close={close} onSave={saveService} />}
        </Dialog>
      )}
    </section>
  );
}
