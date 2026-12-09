import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";

Chart.register(
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
);

export const palette = ["#0c365f", "#00a9c8", "#2cb7ed", "#ed9d21", "#dc5268"];
export const visitTypes = [
  "Ambulator Medis",
  "Kontrol / Booster",
  "Grooming",
  "Pakan Klinis",
  "Penitipan",
];
const dateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const monthFormat = new Intl.DateTimeFormat("id-ID", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export const showDate = (value) =>
  value ? dateFormat.format(new Date(value)) : "—";
export const showMonth = (value) => monthFormat.format(new Date(`${value}-01`));
export const decimal = (value, places = 1) =>
  value.toLocaleString("id-ID", { maximumFractionDigits: places });

export function countsBy(list, property) {
  const counts = new Map();
  for (const row of list) {
    const key = row[property] || "Lainnya";
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]);
}

export function VisitChart({ records, month }) {
  const days = new Date(
    Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0),
  ).getUTCDate();
  const buckets = Math.ceil(days / 2);
  const first = Array(buckets).fill(0);
  const follow = Array(buckets).fill(0);
  for (const visit of records) {
    const dayIndex = Math.floor((Number(visit.date.slice(8)) - 1) / 2);
    const bucket = visit.type === "Kontrol / Booster" ? follow : first;
    bucket[dayIndex]++;
  }
  const trend = first.map((n, index) => {
    const start = Math.max(0, index - 1);
    const end = Math.min(buckets - 1, index + 1);
    let total = 0;
    for (let day = start; day <= end; day++) total += first[day] + follow[day];
    return Math.round((total / (end - start + 1)) * 10) / 10;
  });
  const labels = first.map((_, index) =>
    String(index * 2 + 1).padStart(2, "0"),
  );
  return (
    <div className="visit-chart">
      <Bar
        role="img"
        aria-label={`Tren kunjungan harian ${showMonth(month)}`}
        data={{
          labels,
          datasets: [
            {
              type: "line",
              label: "Rata-rata 3 kelompok",
              data: trend,
              borderColor: palette[1],
              borderWidth: 2,
              tension: 0.4,
              pointRadius: 0,
              order: 0,
            },
            {
              label: "Kunjungan Lainnya",
              data: first,
              backgroundColor: palette[0],
              borderRadius: 4,
              maxBarThickness: 12,
              order: 1,
            },
            {
              label: "Kontrol / Booster",
              data: follow,
              backgroundColor: palette[1],
              borderRadius: 4,
              maxBarThickness: 12,
              order: 1,
            },
          ],
        }}
        options={{
          maintainAspectRatio: false,
          interaction: { intersect: false, mode: "index" },
          scales: {
            x: {
              grid: { display: false },
              ticks: { maxTicksLimit: 6, color: "#627489" },
            },
            y: {
              beginAtZero: true,
              ticks: { precision: 0, color: "#627489" },
              grid: { color: "#e6edf6" },
              border: { display: false },
            },
          },
          plugins: { legend: { display: false } },
        }}
      />
    </div>
  );
}

export function ServiceChart({ records }) {
  const counts = countsBy(records, "type");
  const total = records.length;
  if (!total)
    return <p className="empty">Tidak ada layanan pada filter ini.</p>;
  const percentage = (amount) => Math.round((100 * amount) / total);
  return (
    <>
      <div className="donut-wrap">
        <Doughnut
          data={{
            labels: counts.map(([label]) => label),
            datasets: [
              {
                data: counts.map(([, count]) => count),
                backgroundColor: palette,
                borderWidth: 0,
                borderRadius: 5,
                spacing: 0,
              },
            ],
          }}
          options={{ cutout: "73%", plugins: { legend: { display: false } } }}
          aria-label="Proporsi jenis layanan"
          role="img"
        />
        <div className="donut-center">
          <strong>{percentage(counts[0][1])}%</strong>
          <small>{counts[0][0]}</small>
        </div>
      </div>
      <div className="donut-legend">
        {counts.map(([label, count], index) => (
          <div key={label}>
            <span>
              <i style={{ background: palette[index] }} /> {label}
            </span>
            <strong>{percentage(count)}%</strong>
          </div>
        ))}
      </div>
    </>
  );
}

export function exportRecords(records) {
  const cell = (value) => {
    const text = String(value ?? "");
    const safe = /^[\s]*[=+@-]|^[\t\r\n]/.test(text) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  const rows = [
    [
      "ID",
      "Tanggal",
      "Pasien",
      "Spesies",
      "Pemilik",
      "Jenis Kunjungan",
      "Anamnesa",
      "Diagnosis",
      "Tindakan",
      "Catatan Obat",
    ],
    ...records.map((visit) => [
      visit.id,
      visit.date,
      visit.pet,
      visit.species,
      visit.owner,
      visit.type,
      visit.complaint,
      visit.diagnosis,
      visit.treatment,
      visit.medication,
    ]),
  ];
  const file = new Blob(
    ["\uFEFF", rows.map((row) => row.map(cell).join(",")).join("\r\n")],
    { type: "text/csv;charset=utf-8" },
  );
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "savena-rekam-medis-demo.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
