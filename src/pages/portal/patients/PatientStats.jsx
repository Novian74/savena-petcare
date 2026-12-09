import { UsersRound } from "lucide-react";
import { Line } from "react-chartjs-2";
import { IconTile } from "../../../shared/common";
import { countsBy, decimal, palette, showDate } from "../dashboard/analytics";

const speciesColors = { Kucing: palette[0], Anjing: palette[1], Kelinci: palette[3] };
const weekLength = 7;
const dayMs = 86_400_000;

function recentActivity(records) {
  if (!records.length) return { activity: [], patients: 0 };
  const lastDate = Date.parse(records[0].date);
  const firstDate = lastDate - (weekLength - 1) * dayMs;
  const daily = Array.from({ length: weekLength }, () => new Set());
  const patients = new Set();
  for (const record of records) {
    const dayIndex = (Date.parse(record.date) - firstDate) / dayMs;
    if (dayIndex < 0) break;
    daily[dayIndex].add(record.petId);
    patients.add(record.petId);
  }
  return {
    activity: daily.map((day) => day.size),
    patients: patients.size,
    period: `${showDate(firstDate)} – ${showDate(lastDate)}`,
  };
}

export default function PatientStats({ data }) {
  const { pets, records } = data;
  const linkedOwners = new Set(pets.map((pet) => pet.ownerId)).size;
  const species = countsBy(pets, "species").map(([name, count]) => ({
    name, count, color: speciesColors[name] || palette[2],
  }));
  const { activity, patients, period } = recentActivity(records);

  return (
    <div className="patient-stats">
      <article className="panel patient-stat owner-stat">
        <div>
          <h2>Total Pemilik Terdaftar</h2>
          <strong>{decimal(data.owners.length)}</strong>
          <p>{decimal(linkedOwners)} pemilik terhubung ke profil hewan</p>
        </div>
        <IconTile icon={UsersRound} tone="blue" />
      </article>
      <article className="panel patient-stat pet-stat">
        <div>
          <h2>Total Hewan Terdaftar</h2>
          <p><strong>{decimal(pets.length)}</strong> ekor</p>
        </div>
        <div className="species-distribution" aria-hidden="true">
          {species.map(({ name, count, color }) => <span key={name} style={{ flexGrow: count, background: color }} />)}
        </div>
        <ul className="species-legend">
          {species.map(({ name, count, color }) => (
            <li key={name}><i style={{ background: color }} />{name} {decimal(100 * count / pets.length, 0)}%</li>
          ))}
        </ul>
      </article>
      <article className="panel patient-stat recent-stat">
        <div>
          <h2>Pasien pada Pekan Terakhir</h2>
          <strong>{decimal(patients)}</strong> pasien
          <p>{period || "Belum ada kunjungan"}</p>
        </div>
        {activity.length > 0 && (
          <div className="patient-sparkline">
            <Line
              role="img"
              aria-label={`Jumlah pasien per hari selama ${period}: ${activity.join(", ")}`}
              data={{
                labels: activity.map((_, index) => index),
                datasets: [{ data: activity, borderColor: palette[1], borderWidth: 2, pointRadius: 0 }],
              }}
              options={{
                animation: false, maintainAspectRatio: false,
                scales: { x: { display: false }, y: { display: false, beginAtZero: true } },
                plugins: { legend: { display: false }, tooltip: { enabled: false } },
              }}
            />
          </div>
        )}
      </article>
    </div>
  );
}
