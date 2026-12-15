// Where the login token lives:
//  - "Keep me signed in" ticked   → localStorage (survives closing the browser)
//  - not ticked                    → sessionStorage (gone when the browser closes)
const KEY = "auth_token";

export function getToken() {
  return localStorage.getItem(KEY) || sessionStorage.getItem(KEY);
}

// remember: true/false picks the storage; undefined keeps whichever one already holds the token.
export function saveToken(token, remember) {
  const useLocal = remember ?? !sessionStorage.getItem(KEY);
  clearToken();
  (useLocal ? localStorage : sessionStorage).setItem(KEY, token);
}

export function clearToken() {
  localStorage.removeItem(KEY);
  sessionStorage.removeItem(KEY);
}
