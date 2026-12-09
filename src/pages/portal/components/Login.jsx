import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Alert, Brand, Dialog } from "../../../shared/common";

export default function Login({ authenticate }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function login(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await authenticate({ email, password });
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-page">
      <div className="login-nav wrap">
        <Brand portal />
      </div>
      <Dialog title="Portal Ambulator">
        <p>Masuk dengan akun demo untuk membuka dashboard dokter.</p>
        <form onSubmit={login}>
          <label className="field">
            Email dokter
            <input
              type="email"
              value={email}
              required
              autoComplete="username"
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="field">
            Kata sandi
            <input
              type="password"
              value={password}
              required
              autoComplete="current-password"
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <Alert>{error}</Alert>
          <button className="btn primary" disabled={busy}>
            {busy ? "Memeriksa…" : "Masuk ke Portal"} <ArrowRight size={16} />
          </button>
        </form>
        <div className="dialog-actions">
          <Link className="btn secondary" to="/">
            <ArrowLeft size={17} /> Beranda Publik
          </Link>
          <button
            className="btn soft"
            type="button"
            onClick={() => {
              setEmail("dokter@savena.test");
              setPassword("savena-demo-2026");
            }}
          >
            Isi akun demo
          </button>
        </div>
      </Dialog>
    </main>
  );
}
