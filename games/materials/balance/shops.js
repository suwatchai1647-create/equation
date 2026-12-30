/* ร้านค้าของสื่อตาชั่งสมการ ของปริศนาแทน x และของหนัก 1 หน่วยของแต่ละร้าน วาดเป็น SVG หน้าตาน่ารัก */
(() => {
"use strict";
const INK = "#4a3346";
const face = (cx, cy, s = 1) => `<g transform="translate(${cx} ${cy}) scale(${s})"><circle cx="-4.2" cy="0" r="1.7" fill="${INK}"/><circle cx="4.2" cy="0" r="1.7" fill="${INK}"/>` +
  `<circle cx="-7" cy="2.8" r="1.9" fill="#ff8fb5" opacity=".55"/><circle cx="7" cy="2.8" r="1.9" fill="#ff8fb5" opacity=".55"/>` +
  `<path d="M-2.2 2.6q2.2 2.2 4.4 0" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/></g>`;
const svg = b => `<svg viewBox="0 0 40 40" aria-hidden="true">${b}</svg>`;

const ART = {
  bag: svg(`<path d="M14 13a6 6 0 0 1 12 0" fill="none" stroke="#c98a3f" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M6.5 13h27l-1.6 22.5a3 3 0 0 1-3 2.5H11.1a3 3 0 0 1-3-2.5Z" fill="#eaae62"/><path d="M6.5 13h27l-.3 4H6.8Z" fill="#d6964a"/>
    <path d="M9 35l-1-14" stroke="#f6c784" stroke-width="2" stroke-linecap="round"/>${face(20, 25)}`),
  weight: svg(`<circle cx="20" cy="9" r="4.2" fill="none" stroke="#2fb593" stroke-width="2.8"/>
    <path d="M12.5 13h15l5 23.5a1.6 1.6 0 0 1-1.6 1.9H9.1a1.6 1.6 0 0 1-1.6-1.9Z" fill="#45cca9"/><path d="M12.5 13h15l.7 3.4H11.8Z" fill="#7de3c8"/>
    <text x="20" y="33" text-anchor="middle" font-family="bn,sans-serif" font-weight="600" font-size="14" fill="#fff">1</text>`),
  melon: svg(`<ellipse cx="20" cy="22" rx="17" ry="14.5" fill="#46b862"/>
    <path d="M20 7.6c-4 4-4 24.8 0 28.8M11 10c-4 5-4 19 0 24M29 10c4 5 4 19 0 24" fill="none" stroke="#2c8f47" stroke-width="2.4" stroke-linecap="round"/>
    <ellipse cx="14" cy="14" rx="4" ry="2.4" fill="#fff" opacity=".35" transform="rotate(-25 14 14)"/>
    <path d="M20 7.6c1-2.6 3-3.8 5-4" fill="none" stroke="#7a5a2a" stroke-width="2" stroke-linecap="round"/>${face(20, 24)}`),
  apple: svg(`<path d="M20 12c-3-3-13-3-13 9 0 9 6 16 10 16 1.6 0 2-1 3-1s1.4 1 3 1c4 0 10-7 10-16 0-12-10-12-13-9Z" fill="#ff5e6c"/>
    <path d="M20 12c0-3 .5-5 2-7" fill="none" stroke="#7a5a2a" stroke-width="2.2" stroke-linecap="round"/><path d="M22 8c3-4 8-4 9-2-2 3-6 4-9 2Z" fill="#5ccf6f"/>
    <ellipse cx="13" cy="18" rx="2.4" ry="3.6" fill="#fff" opacity=".4"/>${face(20, 24, .9)}`),
  cake: svg(`<rect x="6" y="21" width="28" height="15" rx="4" fill="#ff9fbf"/><rect x="8" y="12" width="24" height="11" rx="4" fill="#fff4dd"/>
    <path d="M8 18c2 0 2 3 4 3s2-3 4-3 2 3 4 3 2-3 4-3 2 3 4 3 2-3 4-3v3H8Z" fill="#fff4dd"/>
    <circle cx="20" cy="9" r="3.6" fill="#ff4d6d"/><path d="M20 6c0-2 1-3 3-4" fill="none" stroke="#3a9b4f" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M6 31h28" stroke="#ff7aa8" stroke-width="2"/>${face(20, 27, .95)}`),
  cookie: svg(`<circle cx="20" cy="21" r="15.5" fill="#dba25e"/><circle cx="20" cy="21" r="15.5" fill="none" stroke="#c4863f" stroke-width="2"/>
    <circle cx="13" cy="14" r="2.2" fill="#6b3f1d"/><circle cx="27" cy="16" r="2" fill="#6b3f1d"/><circle cx="12" cy="27" r="1.8" fill="#6b3f1d"/><circle cx="28" cy="28" r="2.2" fill="#6b3f1d"/><circle cx="20" cy="31" r="1.6" fill="#6b3f1d"/>
    ${face(20, 21, .9)}`),
  shirt: svg(`<path d="M14 6l-9 5-2.5 8 6 2.5 1.5-3.5V36h20V18l1.5 3.5 6-2.5-2.5-8-9-5c-1 3-3.5 4.5-6 4.5S15 9 14 6Z" fill="#7fb6ff"/>
    <path d="M14 6c1 3 3.5 4.5 6 4.5S25 9 26 6" fill="none" stroke="#5a92e6" stroke-width="2"/><path d="M10 28h20" stroke="#a9ceff" stroke-width="3"/>${face(20, 21)}`),
  sock: svg(`<path d="M13 4h13v17l7 6a5 5 0 0 1-5 9h-5c-4 0-6-2-8-5l-2-3Z" fill="#ffb3cb"/><rect x="12.5" y="4" width="14" height="5" rx="1.5" fill="#ff7aa8"/>
    <path d="M13 13h13M13 17h13" stroke="#fff" stroke-width="2.2" opacity=".8"/><circle cx="29" cy="32" r="3" fill="#ff7aa8" opacity=".6"/>${face(19.5, 25, .85)}`),
  bear: svg(`<circle cx="9" cy="10" r="6" fill="#b9814f"/><circle cx="31" cy="10" r="6" fill="#b9814f"/><circle cx="9" cy="10" r="3" fill="#ffc9a8"/><circle cx="31" cy="10" r="3" fill="#ffc9a8"/>
    <circle cx="20" cy="22" r="15" fill="#c98e58"/><ellipse cx="20" cy="27" rx="7" ry="5.5" fill="#f3d2ad"/><ellipse cx="20" cy="24.6" rx="2.2" ry="1.6" fill="${INK}"/>
    <circle cx="14.2" cy="19" r="1.9" fill="${INK}"/><circle cx="25.8" cy="19" r="1.9" fill="${INK}"/><circle cx="11" cy="24" r="2" fill="#ff8fb5" opacity=".55"/><circle cx="29" cy="24" r="2" fill="#ff8fb5" opacity=".55"/>
    <path d="M18 28.4q2 1.8 4 0" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>`),
  ball: svg(`<circle cx="20" cy="21" r="15.5" fill="#fff"/><path d="M20 5.5a15.5 15.5 0 0 1 15 11.5L20 21Z" fill="#ff7aa8"/><path d="M35 17a15.5 15.5 0 0 1-8 17L20 21Z" fill="#ffc94d"/>
    <path d="M27 34a15.5 15.5 0 0 1-17-1l10-12Z" fill="#38c7a5"/><path d="M10 33A15.5 15.5 0 0 1 5 17l15 4Z" fill="#7fb6ff"/><path d="M5 17A15.5 15.5 0 0 1 20 5.5V21Z" fill="#b79cff"/>
    <circle cx="20" cy="21" r="15.5" fill="none" stroke="#e9d8e2" stroke-width="1.4"/><circle cx="20" cy="21" r="3" fill="#fff"/>`)
};

window.SHOPS = {
  grocery: { label: "ร้านชำ", sign: "ร้านตาชั่งปริศนา", aw: "#ff8fb5", x: ART.bag, one: ART.weight, xn: "ถุงปริศนา", on: "ตุ้ม", oneTag: false },
  fruit:   { label: "ผลไม้", sign: "ร้านผลไม้สดใส", aw: "#5fcf7f", x: ART.melon, one: ART.apple, xn: "แตงโม", on: "แอปเปิล", oneTag: true },
  bakery:  { label: "ขนม", sign: "ร้านขนมหวานใจ", aw: "#ffab5e", x: ART.cake, one: ART.cookie, xn: "เค้ก", on: "คุกกี้", oneTag: true },
  clothes: { label: "เสื้อผ้า", sign: "ร้านเสื้อผ้าน่ารัก", aw: "#7fb0ff", x: ART.shirt, one: ART.sock, xn: "เสื้อยืด", on: "ถุงเท้า", oneTag: true },
  toys:    { label: "ของเล่น", sign: "ร้านของเล่นแสนสนุก", aw: "#b394ff", x: ART.bear, one: ART.ball, xn: "ตุ๊กตาหมี", on: "ลูกบอล", oneTag: true }
};
})();
