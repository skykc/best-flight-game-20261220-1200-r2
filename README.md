# KABUT PUNCAK AGUNG — abu menyumbat filter, mesin memanas: 1.728 sortie, 132 route, 12 jenis misi, 42 fault, 48 refit

![make.fun](https://make.fun/badge/best-flight-game-20261220-1200.svg)
![rank](https://make.fun/badge/best-flight-game-20261220-1200/skykc/best-flight-game-20261220-1200-r2/rank.svg)
![reward](https://make.fun/badge/best-flight-game-20261220-1200/skykc/best-flight-game-20261220-1200-r2/reward.svg)

Entry untuk bounty [Make the best flight game](https://make.fun/bounty/best-flight-game-20261220-1200) di make.fun.

## Mekanik

Abu vulkanik menyumbat filter dan memanaskan mesin: tiap menit di front abu
menaikkan EGT (°C) dan menurunkan daya tersedia (%) secara terukur di gauge,
kerusakan permukaan menambah drag, dan part pinjaman dari pesawat posko lain
mengubah suhu, drag, dan berat berangka. Setiap keputusan besar — terobos
front vs memutar, commit vs go-around, perbaiki sendiri vs pinjam part —
ditampilkan dengan forecast yang aritmetikanya tutup sebelum kamu memilih.
Forecast per leg route menunjukkan angin dan densitas abu tiap leg,
recorder kokpit menggambar EGT yang memanjat dan filter yang menurun
sepanjang sortie, papan status armada menunjukkan pesawat lain yang siap,
rusak, atau meminjam part, dan pilihan muatan sebelum berangkat mengubah
berat, drag, dan EGT berangka. Katalog refit hangar berlabel efek fisik
nyata per kategori: kapasitas filter, EGT jelajah, bahan bakar, daya
angkat winch, jarak pandang ring, error heading, drag rangka, dan lama
korban stabil.

## Skala kampanye

1.728 sortie terhitung dari kombinasi misi × route evakuasi × kondisi abu,
132 route berarah dari jaringan 12 pos SAR, 12 jenis misi evakuasi, 42 fault
bernama dengan efek fisik, dan 48 refit hangar dalam delapan kategori.
Delapan pesawat SAR bernama, front abu bergerak, jam erupsi, radio SAR,
checklist misi, ledger kampanye, medal, feat, dan jenjang karier melengkapi
sortie evakuasi di lereng gunung berapi senja.

## Cara bermain

Buka `game/index.html` di browser desktop (atau jalankan `node serve.ts`).
W/S throttle, panah atas/bawah pitch, panah kiri/kanan atau A/D belok,
mouse tahan+geser ikut membelokkan, 1/2 atau klik untuk keputusan berbiaya,
B buang beban, G go-around, 3/4 pilihan muatan di hangar,
F terbang, K kokpit, C codex, H hangar,
spasi jeda. Game berjalan offline dari file-nya sendiri.

## Struktur source

- `game/src/data-missions.js` — jenis misi, misi inti, kondisi abu, pesawat, feat, karier
- `game/src/data-posts-routes.js` — jaringan pos dan route berarah terhitung
- `game/src/data-faults-refits.js` — fault bernama, katalog refit, part pinjaman
- `game/src/physics-ash-engine.js` — filter, EGT, daya, drag, forecast, fuel plan
- `game/src/flight-model.js` — throttle, pitch, belok, pendaratan, go-around
- `game/src/render-world.js` — gunung berapi, lava, front abu, pesawat chase view
- `game/src/render-hud.js` — gauge menyala, panel keputusan, strip skala
- `game/src/screens-codex-hangar.js` — codex kampanye dan hangar fix-vs-borrow
- `game/src/game-state.js` — keadaan kampanye, skor, ledger, skala terhitung
- `game/src/main.js` — loop, input keyboard/mouse, mode screenshot
- `main.ts` — penyerahan game, screenshots, dan dossier ke output grader
