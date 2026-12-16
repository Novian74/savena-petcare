import { UsersRound } from "lucide-react";
import { IconTile } from "../../../shared/common";
import { countsBy, decimal, palette } from "../dashboard/analytics";

const speciesColors = { Kucing: palette[0], Anjing: palette[1], Kelinci: palette[3] };

export default function PatientStats({ data }) {
  const { pets } = data;
  const linkedOwners = new Set(pets.map((pet) => pet.ownerId)).size;
  const species = countsBy(pets, "species").map(([name, count]) => ({
    name, count, color: speciesColors[name] || palette[2],
  }));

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
    </div>
  );
}
