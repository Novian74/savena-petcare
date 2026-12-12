import { useEffect, useState } from "react";
import { ArrowLeft, Check, Settings } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Alert } from "../../../shared/common";
import SaveForm from "../components/SaveForm";
import "./boarding.css";

export default function BoardingSettings({ request, fromSettings }) {
  const navigate = useNavigate();
  const backPath = fromSettings ? "/dokter/pengaturan" : "/dokter/penitipan";
  const [rates, setRates] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    request("/boarding/settings").then((value) => {
      if (current) setRates(value);
    }).catch((failure) => {
      if (current) setError(failure.message);
    });
    return () => { current = false; };
  }, [request, attempt]);

  async function save(body) {
    setNotice("");
    const updated = await request("/boarding/settings", { method: "PUT", body });
    setRates(updated);
    setNotice("Tarif penitipan tersimpan.");
  }

  return (
    <section className="boarding" aria-labelledby="boarding-settings-title">
      <header className="boarding-heading">
        <div>
          <h1 id="boarding-settings-title">Pengaturan Penitipan</h1>
          <p>Atur tarif harian untuk check-in baru.</p>
        </div>
        <Link className="btn secondary" to={backPath}>
          <ArrowLeft size={17} /> Kembali ke {fromSettings ? "Pengaturan" : "Penitipan"}
        </Link>
      </header>
      <Alert>{error}</Alert>
      {notice && <p className="success-notice" role="status"><Check size={17} /> {notice}</p>}
      {!rates && (error ? (
        <button className="btn secondary" onClick={() => { setError(""); setAttempt(attempt + 1); }}>Coba lagi</button>
      ) : <p role="status">Memuat tarif penitipan…</p>)}
      {rates && (
        <section className="panel boarding-settings-panel" aria-labelledby="boarding-rates-title">
          <h2 id="boarding-rates-title"><Settings size={18} /> Tarif Harian</h2>
          <SaveForm label="Simpan tarif" onSave={save} close={() => navigate(backPath)}>
            <div className="form-grid">
              <label className="field">Tarif kandang per hari (Rp)
                <input name="room" type="number" min="0" max="999999999" step="1" inputMode="numeric"
                  defaultValue={rates.room} required />
              </label>
              <label className="field">Biaya pakan klinik per hari (Rp)
                <input name="clinicFood" type="number" min="0" max="999999999" step="1" inputMode="numeric"
                  defaultValue={rates.clinicFood} required />
              </label>
            </div>
          </SaveForm>
        </section>
      )}
    </section>
  );
}
