import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const SUPER_ADMIN_EMAIL = "jcesperanza@neu.edu.ph";

export const ADMIN_EMAILS = [
  "jorwil.obillo@neu.edu.ph",
  "kengi.manongdo@neu.edu.ph",
  "luiskenneth.fajardo@neu.edu.ph",
  "cyrillepaula.oviedo@neu.edu.ph",
  "eljhon.kim@neu.edu.ph",
];