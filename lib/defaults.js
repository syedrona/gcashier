'use strict';

const DEFAULT_PRODUCTS = [
  { id: 'p1', name: 'Beras Premium', unit: '5 kg', category: 'Pokok', price: 78000, stock: 18, sort_order: 1 },
  { id: 'p2', name: 'Beras Medium', unit: '5 kg', category: 'Pokok', price: 68000, stock: 24, sort_order: 2 },
  { id: 'p3', name: 'Gula Pasir', unit: '1 kg', category: 'Pokok', price: 18000, stock: 30, sort_order: 3 },
  { id: 'p4', name: 'Tepung Terigu', unit: '1 kg', category: 'Pokok', price: 13000, stock: 20, sort_order: 4 },
  { id: 'p5', name: 'Telur Ayam', unit: '1 kg', category: 'Pokok', price: 30000, stock: 12, sort_order: 5 },
  { id: 'p6', name: 'Minyak Goreng', unit: '1 L', category: 'Bumbu & Minyak', price: 19000, stock: 25, sort_order: 6 },
  { id: 'p7', name: 'Minyak Goreng', unit: '2 L', category: 'Bumbu & Minyak', price: 37000, stock: 14, sort_order: 7 },
  { id: 'p8', name: 'Garam Dapur', unit: '250 g', category: 'Bumbu & Minyak', price: 4000, stock: 35, sort_order: 8 },
  { id: 'p9', name: 'Kecap Manis', unit: '520 ml', category: 'Bumbu & Minyak', price: 24000, stock: 16, sort_order: 9 },
  { id: 'p10', name: 'Bawang Merah', unit: '250 g', category: 'Bumbu & Minyak', price: 12000, stock: 10, sort_order: 10 },
  { id: 'p11', name: 'Bawang Putih', unit: '250 g', category: 'Bumbu & Minyak', price: 10000, stock: 10, sort_order: 11 },
  { id: 'p12', name: 'Kopi Bubuk', unit: '165 g', category: 'Minuman', price: 15000, stock: 22, sort_order: 12 },
  { id: 'p13', name: 'Teh Celup', unit: 'isi 25', category: 'Minuman', price: 7500, stock: 28, sort_order: 13 },
  { id: 'p14', name: 'Susu Kental Manis', unit: '370 g', category: 'Minuman', price: 13500, stock: 18, sort_order: 14 },
  { id: 'p15', name: 'Air Mineral', unit: '600 ml', category: 'Minuman', price: 4000, stock: 48, sort_order: 15 },
  { id: 'p16', name: 'Mie Instan Goreng', unit: '1 bungkus', category: 'Instan & Kaleng', price: 3500, stock: 60, sort_order: 16 },
  { id: 'p17', name: 'Mie Instan Kuah', unit: '1 bungkus', category: 'Instan & Kaleng', price: 3200, stock: 50, sort_order: 17 },
  { id: 'p18', name: 'Sarden Kaleng', unit: '425 g', category: 'Instan & Kaleng', price: 23000, stock: 5, sort_order: 18 },
  { id: 'p19', name: 'Sabun Cuci Piring', unit: '800 ml', category: 'Rumah Tangga', price: 16000, stock: 15, sort_order: 19 },
  { id: 'p20', name: 'Deterjen Bubuk', unit: '800 g', category: 'Rumah Tangga', price: 22000, stock: 4, sort_order: 20 },
];

const DEFAULT_SETTINGS = {
  name: 'Toko Sembako Budi Mulya',
  address: 'Jl. Pasar Baru No. 12, Bandung',
  phone: '0812-3456-7890',
  note: 'Barang yang sudah dibeli tidak dapat ditukar atau dikembalikan.',
};

module.exports = { DEFAULT_PRODUCTS, DEFAULT_SETTINGS };
