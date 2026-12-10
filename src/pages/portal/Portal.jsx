import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, BarChart3, BedDouble, LogOut, Menu, PawPrint, ShieldCheck,
} from "lucide-react";
import { Alert, api, Brand, Dialog } from "../../shared/common";
import Boarding from "./boarding/Boarding";
import Login from "./components/Login";
import { QueueForm, RecordDetail, RecordForm } from "./components/ClinicForms";
import Dashboard from "./dashboard/Dashboard";
import Patients from "./patients/Patients";
import PatientForm from "./patients/PatientForm";
import PatientHistory, { patientHistoryPath } from "./records/PatientHistory";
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
      <img src="/media/doctor-portrait.webp" alt="" />
      <div>
        <strong>{user.name}</strong>
        <small>Dokter Hewan</small>
      </div>
    </div>
  );
}

function DoctorWorkspace({ session, endSession }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { patientId } = useParams();
  const sectionPath = location.pathname.toLowerCase().replace(/\/$/, "");
  const isPatients = sectionPath === "/dokter/pasien";
  const isBoarding = sectionPath === "/dokter/penitipan";
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [menu, setMenu] = useState(false);
  const [modal, setModal] = useState(null);
  const [calling, setCalling] = useState(false);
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

  useEffect(() => {
    if (hasData && sectionPath === "/dokter" && location.hash === "#rekam-medis") {
      document.getElementById("rekam-medis")?.scrollIntoView();
    }
  }, [hasData, sectionPath, location.key, location.hash]);

  async function save(url, body, message, method) {
    await request(url, { body, method });
    setModal(null);
    setNotice(message);
    setError("");
    await refresh().catch((failure) => setError(failure.message));
  }

  async function call(id) {
    setCalling(true);
    setError("");
    try {
      await request("/queue/call", { body: id ? { id } : {} });
      setNotice("Pasien dipanggil ke ruang periksa.");
      await refresh();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setCalling(false);
    }
  }

  function open(dialog) {
    setNotice("");
    setError("");
    if (dialog.kind === "record-by-id") {
      const record = data.records.find((visit) => visit.id === dialog.id);
      if (record) setModal({ kind: "detail", record });
    } else setModal(dialog);
  }
  const close = () => setModal(null);

  function seeRecords(id) {
    setModal(null);
    setMenu(false);
    navigate(patientHistoryPath(id));
  }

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
          <div className="top-clinic-status">
            <i /> 09.00–21.00 WIB
          </div>
          <DoctorAvatar user={session.user} />
          <button
            className="icon-button logout-button"
            type="button"
            onClick={endSession}
            aria-label="Keluar dari portal"
            title="Keluar dari portal"
          >
            <LogOut size={19} />
          </button>
        </header>
        {isBoarding ? (
          <main className="portal-main">
            <Alert>{error}</Alert>
            <Boarding request={request} pets={data?.pets || []} />
          </main>
        ) : (
          <main className="portal-main">
            <Alert>{error}</Alert>
            {notice && (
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
                onClick={() => {
                  setError("");
                  refresh().catch((failure) => setError(failure.message));
                }}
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
                pet={data.pets.find((pet) => pet.id === patientId)}
                visits={data.records.filter((visit) => visit.petId === patientId)}
                doctor={session.user}
                onSave={(body) => save("/records", body, "Kunjungan tersimpan.")}
              />
            ) : (
              <Dashboard
                data={data}
                open={open}
                call={call}
                calling={calling}
                seeRecords={seeRecords}
              />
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
            onSave={(body) =>
              save(
                modal.patient ? `/patients/${modal.patient.id}` : "/patients",
                body,
                "Data pasien tersimpan.",
                modal.patient ? "PUT" : "POST",
              )
            }
          />
        </Dialog>
      )}
      {modal?.kind === "queue" && (
        <Dialog title="Daftar cepat antrean" close={close}>
          <QueueForm
            pets={data.pets}
            close={close}
            onSave={(body) => save("/queue", body, "Pasien masuk antrean.")}
          />
        </Dialog>
      )}
      {modal?.kind === "record" && (
        <Dialog title="Entri rekam medis baru" close={close}>
          <RecordForm
            pets={data.pets}
            diagnoses={data.diagnoses}
            options={modal}
            close={close}
            onSave={(body) => save("/records", body, "Rekam medis tersimpan.")}
          />
        </Dialog>
      )}
      {modal?.kind === "detail" && (
        <Dialog title="Detail rekam medis" close={close}>
          <RecordDetail visit={modal.record} />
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
