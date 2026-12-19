import { ExternalLink } from "lucide-react";

export default function Dashboard({ reportPath }) {
  if (!reportPath) {
    return <p className="panel empty" role="status">Laporan Looker Studio belum dikonfigurasi.</p>;
  }

  return (
    <section className="panel analytics-report" aria-labelledby="report-title">
      <header>
        <h1 id="report-title">Laporan Analitik</h1>
        <a
          className="text-button"
          href={`https://datastudio.google.com/${reportPath}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Buka di tab baru <ExternalLink size={15} aria-hidden="true" />
        </a>
      </header>
      <div className="report-viewport">
        <iframe
          title="Dasbor Analitik Klinik Savena Petcare di Looker Studio"
          src={`https://datastudio.google.com/embed/${reportPath}`}
          width="600"
          height="443"
          allowFullScreen
          sandbox="allow-storage-access-by-user-activation allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        />
      </div>
    </section>
  );
}
