// Binette, la mascotte : trois poses et un accessoire par saison.
const POSES = {
  salut: [
    'M46 220 C28 214 18 196 18 172',
    'translate(18 160) rotate(-12)',
    'M176 226 C196 230 206 240 204 254',
    'translate(204 262) rotate(150)',
  ],
  montre: [
    'M44 226 C28 230 20 240 22 254',
    'translate(22 262) rotate(-150)',
    'M174 220 C196 218 212 208 224 194',
    'translate(231 186) rotate(40)',
  ],
  bravo: [
    'M46 214 C26 204 16 184 18 160',
    'translate(18 148) rotate(-10)',
    'M172 208 C194 200 208 184 212 164',
    'translate(214 152) rotate(12)',
  ],
};
const FEUILLES = { hiver: ['#b9d6de', '#8fb7c4'], automne: ['#f28a45', '#d9622c'] };
export function mascotte(pose = 'salut', saison = 'aucune') {
  const [armL, gloveL, armR, gloveR] = POSES[pose];
  const [f1, f2] = FEUILLES[saison] ?? ['#8fd14f', '#5fae3a'];
  const fermes = pose === 'bravo',
    ouverts = !fermes;
  const hiver = saison === 'hiver',
    printemps = saison === 'printemps',
    ete = saison === 'ete';
  return `<svg aria-hidden="true" viewBox="0 0 260 300" class="mascotte">
<path d="M80 262 V280" stroke="#5f747b" stroke-width="13" stroke-linecap="round"></path>
<path d="M142 260 V278" stroke="#5f747b" stroke-width="13" stroke-linecap="round"></path>
<path d="M68 268 H92 V280 Q92 296 78 296 H56 Q46 296 48 287 Q51 280 68 280 Z" fill="#6b4026"></path>
<path d="M130 266 H154 V278 Q174 279 175 286 Q176 294 166 294 H144 Q130 294 130 280 Z" fill="#55301b"></path>
<path d="${armL}" fill="none" stroke="#7d9197" stroke-width="11" stroke-linecap="round"></path>
<path d="${armR}" fill="none" stroke="#7d9197" stroke-width="11" stroke-linecap="round"></path>
<path d="M226 20 L154 100" stroke="#e2a45c" stroke-width="20" stroke-linecap="round"></path>
<path d="M230 25 L159 104" stroke="#c07f3b" stroke-width="8" stroke-linecap="round"></path>
<path d="M172 80 L148 107" stroke="#a9babf" stroke-width="27"></path>
<path d="M150 104 C134 122 108 118 108 142 V156" fill="none" stroke="#7d9197" stroke-width="20" stroke-linecap="round"></path>
<path d="M149 102 C132 119 105 117 105 141 V155" fill="none" stroke="#a9babf" stroke-width="12" stroke-linecap="round"></path>
<path d="M76 146 L142 140 Q156 139 161 152 L196 246 Q201 262 184 264 L40 272 Q22 272 27 256 L58 159 Q62 147 76 146 Z" fill="#7d9197"></path>
<path d="M76 146 L134 141 Q147 140 152 153 L185 246 Q190 262 173 264 L40 272 Q22 272 27 256 L58 159 Q62 147 76 146 Z" fill="#bccacd"></path>
<path d="M108 140 V160" stroke="#a9babf" stroke-width="14" stroke-linecap="round"></path>
<path d="M192 58 C188 34 202 14 226 8 C232 32 218 52 192 58 Z" fill="${f1}" transform="rotate(-62 192 58)"></path>
<path d="M192 58 C188 34 202 14 226 8 C232 32 218 52 192 58 Z" fill="${f2}" transform="rotate(48 192 58)"></path>
${ouverts ? `<g><ellipse cx="82" cy="202" rx="10" ry="12" fill="#1d3227"></ellipse><ellipse cx="132" cy="199" rx="10" ry="12" fill="#1d3227"></ellipse><circle cx="85.500" cy="197" r="3.600" fill="#ffffff"></circle><circle cx="135.500" cy="194" r="3.600" fill="#ffffff"></circle></g>` : ''}
${fermes ? `<g><path d="M71 205 Q82 191 93 204" fill="none" stroke="#1d3227" stroke-width="6" stroke-linecap="round"></path><path d="M121 202 Q132 188 143 201" fill="none" stroke="#1d3227" stroke-width="6" stroke-linecap="round"></path></g>` : ''}
<ellipse cx="64" cy="224" rx="10" ry="7" fill="#f7a58c"></ellipse>
<ellipse cx="154" cy="219" rx="10" ry="7" fill="#f7a58c"></ellipse>
<path d="M88 222 Q109 250 130 219 Q109 226 88 222 Z" fill="#1d3227" stroke="#1d3227" stroke-width="5" stroke-linejoin="round"></path>
<path d="M99 233 Q110 241 121 231 Q110 229 99 233 Z" fill="#f2705a"></path>
${hiver ? `<g><path d="M103 256 L127 254 L131 292 L109 295 Z" fill="#b93522"></path><path d="M108 285 L130 282" stroke="#f7d9c4" stroke-width="5"></path><path d="M30 243 Q110 266 191 234 L199 255 Q114 288 23 266 Z" fill="#d9452f"></path><path d="M99 254 L129 251 L131 271 L102 274 Z" fill="#c23b26"></path></g>` : ''}
${printemps ? `<g transform="translate(190 60)"><circle cx="0" cy="-11" r="9" fill="#ffffff"></circle><circle cx="10.500" cy="-3.400" r="9" fill="#ffffff"></circle><circle cx="6.500" cy="9" r="9" fill="#ffffff"></circle><circle cx="-6.500" cy="9" r="9" fill="#ffffff"></circle><circle cx="-10.500" cy="-3.400" r="9" fill="#ffffff"></circle><circle r="7.500" fill="#ffcf4a"></circle></g>` : ''}
${ete ? `<g><path d="M56 190 L160 183" stroke="#1d3227" stroke-width="7" stroke-linecap="round"></path><path d="M60 188 L104 186 Q106 216 84 217 Q62 217 60 188 Z" fill="#1d3227"></path><path d="M112 185 L156 183 Q156 212 135 213 Q113 214 112 185 Z" fill="#1d3227"></path><path d="M70 196 L82 194 M122 193 L134 191" stroke="#5f8a78" stroke-width="5" stroke-linecap="round"></path></g>` : ''}
<g transform="${gloveL}"><circle r="13" fill="#ffcf4a"></circle><circle cx="9" cy="-9" r="5.500" fill="#ffcf4a"></circle><path d="M-11 9 L7 13" stroke="#e0a71e" stroke-width="6" stroke-linecap="round"></path></g>
<g transform="${gloveR}"><circle r="13" fill="#ffcf4a"></circle><circle cx="-9" cy="-9" r="5.500" fill="#ffcf4a"></circle><path d="M-7 13 L11 9" stroke="#e0a71e" stroke-width="6" stroke-linecap="round"></path></g>
</svg>`;
}
