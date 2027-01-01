// UV print sheet. Original vector details at the resolution of a portrait close-up.
import sharp from "sharp";

// A small repeating grain along the UV direction of the sculpted locks.
if (process.argv.includes("--hair")) {
  const grain = Buffer.alloc(128 * 128);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const u = (x + 1.2 * Math.sin(y / 29)) * Math.PI / 64;
      const light = 221 + 17 * Math.cos(14 * u) + 13 * Math.sin(33 * u + y / 44)
        + 15 * Math.sin(47 * u) + 6 * Math.sin(6 * u + y / 26);
      grain[y * 128 + x] = Math.min(255, light);
    }
  }
  const png = await sharp(grain, { raw: { width: 128, height: 128, channels: 1 } })
    .png({ palette: true, colours: 32 }).toBuffer();
  await new Promise((resolve) => process.stdout.write(png, resolve));
  process.exit(0);
}

const female = process.argv.includes("--female");
const lid = "M14 110 C30 17 164 -10 265 65 C267 163 88 198 14 110Z";
const eye = (x, sign) => `
  <g transform="translate(${x} 0)">
    <path fill="url(#ivory)" d="${lid}"/>
    <g clip-path="url(#white)">
      <ellipse cx="134" cy="91" rx="75" ry="77" fill="#2e1821"/>
      <ellipse cx="134" cy="90" rx="68" ry="71" fill="url(#amber)"/>
      <ellipse cx="134" cy="85" rx="48" ry="55" fill="#1b111b"/>
      <path fill="#352330" opacity=".4" d="M8 15H280V79Q132 36 8 107Z"/>
      <circle cx="${134 + sign * 39}" cy="66" r="19" fill="#fff"/>
      <circle cx="${134 - sign * 40}" cy="121" r="8" fill="#ffe6b1"/>
      <circle cx="${134 + sign * 60}" cy="91" r="6" fill="#ffeff2"/>
    </g>
    <path fill="#2b1720" d="M14 121 C35 20 158 -30 256 48 L${female ? "303 28 275 63 299 57 257 82" : "282 46 259 73"} C166 0 56 33 14 121"/>
    <path d="M35 126 Q133 200 242 117 Q153 204 35 126" fill="#844239"/>
    <path d="M55 49 Q139 -20 229 27 Q139 -8 55 49Z" fill="#9a594a"/>
  </g>`;

const art = `<svg viewBox="0 0 1024 512" width="1024" height="512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <clipPath id="white"><path d="${lid}"/></clipPath>
    <linearGradient id="ivory" x2="0" y2="1">
      <stop stop-color="#a57d7e"/><stop offset=".57" stop-color="#fffaf2"/>
    </linearGradient>
    <linearGradient id="amber" x2="0" y2="1">
      <stop stop-color="#291b27"/><stop offset=".54" stop-color="#67372c"/>
      <stop offset=".83" stop-color="#c97733"/><stop offset="1" stop-color="#ffc564"/>
    </linearGradient>
  </defs>
  ${eye(0, 1)}${eye(320, -1)}
  <g transform="translate(0 193)">
    <path fill="#c76b61" d="M8 21 Q55 38 104 32 L123 36 140 32 Q192 36 232 14 Q124 103 8 21Z"/>
    <path fill="#783835" d="M4 17 Q118 64 235 11 Q227 21 217 23 Q123 82 14 25Z"/>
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
