// PetChip 700 × 720, FGUI 1.63.0. Physical slot numbers are never mirrored.
// The layout uses the proportions of the supplied 1847 × 851 reference.
export const sockets = [
  [5, 0, -203], [1, -203, -100], [2, 203, -100],
  [3, -203, 100], [4, 203, 100], [6, 0, 210]
];
const paths = [
  'M0 -70V-191','M12 -85V-137L41 -153V-250','M22 -95V-125L70 -156V-300',
  'M45 -93L83 -117V-243','M51 -85L101 -114V-290','M69 -71L125 -103V-188',
  'M80 -62L146 -107H230L260 -134H310','M104 -42H130L150 -63H246L274 -97H322',
  'M112 -38H167L187 -26H225L242 -49','M112 -22H152L173 -43H250L274 -70H325',
  'M119 -12H162L205 -52H268L325 -109','M121 -10H151L178 -37H215V-67',
  'M95 -5H153L172 -24H223L253 -54','M235 -144H265L338 -218H473',
  'M245 -144L308 -208H399','M264 -155L316 -216H425','M267 -99H332','M265 -110H316',
  'M234 -12V-43L263 -73H307','M214 -13V-45L264 -95H289',
  'M350 -172H365L380 -158V-7','M470 -236H427','M476 -251H429','M472 -222H427'
];
const ring = scale => `<path transform="scale(${scale})" d="M0 -144L121 -65V65L0 144L-121 65V-65Z"/>`;
export const circuit = `<svg class="eq-circuit" viewBox="-540 -290 1080 600" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="eq-wire" gradientUnits="userSpaceOnUse" x1="22" y1="0" x2="375" y2="-195">
      <stop stop-color="#49fcff"/><stop offset=".52" stop-color="#23b3ca"/><stop offset="1" stop-color="#054158"/>
    </linearGradient>
    <pattern id="eq-dots" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#1b97b9"/></pattern>
    <g id="eq-quarter" stroke-width="2.3" stroke="url(#eq-wire)">
      ${paths.map((d,i)=>`<path d="${d}" opacity="${[.93,.55,.78,.33][i%4]}"/>`).join('')}
      ${[[69,-71],[45,-93],[51,-85],[104,-42],[130,-42],[104,-12],[214,-13],[473,-218],[429,-251],[309,-207],[270,-110],[325,-109],[338,-218]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3" fill="#168aaa"/>`).join('')}
    </g>
  </defs>
  <g opacity=".8">${['1 1','-1 1','-1 -1','1 -1'].map(s=>`<use href="#eq-quarter" transform="scale(${s})"/>`).join('')}</g>
  <path fill="url(#eq-dots)" opacity=".64" d="M-475 -208H-380V-201H-415V-183H-440V-162H-475ZM475 208H380V201H415V183H440V162H475Z"/>
  <g stroke="#038696" stroke-width="7" opacity=".34">${ring(1.1)}${ring(.75)}</g>
  <g stroke="#30fbff" class="eq-glow" stroke-width="3">${ring(1)}${ring(.87)}<path d="M0 -180V-118M0 118V184M-145 -16H-121M121 -16H145M-145 16H-121M121 16H145"/></g>
</svg>`;

const glyphs={
  level:'<path fill="currentColor" stroke="none" d="M1 24h7V15H1zm9 0h7V9h-7zm9 0h7V2h-7z"/><path d="M2 15 25 2"/>',
  potential:'<path d="m14 1 11 6 1 12-12 7-12-7L3 7Z M7 8l7 4 7-4-2 9-5 4-5-4Z M14 12v8"/>',
  chips:'<path d="M5 5h18v18H5zM9 9h10v10H9zM9 1v4m5-4v4m5-4v4M9 23v4m5-4v4m5-4v4M1 9h4m-4 5h4m-4 5h4M23 9h4m-4 5h4m-4 5h4"/>',
  pen:'<path fill="currentColor" d="M4 19 19 4l5 5-15 15-6 1Z"/><path d="m16 7 5 5M4 19l5 5" stroke="#743614"/>',
  back:'<path fill="currentColor" stroke="none" d="m1 9 10-6v4h8a8 8 0 1 1 0 16H5l3-4h11a4 4 0 1 0 0-8h-8v4Z"/>'
};
export const glyph = key => `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true">${glyphs[key]}</svg>`;
