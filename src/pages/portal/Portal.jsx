import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, useLocation, useParams } from "react-router-dom";
import {
  ArrowLeft, BarChart3, BedDouble, Menu, PawPrint, Settings, ShieldCheck,
} from "lucide-react";
import { Alert, api, Brand, Dialog } from "../../shared/common";
import Boarding from "./boarding/Boarding";
import BoardingSettings from "./boarding/BoardingSettings";
import Login from "./components/Login";
import { RecordDetail, RecordForm } from "./components/ClinicForms";
import Dashboard from "./dashboard/Dashboard";
import SaveForm from "./components/SaveForm";
import Patients from "./patients/Patients";
import PatientForm from "./patients/PatientForm";
import PatientHistory from "./records/PatientHistory";
import ClinicSettings from "./settings/ClinicSettings";
import "./portal.css";

const loginKey = "savena-doctor-session";

function readSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem(loginKey));
    return session?.token && session?.user ? session : null;
  } catch {
    return null;
  }
}

function DoctorAvatar({ user }) {
  return (
    <div className="doctor-avatar">
      <span className="doctor-avatar-photo">
        <img src="/media/doctor-portrait.jpg" alt="" />
      </span>
      <div>
        <strong>{user.name}</strong>
        <small>Dokter Hewan</small>
      </div>
    </div>
  );
}

function DoctorWorkspace({ session, endSession }) {
  const location = useLocation();
  const { patientId } = useParams();
  const sectionPath = location.pathname.toLowerCase().replace(/\/$/, "");
  const isPatients = sectionPath === "/dokter/pasien";
  const isBoarding = sectionPath === "/dokter/penitipan";
  const isSettings = sectionPath === "/dokter/pengaturan";
  const isClinicBoardingSettings = sectionPath === "/dokter/pengaturan/penitipan";
  const isBoardingSettings = isClinicBoardingSettings || sectionPath === "/dokter/penitipan/pengaturan";
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [menu, setMenu] = useState(false);
  const [modal, setModal] = useState(null);
  const hasData = data !== null;
  const request = useCallback(
    async (url, options) => {
      try {
        return await api(url, { ...options, token: session.token });
      } catch (failure) {
        if (failure.status === 401) endSession();
        throw failure;
      }
    },
    [endSession, session.token],
  );
  const refresh = useCallback(async () => {
    const updated = await request("/clinic");
    setData(updated);
  }, [request]);

  useEffect(() => {
    refresh().catch((failure) => setError(failure.message));
  }, [refresh]);

  async function save(url, body, message, method) {
    await request(url, { body, method });
    setModal(null);
    setNotice(message);
    setError("");
    await refresh().catch((failure) => setError(failure.message));
  }

  async function registerBoardingPatient(body) {
    const pet = await request("/patients", { body });
    setData((current) => ({
      ...current,
      pets: [...current.pets, pet].sort((a, b) => a.name.localeCompare(b.name, "id")),
      owners: current.owners.some(({ id }) => id === pet.ownerId) ? current.owners
        : [...current.owners, { id: pet.ownerId, name: pet.owner }]
          .sort((a, b) => a.name.localeCompare(b.name, "id")),
    }));
    return pet.id;
  }

  function reloadClinic() {
    setError("");
    refresh().catch((failure) => setError(failure.message));
  }

  function updateServices(service, removed) {
    setData((current) => ({
      ...current,
      services: [...current.services.filter(({ id }) => id !== service.id), ...(removed ? [] : [service])]
        .sort((a, b) => a.name.localeCompare(b.name, "id")),
    }));
  }

  function open(dialog) {
    setNotice("");
    setError("");
    setModal(dialog);
  }
  const close = () => setModal(null);

  return (
    <div className="portal">
      <aside className={`portal-sidebar ${menu ? "expanded" : ""}`}>
        <div className="sidebar-brand">
          <Brand portal />
        </div>
        <div className="clinic-status">
          <b>
            <i /> KLINIK SAVENA · 09.00–21.00
          </b>
          <small>{session.user.name}</small>
        </div>
        <nav aria-label="Navigasi dokter">
          <NavLink
            to="/dokter"
            end
            onClick={() => {
              setMenu(false);
              window.scrollTo({ top: 0 });
            }}
          >
            <BarChart3 size={19} /> Dashboard Analitik
          </NavLink>
          <NavLink to="/dokter/pasien" onClick={() => setMenu(false)}>
            <PawPrint size={19} /> Data Pasien & Pemilik
          </NavLink>
          <NavLink to="/dokter/penitipan" onClick={() => setMenu(false)}>
            <BedDouble size={19} /> Penitipan Hewan
          </NavLink>
          <NavLink to="/dokter/pengaturan" onClick={() => setMenu(false)}>
            <Settings size={19} /> Pengaturan
          </NavLink>
        </nav>
        <div className="sidebar-profile">
          <DoctorAvatar user={session.user} />
        </div>
      </aside>
      <div className="portal-page">
        <header className="portal-top">
          <button
            type="button"
            className="icon-button portal-menu-toggle"
            aria-label="Menu portal"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <Menu size={21} />
          </button>
          <Link to="/" className="back-public">
            <ArrowLeft size={17} /> Kembali ke Beranda Publik
          </Link>
        </header>
        {isSettings ? (
          <main className="portal-main">
            <ClinicSettings services={data?.services} error={error} reload={reloadClinic}
              request={request} onChange={updateServices} />
          </main>
        ) : isBoardingSettings ? (
          <main className="portal-main"><BoardingSettings request={request} fromSettings={isClinicBoardingSettings} /></main>
        ) : isBoarding ? (
          <main className="portal-main">
            <Alert>{error}</Alert>
            {!data && error && (
              <button className="btn secondary" onClick={reloadClinic}>Muat ulang data pasien</button>
            )}
            <Boarding request={request} pets={data?.pets || []} owners={data?.owners || []}
              patientsReady={hasData} registerPatient={registerBoardingPatient} />
          </main>
        ) : (
          <main className="portal-main">
            <Alert>{error}</Alert>
            {notice && (isPatients || patientId) && (
              <div className="success-notice" role="status">
                <ShieldCheck size={17} />
                {notice}
                <button className="text-button" onClick={() => setNotice("")}>
                  Tutup
                </button>
              </div>
            )}
            {!data && !error && <p role="status">Memuat data klinik…</p>}
            {!data && error && (
              <button
                className="btn secondary"
                onClick={reloadClinic}
              >
                Coba lagi
              </button>
            )}
            {data && (isPatients ? (
              <Patients
                data={data}
                open={open}
                refresh={refresh}
              />
            ) : patientId ? (
              <PatientHistory
                key={patientId}
                request={request}
                pet={data.pets.find((pet) => pet.id === patientId)}
                visits={data.records.filter((visit) => visit.petId === patientId)}
                services={data.services}
                doctor={session.user}
                onDetail={(record) => open({ kind: "detail", record })}
                onSave={(body) => save("/records", body, "Kunjungan tersimpan.")}
              />
            ) : (
              <Dashboard reportPath={data.reportPath} />
            ))}
          </main>
        )}
      </div>
      {modal?.kind === "patient" && (
        <Dialog
          title={modal.patient ? "Ubah data pasien" : "Tambah Pemilik & Hewan"}
          close={close}
          key="patient"
        >
          <PatientForm
            patient={modal.patient}
            owners={data.owners}
            close={close}
            onRemove={modal.patient ? () => open({
              kind: "remove",
              title: "Hapus pasien",
              description: `Hapus profil ${modal.patient.name} dari daftar pasien?`,
              path: `/patients/${encodeURIComponent(modal.patient.id)}`,
              notice: "Profil pasien dihapus.",
            }) : undefined}
            onSave={(body) =>
              save(
                modal.patient ? `/patients/${encodeURIComponent(modal.patient.id)}` : "/patients",
                body,
                "Data pasien tersimpan.",
                modal.patient ? "PUT" : "POST",
              )
            }
          />
        </Dialog>
      )}
      {modal?.kind === "record" && (
        <Dialog title={modal.record ? "Ubah rekam medis" : "Entri rekam medis baru"} close={close}>
          <RecordForm
            pets={data.pets}
            diagnoses={data.diagnoses}
            services={data.services}
            options={modal}
            close={close}
            onSave={(body) => save(
              modal.record ? `/records/${encodeURIComponent(modal.record.id)}` : "/records",
              body, "Rekam medis tersimpan.", modal.record ? "PUT" : "POST",
            )}
          />
        </Dialog>
      )}
      {modal?.kind === "detail" && (
        <Dialog title="Detail rekam medis" close={close}>
          <RecordDetail
            visit={modal.record}
            onEdit={() => open({ kind: "record", record: modal.record })}
            onRemove={modal.record.canRemove ? () => open({
              kind: "remove",
              title: "Hapus kunjungan",
              description: `Hapus kunjungan ${modal.record.pet} dengan ID ${modal.record.id}?`,
              path: `/records/${encodeURIComponent(modal.record.id)}`,
              notice: "Kunjungan dihapus.",
            }) : undefined}
          />
        </Dialog>
      )}
      {modal?.kind === "remove" && (
        <Dialog title={modal.title} close={close}>
          <SaveForm close={close} label="Hapus" onSave={() => save(modal.path, undefined, modal.notice, "DELETE")}>
            <p>{modal.description}</p>
          </SaveForm>
        </Dialog>
      )}
    </div>
  );
}

export default function Portal() {
  const [session, setSession] = useState(readSession);
  const endSession = useCallback(() => {
    sessionStorage.removeItem(loginKey);
    setSession(null);
  }, []);
  async function authenticate(form) {
    const account = await api("/login", { body: form });
    sessionStorage.setItem(loginKey, JSON.stringify(account));
    setSession(account);
  }

  return session ? (
    <DoctorWorkspace session={session} endSession={endSession} />
  ) : (
    <Login authenticate={authenticate} />
  );
}
