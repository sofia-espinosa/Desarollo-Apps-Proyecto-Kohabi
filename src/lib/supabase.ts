import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import 'react-native-url-polyfill/auto';

const enServidor = Platform.OS === 'web' && typeof window === 'undefined';

const supabaseUrl = 'https://qcjoqjpbzzehnxzekjbo.supabase.co/';
const supabaseAnonKey = 'sb_publishable_aiGLQrkF5F3D0VuRWNItIg_1i89Fro4';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: enServidor ? undefined : AsyncStorage,
    autoRefreshToken: !enServidor,
    persistSession: !enServidor,
    detectSessionInUrl: false,
  },
});