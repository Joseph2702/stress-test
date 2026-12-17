Test Case — VIA API Merchant v2 (Transaction Endpoints)

Dibuat dari screenshot dokumentasi Swagger/OpenAPI "Merchant v2" (Frozen merchant contract, VIA API Merchant v2.6). Auth: header x-api-key. Semua response memakai envelope {code, message, data} dengan kode numerik. Catatan untuk Claude Code: file ini adalah spesifikasi test case (bukan skrip). Gunakan ini sebagai acuan untuk membuat automated test (k6, Jest+Supertest, Postman/Newman, dsb — sesuaikan dengan stack yang sudah dipakai di project, contohnya tests/_legacy/transaction/ yang pernah dipakai untuk endpoint transaction/request).

0. Konfigurasi Umum
Item	Nilai
Base URL	(isi sesuai environment — staging contoh: https://stg-ppob.isipas.id/order)
Header wajib	x-api-key: <API_KEY>
Content-Type	application/json
Envelope response	{ "code": number, "message": string, "data": object } atau { "code": number, "message": string, "error": string[] } untuk error
Kode Error yang Berulang di Semua Endpoint (lihat tabel per-endpoint untuk konteks)
HTTP	code	message	Skenario pemicu
400	2001	missing mandatory parameters	Parameter wajib tidak dikirim/invalid
401	2003	invalid api key	Header x-api-key kosong/salah
403	2015	user in active	Merchant/akun nonaktif
429	429	too many requests	Merchant TPS/rate limit terlampaui
500	5004	unknown error	Server error tak terduga, tanpa detail internal
1. POST /api/v2/transaction/inquiry

Deskripsi: Inquire tagihan atau cek harga produk. Mengembalikan quote; data.inquiry_code dari response ini dipakai sebagai inquiry_no pada request create transaksi (transaction/request). Produk diidentifikasi dengan tepat satu dari product_id atau product_code. additional_params membawa data tambahan per-request (amount, year, period, zone_id, username, ...) yang diteruskan ke supplier.

Request Body — Contoh ("Postpaid bill")
json
{
  "customer_number": "532100123456",
  "product_code": "PLN-PASCA"
}
Response Sukses (200)
json
{
  "code": 200,
  "message": "success",
  "data": {
    "product_id": 30971,
    "product_code": "PLN-PASCA",
    "product_name": "",
    "inquiry_code": "0198a3c2-7d1e-7c11-b0a4-5f0f2b6f3e10",
    "customer_number": "532100123456",
    "amount": 150000,
    "fee": 2500,
    "total_amount": 152500
  }
}
Matriks Test Case
TC ID	Skenario	Request	HTTP	code	message
INQ-01	Inquiry sukses dengan product_code	{"customer_number":"532100123456","product_code":"PLN-PASCA"}	200	200	success
INQ-02	Inquiry sukses dengan product_id (bukan product_code)	{"customer_number":"532100123456","product_id":30971}	200	200	success
INQ-03	Negative — kirim product_id dan product_code sekaligus (harus ditolak, spec bilang "exactly one of")	{"customer_number":"532100123456","product_id":30971,"product_code":"PLN-PASCA"}	400 (ekspektasi; verifikasi perilaku aktual — lihat catatan di bawah)	—	—
INQ-04	Negative — tidak kirim product_id maupun product_code	{"customer_number":"532100123456"}	400	2001	missing mandatory parameters
INQ-05	Negative — format customer_number tidak valid	{"customer_number":"abc","product_code":"PLN-PASCA"}	400	1000	invalid number
INQ-06	Negative — customer_number kosong	{"customer_number":"","product_code":"PLN-PASCA"}	400	1000 (atau 2001 — verifikasi aktual)	invalid number / missing mandatory parameters
INQ-07	Negative — tanpa header x-api-key	body valid, header dihapus	401	2003	invalid api key
INQ-08	Negative — x-api-key salah/tidak dikenal	body valid, header acak	401	2003	invalid api key
INQ-09	Negative — merchant/akun nonaktif	body valid, pakai kredensial akun nonaktif	403	2015	user in active
INQ-10	Negative — produk sedang ditutup sementara	{"customer_number":"532100123456","product_code":"<PRODUK_NONAKTIF>"}	404	1001	product temporary closed
INQ-11	Negative — customer_number ditolak oleh supplier (valid secara format tapi business rule menolak)	{"customer_number":"<NOMOR_DITOLAK_SUPPLIER>","product_code":"PLN-PASCA"}	422	5002	transaction rejected, invalid customer number
INQ-12	Negative — rate limit terlampaui	kirim request beruntun melebihi TPS merchant	429	429	too many requests
INQ-13	Negative — server error tak terduga	simulasikan via mock/chaos (sulit dipicu di real API)	500	5004	unknown error
INQ-14	Positive — additional_params diteruskan ke supplier (contoh produk yang butuh zone_id/year/period)	{"customer_number":"...","product_code":"...","additional_params":{"period":"2026-12"}}	200	200	success
INQ-15	Chaining — simpan data.inquiry_code dari INQ-01 untuk dipakai sebagai inquiry_no di test transaction/request varian settle_inquiry	—	—	—	—

⚠️ Catatan untuk yang mengimplementasikan: TC INQ-03 (kirim product_id + product_code bersamaan) perilakunya belum terkonfirmasi dari dokumentasi — screenshot hanya bilang "Name the product with exactly one of product_id or product_code" tapi tidak ada contoh response untuk pelanggaran aturan ini. Jalankan dulu secara manual/exploratory sebelum dijadikan assertion otomatis, supaya tidak false-negative.

2. GET /api/v2/transaction/history

Deskripsi: List transaksi dengan pagination dan filter opsional.

Query Parameters
Nama	Tipe	Wajib	Default	Contoh
page	integer	tidak	1	1
limit	integer	tidak	10	10
status	string	tidak	—	SUCCESS
transaction_id	string	tidak	—	VIA261111015300A1
Response Sukses (200)
json
{
  "code": 200,
  "data": {
    "pagination": {
      "page": 1,
      "per_page": 10,
      "total": 57,
      "total_pages": 6
    },
    "rows": [
      {
        "additional_data": "string",
        "amount": 0.1,
        "callback_url": "string",
        "customer_number": "string",
        "product_code": "string",
        "product_id": 0,
        "product_name": "string",
        "reference_id": "string",
        "serial_number": "string",
        "status": "string",
        "transaction_date": "string",
        "transaction_id": "string"
      }
    ]
  }
}
Matriks Test Case
TC ID	Skenario	Query	HTTP	code	message
HIST-01	List transaksi tanpa parameter (pakai default page=1, limit=10)	(kosong)	200	200	—
HIST-02	List dengan page & limit custom	?page=2&limit=5	200	200	—
HIST-03	Filter berdasarkan status=SUCCESS	?status=SUCCESS	200	200	—
HIST-04	Filter berdasarkan transaction_id spesifik	?transaction_id=VIA261111015300A1	200	200	—
HIST-05	Kombinasi filter status + transaction_id + pagination	?page=1&limit=10&status=SUCCESS&transaction_id=VIA261111015300A1	200	200	—
HIST-06	Negative — page/limit bukan angka (misal string)	?page=abc	400	2001	missing mandatory parameters (verifikasi message aktual)
HIST-07	Negative — limit di luar batas wajar (misal limit=99999)	?limit=99999	400 (ekspektasi — verifikasi batas maksimum aktual)	—	—
HIST-08	Negative — tanpa x-api-key	header dihapus	401	2003	invalid api key
HIST-09	Negative — x-api-key tidak valid	header acak	401	2003	invalid api key
HIST-10	Negative — merchant nonaktif	kredensial akun nonaktif	403	2015	user in active
HIST-11	Negative — rate limit terlampaui	request beruntun	429	429	too many requests
HIST-12	Negative — server error tak terduga	simulasi/mock	500	5004	unknown error
HIST-13	Edge case — page melebihi total_pages (misal page=999)	?page=999	200 dengan rows: [] (verifikasi — bisa juga 404, cek aktual)	—	—
HIST-14	Edge case — transaction_id tidak ditemukan	?transaction_id=VIA_TIDAK_ADA	200 dengan rows: [] (verifikasi)	—	—
3. GET endpoint by reference_id (status transaksi)

⚠️ Catatan: path endpoint ini tidak terlihat jelas di screenshot (terpotong di bagian atas sebelum tabel Parameters). Berdasarkan response contoh (field transaction_id, reference_id, status, remarks) dan response 404 "transaction not found", ini kemungkinan endpoint cek status transaksi tunggal berdasarkan reference_id, kemungkinan path seperti /api/v2/transaction/status atau /api/v2/transaction/inquiry-status. Konfirmasi path aktual dari dokumentasi/Postman sebelum implementasi test, nama path di bawah ini adalah placeholder.

Deskripsi: Mengambil detail/status satu transaksi berdasarkan reference_id dari request create sebelumnya.

Query Parameters
Nama	Tipe	Wajib	Contoh
reference_id	string	ya	ORD-20261111-0001
Response Sukses (200) — contoh "Delivered"
json
{
  "code": 200,
  "message": "success",
  "data": {
    "transaction_id": "VIA2611111015300A1",
    "reference_id": "ORD-20261111-0001",
    "status": "SUCCESS",
    "amount": 10500,
    "serial_number": "1234567890123456",
    "customer_number": "081234567890",
    "callback_url": "https://merchant.example.com/callback",
    "remarks": null
  }
}
Matriks Test Case
TC ID	Skenario	Query	HTTP	code	message
STAT-01	Cek status transaksi sukses, reference_id valid & ditemukan	?reference_id=ORD-20261111-0001	200	200	success
STAT-02	Negative — tanpa reference_id	(kosong)	400	2001	missing mandatory parameters
STAT-03	Negative — reference_id format salah/malformed	?reference_id=!!!invalid!!!	400	2001 (verifikasi message aktual — bisa beda dari 2001 generic)	missing mandatory parameters / malformed
STAT-04	Negative — tanpa x-api-key	header dihapus	401	2003	invalid api key
STAT-05	Negative — x-api-key tidak valid	header acak	401	2003	invalid api key
STAT-06	Negative — merchant nonaktif	kredensial akun nonaktif	403	2015	user in active
STAT-07	Negative — reference_id tidak ditemukan	?reference_id=ORD-TIDAK-ADA-0000	404	3000	transaction not found
STAT-08	Negative — rate limit terlampaui	request beruntun	429	429	too many requests
STAT-09	Negative — server error tak terduga	simulasi/mock	500	5004	unknown error
STAT-10	Cross-check — reference_id yang dipakai di STAT-01 harus sama persis dengan yang dikirim saat create transaksi (transaction/request) di awal; validasi transaction_id pada response ini match dengan yang dikembalikan saat create	—	—	—	—
4. Test Lintas-Endpoint (End-to-End Flow)
TC ID	Skenario	Langkah
E2E-01	Flow normal: inquiry → create → cek status → cek di history	1) POST inquiry ambil inquiry_code → 2) POST transaction/request pakai inquiry_code sebagai inquiry_no → 3) GET status by reference_id pastikan status konsisten dengan hasil create → 4) GET history filter transaction_id hasil create, pastikan muncul di rows
E2E-02	Konsistensi data — bandingkan amount/fee/total_amount dari inquiry dengan amount final di status/history	Pastikan tidak ada selisih harga antara quote inquiry dan transaksi final
E2E-03	Idempotency check (reuse pola dari pengujian transaction/request sebelumnya) — apakah reference_id yang sama pada inquiry ulang menghasilkan inquiry_code baru setiap kali, atau konsisten?	Kirim inquiry 2x dengan body identik, bandingkan inquiry_code
5. Saran Implementasi untuk Claude Code
Jika project sudah pakai k6 (lihat riwayat test tests/_legacy/transaction/): buat file baru tests/_legacy/transaction/inquiry.test.js, history.test.js, status.test.js, masing-masing meng-cover TC di atas sebagai check() per skenario, bukan load test — fokus ke functional/negative-case dulu (1 iterasi per TC), baru nanti ditambah load test terpisah kalau dibutuhkan.
Jika mau pakai Jest + Supertest/axios (lebih umum untuk functional test granular per status code): satu describe() per endpoint, satu it() per TC ID di atas, assert response.status dan response.data.code/message.
Data test yang perlu disiapkan sebelum running:
Minimal 1 kredensial x-api-key valid & merchant aktif.
Minimal 1 kredensial merchant nonaktif (untuk TC *-09/403).
1 product_code yang sedang nonaktif/closed (untuk INQ-10).
1 customer_number yang diketahui ditolak supplier (untuk INQ-11) — biasanya ada nomor dummy khusus staging untuk ini, tanyakan ke tim Backend/Supplier integration.
1 reference_id transaksi yang sudah ada dan 1 yang sengaja tidak ada, untuk STAT-01 dan STAT-07.
Skenario 429/500 (INQ-12/13, HIST-11/12, STAT-08/09) sulit dipicu secara deterministik di real API — tandai sebagai test.skip()/manual dulu kecuali ada endpoint mock/staging khusus untuk simulasi error ini.
Setelah file test jadi, jalankan cakupan negative case dulu (400/401/403/404/422) sebelum assign ke regression suite — ini yang paling sering jadi bug tersembunyi di endpoint baru.