export const catalogueSource = 'https://jdih.kpu.go.id/data/data_kepkpu/2022kpt552.pdf#page=5';
const names = [
  'Partai Kebangkitan Bangsa', 'Partai Gerindra', 'PDI Perjuangan', 'Partai Golkar', 'Partai NasDem',
  'Partai Buruh', 'Partai Gelombang Rakyat Indonesia', 'Partai Keadilan Sejahtera', 'Partai Kebangkitan Nusantara',
  'Partai Hanura', 'Partai Garuda', 'Partai Amanat Nasional', 'Partai Bulan Bintang', 'Partai Demokrat',
  'Partai Solidaritas Indonesia', 'Partai Perindo', 'Partai Persatuan Pembangunan', 'Partai Nanggroe Aceh',
  'Partai Generasi Atjeh Beusaboh Tha’at dan Taqwa', 'Partai Darul Aceh', 'Partai Aceh', 'Partai Adil Sejahtera Aceh',
  'Partai Soliditas Independen Rakyat Aceh', 'Partai Ummat',
];
export const parties = names.map((name, i) => ({ id: i + 1, name, local: i >= 17 && i <= 22 }));
