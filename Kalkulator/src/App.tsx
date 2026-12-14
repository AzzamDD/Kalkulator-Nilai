import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  CONTOH_NILAI,
  DAFTAR_JURUSAN,
  MAPEL_SMA,
  MAPEL_UMUM_SMK,
  PRESET_JURUSAN_SMK,
} from './data/jurusan';
import type {
  BarisMapel,
  CustomJurusanState,
  JurusanSMKKey,
  JurusanTarget,
  KategoriMapel,
  Kurikulum,
  NilaiSemester,
  SavedRaporState,
  TemplateMapel,
} from './types/rapor';
import { GrafikTren } from './components/GrafikTren';

const STORAGE_KEY = 'hitung_rapor_snbp_single_v1';
const THEME_KEY = 'hitung_rapor_theme';

type ThemeMode = 'light' | 'dark';

const buatNilaiKosong = (): NilaiSemester => ['', '', '', '', ''];

function buatBarisDariTemplate(
  templates: TemplateMapel[],
  prefix: string,
  pakaiContoh: boolean
): BarisMapel[] {
  return templates.map((item, idx) => {
    const contoh = CONTOH_NILAI[item.nama];
    return {
      id: `${prefix}-${idx}`,
      nama: item.nama,
      kategori: item.kategori,
      pendukungManual: null,
      nilai:
        pakaiContoh && contoh
          ? ([...contoh] as NilaiSemester)
          : buatNilaiKosong(),
    };
  });
}

function buatBarisAwal(
  kurikulum: Kurikulum,
  jurusanSMK: JurusanSMKKey,
  pakaiContoh: boolean
): BarisMapel[] {
  if (kurikulum === 'smk') {
    const preset = PRESET_JURUSAN_SMK[jurusanSMK];
    return buatBarisDariTemplate(
      [...MAPEL_UMUM_SMK, ...preset.mapelKejuruan],
      `smk-${jurusanSMK}`,
      pakaiContoh
    );
  }
  return buatBarisDariTemplate(MAPEL_SMA[kurikulum], kurikulum, pakaiContoh);
}

function cekMapelPendukung(
  row: BarisMapel,
  kurikulum: Kurikulum,
  jurusanId: string,
  jurusanAktif: JurusanTarget
): boolean {
  if (row.pendukungManual !== null) return row.pendukungManual;

  if (kurikulum === 'smk' && jurusanId !== 'custom') {
    const cocokKejuruan =
      Boolean(jurusanAktif.pakaiKejuruanSMK) && row.kategori === 'kejuruan';
    const cocokMatematika =
      row.kategori === 'matematika' &&
      jurusanAktif.mapelPendukung.some((m) =>
        m.toLowerCase().includes('matematika')
      );
    if (cocokKejuruan || cocokMatematika) return true;
  }

  return jurusanAktif.mapelPendukung.some(
    (m) => m.toLowerCase() === row.nama.toLowerCase()
  );
}

function bacaTemaAwal(): ThemeMode {
  if (typeof document !== 'undefined') {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  }
  return 'light';
}

interface InitialRaporLoad {
  kurikulum: Kurikulum;
  jurusanSMK: JurusanSMKKey;
  jurusanId: string;
  belumS5: boolean;
  barisMapel: BarisMapel[];
  customJurusan: CustomJurusanState;
  warning: string | null;
}

function bacaStateAwal(): InitialRaporLoad {
  const defaults: InitialRaporLoad = {
    kurikulum: 'smk',
    jurusanSMK: 'rpl',
    jurusanId: 'pens-d4-ti',
    belumS5: false,
    barisMapel: buatBarisAwal('smk', 'rpl', true),
    customJurusan: {
      ptn: 'PTN / Politeknik Impian',
      jurusan: 'Jurusan Pilihan',
      estimasiAman: '89.0',
      mapel1: 'Matematika',
      mapel2: 'Konsentrasi Keahlian RPL / Pemrograman (S3–S5)',
    },
    warning: null,
  };

  if (typeof window === 'undefined') return defaults;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SavedRaporState>;
    const kurikulum = parsed.kurikulum ?? defaults.kurikulum;
    const jurusanSMK = parsed.jurusanSMK ?? defaults.jurusanSMK;
    return {
      kurikulum,
      jurusanSMK,
      jurusanId: parsed.jurusanId ?? defaults.jurusanId,
      belumS5:
        typeof parsed.belumS5 === 'boolean' ? parsed.belumS5 : defaults.belumS5,
      barisMapel:
        Array.isArray(parsed.barisMapel) && parsed.barisMapel.length > 0
          ? parsed.barisMapel
          : buatBarisAwal(kurikulum, jurusanSMK, true),
      customJurusan: parsed.customJurusan ?? defaults.customJurusan,
      warning: null,
    };
  } catch {
    return {
      ...defaults,
      warning:
        'Data rapor tersimpan sebelumnya tidak terbaca dan telah dikembalikan ke contoh awal.',
    };
  }
}

export default function App() {
  const [initialState] = useState<InitialRaporLoad>(bacaStateAwal);
  const [theme, setTheme] = useState<ThemeMode>(bacaTemaAwal);
  const [kurikulum, setKurikulum] = useState<Kurikulum>(initialState.kurikulum);
  const [jurusanSMK, setJurusanSMK] = useState<JurusanSMKKey>(
    initialState.jurusanSMK
  );
  const [jurusanId, setJurusanId] = useState<string>(initialState.jurusanId);
  const [belumS5, setBelumS5] = useState<boolean>(initialState.belumS5);
  const [barisMapel, setBarisMapel] = useState<BarisMapel[]>(
    initialState.barisMapel
  );
  const [mapelBaru, setMapelBaru] = useState<string>('');
  const [kategoriBaru, setKategoriBaru] = useState<KategoriMapel>('kejuruan');
  const [formError, setFormError] = useState<string | null>(null);
  const [nilaiWarning, setNilaiWarning] = useState<string | null>(
    initialState.warning
  );
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [sedangUnduh, setSedangUnduh] = useState<boolean>(false);

  const [customJurusan, setCustomJurusan] = useState<CustomJurusanState>(
    initialState.customJurusan
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Abaikan jika penyimpanan lokal dibatasi
    }
  }, [theme]);

  useEffect(() => {
    try {
      const payload: SavedRaporState = {
        kurikulum,
        jurusanSMK,
        jurusanId,
        belumS5,
        barisMapel,
        customJurusan,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Abaikan jika kapasitas storage penuh
    }
  }, [kurikulum, jurusanSMK, jurusanId, belumS5, barisMapel, customJurusan]);

  useEffect(() => {
    if (!statusNotice) return;
    const timer = window.setTimeout(() => setStatusNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [statusNotice]);

  const jumlahSemester = belumS5 ? 4 : 5;

  const jurusanAktif: JurusanTarget = useMemo(() => {
    if (jurusanId === 'custom') {
      const parsedTarget = Number(customJurusan.estimasiAman);
      const safeTarget =
        !Number.isNaN(parsedTarget) && parsedTarget >= 50 && parsedTarget <= 100
          ? parsedTarget
          : 85;
      return {
        id: 'custom',
        ptn: customJurusan.ptn.trim() || 'PTN Custom',
        jurusan: customJurusan.jurusan.trim() || 'Jurusan Custom',
        estimasiAman: safeTarget,
        mapelPendukung: [customJurusan.mapel1, customJurusan.mapel2].filter(
          Boolean
        ),
        pakaiKejuruanSMK: false,
      };
    }
    return DAFTAR_JURUSAN.find((j) => j.id === jurusanId) ?? DAFTAR_JURUSAN[0];
  }, [jurusanId, customJurusan]);

  const catatanLinearitasSMK = useMemo(() => {
    if (kurikulum !== 'smk' || jurusanId === 'custom') return null;
    const preset = PRESET_JURUSAN_SMK[jurusanSMK];
    if (preset.bidang === 'umum') return null;

    const daftarBidang = jurusanAktif.bidangLinierSMK;
    if (!daftarBidang) return null;

    if (daftarBidang.length === 0 || !daftarBidang.includes(preset.bidang)) {
      return `Program studi ${jurusanAktif.jurusan} cenderung lintas bidang dari ${preset.label}. Beberapa PTN membatasi atau memprioritaskan lulusan dari bidang keahlian yang linier, jadi pastikan cek syarat prodi di portal resmi SNPMB.`;
    }
    return null;
  }, [kurikulum, jurusanId, jurusanSMK, jurusanAktif]);

  const hasil = useMemo(() => {
    const rataPerSemester: (number | null)[] = Array.from(
      { length: 5 },
      (_, sIdx) => {
        if (sIdx >= jumlahSemester) return null;
        const nilaiValid = barisMapel
          .map((m) => Number(m.nilai[sIdx]))
          .filter((n) => !Number.isNaN(n) && n > 0 && n <= 100);
        if (nilaiValid.length === 0) return null;
        return nilaiValid.reduce((a, b) => a + b, 0) / nilaiValid.length;
      }
    );

    const semuaNilai: number[] = [];
    barisMapel.forEach((m) => {
      for (let s = 0; s < jumlahSemester; s += 1) {
        const n = Number(m.nilai[s]);
        if (!Number.isNaN(n) && n > 0 && n <= 100) semuaNilai.push(n);
      }
    });

    const rataSemua =
      semuaNilai.length > 0
        ? semuaNilai.reduce((a, b) => a + b, 0) / semuaNilai.length
        : 0;

    const kandidatPendukung = barisMapel
      .filter((m) => cekMapelPendukung(m, kurikulum, jurusanId, jurusanAktif))
      .map((m) => {
        const vals = m.nilai
          .slice(0, jumlahSemester)
          .map(Number)
          .filter((n) => !Number.isNaN(n) && n > 0 && n <= 100);
        const avg =
          vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
        return { nama: m.nama, avg, terisi: vals.length > 0 };
      })
      .filter((item) => item.terisi)
      .sort((a, b) => b.avg - a.avg)
      .slice(0, 2);

    const rataPendukung =
      kandidatPendukung.length > 0
        ? kandidatPendukung.reduce((a, b) => a + b.avg, 0) /
          kandidatPendukung.length
        : null;

    const skorGabungan =
      rataPendukung !== null ? rataSemua * 0.5 + rataPendukung * 0.5 : rataSemua;

    const semesterTerisi = rataPerSemester
      .slice(0, jumlahSemester)
      .filter((v): v is number => v !== null);

    let tren = 'Belum Cukup';
    if (semesterTerisi.length >= 2) {
      const selisih =
        semesterTerisi[semesterTerisi.length - 1] - semesterTerisi[0];
      if (selisih >= 0.5) tren = 'Naik';
      else if (selisih <= -0.5) tren = 'Turun';
      else tren = 'Stabil';
    }

    const selisihTarget = skorGabungan - jurusanAktif.estimasiAman;
    let status: 'Belum Ada Nilai' | 'Relatif Aman' | 'Kompetitif' | 'Perlu Peningkatan' =
      'Perlu Peningkatan';
    if (skorGabungan === 0) status = 'Belum Ada Nilai';
    else if (selisihTarget >= 1.0) status = 'Relatif Aman';
    else if (selisihTarget >= -1.0) status = 'Kompetitif';

    const targetS5 =
      belumS5 && skorGabungan > 0
        ? 5 * jurusanAktif.estimasiAman - 4 * skorGabungan
        : null;

    return {
      jumlahNilaiTerisi: semuaNilai.length,
      rataPerSemester,
      rataSemua,
      rataPendukung,
      kandidatPendukung,
      skorGabungan,
      tren,
      status,
      selisihTarget,
      targetS5,
    };
  }, [barisMapel, jumlahSemester, jurusanAktif, belumS5, kurikulum, jurusanId]);

  const handleGantiKurikulum = (kurikulumBaru: Kurikulum) => {
    setKurikulum(kurikulumBaru);
    setBarisMapel(buatBarisAwal(kurikulumBaru, jurusanSMK, true));
    setNilaiWarning(null);
    setStatusNotice(
      `Template ${kurikulumBaru === 'smk' ? 'SMK' : kurikulumBaru === 'merdeka' ? 'SMA Merdeka' : 'SMA K-13'} dimuat.`
    );
  };

  const handleGantiJurusanSMK = (kodeBaru: JurusanSMKKey) => {
    setJurusanSMK(kodeBaru);
    setBarisMapel(buatBarisAwal('smk', kodeBaru, true));
    setNilaiWarning(null);
    setStatusNotice(
      `Daftar mapel kejuruan ${PRESET_JURUSAN_SMK[kodeBaru].label.split(' (')[0]} dimuat.`
    );
  };

  const handleUbahNilai = (rowId: string, sIdx: number, val: string) => {
    if (val !== '') {
      const angka = Number(val);
      if (Number.isNaN(angka) || angka < 0 || angka > 100) {
        setNilaiWarning('Nilai rapor harus berada di rentang 0 sampai 100.');
        return;
      }
    }
    setNilaiWarning(null);
    setBarisMapel((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row;
        const nilaiBaru = [...row.nilai] as NilaiSemester;
        nilaiBaru[sIdx] = val;
        return { ...row, nilai: nilaiBaru };
      })
    );
  };

  const handleUbahNamaMapel = (rowId: string, namaBaru: string) => {
    setBarisMapel((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, nama: namaBaru } : row))
    );
  };

  const handleTogglePendukung = (row: BarisMapel) => {
    const statusSaatIni = cekMapelPendukung(
      row,
      kurikulum,
      jurusanId,
      jurusanAktif
    );
    setBarisMapel((prev) =>
      prev.map((item) =>
        item.id === row.id
          ? { ...item, pendukungManual: !statusSaatIni }
          : item
      )
    );
  };

  const handleResetPendukungManual = () => {
    setBarisMapel((prev) =>
      prev.map((item) => ({ ...item, pendukungManual: null }))
    );
    setStatusNotice('Penandaan mapel pendukung dikembalikan ke deteksi otomatis.');
  };

  const handleTambahMapel = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const namaBersih = mapelBaru.trim();
    if (!namaBersih) {
      setFormError('Masukkan nama mata pelajaran terlebih dahulu.');
      return;
    }
    const sudahAda = barisMapel.some(
      (m) => m.nama.trim().toLowerCase() === namaBersih.toLowerCase()
    );
    if (sudahAda) {
      setFormError(`Mata pelajaran "${namaBersih}" sudah ada di daftar.`);
      return;
    }

    setFormError(null);
    setBarisMapel((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        nama: namaBersih,
        kategori: kurikulum === 'smk' ? kategoriBaru : 'umum',
        pendukungManual: null,
        nilai: buatNilaiKosong(),
      },
    ]);
    setMapelBaru('');
    setStatusNotice(`"${namaBersih}" ditambahkan ke tabel rapor.`);
  };

  const handleHapusMapel = (row: BarisMapel) => {
    setBarisMapel((prev) => prev.filter((item) => item.id !== row.id));
    setStatusNotice(`"${row.nama}" dihapus dari daftar.`);
  };

  const handleIsiContoh = () => {
    setBarisMapel(buatBarisAwal(kurikulum, jurusanSMK, true));
    setNilaiWarning(null);
    setFormError(null);
    setStatusNotice('Nilai contoh telah diisi ke semua semester.');
  };

  const handleKosongkan = () => {
    setBarisMapel(buatBarisAwal(kurikulum, jurusanSMK, false));
    setNilaiWarning(null);
    setFormError(null);
    setStatusNotice('Semua nilai rapor dikosongkan. Siap diisi dari rapor aslimu.');
  };

  const handleUnduhKartuPNG = () => {
    if (hasil.skorGabungan === 0) return;
    setSedangUnduh(true);

    const isDark = theme === 'dark';
    const colors = isDark
      ? {
          page: '#141513',
          sheet: '#1D1F1C',
          inset: '#262925',
          border: '#343731',
          ink: '#F2EFE9',
          secondary: '#C6C1B7',
          muted: '#A39E93',
          accent: '#E87A5D',
        }
      : {
          page: '#F3EFE6',
          sheet: '#FBF9F4',
          inset: '#EAE4D7',
          border: '#D6CEC0',
          ink: '#1A1917',
          secondary: '#4B4740',
          muted: '#5C574E',
          accent: '#B84327',
        };

    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 560;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setSedangUnduh(false);
      return;
    }

    ctx.fillStyle = colors.page;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = colors.sheet;
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 2;
    ctx.fillRect(40, 40, 880, 480);
    ctx.strokeRect(40, 40, 880, 480);

    ctx.fillStyle = colors.accent;
    ctx.fillRect(40, 40, 880, 6);

    ctx.fillStyle = colors.accent;
    ctx.font = '600 14px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('HITUNGRAPOR - RINGKASAN SIMULASI SNBP', 76, 94);

    ctx.fillStyle = colors.ink;
    ctx.font = '700 30px Georgia, serif';
    ctx.fillText(jurusanAktif.jurusan, 76, 138);

    const labelJenjang =
      kurikulum === 'smk'
        ? `SMK (${PRESET_JURUSAN_SMK[jurusanSMK].label.split(' (')[0]})`
        : kurikulum === 'merdeka'
          ? 'SMA Kurikulum Merdeka'
          : 'SMA K-13';

    ctx.fillStyle = colors.secondary;
    ctx.font = '500 16px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      `${jurusanAktif.ptn}  |  ${labelJenjang}  |  Semester 1 - ${jumlahSemester}`,
      76,
      170
    );

    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(76, 198);
    ctx.lineTo(884, 198);
    ctx.stroke();

    const metrik = [
      { label: 'Skor Gabungan', val: hasil.skorGabungan.toFixed(2) },
      { label: 'Rata-rata Semua (50%)', val: hasil.rataSemua.toFixed(2) },
      {
        label: '2 Pendukung (50%)',
        val: hasil.rataPendukung !== null ? hasil.rataPendukung.toFixed(2) : '-',
      },
    ];

    metrik.forEach((m, i) => {
      const x = 76 + i * 274;
      if (i > 0) {
        ctx.strokeStyle = colors.border;
        ctx.beginPath();
        ctx.moveTo(x - 16, 224);
        ctx.lineTo(x - 16, 322);
        ctx.stroke();
      }

      ctx.fillStyle = colors.muted;
      ctx.font = '600 14px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(m.label, x, 248);

      ctx.fillStyle = i === 0 ? colors.accent : colors.ink;
      ctx.font = '700 40px Georgia, serif';
      ctx.fillText(m.val, x, 304);
    });

    ctx.strokeStyle = colors.border;
    ctx.beginPath();
    ctx.moveTo(76, 344);
    ctx.lineTo(884, 344);
    ctx.stroke();

    ctx.fillStyle = colors.ink;
    ctx.font = '600 17px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      `Status Estimasi: ${hasil.status}   |   Tren Nilai: ${hasil.tren}   |   Ref. Target: ${jurusanAktif.estimasiAman.toFixed(1)}`,
      76,
      390
    );

    const daftarPendukungText =
      hasil.kandidatPendukung.length > 0
        ? `Mapel pendukung terhitung: ${hasil.kandidatPendukung
            .map((k) => `${k.nama} (${k.avg.toFixed(1)})`)
            .join(', ')}`
        : 'Belum ada mapel pendukung yang terisi.';

    ctx.fillStyle = colors.secondary;
    ctx.font = '400 14px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(daftarPendukungText.slice(0, 96), 76, 428);

    ctx.fillStyle = colors.muted;
    ctx.font = '400 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      'Catatan: Simulasi bersifat perkiraan ilustratif. Pastikan cek syarat resmi prodi di portal SNPMB.',
      76,
      478
    );

    const link = document.createElement('a');
    link.download = `ringkasan-rapor-${jurusanAktif.id}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();

    window.setTimeout(() => {
      setSedangUnduh(false);
      setStatusNotice('Kartu ringkasan PNG berhasil dibuat dan diunduh.');
    }, 250);
  };

  const adaOverrideManual = barisMapel.some((m) => m.pendukungManual !== null);

  const statusTone = useMemo(() => {
    if (hasil.status === 'Relatif Aman') {
      return {
        color: 'var(--status-safe)',
        bg: 'var(--status-safe-bg)',
        border: 'var(--status-safe)',
      };
    }
    if (hasil.status === 'Kompetitif') {
      return {
        color: 'var(--status-mid)',
        bg: 'var(--status-mid-bg)',
        border: 'var(--status-mid)',
      };
    }
    if (hasil.status === 'Perlu Peningkatan') {
      return {
        color: 'var(--status-low)',
        bg: 'var(--status-low-bg)',
        border: 'var(--status-low)',
      };
    }
    return {
      color: 'var(--ink-muted)',
      bg: 'var(--bg-inset)',
      border: 'var(--border)',
    };
  }, [hasil.status]);

  const progressMin = 60;
  const progressMax = 100;
  const scorePct =
    hasil.skorGabungan > 0
      ? Math.max(
          0,
          Math.min(
            100,
            ((hasil.skorGabungan - progressMin) / (progressMax - progressMin)) *
              100
          )
        )
      : 0;
  const targetPct = Math.max(
    0,
    Math.min(
      100,
      ((jurusanAktif.estimasiAman - progressMin) /
        (progressMax - progressMin)) *
        100
    )
  );

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-page)] text-[var(--ink-primary)]">
      <header className="bg-[var(--bg-sheet)] border-b-2 border-[var(--border-strong)]/15">
        <div className="border-b border-[var(--border)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-baseline gap-3 min-w-0">
              <h1 className="font-display text-2xl sm:text-[1.75rem] font-semibold tracking-tight leading-none text-[var(--ink-primary)]">
                HitungRapor
              </h1>
              <span className="hidden sm:inline text-xs text-[var(--ink-muted)] border-l border-[var(--border)] pl-3">
                Simulasi &amp; Tren Nilai SNBP SMA / SMK
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleIsiContoh}
                className="btn-secondary min-h-[44px] px-3.5 text-xs font-semibold rounded-md transition-colors"
              >
                Isi Contoh
              </button>
              <button
                type="button"
                onClick={handleKosongkan}
                className="btn-secondary min-h-[44px] px-3.5 text-xs font-semibold rounded-md transition-colors"
              >
                Kosongkan
              </button>
              <button
                type="button"
                onClick={() =>
                  setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
                }
                aria-pressed={theme === 'dark'}
                aria-label={
                  theme === 'dark'
                    ? 'Beralih ke tema terang'
                    : 'Beralih ke tema gelap'
                }
                className="btn-secondary min-h-[44px] px-3 inline-flex items-center gap-2 text-xs font-semibold rounded-md transition-colors"
              >
                {theme === 'dark' ? (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                  </svg>
                ) : (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                )}
                <span>{theme === 'dark' ? 'Terang' : 'Gelap'}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 pb-12 space-y-8">
        {/* Konfigurasi Rapor: open ledger strip tanpa box-in-box */}
        <section
          aria-labelledby="heading-konfigurasi"
          className="border-b border-[var(--border)] pb-6 space-y-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="heading-konfigurasi"
              className="font-display text-xl font-semibold text-[var(--ink-primary)]"
            >
              Pengaturan Rapor &amp; Prodi Tujuan
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Skor gabungan dihitung 50% semua mapel + 50% dua mapel pendukung
              terbaik.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-4">
              <span
                id="label-kurikulum"
                className="block text-xs font-semibold text-[var(--ink-secondary)] mb-2"
              >
                Jenjang &amp; Kurikulum
              </span>
              <div
                role="group"
                aria-labelledby="label-kurikulum"
                className="grid grid-cols-3 border border-[var(--border)] rounded-md overflow-hidden bg-[var(--bg-sheet)]"
              >
                {(
                  [
                    { id: 'merdeka', label: 'SMA Merdeka' },
                    { id: 'k13', label: 'SMA K-13' },
                    { id: 'smk', label: 'SMK' },
                  ] as const
                ).map((item, idx) => {
                  const aktif = kurikulum === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={aktif}
                      onClick={() => handleGantiKurikulum(item.id)}
                      className={`min-h-[44px] px-2 text-xs font-semibold transition-colors ${
                        idx > 0 ? 'border-l border-[var(--border)]' : ''
                      } ${
                        aktif
                          ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
                          : 'bg-[var(--bg-sheet)] text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="md:col-span-5">
              <label
                htmlFor="pilih-jurusan"
                className="block text-xs font-semibold text-[var(--ink-secondary)] mb-2"
              >
                Target PTN / Politeknik &amp; Prodi
              </label>
              <select
                id="pilih-jurusan"
                value={jurusanId}
                onChange={(e) => setJurusanId(e.target.value)}
                className="w-full min-h-[44px] px-3 text-sm bg-[var(--bg-sheet)] text-[var(--ink-primary)] border border-[var(--border)] rounded-md"
              >
                {DAFTAR_JURUSAN.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.ptn} - {j.jurusan} (ref. {j.estimasiAman})
                  </option>
                ))}
                <option value="custom">+ Buat Target Prodi Sendiri</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <span className="block text-xs font-semibold text-[var(--ink-secondary)] mb-2">
                Mode Semester 5
              </span>
              <label
                htmlFor="toggle-belum-s5"
                className="flex items-center gap-2.5 min-h-[44px] px-3 bg-[var(--bg-sheet)] border border-[var(--border)] rounded-md select-none hover:bg-[var(--bg-hover)] transition-colors"
              >
                <input
                  id="toggle-belum-s5"
                  type="checkbox"
                  checked={belumS5}
                  onChange={(e) => setBelumS5(e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent)] shrink-0"
                />
                <span className="text-xs font-medium text-[var(--ink-primary)] leading-tight">
                  Belum ada nilai S5 (Hitung target S5)
                </span>
              </label>
            </div>
          </div>

          {kurikulum === 'smk' && (
            <div className="pt-4 border-t border-[var(--border-subtle)] grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-6 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                <label
                  htmlFor="pilih-smk"
                  className="text-xs font-semibold text-[var(--ink-secondary)] shrink-0"
                >
                  Program Keahlian SMK
                </label>
                <select
                  id="pilih-smk"
                  value={jurusanSMK}
                  onChange={(e) =>
                    handleGantiJurusanSMK(e.target.value as JurusanSMKKey)
                  }
                  className="w-full min-h-[44px] px-3 text-sm bg-[var(--bg-sheet)] text-[var(--ink-primary)] border border-[var(--border)] rounded-md"
                >
                  {(Object.keys(PRESET_JURUSAN_SMK) as JurusanSMKKey[]).map(
                    (key) => (
                      <option key={key} value={key}>
                        {PRESET_JURUSAN_SMK[key].label}
                      </option>
                    )
                  )}
                </select>
              </div>
              <p className="md:col-span-6 text-xs text-[var(--ink-muted)] leading-relaxed">
                Nama mata pelajaran di bawah dapat diklik langsung agar sesuai
                dengan penamaan pada buku rapor sekolahmu.
              </p>
            </div>
          )}

          {jurusanId === 'custom' && (
            <div className="pt-4 border-t border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label
                  htmlFor="custom-ptn"
                  className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5"
                >
                  Nama PTN / Politeknik
                </label>
                <input
                  id="custom-ptn"
                  type="text"
                  placeholder="Mis. Universitas Padjadjaran"
                  value={customJurusan.ptn}
                  onChange={(e) =>
                    setCustomJurusan({ ...customJurusan, ptn: e.target.value })
                  }
                  className="w-full min-h-[44px] px-3 text-sm bg-[var(--bg-sheet)] border border-[var(--border)] rounded-md"
                />
              </div>

              <div>
                <label
                  htmlFor="custom-prodi"
                  className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5"
                >
                  Nama Program Studi
                </label>
                <input
                  id="custom-prodi"
                  type="text"
                  placeholder="Mis. Teknik Elektro"
                  value={customJurusan.jurusan}
                  onChange={(e) =>
                    setCustomJurusan({
                      ...customJurusan,
                      jurusan: e.target.value,
                    })
                  }
                  className="w-full min-h-[44px] px-3 text-sm bg-[var(--bg-sheet)] border border-[var(--border)] rounded-md"
                />
              </div>

              <div>
                <label
                  htmlFor="custom-target"
                  className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5"
                >
                  Target Referensi (50-100)
                </label>
                <input
                  id="custom-target"
                  type="number"
                  step="0.1"
                  min="50"
                  max="100"
                  placeholder="89.5"
                  value={customJurusan.estimasiAman}
                  onChange={(e) =>
                    setCustomJurusan({
                      ...customJurusan,
                      estimasiAman: e.target.value,
                    })
                  }
                  className="w-full min-h-[44px] px-3 text-sm tabular-nums bg-[var(--bg-sheet)] border border-[var(--border)] rounded-md"
                />
              </div>

              <div>
                <label
                  htmlFor="custom-mapel1"
                  className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5"
                >
                  Mapel Pendukung 1
                </label>
                <select
                  id="custom-mapel1"
                  value={customJurusan.mapel1}
                  onChange={(e) =>
                    setCustomJurusan({
                      ...customJurusan,
                      mapel1: e.target.value,
                    })
                  }
                  className="w-full min-h-[44px] px-3 text-sm bg-[var(--bg-sheet)] border border-[var(--border)] rounded-md"
                >
                  {barisMapel.map((m) => (
                    <option key={m.id} value={m.nama}>
                      {m.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="custom-mapel2"
                  className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5"
                >
                  Mapel Pendukung 2
                </label>
                <select
                  id="custom-mapel2"
                  value={customJurusan.mapel2}
                  onChange={(e) =>
                    setCustomJurusan({
                      ...customJurusan,
                      mapel2: e.target.value,
                    })
                  }
                  className="w-full min-h-[44px] px-3 text-sm bg-[var(--bg-sheet)] border border-[var(--border)] rounded-md"
                >
                  {barisMapel.map((m) => (
                    <option key={m.id} value={m.nama}>
                      {m.nama}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </section>

        {/* Live notification / validation region */}
        {(statusNotice || nilaiWarning) && (
          <div className="space-y-2">
            {nilaiWarning && (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 rounded-md border border-[var(--status-low)] bg-[var(--status-low-bg)] px-4 py-2.5 text-xs font-medium text-[var(--status-low)]"
              >
                <span>{nilaiWarning}</span>
                <button
                  type="button"
                  onClick={() => setNilaiWarning(null)}
                  className="min-h-[32px] px-2 font-semibold underline"
                >
                  Tutup
                </button>
              </div>
            )}
            {statusNotice && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-md border border-[var(--border)] bg-[var(--bg-sheet)] px-4 py-2.5 text-xs font-medium text-[var(--ink-secondary)]"
              >
                {statusNotice}
              </div>
            )}
          </div>
        )}

        {/* Workspace 7 / 5 asimetris */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Kiri: Lembar Daftar Nilai */}
          <section
            aria-labelledby="heading-tabel-nilai"
            className="lg:col-span-7 ledger-sheet rounded-lg overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[var(--border)] flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2
                  id="heading-tabel-nilai"
                  className="font-display text-xl font-semibold text-[var(--ink-primary)]"
                >
                  Daftar Nilai Rapor (Semester 1 - {jumlahSemester})
                </h2>
                <p className="mt-1 text-xs text-[var(--ink-muted)] leading-relaxed">
                  Tandai mapel pendukung jika ingin mengubah deteksi otomatis.
                  Kolom semester yang kosong tidak ikut dirata-ratakan.
                </p>
              </div>

              <div className="shrink-0">
                {adaOverrideManual ? (
                  <button
                    type="button"
                    onClick={handleResetPendukungManual}
                    className="min-h-[44px] px-3 text-xs font-semibold text-[var(--accent)] underline hover:opacity-80"
                  >
                    Reset deteksi otomatis
                  </button>
                ) : (
                  <span className="inline-block py-1 text-xs text-[var(--ink-muted)]">
                    Tersimpan lokal
                  </span>
                )}
              </div>
            </div>

            {barisMapel.length === 0 ? (
              <div className="px-6 py-12 text-center space-y-4">
                <p className="font-display text-lg font-semibold text-[var(--ink-primary)]">
                  Daftar mata pelajaran masih kosong
                </p>
                <p className="text-sm text-[var(--ink-muted)] max-w-md mx-auto">
                  Muat kembali daftar mapel bawaan kurikulum atau tambahkan mata
                  pelajaran satu per satu melalui formulir di bawah.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleIsiContoh}
                    className="btn-brand min-h-[44px] px-4 text-xs font-semibold rounded-md transition-colors"
                  >
                    Muat Contoh Nilai
                  </button>
                  <button
                    type="button"
                    onClick={handleKosongkan}
                    className="btn-secondary min-h-[44px] px-4 text-xs font-semibold rounded-md transition-colors"
                  >
                    Muat Daftar Mapel Kosong
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Desktop Ledger Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="bg-[var(--bg-inset)] border-b border-[var(--border)] text-xs font-semibold text-[var(--ink-secondary)]">
                        <th scope="col" className="text-left py-3 px-4">
                          Mata Pelajaran
                        </th>
                        {[1, 2, 3, 4, 5].map((s) => (
                          <th
                            key={s}
                            scope="col"
                            className={`py-3 px-1.5 text-center w-14 tabular-nums ${
                              s === 5 && belumS5 ? 'opacity-40' : ''
                            }`}
                          >
                            S{s}
                          </th>
                        ))}
                        <th
                          scope="col"
                          className="py-3 px-2 text-center w-16"
                        >
                          Rata
                        </th>
                        <th scope="col" className="w-12 py-3 pr-2 text-center">
                          <span className="sr-only">Hapus</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {barisMapel.map((row) => {
                        const pendukung = cekMapelPendukung(
                          row,
                          kurikulum,
                          jurusanId,
                          jurusanAktif
                        );
                        const vals = row.nilai
                          .slice(0, jumlahSemester)
                          .map(Number)
                          .filter((n) => !Number.isNaN(n) && n > 0 && n <= 100);
                        const avgRow =
                          vals.length > 0
                            ? vals.reduce((a, b) => a + b, 0) / vals.length
                            : null;

                        return (
                          <tr
                            key={row.id}
                            className={
                              pendukung
                                ? 'bg-[var(--bg-supporting)]'
                                : 'hover:bg-[var(--bg-hover)]/50'
                            }
                          >
                            <td className="py-2.5 px-4 min-w-[210px]">
                              <div className="space-y-1.5">
                                <input
                                  type="text"
                                  value={row.nama}
                                  onChange={(e) =>
                                    handleUbahNamaMapel(row.id, e.target.value)
                                  }
                                  aria-label={`Nama mata pelajaran ${row.nama}`}
                                  className="w-full bg-transparent text-sm font-medium text-[var(--ink-primary)] border-b border-transparent hover:border-[var(--border)] focus:border-[var(--accent)] py-0.5"
                                />
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    aria-pressed={pendukung}
                                    onClick={() => handleTogglePendukung(row)}
                                    className={`inline-flex items-center gap-1.5 min-h-[30px] px-2.5 text-xs font-semibold rounded border transition-colors ${
                                      pendukung
                                        ? 'border-[var(--accent)] bg-[var(--bg-sheet)] text-[var(--accent)]'
                                        : 'border-[var(--border)] bg-transparent text-[var(--ink-muted)] hover:border-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                                    }`}
                                  >
                                    <svg
                                      width="12"
                                      height="12"
                                      viewBox="0 0 16 16"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="2"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      aria-hidden="true"
                                    >
                                      {pendukung ? (
                                        <path d="M3 8.5l3.2 3.2L13 4.5" />
                                      ) : (
                                        <path d="M8 3.5v9M3.5 8h9" />
                                      )}
                                    </svg>
                                    <span>
                                      {pendukung
                                        ? 'Pendukung'
                                        : 'Tandai Pendukung'}
                                    </span>
                                  </button>

                                  {kurikulum === 'smk' &&
                                    row.kategori === 'kejuruan' && (
                                      <span className="text-xs font-medium text-[var(--ink-muted)]">
                                        Kejuruan
                                      </span>
                                    )}
                                </div>
                              </div>
                            </td>

                            {[0, 1, 2, 3, 4].map((sIdx) => {
                              const disabled = sIdx === 4 && belumS5;
                              return (
                                <td
                                  key={sIdx}
                                  className="py-2 px-1 text-center"
                                >
                                  <input
                                    type="number"
                                    inputMode="decimal"
                                    min="0"
                                    max="100"
                                    disabled={disabled}
                                    value={disabled ? '' : row.nilai[sIdx]}
                                    onChange={(e) =>
                                      handleUbahNilai(
                                        row.id,
                                        sIdx,
                                        e.target.value
                                      )
                                    }
                                    aria-label={`Nilai ${row.nama} Semester ${sIdx + 1}`}
                                    placeholder="-"
                                    className={`w-12 min-h-[38px] text-center tabular-nums text-xs font-medium border rounded transition-colors ${
                                      disabled
                                        ? 'bg-[var(--bg-inset)] border-transparent text-transparent'
                                        : 'bg-[var(--bg-sheet)] border-[var(--border)] text-[var(--ink-primary)] hover:border-[var(--ink-muted)]'
                                    }`}
                                  />
                                </td>
                              );
                            })}

                            <td className="py-2.5 px-2 text-center tabular-nums text-xs font-bold text-[var(--ink-primary)]">
                              {avgRow !== null ? avgRow.toFixed(1) : '-'}
                            </td>

                            <td className="py-2 pr-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleHapusMapel(row)}
                                aria-label={`Hapus mata pelajaran ${row.nama}`}
                                className="inline-flex items-center justify-center w-9 h-9 rounded-md text-[var(--ink-muted)] hover:text-[var(--status-low)] hover:bg-[var(--status-low-bg)] transition-colors"
                              >
                                <svg
                                  width="15"
                                  height="15"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  aria-hidden="true"
                                >
                                  <path d="M18 6L6 18M6 6l12 12" />
                                </svg>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Stacked Ledger List (Zero Horizontal Overflow & >= 44px Tap Targets) */}
                <div className="md:hidden divide-y divide-[var(--border)]">
                  {barisMapel.map((row) => {
                    const pendukung = cekMapelPendukung(
                      row,
                      kurikulum,
                      jurusanId,
                      jurusanAktif
                    );
                    const vals = row.nilai
                      .slice(0, jumlahSemester)
                      .map(Number)
                      .filter((n) => !Number.isNaN(n) && n > 0 && n <= 100);
                    const avgRow =
                      vals.length > 0
                        ? vals.reduce((a, b) => a + b, 0) / vals.length
                        : null;

                    return (
                      <div
                        key={row.id}
                        className={`p-4 space-y-3 ${
                          pendukung ? 'bg-[var(--bg-supporting)]' : ''
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <input
                            type="text"
                            value={row.nama}
                            onChange={(e) =>
                              handleUbahNamaMapel(row.id, e.target.value)
                            }
                            aria-label={`Nama mata pelajaran ${row.nama}`}
                            className="flex-1 min-h-[44px] bg-transparent text-sm font-semibold text-[var(--ink-primary)] border-b border-[var(--border-subtle)] focus:border-[var(--accent)]"
                          />
                          <button
                            type="button"
                            onClick={() => handleHapusMapel(row)}
                            aria-label={`Hapus mata pelajaran ${row.nama}`}
                            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-md text-[var(--ink-muted)] hover:text-[var(--status-low)] hover:bg-[var(--status-low-bg)] transition-colors shrink-0"
                          >
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M18 6L6 18M6 6l12 12" />
                            </svg>
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              aria-pressed={pendukung}
                              onClick={() => handleTogglePendukung(row)}
                              className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 text-xs font-semibold rounded-md border transition-colors ${
                                pendukung
                                  ? 'border-[var(--accent)] bg-[var(--bg-sheet)] text-[var(--accent)]'
                                  : 'border-[var(--border)] bg-[var(--bg-sheet)] text-[var(--ink-secondary)]'
                              }`}
                            >
                              <svg
                                width="13"
                                height="13"
                                viewBox="0 0 16 16"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                {pendukung ? (
                                  <path d="M3 8.5l3.2 3.2L13 4.5" />
                                ) : (
                                  <path d="M8 3.5v9M3.5 8h9" />
                                )}
                              </svg>
                              <span>
                                {pendukung ? 'Pendukung' : 'Tandai Pendukung'}
                              </span>
                            </button>
                            {kurikulum === 'smk' &&
                              row.kategori === 'kejuruan' && (
                                <span className="text-xs font-medium text-[var(--ink-muted)]">
                                  Kejuruan
                                </span>
                              )}
                          </div>

                          <div className="text-xs text-[var(--ink-muted)] tabular-nums">
                            Rata:{' '}
                            <strong className="text-sm text-[var(--ink-primary)]">
                              {avgRow !== null ? avgRow.toFixed(1) : '-'}
                            </strong>
                          </div>
                        </div>

                        <div className="grid grid-cols-5 gap-2">
                          {[0, 1, 2, 3, 4].map((sIdx) => {
                            const disabled = sIdx === 4 && belumS5;
                            const inputId = `m-${row.id}-s${sIdx + 1}`;
                            return (
                              <div key={sIdx} className="flex flex-col gap-1">
                                <label
                                  htmlFor={inputId}
                                  className={`text-center text-[11px] font-semibold text-[var(--ink-muted)] tabular-nums ${
                                    disabled ? 'opacity-40' : ''
                                  }`}
                                >
                                  S{sIdx + 1}
                                </label>
                                <input
                                  id={inputId}
                                  type="number"
                                  inputMode="decimal"
                                  min="0"
                                  max="100"
                                  disabled={disabled}
                                  value={disabled ? '' : row.nilai[sIdx]}
                                  onChange={(e) =>
                                    handleUbahNilai(
                                      row.id,
                                      sIdx,
                                      e.target.value
                                    )
                                  }
                                  placeholder="-"
                                  className={`w-full min-h-[44px] text-center tabular-nums text-sm font-medium border rounded-md ${
                                    disabled
                                      ? 'bg-[var(--bg-inset)] border-transparent text-transparent'
                                      : 'bg-[var(--bg-sheet)] border-[var(--border)] text-[var(--ink-primary)]'
                                  }`}
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* Form Tambah Mapel */}
            <form
              onSubmit={handleTambahMapel}
              className="p-4 sm:p-5 border-t border-[var(--border)] bg-[var(--bg-inset)]/60 space-y-2.5"
              noValidate
            >
              <label
                htmlFor="input-mapel-baru"
                className="block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Tambah Mata Pelajaran Lainnya
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  id="input-mapel-baru"
                  type="text"
                  value={mapelBaru}
                  onChange={(e) => {
                    setMapelBaru(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder={
                    kurikulum === 'smk'
                      ? 'Mis. Pemrograman Web / Basis Data'
                      : 'Mis. Bahasa Jepang / Antropologi'
                  }
                  aria-invalid={Boolean(formError)}
                  aria-describedby={formError ? 'error-mapel-baru' : undefined}
                  className="flex-1 min-h-[44px] px-3 text-sm bg-[var(--bg-sheet)] text-[var(--ink-primary)] border border-[var(--border)] rounded-md"
                />
                {kurikulum === 'smk' && (
                  <select
                    id="pilih-kategori-baru"
                    aria-label="Kategori mata pelajaran baru"
                    value={kategoriBaru}
                    onChange={(e) =>
                      setKategoriBaru(e.target.value as KategoriMapel)
                    }
                    className="min-h-[44px] px-3 text-xs font-semibold bg-[var(--bg-sheet)] text-[var(--ink-primary)] border border-[var(--border)] rounded-md"
                  >
                    <option value="kejuruan">Kejuruan</option>
                    <option value="umum">Umum</option>
                    <option value="pkk">PKK</option>
                  </select>
                )}
                <button
                  type="submit"
                  className="btn-brand min-h-[44px] px-4 text-xs font-semibold rounded-md transition-colors shrink-0"
                >
                  + Tambah Mapel
                </button>
              </div>
              {formError && (
                <p
                  id="error-mapel-baru"
                  role="alert"
                  className="text-xs font-medium text-[var(--status-low)]"
                >
                  {formError}
                </p>
              )}
            </form>
          </section>

          {/* Kanan: Focal Score Sheet + Catatan Kontekstual + Grafik Tren */}
          <aside className="lg:col-span-5 space-y-6 lg:sticky lg:top-6">
            {/* Focal Point Utama */}
            <section
              aria-labelledby="heading-skor-utama"
              className="ledger-sheet rounded-lg border-t-[3px] border-t-[var(--accent)] p-5 sm:p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2
                    id="heading-skor-utama"
                    className="text-xs font-semibold text-[var(--ink-secondary)]"
                  >
                    Skor Gabungan SNBP
                  </h2>
                  <div className="font-display text-5xl sm:text-[3.5rem] font-bold tabular-nums leading-none tracking-tight text-[var(--accent)] mt-2">
                    {hasil.skorGabungan > 0
                      ? hasil.skorGabungan.toFixed(2)
                      : '-'}
                  </div>
                </div>

                <div className="text-right space-y-1.5">
                  <span
                    className="inline-block text-xs font-bold px-2.5 py-1 rounded border"
                    style={{
                      color: statusTone.color,
                      backgroundColor: statusTone.bg,
                      borderColor: statusTone.border,
                    }}
                  >
                    {hasil.status}
                  </span>
                  <p className="text-xs text-[var(--ink-muted)] tabular-nums">
                    Ref. {jurusanAktif.estimasiAman.toFixed(1)}
                    {hasil.skorGabungan > 0 && (
                      <span>
                        {' '}
                        ({hasil.selisihTarget >= 0 ? '+' : ''}
                        {hasil.selisihTarget.toFixed(2)})
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* Penggaris perbandingan skor terhadap target referensi */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)] tabular-nums">
                  <span>Skala 60</span>
                  <span className="font-semibold text-[var(--ink-secondary)]">
                    {jurusanAktif.jurusan}
                  </span>
                  <span>100</span>
                </div>
                <div
                  className="relative h-2.5 w-full rounded-full bg-[var(--bg-inset)] overflow-visible"
                  role="progressbar"
                  aria-label="Perbandingan skor gabungan terhadap skala nilai 60 sampai 100"
                  aria-valuemin={progressMin}
                  aria-valuemax={progressMax}
                  aria-valuenow={
                    hasil.skorGabungan > 0
                      ? Number(hasil.skorGabungan.toFixed(2))
                      : undefined
                  }
                >
                  <div
                    className="h-full rounded-full bg-[var(--brand)] transition-all duration-300"
                    style={{ width: `${scorePct}%` }}
                  />
                  <div
                    className="absolute top-[-3px] h-4 w-0.5 bg-[var(--accent)]"
                    style={{ left: `${targetPct}%` }}
                    title={`Target referensi ${jurusanAktif.estimasiAman.toFixed(1)}`}
                  />
                </div>
              </div>

              {/* Divided Editorial Metric Strip (tanpa nested cards) */}
              <div className="grid grid-cols-3 divide-x divide-[var(--border)] border-y border-[var(--border)] py-3.5">
                <div className="pr-3">
                  <div className="text-xs text-[var(--ink-muted)]">
                    Semua Mapel
                  </div>
                  <div className="font-display text-2xl font-bold tabular-nums text-[var(--ink-primary)] mt-0.5">
                    {hasil.rataSemua > 0 ? hasil.rataSemua.toFixed(2) : '-'}
                  </div>
                </div>
                <div className="px-3">
                  <div className="text-xs text-[var(--ink-muted)]">
                    2 Pendukung
                  </div>
                  <div className="font-display text-2xl font-bold tabular-nums text-[var(--ink-primary)] mt-0.5">
                    {hasil.rataPendukung !== null
                      ? hasil.rataPendukung.toFixed(2)
                      : '-'}
                  </div>
                </div>
                <div className="pl-3">
                  <div className="text-xs text-[var(--ink-muted)]">
                    Tren Nilai
                  </div>
                  <div className="font-display text-xl sm:text-2xl font-bold text-[var(--ink-primary)] mt-0.5">
                    {hasil.tren}
                  </div>
                </div>
              </div>

              <div className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                {hasil.kandidatPendukung.length > 0 ? (
                  <p>
                    Mapel pendukung terhitung (2 terbaik):{' '}
                    <strong className="text-[var(--ink-primary)] font-semibold">
                      {hasil.kandidatPendukung
                        .map((k) => `${k.nama} (${k.avg.toFixed(1)})`)
                        .join(', ')}
                    </strong>
                    .
                  </p>
                ) : (
                  <p className="text-[var(--ink-muted)]">
                    Isi nilai mata pelajaran dan tandai mapel pendukung agar
                    pembobotan 50% pendukung ikut dihitung.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <button
                  type="button"
                  disabled={hasil.skorGabungan === 0 || sedangUnduh}
                  onClick={handleUnduhKartuPNG}
                  className="btn-accent w-full min-h-[44px] px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold rounded-md transition-colors disabled:opacity-45"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  <span>
                    {sedangUnduh
                      ? 'Menyiapkan Kartu PNG...'
                      : 'Unduh Kartu Ringkasan (PNG)'}
                  </span>
                </button>
                {hasil.skorGabungan === 0 && (
                  <p className="text-xs text-[var(--ink-muted)] text-center">
                    Isi minimal satu nilai rapor untuk mengunduh kartu ringkasan.
                  </p>
                )}
              </div>
            </section>

            {/* Catatan Target S5 (tanpa colored left stripe) */}
            {belumS5 && (
              <section
                aria-labelledby="heading-target-s5"
                className="rounded-lg border border-[var(--border)] bg-[var(--bg-sheet)] p-5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                  <h3
                    id="heading-target-s5"
                    className="font-display text-base font-semibold text-[var(--accent)]"
                  >
                    Target Nilai Semester 5
                  </h3>
                  <span className="text-xs font-semibold text-[var(--ink-muted)] tabular-nums">
                    Simulasi S1 - S4
                  </span>
                </div>

                {hasil.targetS5 === null ? (
                  <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                    Masukkan nilai Semester 1 sampai 4 untuk menghitung target
                    minimal yang perlu kamu capai di Semester 5.
                  </p>
                ) : hasil.targetS5 <= 100 ? (
                  <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                    Untuk mencapai referensi{' '}
                    <strong className="tabular-nums text-[var(--ink-primary)]">
                      {jurusanAktif.estimasiAman.toFixed(1)}
                    </strong>{' '}
                    pada akhir semester 5, rata-rata skor kamu di Semester 5
                    minimal perlu mencapai{' '}
                    <strong className="font-display text-lg tabular-nums text-[var(--accent)]">
                      {Math.max(0, hasil.targetS5).toFixed(2)}
                    </strong>
                    .
                  </p>
                ) : (
                  <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                    Target semester 5 yang dibutuhkan adalah{' '}
                    <strong className="tabular-nums text-[var(--status-low)]">
                      {hasil.targetS5.toFixed(2)}
                    </strong>{' '}
                    (di atas nilai maksimal 100). Pertimbangkan memperkuat
                    prestasi non-akademik atau menyiapkan prodi cadangan yang
                    lebih realistis.
                  </p>
                )}
              </section>
            )}

            {/* Catatan Linearitas SMK (tanpa colored left stripe) */}
            {catatanLinearitasSMK && (
              <section
                aria-labelledby="heading-linearitas"
                className="rounded-lg border border-[var(--border)] bg-[var(--bg-sheet)] p-5 space-y-2"
              >
                <h3
                  id="heading-linearitas"
                  className="font-display text-base font-semibold text-[var(--ink-primary)] border-b border-[var(--border-subtle)] pb-2"
                >
                  Catatan Linearitas SMK
                </h3>
                <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                  {catatanLinearitasSMK}
                </p>
              </section>
            )}

            {/* Grafik Tren Semester */}
            <section
              aria-labelledby="heading-grafik-tren"
              className="ledger-sheet rounded-lg p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h3
                  id="heading-grafik-tren"
                  className="font-display text-lg font-semibold text-[var(--ink-primary)]"
                >
                  Tren Rata-Rata Semester
                </h3>
                <span className="text-xs font-medium text-[var(--ink-muted)] tabular-nums">
                  S1 - S{jumlahSemester}
                </span>
              </div>

              <GrafikTren
                rataPerSemester={hasil.rataPerSemester}
                target={jurusanAktif.estimasiAman}
                jumlahSemester={jumlahSemester}
              />
            </section>
          </aside>
        </div>
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--bg-sheet)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[var(--ink-muted)] leading-relaxed">
          <p>
            <strong className="text-[var(--ink-secondary)]">
              Catatan Metodologi:
            </strong>{' '}
            Nilai referensi batas aman bersifat perkiraan ilustratif, bukan
            angka kelulusan resmi SNPMB. Peluang sebenarnya dipengaruhi indeks
            sekolah, akreditasi, serta rekam jejak alumni di PTN atau Politeknik
            tujuan.
          </p>
          <p className="md:text-right">
            <strong className="text-[var(--ink-secondary)]">
              Privasi Data:
            </strong>{' '}
            Seluruh nilai rapor disimpan secara lokal di browser perangkatmu dan
            tidak dikirim ke server mana pun.
          </p>
        </div>
      </footer>
    </div>
  );
}
