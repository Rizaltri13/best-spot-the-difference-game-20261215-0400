// The three scenes and the differences planted in each. A difference is a
// circle in panel-local coordinates (612x470) plus the name of the trick the
// painter plays on the right-hand picture: something vanishes, changes
// colour, changes count, flips its pattern, or appears from nowhere. The
// painters in art.js read these ids; the logic in logic.js only ever sees
// the circles, so hit-testing stays honest on both panels.

export const KIND = {
  missing: 'hilang',
  colour: 'berubah warna',
  count: 'jumlah berubah',
  pattern: 'pola berubah',
  extra: 'muncul ekstra',
  dark: 'padam',
};

export const SCENES = [
  {
    id: 'pasar-senja',
    name: 'Pasar Senja',
    subtitle: 'Scene 1 · pemanasan di pasar sore',
    timeLimit: 150,
    differences: [
      { id: 'burung-berkurang', x: 502, y: 68, r: 36, kind: KIND.count, label: 'Satu burung pulang duluan' },
      { id: 'lampion-tengah', x: 306, y: 126, r: 32, kind: KIND.colour, label: 'Lampion tengah berganti warna' },
      { id: 'tenda-kios', x: 306, y: 218, r: 40, kind: KIND.pattern, label: 'Garis tenda kios tengah berbalik arah' },
      { id: 'jeruk-berkurang', x: 64, y: 294, r: 38, kind: KIND.count, label: 'Jeruk di lapak kiri berkurang tiga' },
      { id: 'kucing-hilang', x: 518, y: 322, r: 34, kind: KIND.missing, label: 'Kucing di atas peti menghilang' },
    ],
  },
  {
    id: 'pelabuhan-fajar',
    name: 'Pelabuhan Fajar',
    subtitle: 'Scene 2 · matahari terbit di dermaga',
    timeLimit: 180,
    differences: [
      { id: 'camar-berkurang', x: 92, y: 72, r: 36, kind: KIND.count, label: 'Satu camar terbang pergi' },
      { id: 'bendera-tiang', x: 188, y: 118, r: 32, kind: KIND.colour, label: 'Bendera tengah di tiang kapal berganti warna' },
      { id: 'perahu-ekstra', x: 330, y: 240, r: 32, kind: KIND.extra, label: 'Perahu kecil muncul di cakrawala' },
      { id: 'lampu-mercusuar', x: 540, y: 128, r: 32, kind: KIND.dark, label: 'Lampu mercusuar padam' },
      { id: 'layar-polos', x: 448, y: 284, r: 34, kind: KIND.pattern, label: 'Garis layar perahu kecil hilang' },
      { id: 'tong-berkurang', x: 90, y: 428, r: 36, kind: KIND.count, label: 'Satu tong di dermaga hilang' },
      { id: 'topi-nelayan', x: 300, y: 370, r: 30, kind: KIND.missing, label: 'Topi nelayan tertiup angin' },
    ],
  },
  {
    id: 'kampung-malam',
    name: 'Kampung Malam Festival',
    subtitle: 'Scene 3 · malam festival, mata harus jeli',
    timeLimit: 210,
    differences: [
      { id: 'lampion-pohon', x: 84, y: 196, r: 32, kind: KIND.extra, label: 'Lampion ekstra menggantung di pohon' },
      { id: 'kucing-atap', x: 186, y: 208, r: 30, kind: KIND.missing, label: 'Kucing di atap rumah kiri menghilang' },
      { id: 'bohlam-festival', x: 348, y: 106, r: 30, kind: KIND.colour, label: 'Satu bohlam festival berganti warna' },
      { id: 'bintang-bulan', x: 502, y: 68, r: 28, kind: KIND.missing, label: 'Bintang di dekat bulan hilang' },
      { id: 'bendera-umbul', x: 432, y: 157, r: 30, kind: KIND.missing, label: 'Satu bendera umbul-umbul hilang' },
      { id: 'jendela-padam', x: 330, y: 268, r: 30, kind: KIND.dark, label: 'Jendela rumah tengah padam' },
      { id: 'tirai-jendela', x: 502, y: 278, r: 30, kind: KIND.colour, label: 'Tirai jendela rumah kanan berganti warna' },
      { id: 'ember-sumur', x: 300, y: 398, r: 30, kind: KIND.missing, label: 'Ember di sumur hilang' },
      { id: 'kembang-api', x: 552, y: 386, r: 30, kind: KIND.missing, label: 'Percikan kembang api anak itu padam' },
    ],
  },
];

/** The set of trick ids the right-hand picture plays for a scene. */
export function alterationSet(scene) {
  return new Set(scene.differences.map((diff) => diff.id));
}

export function sceneByIndex(index) {
  return SCENES[Math.max(0, Math.min(SCENES.length - 1, index))];
}

export const TOTAL_DIFFERENCES = SCENES.reduce((sum, scene) => sum + scene.differences.length, 0);
