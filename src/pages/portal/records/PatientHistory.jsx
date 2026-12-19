import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronDown, Download, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { Alert, Dialog, WhatsAppLink } from "../../../shared/common";
import { downloadFile } from "../../../shared/download";
import { decimal, showDate } from "../dashboard/analytics";
import { petAge, PetAvatar } from "../patients/PatientProfile";
import VisitForm from "./VisitForm";
import "./records.css";

export function patientHistoryPath(id) {
  return `/dokter/pasien/${encodeURIComponent(id)}/rekam-medis`;
}

export default function PatientHistory({ pet, visits, services, doctor, onSave, onDetail, request }) {
  const [addingVisit, setAddingVisit] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const heading = useRef(null);
  const savingVisit = useRef(false);
  useEffect(() => heading.current.focus({ preventScroll: true }), []);

  async function exportHistory() {
    setExporting(true);
    setExportError("");
    try {
      const file = await request(`/patients/${encodeURIComponent(pet.id)}/ambulator.pdf`, { responseType: "pdf" });
      downloadFile(`savena-ambulator-${pet.id}.pdf`, file);
    } catch (error) {
      setExportError([404, 422].includes(error.status) ? error.message : "PDF rekam medis gagal diunduh. Silakan coba lagi.");
    } finally {
      setExporting(false);
    }
  }

  function closeVisit() {
    if (!savingVisit.current) setAddingVisit(false);
  }

  async function saveVisit(body) {
    savingVisit.current = true;
    try {
      await onSave(body);
      setAddingVisit(false);
    } finally {
      savingVisit.current = false;
    }
  }

  return (
    <section className="patient-history" aria-labelledby="patient-history-title">
      <header className="patient-history-header">
        <Link to="/dokter/pasien" className="text-button">
          <ArrowLeft size={16} /> Data Pasien &amp; Pemilik
        </Link>
        <div>
          <h1 id="patient-history-title" ref={heading} tabIndex={-1}>Rekam Medis Hewan</h1>
          {pet && (
            <div className="history-actions">
              <button type="button" className="btn secondary" disabled={exporting} onClick={exportHistory}>
                <Download size={17} /> {exporting ? "Menyiapkan…" : "Ekspor PDF"}
              </button>
              <button type="button" className="btn primary" onClick={() => setAddingVisit(true)}>
                <Plus size={17} /> Tambah Kunjungan
              </button>
            </div>
          )}
        </div>
      </header>
      <Alert>{exportError}</Alert>
      {!pet ? <p className="panel empty">Pasien tidak ditemukan.</p> : (
        <>
          <section className="panel history-profile" aria-label="Identitas hewan dan pemilik">
            <div className="patient-pet">
              <PetAvatar species={pet.species} breed={pet.breed} />
              <div>
                <div className="history-patient-name">
                  <h2>{pet.name}</h2>
                  <span className="patient-id">#{pet.id}</span>
                </div>
                <p>{[pet.species, pet.breed, pet.sex, petAge(pet.birth)].filter(Boolean).join(" · ")}</p>
                {pet.color && <p>{pet.color}</p>}
              </div>
            </div>
            <dl className="history-owner">
              <dt>Pemilik</dt>
              <dd>
                <strong>{pet.owner}</strong>
                {pet.phone && <> · <WhatsAppLink phone={pet.phone} /></>}
              </dd>
              {pet.address && <dd>{pet.address}</dd>}
            </dl>
          </section>
          <section className="panel history-visits" aria-labelledby="history-visits-title">
            <div className="history-visits-heading">
              <h2 id="history-visits-title">Riwayat Kunjungan</h2>
              <span>{decimal(visits.length)} kunjungan</span>
            </div>
            <div className="history-entries">
              {visits.map((visit, index) => {
                const measurements = [
                  visit.weight != null && `BB ${decimal(visit.weight, 2)} kg`,
                  visit.temperature != null && `Suhu ${decimal(visit.temperature, 2)} °C`,
                ].filter(Boolean).join(" · ");
                return (
                  <details key={visit.id} open={index === 0}>
                    <summary>
                      <time dateTime={visit.date}>{showDate(visit.date)}</time>
                      <strong>{visit.diagnosis || visit.type}</strong>
                      <span>{measurements}</span>
                      <ChevronDown size={16} aria-hidden="true" />
                    </summary>
                    <dl>
                      <div><dt>Anamnesa</dt><dd>{visit.complaint || "—"}</dd></div>
                      <div><dt>Terapi</dt><dd>{[visit.treatment, visit.medication].filter(Boolean).join("\n") || "—"}</dd></div>
                      <div><dt>Paraf</dt><dd>{visit.signature || "—"}</dd></div>
                    </dl>
                    <button type="button" className="text-button" onClick={() => onDetail(visit)}>
                      Detail kunjungan
                    </button>
                  </details>
                );
              })}
            </div>
            {!visits.length && <p className="empty">Belum ada kunjungan untuk hewan ini.</p>}
          </section>
        </>
      )}
      {addingVisit && pet && (
        <Dialog title="Tambah Kunjungan" close={closeVisit}>
          <VisitForm
            pet={pet}
            doctor={doctor}
            services={services}
            close={closeVisit}
            onSave={saveVisit}
          />
        </Dialog>
      )}
    </section>
  );
}
