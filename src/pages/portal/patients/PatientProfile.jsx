import { ClipboardList, PawPrint } from "lucide-react";
import { showDate } from "../dashboard/analytics";

const speciesTones = { Kucing: "cat", Anjing: "dog", Kelinci: "rabbit" };
const jakartaDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" });

export function petAge(birth) {
  if (!birth) return "";
  const [year, month, day] = jakartaDate.format(new Date()).split("-").map(Number);
  const [birthYear, birthMonth, birthDay] = birth.split("-").map(Number);
  const months = (year - birthYear) * 12 + month - birthMonth - Number(day < birthDay);
  if (months < 0 || !Number.isFinite(months)) return "";
  if (months === 0) return "Kurang dari 1 bulan";
  if (months < 12) return `${months} bulan`;
  const remainder = months % 12;
  return `${Math.floor(months / 12)} tahun${remainder ? ` ${remainder} bulan` : ""}`;
}

export function PetAvatar({ species, breed }) {
  const tone = speciesTones[species] || "other";
  const variation = tone === "cat" && /persia|anggora|ragdoll/i.test(breed || "") ? " cat-longhair" : "";
  return <span className={`pet-avatar ${tone}${variation}`} aria-hidden="true"><PawPrint size={20} /></span>;
}

export function PatientDetail({ pet, visitCount, lastVisit, seeRecords }) {
  const fields = [
    ["Ras", pet.breed], ["Umur perkiraan", petAge(pet.birth)],
    ["Jenis kelamin", pet.sex], ["Warna", pet.color],
    ["Nama pemilik", pet.owner], ["Nomor kontak", pet.phone],
    ["Alamat", pet.address], ["Kunjungan terakhir", lastVisit && showDate(lastVisit.date)],
    ["Catatan medis", visitCount],
  ];
  return (
    <div className="record-detail patient-detail">
      <div className="patient-pet">
        <PetAvatar species={pet.species} breed={pet.breed} />
        <div>
          <h3>{pet.name}</h3>
          <p className="muted">#{pet.id} · {pet.species}</p>
        </div>
      </div>
      <dl>
        {fields.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value === 0 ? value : value || "—"}</dd></div>
        ))}
      </dl>
      <div className="dialog-actions">
        <button className="btn primary" type="button" onClick={() => seeRecords(pet.id)}>
          <ClipboardList size={16} /> Lihat Riwayat Rekam Medis
        </button>
      </div>
    </div>
  );
}
