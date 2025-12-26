const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT,
  connectTimeout: 20000
}).promise();


// --- API ENDPOINTS ---

// 1. Ambil Data Kelompok (Untuk Tabel Utama)
app.get('/api/transaksi-group', async (req, res) => {
    try {
        const query = `
            SELECT no_invoice, nama_pelanggan, SUM(total_harga) as grand_total, MIN(tanggal_transaksi) as tanggal 
            FROM transaksi 
            GROUP BY no_invoice, nama_pelanggan 
            ORDER BY tanggal DESC`;
        const [rows] = await db.query(query);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// 2. Ambil Detail Barang Berdasarkan Invoice (Untuk Modal)
app.get('/api/transaksi/detail/:invoice', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM transaksi WHERE no_invoice = ?', [req.params.invoice]);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// 3. Simpan Transaksi Baru (Bisa banyak barang)
app.post('/api/transaksi', async (req, res) => {
    const { nama_pelanggan, items } = req.body;
    const no_invoice = 'INV-' + Date.now();
    try {
        for (let item of items) {
            await db.execute(
                'INSERT INTO transaksi (nama_pelanggan, nama_barang, jumlah, harga_satuan, no_invoice) VALUES (?, ?, ?, ?, ?)',
                [nama_pelanggan, item.nama_barang, item.jumlah, item.harga_satuan, no_invoice]
            );
        }
        res.json({ message: 'Berhasil!' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// 4. Update Item Spesifik
app.put('/api/transaksi/:id', async (req, res) => {
    const { nama_barang, jumlah, harga_satuan } = req.body;
    try {
        await db.execute(
            'UPDATE transaksi SET nama_barang=?, jumlah=?, harga_satuan=? WHERE id_transaksi=?',
            [nama_barang, jumlah, harga_satuan, req.params.id]
        );
        res.json({ message: 'Update Berhasil' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// 5. Hapus Item Spesifik
app.delete('/api/transaksi/:id', async (req, res) => {
    try {
        await db.execute('DELETE FROM transaksi WHERE id_transaksi = ?', [req.params.id]);
        res.json({ message: 'Terhapus' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.listen(3000, () => console.log('Backend Jalan di Port 3000'));