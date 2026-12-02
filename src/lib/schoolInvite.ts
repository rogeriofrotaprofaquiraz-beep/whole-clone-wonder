const KEY = "school-invite";

export function schoolInviteCode(search: string): string {
  return (new URLSearchParams(search).get("join") || "").trim().toUpperCase();
}

export function rememberSchoolInvite(): string {
  const code = schoolInviteCode(window.location.search);
  if (code) localStorage.setItem(KEY, code);
  return code || localStorage.getItem(KEY) || "";
}

export function clearSchoolInvite() {
  localStorage.removeItem(KEY);
}

export function schoolInviteUrl(origin: string, code: string): string {
  return `${origin}/escola?join=${encodeURIComponent(code.trim().toUpperCase())}`;
}