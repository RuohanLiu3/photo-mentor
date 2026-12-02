// Small engraved instrument symbols share a single stroke weight at screen scale.
const drawings = {
  mountain:
    '<path d="M2 18 9 7l3 4 3-7 7 14H2Z M6.8 10.5l2.4 1.8 1.6-2 M13 9l2.2 1.3 1.2-2"/>',
  moon: '<path d="M18.6 15.6A8 8 0 0 1 8.4 5.4 7.9 7.9 0 1 0 18.6 15.6Z"/><path d="M17 3v4m-2-2h4"/>',
  exit: '<path d="M10 3H4v18h6m2-3 7-6-7-6m7 6H8"/>',
  book: '<path d="M4 4.5 15.5 3A2 2 0 0 1 18 5v15l-12 1a3 3 0 0 1-3-3V7a2.7 2.7 0 0 1 1-2.5Z M6 5v13m-3 .8c.2-1 1.4-1.7 3-1.8l12-1m-6-12 .1 5 1.3-1L15 9V4"/><path d="m8.6 13 4.8-.4"/>',
  compass:
    '<circle cx="12" cy="12" r="8.5"/><path d="m15.9 6.9-2.4 6.5-5.4 3.7 2.4-6.5 5.4-3.7ZM12 1v2m0 18v2m9-11h2M1 12h2"/>',
  wide: '<path d="M2.5 9V5h5m9 0h5v4m0 6v4h-5m-9 0h-5v-4m1.5 1 5-7 3 4 2-3 4.5 6H4Z"/>',
  desk: '<path d="M3 13h18M5 13v7m14-7v7M7 10l2-4 4 1-2.5 4.5L7 10Zm3-4 1-3h3m2 8h4V7h-4Z"/>',
  window: '<path d="M4 4h16v15H4Zm7 0v15M4 10h16M2 20h20m-8-6 2-2 2 2"/>',
  camera:
    '<path d="M2.5 7.5h4.3l1.5-3h6l1.5 3h5a1 1 0 0 1 1 1V18a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18Z"/><circle cx="12" cy="13" r="3.6"/><path d="M18 10h1"/>',
  board:
    '<path d="M3 4h18v13H3Zm9 13v3m-4 1 4-2 4 2M6 13l3-4 3 3 2-2 3 3M16.5 7H18"/>',
  lamp: '<path d="M12 1v4m-2 0h4l4.5 8h-13L10 5Zm-1 9a3 3 0 0 0 6 0M4 17l-1.8 1m17.8-1 1.8 1m-10 1v2.5"/>',
  photos:
    '<path d="m3 6 11-2 1.5 7.5M9 9h12v11H9Zm1 7 3-3 3 3 1.5-1.5L20 17"/><circle cx="17.5" cy="12" r=".8"/>',
  gear: '<ellipse cx="12" cy="6" rx="6" ry="2.5"/><path d="M6 6v11c0 3.3 12 3.3 12 0V6M6 10c0 3.2 12 3.2 12 0m-10 3v2m3-2v2m3-2v2"/>',
  robot:
    '<rect x="3" y="7" width="18" height="12" rx="4"/><path d="M12 7V3m-2 18h4M7 15h.1M17 15h.1"/><circle cx="8.4" cy="12" r="1.15"/><circle cx="15.6" cy="12" r="1.15"/>',
  route:
    '<path d="m2.5 5.8 6-2.5 7 2.5 6-2.5v15l-6 2.5-7-2.5-6 2.5v-15Zm6-2.5v15m7-12.5v15"/><path d="m5 14 2-3 3-.5 3-3 3 3 3-2"/>',
  rewind: '<path d="M4 6v5h5M4.5 11a7.5 7.5 0 1 1-.3 4"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  cross: '<path d="m6 6 12 12M18 6 6 18"/>',
  side: '<path d="M4 20 12 4l8 16-8-4Z"/>',
  portrait:
    '<path d="M3 8V4h5m8 0h5v4m0 8v4h-5m-8 0H3v-4"/><circle cx="12" cy="9.5" r="2.4"/><path d="M7.5 17c.7-4 8.3-4 9 0"/>',
  pose: '<circle cx="14" cy="4" r="2"/><path d="m8 11 4-4 3 3 3-2m-6-1-2 7 5 2 1 5m-6-7-4 7"/>',
  phone:
    '<rect x="6.5" y="2.5" width="11" height="19" rx="2.3"/><path d="M10 5h4m-3 14h2"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
  ripple:
    '<circle cx="12" cy="12" r="5"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
};
export function icon(key) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    drawings[key] +
    "</svg>"
  );
}
