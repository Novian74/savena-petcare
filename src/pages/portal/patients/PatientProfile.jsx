import { PawPrint } from "lucide-react";

const speciesTones = { Kucing: "cat", Anjing: "dog", Kelinci: "rabbit" };
export const jakartaDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" });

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
