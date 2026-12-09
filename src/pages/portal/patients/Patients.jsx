import { useState } from "react";
import {
  ClipboardPlus, Eye, MessageSquare, PawPrint, Pencil,
  Plus, RefreshCw,
} from "lucide-react";
import { Alert } from "../../../shared/common";
import { decimal, showDate } from "../dashboard/analytics";
import { matches, SearchInput } from "../components/SearchInput";
import PatientStats from "./PatientStats";
import { petAge, PetAvatar } from "./PatientProfile";
import "./patients.css";

const pageSize = 5;
const searchFields = ["id", "name", "owner", "phone", "species", "breed"];

export default function Patients({ data, open, seeRecords, refresh }) {
  const [query, setQuery] = useState("");
  const [species, setSpecies] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const speciesOptions = [...new Set(["Kucing", "Anjing", "Kelinci", ...data.pets.map((pet) => pet.species)])];
  const visitCounts = new Map();
  const lastVisits = new Map();
  for (const visit of data.records) {
    visitCounts.set(visit.petId, (visitCounts.get(visit.petId) || 0) + 1);
    if (!lastVisits.has(visit.petId)) lastVisits.set(visit.petId, visit);
  }
  const rows = data.pets.filter((pet) => {
    const hasVisited = visitCounts.has(pet.id);
    return (!species || pet.species === species)
      && (!status || hasVisited === (status === "visited"))
      && (matches(pet, query, searchFields)
        || (/[0-9]/.test(query) && /^[+\d\s-]+$/.test(query)
          && pet.phone?.replace(/\D/g, "").includes(query.replace(/\D/g, ""))));
  });
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const visiblePage = Math.min(page, pageCount);
  const start = (visiblePage - 1) * pageSize;
  const visibleRows = rows.slice(start, start + pageSize);
  const firstButton = Math.max(1, Math.min(visiblePage - 1, pageCount - 2));
  const pageButtons = Array.from(
    { length: Math.min(3, pageCount) },
    (_, index) => firstButton + index,
  );

  async function reload() {
    setRefreshing(true);
    setError("");
    try {
      await refresh();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <section className="patient-directory" aria-labelledby="patient-directory-title">
      <div className="dashboard-heading patient-heading">
        <div>
          <h1 id="patient-directory-title">Manajemen Data Pasien & Pemilik</h1>
          <p>Kelola profil hewan, data pemilik, dan riwayat kunjungan klinik.</p>
        </div>
        <button className="btn primary" onClick={() => open({ kind: "patient" })}>
          <Plus size={17} /> Tambah Pemilik & Hewan
        </button>
      </div>
      <PatientStats data={data} />
      <div className="panel patient-filters">
        <SearchInput
          value={query}
          change={(value) => { setQuery(value); setPage(1); }}
          label="Cari pasien atau pemilik"
          placeholder="Cari nama hewan, nama pemilik, nomor kontak, atau ID pasien…"
        />
        <div className="patient-species-filter" role="group" aria-label="Filter spesies">
          {["", ...speciesOptions].map((value) => (
            <button
              key={value}
              className="btn"
              type="button"
              aria-pressed={species === value}
              onClick={() => { setSpecies(value); setPage(1); }}
            >
              {value || "Semua"}
            </button>
          ))}
        </div>
        <select
          aria-label="Status kunjungan"
          value={status}
          onChange={(event) => { setStatus(event.target.value); setPage(1); }}
        >
          <option value="">Status: Semua</option>
          <option value="visited">Sudah berkunjung</option>
          <option value="unvisited">Belum berkunjung</option>
        </select>
        <button
          className="icon-button"
          type="button"
          aria-label="Muat ulang daftar pasien"
          title="Muat ulang daftar pasien"
          disabled={refreshing}
          onClick={reload}
        >
          <RefreshCw size={17} />
        </button>
      </div>
      <Alert>{error}</Alert>
      <div className="panel patient-table-panel" aria-busy={refreshing}>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Tabel pasien dan pemilik">
          <table className="patient-table">
            <colgroup>
              <col className="patient-id-column" />
              <col />
              <col className="patient-species-column" />
              <col className="patient-owner-column" />
              <col className="patient-visit-column" />
              <col className="patient-actions-column" />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">ID Pasien</th>
                <th scope="col">Profil Hewan & Ras</th>
                <th scope="col">Spesies</th>
                <th scope="col">Identitas Pemilik</th>
                <th scope="col">Kunjungan & RM</th>
                <th scope="col">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((pet) => {
                const lastVisit = lastVisits.get(pet.id);
                const visitCount = visitCounts.get(pet.id) || 0;
                return (
                  <tr key={pet.id}>
                    <td>
                      <strong className="patient-id">#{pet.id}</strong>
                    </td>
                    <td>
                      <div className="patient-pet">
                        <PetAvatar species={pet.species} breed={pet.breed} />
                        <div>
                          <strong className="patient-name">{pet.name}</strong>
                          <small>{[pet.breed, petAge(pet.birth)].filter(Boolean).join(" · ") || "Ras dan umur belum diisi"}</small>
                          {(pet.sex || pet.color) && <small>{[pet.sex, pet.color].filter(Boolean).join(" · ")}</small>}
                        </div>
                      </div>
                    </td>
                    <td className="patient-species">{pet.species}</td>
                    <td>
                      <strong>{pet.owner}</strong>
                      {pet.phone && <small className="patient-meta patient-contact"><MessageSquare size={13} /> {pet.phone}</small>}
                      {pet.address && <small>{pet.address}</small>}
                    </td>
                    <td>
                      <strong>{lastVisit ? showDate(lastVisit.date) : "Belum ada kunjungan"}</strong>
                      <small className="patient-meta"><i className="patient-dot" /> {decimal(visitCount)} catatan medis</small>
                      {lastVisit?.doctor && <small>{lastVisit.doctor}</small>}
                    </td>
                    <td>
                      <div className="patient-row-actions">
                        <button className="icon-button" aria-label={`Lihat profil ${pet.name}`} title="Lihat profil"
                          onClick={() => open({ kind: "patient-detail", patient: pet, visitCount, lastVisit })}>
                          <Eye size={17} />
                        </button>
                        <button className="icon-button patient-record-action" aria-label={`Lihat rekam medis ${pet.name}`}
                          title="Lihat rekam medis" onClick={() => seeRecords(pet.id)}>
                          <ClipboardPlus size={17} />
                        </button>
                        <button className="icon-button" aria-label={`Ubah data ${pet.name}`} title="Ubah data"
                          onClick={() => open({ kind: "patient", patient: pet })}>
                          <Pencil size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!visibleRows.length && <p className="empty"><PawPrint size={17} /> Tidak ada pasien yang cocok.</p>}
        </div>
        <footer className="patient-table-footer">
          <p role="status">
            {rows.length > 0 ? (
              <>Menampilkan <strong>{decimal(start + 1)}–{decimal(start + visibleRows.length)}</strong> dari <strong>{decimal(rows.length)}</strong> pasien</>
            ) : "0 pasien ditemukan"}
          </p>
          {pageCount > 1 && (
            <nav className="patient-pagination" aria-label="Halaman pasien">
              <button className="btn secondary" disabled={visiblePage === 1} onClick={() => setPage(visiblePage - 1)}>
                Sebelumnya
              </button>
              {pageButtons.map((number) => (
                <button key={number} className={`btn ${number === visiblePage ? "primary" : "secondary"}`}
                  aria-label={`Halaman ${number}`} aria-current={number === visiblePage ? "page" : undefined}
                  onClick={() => setPage(number)}>
                  {number}
                </button>
              ))}
              <button className="btn secondary" disabled={visiblePage === pageCount} onClick={() => setPage(visiblePage + 1)}>
                Selanjutnya
              </button>
            </nav>
          )}
        </footer>
      </div>
    </section>
  );
}
