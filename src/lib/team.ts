/** The oncology team's name and 24-hour number, kept here so every warning can offer a call button. */
let team: { name?: string; phone?: string } = {};
export const setTeam = (name?: string, phone?: string) => { team = { name: name?.trim() || undefined, phone: phone?.trim() || undefined }; };
export const getTeam = () => team;
/** Keeps only what a tel: link can dial. Returns undefined when too few digits to be a real number. */
export function telHref(phone?: string): string | undefined {
  if (!phone) return undefined;
  const clean = phone.replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '');
  return clean.replace(/\D/g, '').length >= 5 ? `tel:${clean}` : undefined;
}
