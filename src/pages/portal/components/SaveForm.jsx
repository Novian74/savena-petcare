import { useState } from "react";
import { Alert } from "../../../shared/common";

function Submit({ busy, close, label = "Simpan" }) {
  return (
    <div className="dialog-actions">
      <button className="btn secondary" type="button" onClick={close}>
        Batal
      </button>
      <button className="btn primary" disabled={busy} type="submit">
        {busy ? "Menyimpan…" : label}
      </button>
    </div>
  );
}

export default function SaveForm({
  children,
  onSave,
  transform = (data) => data,
  close,
  label,
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onSave(
        transform(Object.fromEntries(new FormData(event.currentTarget))),
      );
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="clinic-form" onSubmit={submit}>
      {children}
      <Alert>{error}</Alert>
      <Submit busy={busy} close={close} label={label} />
    </form>
  );
}
