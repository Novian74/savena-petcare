import { lazy, Suspense, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import "@fontsource-variable/plus-jakarta-sans";
import "./shared/base.css";
import Landing from "./pages/landing/Landing";

const Portal = lazy(() => import("./pages/portal/Portal"));

function App() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, behavior: "instant" });
    const sectionPath = pathname.replace(/\/$/, "").toLowerCase();
    document.title = ["/dokter/penitipan/pengaturan", "/dokter/pengaturan/penitipan"].includes(sectionPath)
      ? "Pengaturan Penitipan · SAVENA Petcare"
      : sectionPath === "/dokter/pengaturan"
      ? "Pengaturan · SAVENA Petcare"
      : sectionPath === "/dokter/penitipan"
      ? "Penitipan Hewan · SAVENA Petcare"
      : sectionPath.startsWith("/dokter")
      ? "Portal Dokter · SAVENA Petcare"
      : "SAVENA Petcare · Klinik Hewan Gedangan";
  }, [pathname, hash]);
  return (
    <Suspense fallback={<p className="empty">Memuat portal Savena…</p>}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/dokter" element={<Portal />} />
        <Route path="/dokter/pasien" element={<Portal />} />
        <Route path="/dokter/pasien/:patientId/rekam-medis" element={<Portal />} />
        <Route path="/dokter/penitipan" element={<Portal />} />
        <Route path="/dokter/penitipan/pengaturan" element={<Portal />} />
        <Route path="/dokter/pengaturan" element={<Portal />} />
        <Route path="/dokter/pengaturan/penitipan" element={<Portal />} />
        <Route
          path="*"
          element={
            <main className="empty">
              <h1>Halaman tidak ditemukan</h1>
              <Link to="/">Kembali ke beranda</Link>
            </main>
          }
        />
      </Routes>
    </Suspense>
  );
}

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
