export type Kurikulum = 'merdeka' | 'k13' | 'smk';

export type KategoriMapel = 'umum' | 'matematika' | 'kejuruan' | 'pkk';

export type BidangSMK = 'ti' | 'desain' | 'bisnis' | 'teknik' | 'umum';

export type JurusanSMKKey =
  | 'rpl'
  | 'tkj'
  | 'dkv'
  | 'akl'
  | 'otomotif'
  | 'lainnya';

export type NilaiSemester = [string, string, string, string, string];

export interface TemplateMapel {
  nama: string;
  kategori: KategoriMapel;
}

export interface PresetSMK {
  label: string;
  bidang: BidangSMK;
  mapelKejuruan: TemplateMapel[];
}

export interface BarisMapel {
  id: string;
  nama: string;
  kategori: KategoriMapel;
  /** null = ikut deteksi otomatis, true/false = diatur manual oleh siswa */
  pendukungManual: boolean | null;
  nilai: NilaiSemester;
}

export interface JurusanTarget {
  id: string;
  ptn: string;
  jurusan: string;
  estimasiAman: number;
  mapelPendukung: string[];
  bidangLinierSMK?: BidangSMK[];
  pakaiKejuruanSMK?: boolean;
}

export interface CustomJurusanState {
  ptn: string;
  jurusan: string;
  estimasiAman: string;
  mapel1: string;
  mapel2: string;
}

export interface SavedRaporState {
  kurikulum: Kurikulum;
  jurusanSMK: JurusanSMKKey;
  jurusanId: string;
  belumS5: boolean;
  barisMapel: BarisMapel[];
  customJurusan: CustomJurusanState;
}