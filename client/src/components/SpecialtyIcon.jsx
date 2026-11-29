// Dependency-free inline SVG icons for the twelve directory specialties.
// All icons share the same 24x24 stroke style as the rest of the landing
// page so tiles look like one family. Unknown specialties fall back to a
// neutral stethoscope glyph.

const STROKE = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round'
};

const ICONS = {
  // Heart with pulse line - Cardiology
  Cardiology: (
    <g {...STROKE}>
      <path d="M12 20.5s-7.5-4.7-7.5-10A4.5 4.5 0 0 1 12 7.6a4.5 4.5 0 0 1 7.5 2.9c0 5.3-7.5 10-7.5 10z" />
      <path d="M5.5 12.5h3l1.5-2.5 2 4 1.5-2.5h3.5" />
    </g>
  ),
  // Skin with sparkle - Dermatology
  Dermatology: (
    <g {...STROKE}>
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" />
      <circle cx="12" cy="12" r="3.2" />
    </g>
  ),
  // Smiling toddler face - Pediatrics
  Pediatrics: (
    <g {...STROKE}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9 13.5c.9 1.2 2 1.8 3 1.8s2.1-.6 3-1.8" />
      <path d="M8.8 9.4h.01M15.2 9.4h.01" strokeWidth="2.4" />
      <path d="M7.5 5.5 9 7.5M16.5 5.5 15 7.5" />
    </g>
  ),
  // Brain - Neurology
  Neurology: (
    <g {...STROKE}>
      <path d="M11 4.5A2.8 2.8 0 0 0 6 6.2a2.6 2.6 0 0 0-1.6 4.3A3 3 0 0 0 6 15.4c.2 1.7 1.6 3 3.3 3 .7 0 1.3-.2 1.7-.6V4.5z" />
      <path d="M13 4.5a2.8 2.8 0 0 1 5 1.7 2.6 2.6 0 0 1 1.6 4.3 3 3 0 0 1-1.6 4.9c-.2 1.7-1.6 3-3.3 3-.7 0-1.3-.2-1.7-.6V4.5z" />
    </g>
  ),
  // Bone - Orthopedics
  Orthopedics: (
    <g {...STROKE}>
      <path d="M7.7 9.5 15.5 15a2.3 2.3 0 1 0 2.6-2.6 2.3 2.3 0 1 0-2.6-2.6 2.3 2.3 0 1 0-2.6 2.6" transform="rotate(45 12 11.5)" />
      <path d="M8.5 8.5 14 14.8" />
    </g>
  ),
  // Head with calm wave - Psychiatry
  Psychiatry: (
    <g {...STROKE}>
      <path d="M13.5 3.5a6.5 6.5 0 0 0-6.4 7.7L5.5 15h2v3.5h5V21" />
      <path d="M13.5 3.5A6.5 6.5 0 0 1 20 10c0 3.2-2 5.3-3.5 6.2" />
      <path d="M10.5 9.5c1-1.2 2.5-1.2 3.5 0s2.5 1.2 3.5 0" />
    </g>
  ),
  // Stethoscope - General Medicine
  'General Medicine': (
    <g {...STROKE}>
      <path d="M5 3v5a4.5 4.5 0 0 0 9 0V3" />
      <path d="M5 3h2M12 3h2" />
      <path d="M9.5 12.5v3a4.5 4.5 0 0 0 9 .5" />
      <circle cx="19.5" cy="17.5" r="2" />
    </g>
  ),
  // Eye - Ophthalmology
  Ophthalmology: (
    <g {...STROKE}>
      <path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </g>
  ),
  // Ear - ENT
  ENT: (
    <g {...STROKE}>
      <path d="M16.5 9a4.5 4.5 0 1 0-9 0c0 2.4 1 3.4 1.8 4.5.7 1 1.2 2 1.2 3.5A4 4 0 0 0 14 21" />
      <path d="M10 9a2.5 2.5 0 0 1 5 0c0 1.4-.6 2-1.4 2.6" />
    </g>
  ),
  // Venus symbol with leaf - Gynecology
  Gynecology: (
    <g {...STROKE}>
      <circle cx="12" cy="8.5" r="4.8" />
      <path d="M12 13.3V21M9 18h6" />
      <path d="M16.5 5.5c.8-1.3 2-1.8 3.5-1.5-.3 1.5-1 2.6-2.4 3.2" />
    </g>
  ),
  // Tooth - Dentistry
  Dentistry: (
    <g {...STROKE}>
      <path d="M7.2 3.8C5 3.8 3.5 5.7 3.5 8c0 3.8 2 6.3 2.7 9.6.4 1.9 1.2 3.4 2.4 3.4 2.2 0 1.6-4.6 3.4-4.6s1.2 4.6 3.4 4.6c1.2 0 2-1.5 2.4-3.4.7-3.3 2.7-5.8 2.7-9.6 0-2.3-1.5-4.2-3.7-4.2-1.8 0-2.7 1-4.8 1s-3-1-4.8-1z" />
    </g>
  ),
  // Hormone balance with droplet - Endocrinology
  Endocrinology: (
    <g {...STROKE}>
      <path d="M12 3.5s4.5 5 4.5 8.5a4.5 4.5 0 0 1-9 0C7.5 8.5 12 3.5 12 3.5z" />
      <path d="M3.5 13h2.5l1.5-2 2 4 1.5-2h2" />
      <path d="M16.5 13h4" />
    </g>
  )
};

export function SpecialtyIcon({ name }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {ICONS[name] ?? ICONS['General Medicine']}
    </svg>
  );
}
