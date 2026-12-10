// Chaves mantidas idênticas às da versão publicada para preservar dados existentes
export const KC = "bomba.cfg";
export const KH = "bomba.hist";

export function load(k) {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch (e) {
    return null;
  }
}

export function save(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {}
}
