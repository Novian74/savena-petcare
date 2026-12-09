import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Bot,
  CalendarDays,
  CircleCheck,
  ClipboardCheck,
  ClipboardPlus,
  Clock3,
  Heart,
  Hotel,
  MapPin,
  Menu,
  MessageCircle,
  Navigation,
  PawPrint,
  Phone,
  SendHorizontal,
  Shield,
  ShieldAlert,
  ShoppingBag,
  ShowerHead,
  Stethoscope,
  X,
} from "lucide-react";
import { Alert, api, Brand, Dialog, IconTile } from "../../shared/common";
import { clinic, hoursToday } from "../../../clinic.js";
import "./landing.css";

const sections = [
  ["home", "Home"],
  ["layanan", "Layanan & Fasilitas"],
  ["standar", "Cara Kami Merawat"],
  ["dokter", "Tentang drh. Yuriska"],
  ["resepsionis", "Resepsionis Virtual"],
  ["lokasi", "Lokasi"],
];
const whatsApp = (import.meta.env.VITE_WHATSAPP_NUMBER || "").replace(
  /\D/g,
  "",
);
const contactLabel = whatsApp ? "Booking WhatsApp" : "Hubungi Klinik";
const quickQuestions = [
  [PawPrint, "Tarif Grooming"],
  [Clock3, "Jam Buka"],
  [MapPin, "Lokasi Gedangan"],
];
const services = [
  {
    title: "Pemeriksaan & Pengobatan Hewan",
    icon: ClipboardPlus,
    tone: "navy",
    body: "Periksa kesehatan hewan peliharaan, diskusikan keluhannya dengan dokter hewan, dan tanyakan jadwal vaksinasi atau kontrol.",
    tags: ["Pemeriksaan Kesehatan", "Vaksinasi", "Kontrol"],
    footer: "Tanyakan jadwal pemeriksaan",
  },
  {
    title: "Grooming Hewan",
    icon: ShowerHead,
    tone: "cyan",
    body: "Perawatan kebersihan hewan peliharaan. Hubungi Savena untuk menanyakan jenis grooming, tarif, dan jadwal yang tersedia.",
    footer: "Perawatan bulu dan kebersihan",
  },
  {
    title: "Petshop & Pakan Hewan",
    icon: ShoppingBag,
    tone: "amber",
    body: "Temukan pakan dan perlengkapan harian untuk hewan peliharaan. Untuk kebutuhan pakan khusus, tanyakan kepada dokter hewan.",
    footer: "Pakan & perlengkapan harian",
  },
  {
    title: "Penitipan Hewan",
    icon: Hotel,
    tone: "blue",
    body: "Layanan penitipan saat kamu perlu bepergian. Hubungi klinik untuk mengecek ketersediaan tempat dan syarat penitipan.",
    footer: "Cek ketersediaan sebelum datang",
  },
];
const standards = [
  [
    PawPrint,
    "cyan",
    "Penanganan yang Lembut",
    "Tim menyesuaikan cara menangani hewan dengan kondisinya agar pemeriksaan bisa berlangsung lebih nyaman.",
  ],
  [
    ClipboardCheck,
    "navy",
    "Panduan Setelah Pemeriksaan",
    "Tanyakan kepada dokter cara merawat hewan di rumah, apa yang perlu dipantau, dan kapan perlu kontrol kembali.",
  ],
  [
    Bot,
    "amber",
    "Resepsionis Virtual",
    "Cek jam buka, temukan lokasi, dan dapatkan kontak klinik. Pertanyaan kesehatan diarahkan ke dokter hewan.",
  ],
];

function Eyebrow({ children, outline = false, icon: Icon }) {
  return (
    <span className={`eyebrow ${outline ? "outline" : ""}`}>
      {Icon ? <Icon size={15} /> : !outline && <i />}
      {children}
    </span>
  );
}

function Receptionist({ book }) {
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [messages, setMessages] = useState([
    {
      from: "visitor",
      text: "Halo, Savena Petcare buka jam berapa hari ini?",
    },
    {
      from: "assistant",
      text: `Halo! Jam buka Savena Petcare hari ini pukul ${hoursToday()}.`,
    },
    {
      from: "visitor",
      text: "Kalau hewan peliharaan saya sedang sakit, bagaimana cara konsultasi?",
    },
    {
      from: "assistant",
      text: "Hubungi klinik agar tim bisa membantu menyiapkan pemeriksaan dengan dokter hewan.",
      kind: "doctor",
    },
  ]);
  const log = useRef(null);
  useEffect(() => {
    if (log.current && (messages.length > 4 || pending))
      log.current.scrollTop = log.current.scrollHeight;
  }, [messages, pending]);

  async function send(question) {
    const message = question.trim();
    if (!message || pending) return;
    setInput("");
    setMessages((previous) => [
      ...previous,
      { from: "visitor", text: message },
    ]);
    setPending(true);
    try {
      const reply = await api("/chat", { body: { message } });
      setMessages((previous) => [
        ...previous,
        { from: "assistant", text: reply.message, kind: reply.kind },
      ]);
    } catch {
      setInput(message);
      setMessages((previous) => [
        ...previous,
        {
          from: "assistant",
          text: "Resepsionis virtual sedang tidak tersedia. Kamu bisa menghubungi klinik melalui nomor telepon di bagian Lokasi.",
          kind: "contact",
        },
      ]);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="reception-card">
      <div className="reception-head">
        <IconTile icon={Bot} />
        <div>
          <strong>Resepsionis Virtual Savena</strong>
          <small>Klinik Hewan Gedangan, Sidoarjo</small>
        </div>
      </div>
      <div className="reception-notice">
        <Shield size={15} /> Informasi umum dan administrasi klinik.
      </div>
      <div className="chat-log" role="log" aria-live="polite" ref={log}>
        {messages.map(({ from, text, kind }, index) => (
          <div className={`chat-line ${from}`} key={index}>
            {from === "assistant" && (
              <span className="chat-avatar">
                <Bot size={16} />
              </span>
            )}
            <div className={`bubble ${kind === "doctor" ? "medical" : ""}`}>
              {kind === "doctor" && (
                <strong>
                  <ShieldAlert size={15} /> Hubungi dokter hewan
                </strong>
              )}
              <span>{text}</span>
              {(kind === "doctor" || kind === "contact") && (
                <button
                  type="button"
                  className="text-button"
                  onClick={() =>
                    book(
                      kind === "doctor"
                        ? "Konsultasi dokter"
                        : "Hubungi Klinik",
                    )
                  }
                >
                  Lihat kontak klinik
                </button>
              )}
              {kind === "map" && (
                <a className="text-button" href="#lokasi">
                  Lihat lokasi
                </a>
              )}
            </div>
          </div>
        ))}
        {pending && <p className="muted typing">Sedang menjawab…</p>}
      </div>
      <div className="chat-quick">
        <small>Tanya cepat</small>
        {quickQuestions.map(([Icon, question]) => (
          <button
            type="button"
            disabled={pending}
            key={question}
            onClick={() => send(question)}
          >
            <Icon size={13} />
            {question}
          </button>
        ))}
      </div>
      <form
        className="chat-form"
        onSubmit={(event) => {
          event.preventDefault();
          send(input);
        }}
      >
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          maxLength={500}
          aria-label="Pertanyaan untuk resepsionis"
          placeholder="Tanya seputar layanan klinik atau jadwal…"
        />
        <button
          className="icon-button"
          type="submit"
          disabled={!input.trim() || pending}
          aria-label="Kirim pertanyaan"
        >
          <SendHorizontal size={18} />
        </button>
      </form>
    </div>
  );
}

function Booking({ reason, close }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState(
    `Halo Savena Petcare, saya ingin menanyakan ${reason.toLowerCase()}. Mohon informasi jadwal yang tersedia. Terima kasih.`,
  );
  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message.trim());
      setCopied(true);
    } catch {
      setError("Pilih dan salin pesan dari kotak teks.");
    }
  }

  if (!whatsApp) {
    return (
      <Dialog title={reason} close={close}>
        <p>
          Telepon Savena Petcare untuk menanyakan jadwal, layanan, atau
          ketersediaan tempat penitipan.
        </p>
        <div className="dialog-actions">
          <a className="btn primary" href={clinic.phoneLink}>
            <Phone size={17} /> {clinic.phone}
          </a>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog title={reason} close={close}>
      <p className="muted">Siapkan pesan sebelum membuka WhatsApp.</p>
      <label className="field">
        Pesan
        <textarea
          rows="4"
          value={message}
          onChange={(event) => {
            setMessage(event.target.value);
            setCopied(false);
          }}
        />
      </label>
      <Alert>{error}</Alert>
      <div className="dialog-actions">
        <button
          className="btn secondary"
          type="button"
          onClick={copyMessage}
          disabled={!message.trim()}
        >
          {copied ? "Pesan disalin" : "Salin pesan"}
        </button>
        {message.trim() && (
          <a
            className="btn primary"
            href={`https://wa.me/${whatsApp}?text=${encodeURIComponent(message.trim())}`}
            target="_blank"
            rel="noreferrer"
          >
            <MessageCircle size={17} /> Buka WhatsApp
          </a>
        )}
      </div>
    </Dialog>
  );
}

export default function Landing() {
  const [mobileNav, setMobileNav] = useState(false);
  const [booking, setBooking] = useState("");
  const [active, setActive] = useState("home");
  const today = hoursToday();
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-16% 0px -55% 0px" },
    );
    sections.forEach(([id]) => observer.observe(document.getElementById(id)));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="landing-page">
      <div className="hero-background" id="home">
        <header className="site-header wrap">
          <Brand />
          <nav
            className={mobileNav ? "site-nav open" : "site-nav"}
            aria-label="Navigasi publik"
          >
            {sections.map(([id, label]) => (
              <a
                key={id}
                className={active === id ? "active" : ""}
                aria-current={active === id ? "location" : undefined}
                href={`#${id}`}
                onClick={() => {
                  setActive(id);
                  setMobileNav(false);
                }}
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="header-actions">
            <Link className="btn nav-portal" to="/dokter">
              <ClipboardPlus size={16} /> Portal Ambulator
            </Link>
            <button
              className="btn primary nav-book"
              onClick={() => setBooking(contactLabel)}
            >
              <i className="status-dot" /> {contactLabel}
            </button>
            <button
              className="icon-button menu-toggle"
              aria-label={mobileNav ? "Tutup menu" : "Buka menu"}
              aria-expanded={mobileNav}
              onClick={() => setMobileNav(!mobileNav)}
            >
              {mobileNav ? <X /> : <Menu />}
            </button>
          </div>
        </header>

        <section className="hero wrap" aria-labelledby="hero-title">
          <div className="hero-copy">
            <div className="hero-status">
              <i className="status-dot" />
              <b>Klinik Hewan Gedangan · Sidoarjo</b>
              <span>{today}</span>
            </div>
            <h1 id="hero-title">
              Klinik Hewan, Petshop, <br className="desktop-break" />
              dan Grooming <br className="desktop-break" />
              <em>di Gedangan.</em>
            </h1>
            <p>
              Savena Petcare melayani pemeriksaan kesehatan, grooming,
              penitipan, dan kebutuhan harian hewan peliharaan di Gedangan,
              Sidoarjo.
            </p>
            <div className="hero-actions">
              <button
                className="btn primary"
                onClick={() => setBooking(contactLabel)}
              >
                <CalendarDays size={18} /> {contactLabel}
              </button>
              <a className="btn secondary" href="#resepsionis">
                <Bot size={18} /> Tanya Resepsionis
              </a>
            </div>
            <div className="hero-facts">
              <div>
                <strong>1.200</strong>
                <small>Pelanggan</small>
              </div>
              <div>
                <strong>
                  4.9<span className="fact-star"> ★</span>
                </strong>
                <small>Kepuasan Pelanggan</small>
              </div>
              <div>
                <strong>
                  7<span> / 7 Hari</span>
                </strong>
                <small>Layanan Setiap Hari</small>
              </div>
            </div>
          </div>
          <div className="hero-visual">
            <figure className="hero-photo">
              <img
                src="/media/clinic-hero.webp"
                alt="Ilustrasi pemeriksaan hewan peliharaan di klinik"
                fetchPriority="high"
              />
              <figcaption className="photo-credit">
                <div>
                  <small>DOKTER HEWAN SAVENA</small>
                  <strong>drh. Yuriska Nurhastuti</strong>
                  <span>Savena Petcare · Foto ilustrasi</span>
                </div>
                <BadgeCheck size={22} />
              </figcaption>
            </figure>
            <div className="float-card gentle">
              <IconTile icon={Heart} />
              <div>
                <strong>Penanganan Lembut</strong>
                <small>Perawatan untuk hewan peliharaan</small>
              </div>
            </div>
            <div className="float-card hours">
              <IconTile icon={Clock3} tone="amber" />
              <div>
                <strong>{today}</strong>
                <small>
                  <i className="status-dot" /> Jam buka hari ini
                </small>
              </div>
            </div>
          </div>
        </section>
      </div>

      <main>
        <section className="site-section wrap" id="layanan">
          <div className="section-head split">
            <div>
              <Eyebrow>KLINIK HEWAN & PETSHOP</Eyebrow>
              <h2>Layanan Kesehatan dan Perawatan Hewan</h2>
            </div>
            <p>
              Bawa hewan peliharaanmu untuk diperiksa, dirawat, atau dititipkan.
              Petshop Savena juga menyediakan kebutuhan sehari-hari.
            </p>
          </div>
          <div className="services-grid">
            {services.map(
              ({ title, icon, tone, body, tags, footer }, index) => (
                <article
                  className={`service-card service-${index}`}
                  key={title}
                >
                  <IconTile icon={icon} tone={tone} />
                  <h3>{title}</h3>
                  <p>{body}</p>
                  {tags && (
                    <div className="service-tags">
                      {tags.map((tag) => (
                        <span key={tag}>{tag}</span>
                      ))}
                    </div>
                  )}
                  {index === 0 ? (
                    <button
                      className="service-link"
                      onClick={() => setBooking("Jadwal pemeriksaan")}
                    >
                      {footer}
                      <ArrowRight size={17} />
                    </button>
                  ) : (
                    <small>{footer}</small>
                  )}
                </article>
              ),
            )}
          </div>
        </section>

        <section className="site-section tinted" id="standar">
          <div className="wrap">
            <div className="section-head centered">
              <Eyebrow outline>CARA KAMI MERAWAT</Eyebrow>
              <h2>Perawatan yang Nyaman dan Mudah Diakses</h2>
              <p>
                Kami mendampingi pemilik hewan sejak mencari informasi hingga
                pemeriksaan dan perawatan lanjutan.
              </p>
            </div>
            <div className="standard-grid">
              {standards.map(([icon, tone, title, description]) => (
                <article className="standard-card" key={title}>
                  <IconTile icon={icon} tone={tone} />
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="site-section wrap" id="dokter">
          <div className="doctor-card">
            <figure className="doctor-photo">
              <img
                src="/media/doctor-portrait.webp"
                alt="Foto ilustrasi dokter hewan"
                loading="lazy"
              />
              <figcaption>
                <Shield size={18} />
                <span>Foto ilustrasi · Savena Petcare</span>
              </figcaption>
            </figure>
            <div className="doctor-copy">
              <Eyebrow>DOKTER HEWAN SAVENA</Eyebrow>
              <h2>drh. Yuriska Nurhastuti</h2>
              <p className="doctor-statement">
                Setiap hewan berhak ditangani dengan lembut, diperiksa dengan
                teliti, dan dirawat dengan penuh perhatian.
              </p>
              <p>
                drh. Yuriska memimpin layanan klinik dan mendampingi pemilik
                memahami pemeriksaan, perawatan, serta tindak lanjut untuk hewan
                kesayangan mereka.
              </p>
              <div className="doctor-values">
                <div>
                  <CircleCheck size={19} />
                  <span>
                    <strong>Edukasi Transparan</strong>
                    <small>Penjelasan pemeriksaan dan rencana perawatan.</small>
                  </span>
                </div>
                <div>
                  <Shield size={19} />
                  <span>
                    <strong>Protokol Sterilisasi</strong>
                    <small>
                      Area periksa dan peralatan dirawat secara rutin.
                    </small>
                  </span>
                </div>
              </div>
              <button
                className="btn primary"
                onClick={() => setBooking("Hubungi Dokter")}
              >
                <Phone size={17} />{" "}
                {whatsApp ? "Hubungi via WhatsApp" : "Hubungi Klinik"}
              </button>
            </div>
          </div>
        </section>

        <section className="site-section tinted" id="resepsionis">
          <div className="wrap reception-grid">
            <div>
              <Eyebrow outline icon={Bot}>
                RESEPSIONIS VIRTUAL
              </Eyebrow>
              <h2>Tanya Seputar Savena Petcare</h2>
              <p>
                Cek jam buka, temukan lokasi, atau cari tahu cara menghubungi
                klinik untuk menanyakan layanan dan tarif.
              </p>
              <div className="medical-notice">
                <strong>
                  <ShieldAlert size={17} /> Panduan untuk pertanyaan medis
                </strong>
                <p>
                  Resepsionis menangani informasi umum. Keluhan kesehatan dan
                  permintaan obat diarahkan ke dokter hewan.
                </p>
              </div>
              <small className="capstone">
                <i className="status-dot" /> Capstone Dicoding Asah 2026
              </small>
            </div>
            <Receptionist book={setBooking} />
          </div>
        </section>

        <section className="site-section wrap location-grid" id="lokasi">
          <div>
            <Eyebrow>LOKASI & KONTAK</Eyebrow>
            <h2>Kunjungi Savena Petcare di Gedangan</h2>
            <p>
              Temukan Savena Petcare di Griya Permata Gedangan, Keboansikep,
              Sidoarjo.
            </p>
            <div className="address-card">
              <div>
                <IconTile icon={MapPin} tone="blue" />
                <span>
                  <strong>{clinic.name}</strong>
                  <small>{clinic.address}</small>
                </span>
              </div>
              <dl className="address-hours" aria-label="Jam buka">
                {clinic.hours.map(({ days, time }) => (
                  <div key={days}>
                    <dt>{days}</dt>
                    <dd>{time}</dd>
                  </div>
                ))}
              </dl>
              <a
                className="btn primary"
                href={clinic.mapLink}
                target="_blank"
                rel="noreferrer"
              >
                <Navigation size={17} /> Buka Petunjuk Arah Google Maps
              </a>
            </div>
            <div className="emergency">
              <ShieldAlert size={20} />
              <span>
                <b>Telepon Savena Petcare</b>
                <small>{clinic.phone}</small>
              </span>
              <a className="btn" href={clinic.phoneLink}>
                Telepon
              </a>
            </div>
          </div>
          <div className="map-frame">
            <iframe
              title="Lokasi Savena Petcare di Google Maps"
              loading="lazy"
              src={clinic.mapEmbed}
            />
            <a
              className="btn primary"
              href={clinic.mapLink}
              target="_blank"
              rel="noreferrer"
            >
              <Navigation size={16} /> Navigasi Sekarang
            </a>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap footer-grid">
          <div>
            <Brand footer />
            <p>
              Klinik hewan, petshop, grooming, dan penitipan di Gedangan,
              Sidoarjo.
            </p>
          </div>
          <div>
            <h2>Navigasi Klinik</h2>
            {sections.slice(1).map(([id, label]) => (
              <a key={id} href={`#${id}`}>
                {label}
              </a>
            ))}
          </div>
          <div>
            <h2>Jam Layanan</h2>
            <div className="footer-hours">
              {clinic.hours.map(({ days, time }) => (
                <span key={days}>
                  {days} · <b>{time}</b>
                </span>
              ))}
              <a href={clinic.phoneLink}>{clinic.phone}</a>
            </div>
          </div>
        </div>
        <div className="wrap footer-bottom">
          <span>© 2026 SAVENA PETCARE Gedangan, Sidoarjo</span>
          <span>Capstone Dicoding Asah 2026</span>
        </div>
      </footer>
      {booking && <Booking reason={booking} close={() => setBooking("")} />}
    </div>
  );
}
