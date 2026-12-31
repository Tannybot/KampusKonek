// UV print sheet. Original vector details at the resolution of a portrait close-up.
import sharp from "sharp";

const female = process.argv.includes("--female");
const eye = (x, sign) => `
  <g transform="translate(${x} 0)">
    <path fill="#fdf6ec" d="M19 110 Q114 -3 277 65 Q259 165 141 155 Q69 153 19 110Z"/>
    <g clip-path="url(#white)">
      <ellipse cx="140" cy="88" rx="68" ry="77" fill="#2b1a26"/>
      <ellipse cx="140" cy="87" rx="60" ry="70" fill="url(#amber)"/>
      <ellipse cx="140" cy="83" rx="32" ry="46" fill="#231524"/>
      <path fill="#352330" opacity=".35" d="M8 15H280V86Q143 51 8 118Z"/>
      <circle cx="${140 + sign * 36}" cy="71" r="14" fill="#fff"/>
      <circle cx="${140 - sign * 25}" cy="126" r="7" fill="#ffde93"/>
    </g>
    <path fill="#271821" d="M13 118 Q100 0 265 47 L${female ? "309 29 281 66 295 64 260 84" : "293 39 275 73"} Q124 11 13 118"/>
    <path d="M34 127 Q126 189 234 136 Q136 175 34 127" fill="#834241"/>
    <path d="M69 57Q153 -1 243 24 Q134 7 69 57Z" fill="#944f45"/>
  </g>`;

const art = `<svg viewBox="0 0 1024 512" width="1024" height="512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <clipPath id="white"><path d="M19 110 Q114 -3 277 65 Q259 165 141 155 Q69 153 19 110Z"/></clipPath>
    <linearGradient id="amber" x2="0" y2="1">
      <stop stop-color="#291b27"/><stop offset=".54" stop-color="#67372c"/>
      <stop offset=".83" stop-color="#c97733"/><stop offset="1" stop-color="#ffc564"/>
    </linearGradient>
  </defs>
  ${eye(0, 1)}${eye(320, -1)}
  <g transform="translate(0 193)">
    <path fill="#c76b61" d="M8 21 Q55 38 104 32 L123 36 140 32 Q192 36 232 14 Q124 103 8 21Z"/>
    <path fill="#783835" d="M4 17 Q118 60 235 11 Q227 21 217 23 Q123 73 14 25Z"/>
    <path fill="#f7a498" d="M98 60 Q128 68 155 58 Q130 73 98 60Z"/>
  </g>
  <g font-family="Arial,sans-serif" font-weight="bold">
    <path fill="#006147" d="M0 295H768V387H0zM0 402H768V494H0z"/>
    <path stroke="#ffd148" stroke-width="4" d="M0 303H768M0 379H768M0 410H768M0 486H768"/>
    <g fill="#ffda49" text-anchor="middle">
      <text x="384" y="366" font-size="72" letter-spacing="14">SNSU · SNSU</text>
      <text x="384" y="463" font-size="39">SURIGAO DEL NORTE STATE UNIVERSITY</text>
    </g>
    <g transform="translate(788 128)">
      <rect width="224" height="356" rx="14" fill="#47586a"/>
      <rect x="8" y="8" width="208" height="340" rx="8" fill="#f6faf8"/>
      <path fill="#006344" d="M8 8H216V68H8Z M8 288H216V348H8Z"/>
      <path fill="#f6c543" d="M8 68H216V76H8Z M8 280H216V288H8Z"/>
      <text x="112" y="54" text-anchor="middle" fill="#fff" font-size="46">SNSU</text>
      <rect x="25" y="102" width="96" height="122" fill="#d3e2ec"/>
      <path fill="#264355" d="M26 223Q26 186 72 186T120 223Z"/>
      <circle cx="73" cy="153" r="29" fill="#bd8358"/>
      <path fill="#372329" d="M43 154Q34 113 72 114T103 154L71 130Z"/>
      <path stroke="#346e64" stroke-width="8" d="M132 194H193 M132 213H173 M27 258H193"/>
      <text x="112" y="329" font-size="32" fill="white" text-anchor="middle">STUDENT</text>
    </g>
  </g>
</svg>`;
process.stdout.write(await sharp(Buffer.from(art)).png({ palette: true, colours: 192 }).toBuffer());
