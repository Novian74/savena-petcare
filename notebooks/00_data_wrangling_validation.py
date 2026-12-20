# === SETUP & KONFIGURASI ===
from pathlib import Path
import numpy as np
import pandas as pd


def Break(title: str, emoji: str = '⚙️', ch: str = '=', n: int = 72):
    print('\n')
    print(ch * n)
    print(f'{emoji} {title.upper()}')
    print(ch * n)


rng = np.random.default_rng(42)

BASE_DIR = Path(__file__).resolve().parent.parent
RAW_DIR = BASE_DIR / 'Data Sintetis' / 'data_clean' / 'data_clean'
OUT_DIR = Path(__file__).resolve().parent / 'data_validated'
OUT_DIR.mkdir(parents=True, exist_ok=True)

Break('1. Baca Dataset Asli (data_clean Tetap Utuh)', '📥')
pemilik = pd.read_csv(RAW_DIR / 'pemilik.csv', dtype={'no_hp': str})
hewan = pd.read_csv(RAW_DIR / 'hewan.csv')
ambulator = pd.read_csv(RAW_DIR / 'rekam_medis_ambulator.csv')
penitipan = pd.read_csv(RAW_DIR / 'persetujuan_penitipan.csv')
operasi = pd.read_csv(RAW_DIR / 'persetujuan_operasi.csv')
transaksi = pd.read_csv(RAW_DIR / 'transaksi_klinik.csv')
transaksi_item = pd.read_csv(RAW_DIR / 'transaksi_item.csv')
ref_diagnosa = pd.read_csv(RAW_DIR / 'ref_diagnosa.csv')

# === TABEL REFERENSI KANDANG (40 KANDANG / 3 RUANGAN) & KONFIGURASI ===
Break('2. Bangun ref_kandang (40 Kandang) & konfigurasi_klinik v2', '🏠')
kandang_rows = (
    [{'nomor_kandang': f'TS-{i:02d}', 'ruangan': 'Ruang Titip Sehat'} for i in range(1, 21)]
    + [{'nomor_kandang': f'RN-{i:02d}', 'ruangan': 'Rawat Inap Non-Infeksius'} for i in range(1, 13)]
    + [{'nomor_kandang': f'RI-{i:02d}', 'ruangan': 'Rawat Inap Infeksius'} for i in range(1, 9)]
)
ref_kandang = pd.DataFrame(kandang_rows)

konfigurasi = pd.DataFrame([
    {'kunci': 'kapasitas_kandang_total', 'nilai': 40},
    {'kunci': 'kapasitas_ruang_titip_sehat', 'nilai': 20},
    {'kunci': 'kapasitas_ruang_inap_non_infeksius', 'nilai': 12},
    {'kunci': 'kapasitas_ruang_inap_infeksius', 'nilai': 8},
    {'kunci': 'tarif_mulai_dari', 'nilai': 35000},
    {'kunci': 'tarif_periksa_dasar', 'nilai': 35000},
    {'kunci': 'tarif_titip_harian', 'nilai': 40000},
    {'kunci': 'biaya_pakan_klinik_harian', 'nilai': 15000},
    {'kunci': 'tarif_inap_non_infeksius_harian', 'nilai': 55000},
    {'kunci': 'tarif_inap_infeksius_harian', 'nilai': 75000},
    {'kunci': 'tarif_grooming_sehat', 'nilai': 55000},
    {'kunci': 'tarif_grooming_kutu', 'nilai': 70000},
    {'kunci': 'tarif_grooming_jamur', 'nilai': 70000},
    {'kunci': 'tarif_grooming_kutu_jamur', 'nilai': 75000},
])

# === PENYESUAIAN TARIF PERIKSA DASAR (40RB -> 35RB) ===
mask_periksa = transaksi_item['nama_item'] == 'Jasa Periksa Medis'
transaksi_item.loc[mask_periksa, 'harga_satuan'] = 35000
transaksi_item.loc[mask_periksa, 'subtotal'] = transaksi_item.loc[mask_periksa, 'qty'] * 35000

# === PEMETAAN KANDANG TITIP SEHAT & ALOKATOR BEBAS BENTROK ===
penitipan['nomor_kandang'] = penitipan['nomor_kandang'].str.replace('K-', 'TS-', regex=False)

all_days = pd.date_range('2025-11-01', '2026-11-10', freq='D')
occupied = {c: set() for c in ref_kandang['nomor_kandang']}

for _, r in penitipan.iterrows():
    d_in = pd.Timestamp(r['tanggal_masuk'])
    d_out = pd.Timestamp(r['tgl_keluar_aktual'] if pd.notna(r['tgl_keluar_aktual']) else r['tgl_keluar_rencana'])
    for d in pd.date_range(d_in, d_out - pd.Timedelta(days=1), freq='D'):
        occupied[r['nomor_kandang']].add(d)


def allocate_cage(cages, d_in, d_out):
    stay_days = set(pd.date_range(d_in, d_out - pd.Timedelta(days=1), freq='D'))
    for c in cages:
        if occupied[c].isdisjoint(stay_days):
            occupied[c].update(stay_days)
            return c
    return None


next_itm_num = len(transaksi_item) + 1
trx_seq_by_date = {}
for tid in transaksi['id_transaksi']:
    parts = tid.split('-')
    trx_seq_by_date[parts[1]] = max(trx_seq_by_date.get(parts[1], 0), int(parts[2]))

new_trx_rows = []
new_itm_rows = []


def make_trx(tgl_str, id_pem, id_hew, tipe, items):
    global next_itm_num
    ymd = tgl_str.replace('-', '')
    seq = trx_seq_by_date.get(ymd, 0) + 1
    trx_seq_by_date[ymd] = seq
    tid = f'TRX-{ymd}-{seq:03d}'
    total = sum(q * h for _, _, q, h in items)
    metode = rng.choice(['QRIS', 'Tunai', 'Transfer'], p=[0.54, 0.27, 0.19])
    new_trx_rows.append({
        'id_transaksi': tid,
        'tanggal': tgl_str,
        'id_pemilik': id_pem,
        'id_hewan': id_hew,
        'tipe_transaksi': tipe,
        'total_bayar': int(total),
        'metode_pembayaran': metode,
        'status_pembayaran': 'Lunas',
    })
    for kat, nama, q, h in items:
        new_itm_rows.append({
            'id_item': f'ITM-{next_itm_num:04d}',
            'id_transaksi': tid,
            'kategori': kat,
            'nama_item': nama,
            'qty': int(q),
            'harga_satuan': int(h),
            'subtotal': int(q * h),
        })
        next_itm_num += 1
    return tid


# === EKSPANSI PET HOTEL MUSIM LIBUR (TS-16..TS-20) ===
Break('3. Ekspansi Kapasitas Titip Sehat & Bangun Tabel rawat_inap', '🩺')
hew_pem = hewan.set_index('id_hewan')['id_pemilik'].to_dict()
pet_ids = hewan['id_hewan'].tolist()
ts_cages = [f'TS-{i:02d}' for i in range(1, 21)]
rn_cages = [f'RN-{i:02d}' for i in range(1, 13)]
ri_cages = [f'RI-{i:02d}' for i in range(1, 9)]

peak_windows = [
    ('2025-12-21', '2026-01-04'),
    ('2026-03-16', '2026-03-30'),
    ('2026-06-29', '2026-07-12'),
]

extra_ttp = []
next_ttp_num = len(penitipan) + 1
for w_start, w_end in peak_windows:
    cur = pd.Timestamp(w_start)
    end_ts = pd.Timestamp(w_end)
    while cur <= end_ts:
        for _ in range(6):
            dur = int(rng.integers(3, 7))
            d_out = min(cur + pd.Timedelta(days=dur), pd.Timestamp('2026-10-30'))
            dur = (d_out - cur).days
            if dur < 1:
                continue
            cage = allocate_cage(ts_cages, cur, d_out)
            if cage is None:
                continue
            pid = rng.choice(pet_ids)
            opsi = rng.choice(['Klinik', 'Bawa Sendiri'], p=[0.6, 0.4])
            pakan_h = 15000 if opsi == 'Klinik' else 0
            items = [('Penitipan', f'Biaya Penitipan ({dur} hari)', dur, 40000)]
            if pakan_h > 0:
                items.append(('Penitipan', f'Pakan Klinik ({dur} hari)', dur, 15000))
            tid = make_trx(d_out.strftime('%Y-%m-%d'), hew_pem[pid], pid, 'Penitipan', items)
            extra_ttp.append({
                'id_penitipan': f'TTP-{next_ttp_num:04d}',
                'id_hewan': pid,
                'nomor_kandang': cage,
                'tanggal_masuk': cur.strftime('%Y-%m-%d'),
                'tgl_keluar_rencana': d_out.strftime('%Y-%m-%d'),
                'tgl_keluar_aktual': d_out.strftime('%Y-%m-%d'),
                'durasi_hari': dur,
                'status_vaksin': rng.choice(['Sudah', 'Belum'], p=[0.82, 0.18]),
                'status_cacing': rng.choice(['Sudah', 'Belum'], p=[0.82, 0.18]),
                'opsi_pakan': opsi,
                'biaya_pakan_harian': pakan_h,
                'status_pengambilan': 'Selesai',
                'id_transaksi': tid,
            })
            next_ttp_num += 1
        cur += pd.Timedelta(days=2)

if extra_ttp:
    penitipan = pd.concat([penitipan, pd.DataFrame(extra_ttp)], ignore_index=True)

tgl_keluar_eff = pd.to_datetime(penitipan['tgl_keluar_aktual'].fillna(penitipan['tgl_keluar_rencana']))
penitipan['durasi_aktual'] = (tgl_keluar_eff - pd.to_datetime(penitipan['tanggal_masuk'])).dt.days

# === TABEL RAWAT INAP (INFEKSIUS & NON-INFEKSIUS) ===
rawat_rows = []
next_rwi = 1

# 1) Dari 7 tindakan operasi berstatus Rawat Inap
for _, r in operasi[operasi['status_pasien'] == 'Rawat Inap'].iterrows():
    d_in = pd.Timestamp(r['tanggal_operasi'])
    dur = int(rng.integers(3, 6))
    d_out = d_in + pd.Timedelta(days=dur)
    cage = allocate_cage(rn_cages, d_in, d_out)
    if cage:
        new_itm_rows.append({
            'id_item': f'ITM-{next_itm_num:04d}',
            'id_transaksi': r['id_transaksi'],
            'kategori': 'Rawat Inap',
            'nama_item': f'Rawat Inap Non-Infeksius ({dur} hari)',
            'qty': dur,
            'harga_satuan': 55000,
            'subtotal': dur * 55000,
        })
        next_itm_num += 1
        rawat_rows.append({
            'id_rawat_inap': f'RWI-{next_rwi:04d}',
            'id_hewan': r['id_hewan'],
            'id_kunjungan': np.nan,
            'id_operasi': r['id_operasi'],
            'nomor_kandang': cage,
            'ruangan': 'Rawat Inap Non-Infeksius',
            'tanggal_masuk': d_in.strftime('%Y-%m-%d'),
            'tgl_keluar': d_out.strftime('%Y-%m-%d'),
            'durasi_hari': dur,
            'status': 'Pulang',
            'id_transaksi': r['id_transaksi'],
        })
        next_rwi += 1

# 2) Dari kunjungan ambulator kasus infeksius & non-infeksius berat
dx_inf = {'DX-PANLEUKO', 'DX-PARVO', 'DX-DISTEMPER', 'DX-FIP', 'DX-CALICI', 'DX-PNEUMONIA', 'DX-URTI', 'DX-MYIASIS'}
dx_non = {'DX-DEHIDRASI', 'DX-GASTROENT', 'DX-FLUTD', 'DX-CKD', 'DX-PYOMETRA', 'DX-FRAKTUR', 'DX-HIPOGLIKEMIA', 'DX-ANEMIA', 'DX-CYSTITIS', 'DX-ABSES'}

for _, r in ambulator.sort_values('tanggal_kunjungan').iterrows():
    dx_code = r['id_diagnosa']
    if dx_code in dx_inf:
        target_cages, ruang_lbl, tarif, prob = ri_cages, 'Rawat Inap Infeksius', 75000, 0.85
    elif dx_code in dx_non:
        target_cages, ruang_lbl, tarif, prob = rn_cages, 'Rawat Inap Non-Infeksius', 55000, 0.65
    else:
        continue
    if rng.random() > prob:
        continue
    d_in = pd.Timestamp(r['tanggal_kunjungan'])
    dur = int(rng.integers(3, 6))
    d_out = min(d_in + pd.Timedelta(days=dur), pd.Timestamp('2026-10-30'))
    dur = (d_out - d_in).days
    if dur < 1:
        continue
    cage = allocate_cage(target_cages, d_in, d_out)
    if cage is None:
        continue
    new_itm_rows.append({
        'id_item': f'ITM-{next_itm_num:04d}',
        'id_transaksi': r['id_transaksi'],
        'kategori': 'Rawat Inap',
        'nama_item': f'{ruang_lbl} ({dur} hari)',
        'qty': dur,
        'harga_satuan': tarif,
        'subtotal': dur * tarif,
    })
    next_itm_num += 1
    rawat_rows.append({
        'id_rawat_inap': f'RWI-{next_rwi:04d}',
        'id_hewan': r['id_hewan'],
        'id_kunjungan': r['id_kunjungan'],
        'id_operasi': np.nan,
        'nomor_kandang': cage,
        'ruangan': ruang_lbl,
        'tanggal_masuk': d_in.strftime('%Y-%m-%d'),
        'tgl_keluar': d_out.strftime('%Y-%m-%d'),
        'durasi_hari': dur,
        'status': rng.choice(['Pulang', 'Rujuk'], p=[0.94, 0.06]),
        'id_transaksi': r['id_transaksi'],
    })
    next_rwi += 1

# 3) Pasien rawat inap rujukan/observasi saat pekan puncak agar okupansi 40 kandang realistis
for w_start, w_end in peak_windows:
    cur = pd.Timestamp(w_start)
    end_ts = pd.Timestamp(w_end)
    while cur <= end_ts:
        for target_cages, ruang_lbl, tarif, n_try in [
            (rn_cages, 'Rawat Inap Non-Infeksius', 55000, 9),
            (ri_cages, 'Rawat Inap Infeksius', 75000, 6),
        ]:
            for _ in range(n_try):
                dur = int(rng.integers(4, 7))
                d_out = min(cur + pd.Timedelta(days=dur), pd.Timestamp('2026-10-30'))
                dur = (d_out - cur).days
                if dur < 1:
                    continue
                cage = allocate_cage(target_cages, cur, d_out)
                if cage is None:
                    continue
                pid = rng.choice(pet_ids)
                items = [('Rawat Inap', f'{ruang_lbl} ({dur} hari)', dur, tarif)]
                tid = make_trx(d_out.strftime('%Y-%m-%d'), hew_pem[pid], pid, 'Rawat Inap', items)
                rawat_rows.append({
                    'id_rawat_inap': f'RWI-{next_rwi:04d}',
                    'id_hewan': pid,
                    'id_kunjungan': np.nan,
                    'id_operasi': np.nan,
                    'nomor_kandang': cage,
                    'ruangan': ruang_lbl,
                    'tanggal_masuk': cur.strftime('%Y-%m-%d'),
                    'tgl_keluar': d_out.strftime('%Y-%m-%d'),
                    'durasi_hari': dur,
                    'status': 'Pulang',
                    'id_transaksi': tid,
                })
                next_rwi += 1
        cur += pd.Timedelta(days=3)

rawat_inap = pd.DataFrame(rawat_rows)

# === TRANSAKSI GROOMING (4 JENIS LAYANAN RESMI DOKTER) ===
Break('4. Tambahkan Transaksi Layanan Grooming (55rb - 75rb)', '✂️')
groom_menu = [
    ('Grooming Sehat', 55000),
    ('Grooming Kutu', 70000),
    ('Grooming Jamur', 70000),
    ('Grooming Kutu + Jamur', 75000),
]
obs_days = pd.date_range('2025-11-01', '2026-10-30', freq='D')
for d in obs_days:
    # lebih sering di musim pancaroba (Feb-Mar & Okt) dan akhir pekan
    is_wet = d.month in (2, 3, 10)
    lam = 0.65 if d.weekday() >= 5 else 0.38
    if is_wet:
        lam *= 1.35
    n_g = int(rng.poisson(lam))
    for _ in range(n_g):
        pid = rng.choice(pet_ids)
        probs = [0.35, 0.25, 0.25, 0.15] if is_wet else [0.62, 0.16, 0.14, 0.08]
        idx_g = int(rng.choice(4, p=probs))
        g_name, g_price = groom_menu[idx_g]
        make_trx(d.strftime('%Y-%m-%d'), hew_pem[pid], pid, 'Grooming', [('Grooming', g_name, 1, g_price)])

# === GABUNGKAN TRANSAKSI & REKONSILIASI TOTAL BAYAR ===
if new_trx_rows:
    transaksi = pd.concat([transaksi, pd.DataFrame(new_trx_rows)], ignore_index=True)
if new_itm_rows:
    transaksi_item = pd.concat([transaksi_item, pd.DataFrame(new_itm_rows)], ignore_index=True)

transaksi = transaksi.sort_values(['tanggal', 'id_transaksi']).reset_index(drop=True)
sum_by_trx = transaksi_item.groupby('id_transaksi')['subtotal'].sum()
transaksi['total_bayar'] = transaksi['id_transaksi'].map(sum_by_trx).astype(int)

# === ASSERT INTEGRITAS & SIMPAN 11 CSV ===
Break('5. Verifikasi Assert 11 Tabel & Simpan ke data_validated/', '✅')
tables = {
    'pemilik': (pemilik, 'id_pemilik'),
    'hewan': (hewan, 'id_hewan'),
    'rekam_medis_ambulator': (ambulator, 'id_kunjungan'),
    'persetujuan_penitipan': (penitipan, 'id_penitipan'),
    'persetujuan_operasi': (operasi, 'id_operasi'),
    'rawat_inap': (rawat_inap, 'id_rawat_inap'),
    'transaksi_klinik': (transaksi, 'id_transaksi'),
    'transaksi_item': (transaksi_item, 'id_item'),
    'ref_diagnosa': (ref_diagnosa, 'id_diagnosa'),
    'ref_kandang': (ref_kandang, 'nomor_kandang'),
    'konfigurasi_klinik': (konfigurasi, 'kunci'),
}

for tname, (df, pk) in tables.items():
    assert df[pk].is_unique, f'PK duplikat: {tname}.{pk}'

assert (set(penitipan['nomor_kandang']) - set(ref_kandang['nomor_kandang'])) == set()
assert (set(rawat_inap['nomor_kandang']) - set(ref_kandang['nomor_kandang'])) == set()
assert (set(rawat_inap['id_hewan']) - set(hewan['id_hewan'])) == set()
assert (set(rawat_inap['id_transaksi']) - set(transaksi['id_transaksi'])) == set()
assert (transaksi.set_index('id_transaksi')['total_bayar'] == sum_by_trx).all()

# Cek 0 bentrok kandang lintas penitipan + rawat_inap
stays = pd.concat([
    penitipan[['nomor_kandang', 'tanggal_masuk']].assign(
        tgl_keluar=penitipan['tgl_keluar_aktual'].fillna(penitipan['tgl_keluar_rencana'])
    ),
    rawat_inap[['nomor_kandang', 'tanggal_masuk', 'tgl_keluar']],
], ignore_index=True)
stays['masuk'] = pd.to_datetime(stays['tanggal_masuk'])
stays['keluar'] = pd.to_datetime(stays['tgl_keluar'])

chk_days = pd.date_range('2025-11-01', '2026-10-31', freq='D')
daily_tot = []
for d in chk_days:
    act = stays[(stays['masuk'] <= d) & (d < stays['keluar'])]
    assert not act['nomor_kandang'].duplicated().any(), f'Kandang bentrok pada {d.date()}'
    daily_tot.append(len(act))

s_tot = pd.Series(daily_tot, index=chk_days)
assert s_tot.max() <= 40, f'Melebihi 40 kandang: {s_tot.max()}'
wk_pct = (s_tot.resample('W-SUN').mean() / 40 * 100).round(1)

for tname, (df, _) in tables.items():
    df.to_csv(OUT_DIR / f'{tname}.csv', index=False)
    print(f'  {tname:25s}: {len(df):5d} baris')

print(f'\nMax harian 40 kandang : {s_tot.max()} / 40 (0 bentrok)')
print(f'Minggu > 85% (40 kdg) : {(wk_pct > 85).sum()} minggu')
print('Kategori omzet Lunas  :')
lunas_ids = set(transaksi.loc[transaksi['status_pembayaran'] == 'Lunas', 'id_transaksi'])
print(transaksi_item[transaksi_item['id_transaksi'].isin(lunas_ids)].groupby('kategori')['subtotal'].sum().sort_values(ascending=False).to_string())
