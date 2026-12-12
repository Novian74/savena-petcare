import { useEffect, useRef } from "react";
import { HeartPulse, X } from "lucide-react";
import { Link } from "react-router-dom";
import { whatsappLink } from "./whatsapp";

export async function api(
  path,
  { token, body, method = body ? "POST" : "GET", responseType = "json" } = {},
) {
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      ...(body && { "Content-Type": "application/json" }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(responseType === "pdf" && { Accept: "application/pdf" }),
    },
    body: body && JSON.stringify(body),
  });
  if (responseType === "pdf" && response.ok && response.headers.get("content-type")?.startsWith("application/pdf")) {
    return response.blob();
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data || responseType === "pdf") {
    throw Object.assign(
      new Error(data?.message || "Server belum bisa dihubungi."),
      { status: response.status },
    );
  }
  return data;
}

export function Brand({ footer = false, portal = false }) {
  return (
    <Link to="/" className="brand" aria-label="Savena Petcare, beranda">
      <span className="brand-mark">
        <HeartPulse size={20} strokeWidth={2.2} />
      </span>
      <span>
        <strong>{footer || portal ? "SAVENA PETCARE" : "SAVENA"}</strong>
        <small>
          {footer
            ? "Klinik Hewan Gedangan · Sidoarjo"
            : portal
              ? "KLINIK HEWAN GEDANGAN"
              : "PETCARE GEDANGAN"}
        </small>
      </span>
    </Link>
  );
}

export function Dialog({ title, children, close, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`dialog ${wide ? "dialog-wide" : ""}`}
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        close?.();
      }}
    >
      <div className="dialog-body">
        <div className="dialog-heading">
          <h2 id="dialog-title">{title}</h2>
          {close && (
            <button
              type="button"
              className="icon-button"
              aria-label="Tutup dialog"
              onClick={close}
            >
              <X size={20} />
            </button>
          )}
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function Alert({ children }) {
  return (
    children && (
      <p className="form-alert" role="alert">
        {children}
      </p>
    )
  );
}

export function WhatsAppLink({ phone }) {
  const href = whatsappLink(phone);
  return href ? (
    <a className="whatsapp-link" href={href} target="_blank" rel="noreferrer" title="Buka di WhatsApp">
      {phone}
    </a>
  ) : phone;
}

export function IconTile({ icon: Icon, tone = "cyan" }) {
  return (
    <span className={`icon-tile ${tone}`}>
      <Icon size={21} aria-hidden="true" />
    </span>
  );
}
