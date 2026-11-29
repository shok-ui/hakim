// Localized label helpers for API-provided plain strings (specialties and
// cities). The API stores canonical English values; the dictionary carries
// their translated labels. `label()` falls back to the raw value when no
// translation exists, so user-entered cities still render sensibly.

export function specialtyKey(specialty) {
  return `spec${String(specialty ?? '').replace(/[^A-Za-z]/g, '')}`;
}

export function cityKey(city) {
  return `city${String(city ?? '').replace(/[^A-Za-z]/g, '')}`;
}

export function doctorNameKey(name) {
  return `name${String(name ?? '').replace(/[^A-Za-z]/g, '')}`;
}

// Returns the translated label, or the raw value when the dictionary has
// no entry for it (t() falls back to the key in that case).
export function specialtyLabel(t, specialty) {
  const key = specialtyKey(specialty);
  const text = t(key);
  return text === key ? specialty : text;
}

export function cityLabel(t, city) {
  const key = cityKey(city);
  const text = t(key);
  return text === key ? city : text;
}

export function doctorNameLabel(t, name) {
  const key = doctorNameKey(name);
  const text = t(key);
  return text === key ? name : text;
}
