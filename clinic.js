export const clinic = {
  name: "Savena Petcare",
  address: "Jl. Griya Permata Gedangan No. 34 Blok K1, Sikep, Keboansikep, Kec. Gedangan, Kabupaten Sidoarjo, Jawa Timur 61254",
  phone: "0857-4255-2611",
  phoneLink: "tel:+6285742552611",
  mapLink: "https://maps.app.goo.gl/vKF1ERQtGUnbkpiK9",
  mapEmbed: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3956.7229402943863!2d112.71671819999999!3d-7.384913599999998!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2dd7e5b260741ce5%3A0xb68c9ed771042b9d!2sDokter%20Hewan%20Sidoarjo%20SAVENA%20PETCARE%20(%20Petshop%20%26%20Grooming%20)!5e0!3m2!1sid!2sid!4v1796811762405!5m2!1sid!2sid",
  hours: [
    { days: "Senin", time: "12.00–21.00 WIB" },
    { days: "Selasa–Minggu", time: "09.00–21.00 WIB" },
  ],
};

const clinicWeekday = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  weekday: "long",
});

export function hoursToday(date = new Date()) {
  return clinic.hours[clinicWeekday.format(date) === "Senin" ? 0 : 1].time;
}

export function doctorInitials(name) {
  return name.replace(/^drh\.?\s+/i, "").trim().split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase()).join("");
}

export const hoursSummary = clinic.hours
  .map(({ days, time }) => `${days} pukul ${time}`)
  .join(", ");

export const boardingRates = { room: 40000, clinicFood: 15000 };
export const clinicDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" });

export function boardingDays(start, end) {
  return (Date.parse(end) - Date.parse(start)) / 86_400_000;
}
