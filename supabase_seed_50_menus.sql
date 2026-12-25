-- CATATAN: Aman untuk tabel public.menus yang sudah ada (id otomatis dibuat oleh database)
-- ============================================================================
-- SEED 50 MENU LENGKAP UNTUK TABEL `public.menus` DI SUPABASE
-- Jalankan seluruh file ini di: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Pastikan kolom tambahan tersedia di tabel public.menus
create table if not exists public.menus (
  id text primary key,
  name text not null,
  category text not null default 'Makanan',
  price integer not null default 15000,
  description text,
  is_spicy boolean default false,
  image_uri text,
  rating numeric(3,1) default 4.7,
  prep_time text default '12 mnt',
  calories text default '300 kkal',
  created_at timestamptz default now()
);

alter table if exists public.menus
  add column if not exists restaurant_id text,
  add column if not exists promo_price integer,
  add column if not exists review_count integer default 20,
  add column if not exists stock integer default 25;

alter table public.menus enable row level security;
drop policy if exists "Semua user dapat membaca menus" on public.menus;
create policy "Semua user dapat membaca menus" on public.menus
  for select using (true);

-- 2. Seed 50 menu lengkap lintas 5 restoran sekitar UMM Malang
--    rest-kafe-koding         : Kafe Koding Roastery (Tlogomas)
--    rest-warung-dinoyo       : Warung Nusantara Dinoyo (Dinoyo)
--    rest-mie-landungsari     : Kedai Mie Landungsari (Landungsari)
--    rest-bakaran-sengkaling  : Dapur Malam Sengkaling (Sengkaling)
--    rest-bakery-jetis        : Roti & Matcha Jetis (Jetis)

insert into public.menus (restaurant_id, name, category, price, promo_price, description, is_spicy, image_uri, rating, review_count, prep_time, calories, stock) values
  -- Kafe Koding Roastery (Tlogomas) - 10 menu
  ('rest-kafe-koding', 'Kopi Susu Gula Aren', 'Minuman', 18000, 15000, 'Espresso house blend dengan susu creamy dan gula aren murni.', false, 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600&q=80', 4.9, 86, '5 mnt', '160 kkal', 35),
  ('rest-kafe-koding', 'Iced Americano Single Origin', 'Minuman', 16000, null, 'Espresso Arabica Gayo segar dengan es batu kristal.', false, 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=600&q=80', 4.8, 54, '4 mnt', '15 kkal', 40),
  ('rest-kafe-koding', 'Caramel Macchiato Dingin', 'Minuman', 24000, 21000, 'Susu vanila lembut berlapis espresso dan sirup karamel.', false, 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600&q=80', 4.8, 63, '6 mnt', '220 kkal', 30),
  ('rest-kafe-koding', 'Matcha Latte Creamy', 'Minuman', 22000, null, 'Bubuk matcha Uji premium dengan susu segar bertekstur halus.', false, 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=600&q=80', 4.8, 72, '6 mnt', '190 kkal', 28),
  ('rest-kafe-koding', 'Cappuccino Panas Klasik', 'Minuman', 20000, null, 'Perpaduan seimbang espresso pekat, susu panas, dan microfoam.', false, 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=600&q=80', 4.7, 45, '5 mnt', '120 kkal', 30),
  ('rest-kafe-koding', 'Nasi Goreng Spesial Kafe', 'Makanan', 25000, 22000, 'Nasi goreng bumbu rempah dengan telur mata sapi, sosis, dan acar.', true, 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600&q=80', 4.8, 94, '15 mnt', '450 kkal', 22),
  ('rest-kafe-koding', 'Rice Bowl Chicken Teriyaki', 'Makanan', 26000, null, 'Nasi hangat dengan irisan ayam panggang saus teriyaki dan wijen.', false, 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=80', 4.7, 51, '12 mnt', '480 kkal', 20),
  ('rest-kafe-koding', 'Spaghetti Aglio Olio Pedas', 'Makanan', 28000, 24000, 'Pasta al dente ditumis minyak zaitun, bawang putih, cabai kering, dan peterseli.', true, 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=600&q=80', 4.8, 39, '15 mnt', '420 kkal', 18),
  ('rest-kafe-koding', 'Kentang Goreng Crispy', 'Camilan', 14000, null, 'Kentang crinkle goreng renyah dengan garam laut dan saus mayo.', false, 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600&q=80', 4.7, 67, '8 mnt', '280 kkal', 30),
  ('rest-kafe-koding', 'Chicken Wings BBQ', 'Camilan', 24000, null, '6 potong sayap ayam crispy berlapis saus barbekyu manis smoky.', false, 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=600&q=80', 4.8, 48, '12 mnt', '390 kkal', 24),

  -- Warung Nusantara Dinoyo (Dinoyo) - 10 menu
  ('rest-warung-dinoyo', 'Ayam Bakar Madu', 'Makanan', 30000, 26000, 'Ayam bakar bumbu rempah madu alami lengkap dengan lalapan dan sambal.', false, 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?w=600&q=80', 4.9, 112, '18 mnt', '520 kkal', 20),
  ('rest-warung-dinoyo', 'Nasi Ayam Geprek Sambal Korek', 'Makanan', 22000, null, 'Ayam crispy geprek dengan sambal korek rawit segar dan timun.', true, 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=600&q=80', 4.8, 98, '12 mnt', '540 kkal', 25),
  ('rest-warung-dinoyo', 'Soto Ayam Lamongan', 'Makanan', 18000, null, 'Kuah kuning gurih kaya rempah dengan suwiran ayam, telur, dan koya.', false, 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=600&q=80', 4.8, 76, '10 mnt', '360 kkal', 30),
  ('rest-warung-dinoyo', 'Nasi Rawon Daging Sapi', 'Makanan', 32000, 28000, 'Rawon kluwek khas Jawa Timur dengan daging empuk, tauge, dan telur asin.', false, 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=600&q=80', 4.9, 64, '12 mnt', '490 kkal', 18),
  ('rest-warung-dinoyo', 'Ayam Penyet Sambal Terasi', 'Makanan', 24000, null, 'Ayam goreng rempah dipenyet dengan sambal terasi dadak dan tahu tempe.', true, 'https://images.unsplash.com/photo-1604908177453-7462950a6a3b?w=600&q=80', 4.7, 58, '14 mnt', '510 kkal', 22),
  ('rest-warung-dinoyo', 'Nasi Pecel Komplit Madiun', 'Makanan', 17000, null, 'Sayuran rebus segar dengan bumbu kacang gurih pedas dan rempeyek.', true, 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&q=80', 4.7, 49, '8 mnt', '340 kkal', 25),
  ('rest-warung-dinoyo', 'Nasi Rendang Padang', 'Makanan', 33000, null, 'Daging sapi masak lambat bumbu rendang kaya rempah dengan sayur nangka.', true, 'https://images.unsplash.com/photo-1574484284002-952d92456975?w=600&q=80', 4.9, 82, '10 mnt', '560 kkal', 16),
  ('rest-warung-dinoyo', 'Tahu Tempe Crispy Sambal Matah', 'Camilan', 13000, null, 'Tahu tempe goreng garing disajikan dengan sambal matah Bali segar.', true, 'https://images.unsplash.com/photo-1541014741259-de529411b96a?w=600&q=80', 4.6, 37, '8 mnt', '260 kkal', 30),
  ('rest-warung-dinoyo', 'Es Teh Manis Jasmine', 'Minuman', 6000, null, 'Teh melati seduh segar dengan es batu melimpah.', false, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600&q=80', 4.6, 120, '3 mnt', '70 kkal', 60),
  ('rest-warung-dinoyo', 'Es Jeruk Peras Segar', 'Minuman', 8000, null, 'Perasan jeruk pontianak murni dingin tanpa pengawet.', false, 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=600&q=80', 4.7, 65, '3 mnt', '95 kkal', 45),

  -- Kedai Mie Landungsari (Landungsari) - 10 menu
  ('rest-mie-landungsari', 'Mie Kuah Pedas Mampus', 'Makanan', 20000, 17500, 'Mie kuah pedas gurih dengan cabai rawit merah, sayur hijau, dan bakso.', true, 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=600&q=80', 4.9, 142, '10 mnt', '380 kkal', 30),
  ('rest-mie-landungsari', 'Mie Goreng Spesial Telur', 'Makanan', 19000, null, 'Mie goreng kecap manis gurih dengan telur orak-arik dan ayam suwir.', false, 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=600&q=80', 4.8, 88, '10 mnt', '410 kkal', 28),
  ('rest-mie-landungsari', 'Ramen Ayam Katsu Miso', 'Makanan', 29000, 25000, 'Mie ramen kuah miso gurih dengan chicken katsu renyah dan telur ajitama.', false, 'https://images.unsplash.com/photo-1557872943-16a5ac26437e?w=600&q=80', 4.8, 74, '14 mnt', '530 kkal', 20),
  ('rest-mie-landungsari', 'Mie Ayam Jamur Bakso', 'Makanan', 18000, null, 'Mie lembut topping ayam jamur manis gurih dengan dua butir bakso sapi.', false, 'https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?w=600&q=80', 4.8, 91, '9 mnt', '390 kkal', 30),
  ('rest-mie-landungsari', 'Bakso Urat Kuah Kaldu', 'Makanan', 21000, null, 'Bakso urat sapi kenyal dalam kuah kaldu tulang hangat dan bihun.', false, 'https://images.unsplash.com/photo-1582878837461-7054d7f3955f?w=600&q=80', 4.7, 63, '8 mnt', '350 kkal', 25),
  ('rest-mie-landungsari', 'Dimsum Ayam Mentai (Isi 6)', 'Camilan', 19000, null, 'Dimsum ayam lembut kukus dengan topping saus mentai torch gurih.', false, 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?w=600&q=80', 4.8, 105, '10 mnt', '260 kkal', 25),
  ('rest-mie-landungsari', 'Pangsit Goreng Chili Oil', 'Camilan', 16000, 14000, 'Pangsit isi ayam garing disiram minyak cabai aromatik khas Sichuan.', true, 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=600&q=80', 4.8, 57, '9 mnt', '270 kkal', 26),
  ('rest-mie-landungsari', 'Gyoza Ayam Panggang', 'Camilan', 18000, null, '5 buah gyoza ayam panggang renyah bawahnya dengan saus cuka wijen.', false, 'https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?w=600&q=80', 4.7, 44, '10 mnt', '240 kkal', 22),
  ('rest-mie-landungsari', 'Es Teh Tarik Malaka', 'Minuman', 12000, null, 'Teh hitam pekat dan susu kental manis dikocok berbusa halus.', false, 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=600&q=80', 4.7, 52, '4 mnt', '140 kkal', 35),
  ('rest-mie-landungsari', 'Lemon Tea Dingin Segar', 'Minuman', 10000, null, 'Teh dingin dengan perasan lemon asli yang menyegarkan.', false, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600&q=80', 4.6, 48, '3 mnt', '80 kkal', 40),

  -- Dapur Malam Sengkaling (Sengkaling) - 10 menu
  ('rest-bakaran-sengkaling', 'Sate Ayam Bumbu Kacang', 'Makanan', 26000, null, '10 tusuk sate ayam bakar arang dengan bumbu kacang halus dan lontong.', false, 'https://images.unsplash.com/photo-1529563021893-cc83c992d75d?w=600&q=80', 4.8, 79, '16 mnt', '490 kkal', 20),
  ('rest-bakaran-sengkaling', 'Nasi Goreng Arang Seafood', 'Makanan', 28000, 24000, 'Nasi goreng aroma smoky dengan udang, cumi segar, dan telur orak-arik.', true, 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=600&q=80', 4.7, 62, '14 mnt', '510 kkal', 18),
  ('rest-bakaran-sengkaling', 'Iga Bakar Saus Lada Hitam', 'Makanan', 42000, 36000, 'Iga sapi empuk dibakar arang dengan saus lada hitam hangat.', true, 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&q=80', 4.9, 46, '20 mnt', '620 kkal', 12),
  ('rest-bakaran-sengkaling', 'Sate Taichan Pedas', 'Makanan', 24000, null, 'Sate dada ayam bakar polos dengan sambal rawit jeruk nipis.', true, 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=600&q=80', 4.8, 71, '14 mnt', '340 kkal', 24),
  ('rest-bakaran-sengkaling', 'Burger Sapi Keju Double', 'Makanan', 29000, null, 'Patty sapi juicy ganda, keju cheddar leleh, selada, dan saus smoky.', false, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80', 4.7, 55, '12 mnt', '580 kkal', 18),
  ('rest-bakaran-sengkaling', 'Nasi Kebuli Ayam Panggang', 'Makanan', 31000, null, 'Nasi rempah kapulaga kayu manis dengan paha ayam panggang lembut.', false, 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&q=80', 4.8, 38, '15 mnt', '540 kkal', 16),
  ('rest-bakaran-sengkaling', 'Sosis Bakar Jumbo Keju', 'Camilan', 16000, null, 'Sosis sapi jumbo panggang arang dengan saus BBQ dan keju cair.', false, 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=600&q=80', 4.6, 42, '8 mnt', '310 kkal', 28),
  ('rest-bakaran-sengkaling', 'Jagung Bakar Mentega Pedas', 'Camilan', 12000, null, 'Jagung manis bakar oles mentega gurih dengan taburan cabai bubuk.', true, 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=600&q=80', 4.6, 33, '10 mnt', '210 kkal', 30),
  ('rest-bakaran-sengkaling', 'Wedang Jahe Susu Hangat', 'Minuman', 11000, null, 'Rebusan jahe merah segar dengan serai dan susu hangat untuk malam dingin.', false, 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=600&q=80', 4.8, 41, '5 mnt', '110 kkal', 30),
  ('rest-bakaran-sengkaling', 'Cokelat Panas Marshmallow', 'Minuman', 16000, null, 'Minuman cokelat pekat hangat dengan topping marshmallow lembut.', false, 'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?w=600&q=80', 4.8, 36, '5 mnt', '240 kkal', 25),

  -- Roti & Matcha Jetis (Jetis) - 10 menu
  ('rest-bakery-jetis', 'Roti Bakar Keju Cokelat', 'Camilan', 16000, null, 'Roti tebal dipanggang renyah dengan meses cokelat dan cheddar parut.', false, 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600&q=80', 4.8, 74, '8 mnt', '320 kkal', 22),
  ('rest-bakery-jetis', 'Butter Croissant Hangat', 'Camilan', 18000, 15000, 'Croissant berlapis renyah dari mentega asli yang dipanggang setiap pagi.', false, 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&q=80', 4.9, 68, '6 mnt', '290 kkal', 18),
  ('rest-bakery-jetis', 'Pain au Chocolat', 'Camilan', 21000, null, 'Pastry berlapis renyah dengan isian batang dark chocolate lumer.', false, 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&q=80', 4.8, 52, '6 mnt', '340 kkal', 16),
  ('rest-bakery-jetis', 'Cheesecake Burnt Basque', 'Camilan', 27000, null, 'Cheesecake lembut panggang suhu tinggi dengan aroma karamel ringan.', false, 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=600&q=80', 4.9, 61, '5 mnt', '380 kkal', 14),
  ('rest-bakery-jetis', 'Tiramisu Slice Classic', 'Camilan', 28000, null, 'Dessert lapis ladyfinger espresso, krim mascarpone, dan bubuk kakao.', false, 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=600&q=80', 4.9, 57, '5 mnt', '360 kkal', 12),
  ('rest-bakery-jetis', 'Donat Gula Kayu Manis (Isi 3)', 'Camilan', 15000, null, 'Donat empuk hangat bertabur gula halus dan bubuk kayu manis.', false, 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=600&q=80', 4.7, 45, '6 mnt', '330 kkal', 24),
  ('rest-bakery-jetis', 'Sandwich Telur Alpukat', 'Makanan', 23000, null, 'Roti gandum panggang isi telur orak-arik creamy dan irisan alpukat.', false, 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=600&q=80', 4.8, 39, '9 mnt', '350 kkal', 18),
  ('rest-bakery-jetis', 'Pancake Madu Berry', 'Makanan', 24000, 20000, 'Tumpukan pancake lembut dengan madu murni dan potongan stroberi segar.', false, 'https://images.unsplash.com/photo-1528207776546-365bb710ee93?w=600&q=80', 4.8, 53, '12 mnt', '410 kkal', 16),
  ('rest-bakery-jetis', 'Iced Hojicha Milk', 'Minuman', 23000, null, 'Teh hijau panggang Jepang dengan susu dingin dan aroma smoky manis.', false, 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?w=600&q=80', 4.7, 34, '5 mnt', '150 kkal', 25),
  ('rest-bakery-jetis', 'Strawberry Milkshake', 'Minuman', 22000, null, 'Susu segar diblender bersama buah stroberi asli dan whipped cream.', false, 'https://images.unsplash.com/photo-1579954115545-a95591f28bfc?w=600&q=80', 4.8, 49, '5 mnt', '260 kkal', 22)
on conflict do nothing;

