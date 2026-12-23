import { createClient } from '@supabase/supabase-js'


const supabaseUrl = 
'https://avenejzzakocgmoszlto.supabase.co'


const supabaseAnonKey =
'sb_publishable_j-gjPSu69QkWrjBPkm4Uxg_dzHXEuQF'


export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey
)