import type { MenuItem } from "@/data/menuData";
import { supabase } from "@/lib/supabase";

/**
 * Representasi baris tabel `menus` pada PostgreSQL Supabase.
 * Menggantikan API eksternal TheMealDB agar seluruh data bersumber dari database.
 */
interface SupabaseMenuRow {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string | null;
  is_spicy: boolean | null;
  image_uri: string | null;
  rating: number | null;
  prep_time: string | null;
  calories: string | null;
}

const DEFAULT_MENU_IMAGE =
  "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=500&q=80";

function normalizeCategory(category: string | null): MenuItem["category"] {
  if (category === "Minuman" || category === "Camilan" || category === "Makanan") {
    return category;
  }
  return "Makanan";
}

function mapRowsToMenu(rows: SupabaseMenuRow[]): MenuItem[] {
  return rows.map((row) => ({
    id: String(row.id),
    name: row.name,
    category: normalizeCategory(row.category),
    price: Number(row.price) || 0,
    description: row.description ?? "Menu pilihan Kafe Koding dari database.",
    isSpicy: Boolean(row.is_spicy),
    imageUri: row.image_uri || DEFAULT_MENU_IMAGE,
    rating: Number(row.rating) || 4.8,
    prepTime: row.prep_time || "10 mnt",
    calories: row.calories || "250 kkal",
  }));
}

/**
 * Mengambil seluruh daftar menu langsung dari tabel `menus` di Supabase.
 * Tidak menggunakan API eksternal sama sekali.
 */
export async function fetchMenuFromDatabase(): Promise<MenuItem[]> {
  const { data, error } = await supabase
    .from("menus")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data as SupabaseMenuRow[]) ?? [];
  if (rows.length === 0) {
    throw new Error("Tabel menus di Supabase masih kosong.");
  }

  return mapRowsToMenu(rows);
}

/**
 * Mencari menu berdasarkan nama langsung di tabel `menus` Supabase (case-insensitive).
 */
export async function searchMenuFromDatabase(query: string): Promise<MenuItem[]> {
  const trimmed = query.trim();
  const { data, error } = await supabase
    .from("menus")
    .select("*")
    .ilike("name", `%${trimmed}%`)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return mapRowsToMenu((data as SupabaseMenuRow[]) ?? []);
}
