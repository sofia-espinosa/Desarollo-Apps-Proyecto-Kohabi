import { limpiarCache } from "@/lib/cache";
import { cancelarRecordatorios } from "@/lib/recordatorios";
import { supabase } from "@/lib/supabase";
import { makeRedirectUri } from "expo-auth-session";
import { isRunningInExpoGo } from "expo";
import Constants from "expo-constants";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";

WebBrowser.maybeCompleteAuthSession();

//Sesión
export const signUp = async (email: string, password: string, name: string) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name } },
  });
  if (error) throw error;
  return data;
};

export const signIn = async (email: string, password: string) => {
  const { data, error } =
    await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    console.log('signIn:', error.code, error.message);
    return null;
  }
  return data;
};

export const signOut = async () => {
  await cancelarRecordatorios();
  await limpiarCache();
  await supabase.auth.signOut();
};

//Contraseña
export const enviarCodigoService = async (email: string) => {
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) throw error;
};

export const restablecerPasswordService = async (email: string, codigo: string, password: string) => {
  const { error } = await supabase.auth.verifyOtp({ email, token: codigo, type: 'recovery' });
  if (error) throw error;
  await cambiarPasswordService(password);
};

export const cambiarPasswordService = async (password: string) => {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
};

//Google
const navegadorGoogle = async () => {
  if (Platform.OS !== 'android') return undefined;
  try {
    const { browserPackages } = await WebBrowser.getCustomTabsSupportingBrowsersAsync();
    return browserPackages.includes('com.android.chrome') ? 'com.android.chrome' : undefined;
  } catch {
    return undefined;
  }
};

const direccionRetorno = () => {
  const host = Constants.expoConfig?.hostUri;
  if (!__DEV__ || !host || !isRunningInExpoGo()) return makeRedirectUri();
  return `exp://${host}/--/`;
};

export const signInGoogle = async () => {
  const redirectTo = direccionRetorno();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;

  const respuesta = await WebBrowser.openAuthSessionAsync(data.url ?? '', redirectTo, {
    browserPackage: await navegadorGoogle(),
    createTask: false,
  });
  if (respuesta.type !== 'success') return false;

  const texto = respuesta.url.includes('#') ? respuesta.url.split('#')[1] : respuesta.url.split('?')[1] ?? '';
  const params = new URLSearchParams(texto);
  const errorGoogle = params.get('error_description') ?? params.get('error');
  if (errorGoogle) throw new Error(errorGoogle);
  const access_token = params.get('access_token');
  const refresh_token = params.get('refresh_token');
  if (!access_token || !refresh_token) return false;

  const { error: errorSesion } = await supabase.auth.setSession({ access_token, refresh_token });
  if (errorSesion) throw errorSesion;
  return true;
};
