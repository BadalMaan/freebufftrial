/* SAY IT — hand-drawn SVG picture library. No emoji, every item is a real picture. */
(function(){
  var S = function(inner){
    return '<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" stroke="#1d2c46" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' + inner + '</svg>';
  };

  var A = {};

  /* ================= FRUITS ================= */

  A.apple = S(
    '<path d="M100 78c-10-16-30-22-46-14-20 10-26 32-18 54 8 24 30 44 64 56 34-12 56-32 64-56 8-22 2-44-18-54-16-8-36-2-46 14Z" fill="#f2453c"/>' +
    '<path d="M100 76c-2-16 2-28 10-36" fill="none" stroke="#7a4a25" stroke-width="7"/>' +
    '<path d="M112 44c10-18 34-22 46-10-4 18-26 24-46 10Z" fill="#3fae5a"/>' +
    '<path d="M64 102c2-16 10-26 20-32" fill="none" stroke="#ff9c93" stroke-width="9" opacity=".8"/>'
  );

  A.banana = S(
    '<path d="M58 56c-6 34 12 66 44 78 22 8 44 4 62-10" fill="none" stroke="#ffd93b" stroke-width="36"/>' +
    '<path d="M58 56c-6 34 12 66 44 78 22 8 44 4 62-10" fill="none" stroke="#e0ad1c" stroke-width="4" stroke-dasharray="2 14" opacity=".8"/>' +
    '<circle cx="56" cy="56" r="9" fill="#8a6a2f" stroke="none"/>' +
    '<circle cx="167" cy="122" r="9" fill="#8a6a2f" stroke="none"/>'
  );

  A.mango = S(
    '<ellipse cx="94" cy="114" rx="52" ry="44" transform="rotate(-22 94 114)" fill="#ffb32e"/>' +
    '<ellipse cx="120" cy="94" rx="28" ry="20" transform="rotate(-28 120 94)" fill="#ff7d3f" opacity=".55" stroke="none"/>' +
    '<path d="M128 72c6-8 10-16 10-26" fill="none" stroke="#6b4a2a" stroke-width="7"/>' +
    '<path d="M142 48c14-16 36-16 40-2 4 14-18 22-40 2Z" fill="#3fae5a"/>' +
    '<path d="M58 110c2-16 12-28 24-32" fill="none" stroke="#ffd89b" stroke-width="8" opacity=".85"/>'
  );

  A.grapes = S(
    '<path d="M100 48v20" fill="none" stroke="#6b4a2a" stroke-width="7"/>' +
    '<path d="M104 52c14-18 38-16 40 2 2 16-20 22-36 10Z" fill="#4bb35c"/>' +
    '<g fill="#8b5cf6" stroke-width="4">' +
      '<circle cx="76" cy="86" r="16"/><circle cx="102" cy="82" r="16"/><circle cx="128" cy="88" r="16"/>' +
      '<circle cx="64" cy="114" r="16"/><circle cx="90" cy="112" r="16"/><circle cx="116" cy="112" r="16"/><circle cx="140" cy="116" r="15"/>' +
      '<circle cx="76" cy="140" r="16"/><circle cx="102" cy="140" r="16"/><circle cx="126" cy="142" r="15"/>' +
      '<circle cx="90" cy="166" r="15"/><circle cx="114" cy="166" r="14"/>' +
    '</g>' +
    '<g fill="#c4a9ff" stroke="none" opacity=".75">' +
      '<circle cx="71" cy="80" r="5"/><circle cx="97" cy="76" r="5"/><circle cx="59" cy="108" r="5"/><circle cx="85" cy="106" r="5"/>' +
    '</g>'
  );

  A.orange = S(
    '<circle cx="100" cy="112" r="56" fill="#ff9f1c"/>' +
    '<circle cx="82" cy="94" r="4" fill="#ffc35c" stroke="none" opacity=".9"/>' +
    '<circle cx="114" cy="86" r="3.4" fill="#ffc35c" stroke="none" opacity=".9"/>' +
    '<circle cx="122" cy="126" r="3.8" fill="#ffc35c" stroke="none" opacity=".9"/>' +
    '<circle cx="74" cy="132" r="3.2" fill="#ffc35c" stroke="none" opacity=".9"/>' +
    '<path d="M104 58c6-20 26-30 44-24-2 20-22 32-44 24Z" fill="#3fae5a"/>' +
    '<path d="M104 60c-2-10 0-16 4-22" fill="none" stroke="#6b4a2a" stroke-width="7"/>' +
    '<path d="M66 94c6-14 16-24 28-28" fill="none" stroke="#ffe0a3" stroke-width="9" opacity=".85"/>'
  );

  A.watermelon = S(
    '<path d="M24 152a76 76 0 0 1 152 0Z" fill="#2f9e5f"/>' +
    '<path d="M34 152a66 66 0 0 1 132 0Z" fill="#f2fbf0" stroke="none"/>' +
    '<path d="M44 152a56 56 0 0 1 112 0Z" fill="#ff4d6d" stroke="none"/>' +
    '<path d="M44 152a56 56 0 0 1 112 0" fill="none" stroke="#e0244a" stroke-width="3"/>' +
    '<g fill="#2b1a26" stroke="none">' +
      '<ellipse cx="76" cy="128" rx="4" ry="7"/><ellipse cx="100" cy="120" rx="4" ry="7"/><ellipse cx="124" cy="128" rx="4" ry="7"/>' +
      '<ellipse cx="64" cy="144" rx="4" ry="6" transform="rotate(-20 64 144)"/><ellipse cx="100" cy="140" rx="4" ry="7"/><ellipse cx="136" cy="144" rx="4" ry="6" transform="rotate(20 136 144)"/>' +
    '</g>' +
    '<path d="M24 152h152" fill="none" stroke="#1d2c46" stroke-width="5"/>'
  );

  A.pineapple = S(
    '<clipPath id="pineclip"><path d="M76 64h48c16 0 24 12 24 28v52c0 30-20 48-48 48s-48-18-48-48V92c0-16 8-28 24-28Z"/></clipPath>' +
    '<path d="M76 64h48c16 0 24 12 24 28v52c0 30-20 48-48 48s-48-18-48-48V92c0-16 8-28 24-28Z" fill="#f7b32b"/>' +
    '<g clip-path="url(#pineclip)" stroke="#d98f14" stroke-width="4" opacity=".9">' +
      '<path d="M60 50l80 60M60 110l80 60M60 170l80 60M140 50l-80 60M140 110l-80 60M140 170l-80 60" fill="none"/>' +
    '</g>' +
    '<path d="M78 66c-8-14-6-30 4-40 4 14 10 24 16 34 0-18 4-32 12-42 6 16 8 30 8 46 6-14 14-24 24-30-2 18-8 30-16 40Z" fill="#3fae5a"/>' +
    '<path d="M84 96c6-10 14-16 24-18" fill="none" stroke="#ffe08a" stroke-width="8" opacity=".8"/>'
  );

  A.strawberry = S(
    '<path d="M100 62c28-16 60 0 58 30-2 34-30 60-58 72-28-12-56-38-58-72-2-30 30-46 58-30Z" fill="#ef3d4f"/>' +
    '<g fill="#ffe08a" stroke="none">' +
      '<ellipse cx="82" cy="98" rx="3" ry="4"/><ellipse cx="102" cy="92" rx="3" ry="4"/><ellipse cx="120" cy="100" rx="3" ry="4"/>' +
      '<ellipse cx="74" cy="120" rx="3" ry="4"/><ellipse cx="96" cy="118" rx="3" ry="4"/><ellipse cx="118" cy="122" rx="3" ry="4"/>' +
      '<ellipse cx="88" cy="142" rx="3" ry="4"/><ellipse cx="108" cy="144" rx="3" ry="4"/>' +
    '</g>' +
    '<path d="M100 62c-4-10-2-18 4-24" fill="none" stroke="#4b8b3c" stroke-width="7"/>' +
    '<path d="M100 60c-14 4-24 0-30-8 12-6 22-4 30 2 8-8 20-10 32-4-8 8-18 12-32 10Z" fill="#3fae5a"/>' +
    '<path d="M72 96c2-10 8-16 16-20" fill="none" stroke="#ff9aa4" stroke-width="8" opacity=".8"/>'
  );

  A.pear = S(
    '<path d="M100 68c-12 0-20 10-20 24 0 8 4 14 0 24-10 22-26 28-26 48 0 18 20 28 46 28s46-10 46-28c0-20-16-26-26-48-4-10 0-16 0-24 0-14-8-24-20-24Z" fill="#a8d84e"/>' +
    '<path d="M100 68c0-10 2-18 8-24" fill="none" stroke="#6b4a2a" stroke-width="7"/>' +
    '<path d="M110 44c10-14 30-16 38-4-6 14-24 18-38 4Z" fill="#3fae5a"/>' +
    '<path d="M70 130c0-14 8-24 16-32" fill="none" stroke="#d6ef9a" stroke-width="9" opacity=".9"/>'
  );

  A.pomegranate = S(
    '<circle cx="100" cy="116" r="58" fill="#b7223c"/>' +
    '<path d="M82 62l-4-18 16 8 6-20 8 20 16-8-4 18Z" fill="#8e1830"/>' +
    '<circle cx="100" cy="116" r="58" fill="none"/>' +
    '<g fill="#ff5d78" stroke="none" opacity=".9">' +
      '<circle cx="78" cy="102" r="7"/><circle cx="100" cy="94" r="7"/><circle cx="120" cy="104" r="7"/>' +
      '<circle cx="72" cy="128" r="7"/><circle cx="96" cy="120" r="7"/><circle cx="122" cy="130" r="7"/>' +
      '<circle cx="86" cy="150" r="7"/><circle cx="112" cy="150" r="7"/>' +
    '</g>' +
    '<path d="M62 100c6-14 16-24 28-28" fill="none" stroke="#e8637a" stroke-width="8" opacity=".85"/>'
  );

  /* ================= ANIMALS ================= */

  A.horse = S(
    '<g class="legs">' +
      '<rect class="leg l1" x="64" y="124" width="14" height="52" rx="7" fill="#a9581f"/>' +
      '<rect class="leg l2" x="82" y="126" width="14" height="50" rx="7" fill="#c1762f"/>' +
      '<rect class="leg l3" x="108" y="124" width="14" height="52" rx="7" fill="#a9581f"/>' +
      '<rect class="leg l4" x="126" y="126" width="14" height="50" rx="7" fill="#c1762f"/>' +
    '</g>' +
    '<g class="tail"><path d="M54 94c-18 6-26 26-20 48" fill="none" stroke="#5a3320" stroke-width="15"/></g>' +
    '<ellipse cx="96" cy="112" rx="50" ry="34" fill="#c1762f"/>' +
    '<path d="M128 108c10-12 18-26 22-42" fill="none" stroke="#c1762f" stroke-width="34"/>' +
    '<path d="M134 42c-2 20-6 34-12 46" fill="none" stroke="#5a3320" stroke-width="13"/>' +
    '<ellipse cx="158" cy="60" rx="24" ry="16" transform="rotate(-16 158 60)" fill="#c1762f"/>' +
    '<path d="M150 46l0-18 12 12Z" fill="#a9581f"/>' +
    '<ellipse cx="178" cy="66" rx="11" ry="8.5" fill="#e3a06a" stroke-width="4"/>' +
    '<circle cx="158" cy="55" r="3.6" fill="#1d2c46" stroke="none"/>'
  );

  A.dog = S(
    '<g class="legs">' +
      '<rect class="leg l1" x="66" y="132" width="14" height="44" rx="7" fill="#c9924a"/>' +
      '<rect class="leg l2" x="84" y="134" width="14" height="42" rx="7" fill="#e0a95f"/>' +
      '<rect class="leg l3" x="108" y="132" width="14" height="44" rx="7" fill="#c9924a"/>' +
      '<rect class="leg l4" x="126" y="134" width="14" height="42" rx="7" fill="#e0a95f"/>' +
    '</g>' +
    '<g class="tail"><path d="M52 106c-10-14-8-28 4-34" fill="none" stroke="#e0a95f" stroke-width="15"/></g>' +
    '<ellipse cx="96" cy="120" rx="47" ry="31" fill="#e0a95f"/>' +
    '<ellipse cx="150" cy="86" rx="32" ry="29" fill="#e8b56c"/>' +
    '<ellipse cx="134" cy="86" rx="14" ry="22" transform="rotate(-18 134 86)" fill="#b07a3c"/>' +
    '<ellipse cx="176" cy="98" rx="17" ry="13" fill="#f7dcb4" stroke-width="4"/>' +
    '<ellipse cx="180" cy="93" rx="6" ry="5" fill="#3a2a24" stroke="none"/>' +
    '<circle cx="156" cy="78" r="3.8" fill="#1d2c46" stroke="none"/>' +
    '<path d="M176 108c1 9-4 13-10 11" fill="none" stroke="#ff7b8a" stroke-width="8"/>' +
    '<path d="M92 100c12-6 26-4 34 4" fill="none" stroke="#c9924a" stroke-width="4" opacity=".6"/>'
  );

  A.cat = S(
    '<g class="legs">' +
      '<rect class="leg l1" x="68" y="134" width="13" height="42" rx="6.5" fill="#7d879c"/>' +
      '<rect class="leg l2" x="86" y="136" width="13" height="40" rx="6.5" fill="#9aa3b8"/>' +
      '<rect class="leg l3" x="108" y="134" width="13" height="42" rx="6.5" fill="#7d879c"/>' +
      '<rect class="leg l4" x="126" y="136" width="13" height="40" rx="6.5" fill="#9aa3b8"/>' +
    '</g>' +
    '<g class="tail"><path d="M52 112c-24-2-30-30-14-44" fill="none" stroke="#9aa3b8" stroke-width="13"/></g>' +
    '<ellipse cx="96" cy="122" rx="45" ry="30" fill="#9aa3b8"/>' +
    '<path d="M74 104c6 8 14 12 22 12M104 106c6 8 14 12 22 12" fill="none" stroke="#6f7a90" stroke-width="5" opacity=".7"/>' +
    '<circle cx="150" cy="90" r="28" fill="#a7b0c4"/>' +
    '<path d="M128 70l-2-24 20 14Z" fill="#a7b0c4"/>' +
    '<path d="M166 68l6-22 14 18Z" fill="#a7b0c4"/>' +
    '<path d="M132 68l-1-14 11 8Z" fill="#f0a3b4" stroke="none"/>' +
    '<path d="M169 70l4-13 8 10Z" fill="#f0a3b4" stroke="none"/>' +
    '<circle cx="140" cy="88" r="4" fill="#1d2c46" stroke="none"/>' +
    '<circle cx="160" cy="88" r="4" fill="#1d2c46" stroke="none"/>' +
    '<path d="M146 100l4 4 4-4Z" fill="#f0838f" stroke-width="3"/>' +
    '<path d="M118 96l-18-4M118 104l-18 6M182 96l18-4M182 104l18 6" fill="none" stroke="#1d2c46" stroke-width="3"/>'
  );

  A.cow = S(
    '<g class="legs">' +
      '<rect class="leg l1" x="62" y="132" width="16" height="44" rx="6" fill="#dfe6f2"/>' +
      '<rect class="leg l2" x="82" y="134" width="16" height="42" rx="6" fill="#f4f7fb"/>' +
      '<rect class="leg l3" x="106" y="132" width="16" height="44" rx="6" fill="#dfe6f2"/>' +
      '<rect class="leg l4" x="126" y="134" width="16" height="42" rx="6" fill="#f4f7fb"/>' +
    '</g>' +
    '<g class="tail"><path d="M52 106c-12 10-14 26-8 40" fill="none" stroke="#f4f7fb" stroke-width="9"/><circle cx="45" cy="148" r="7" fill="#2e3a50"/></g>' +
    '<ellipse cx="96" cy="118" rx="50" ry="34" fill="#f4f7fb"/>' +
    '<path d="M66 96c10-4 20 0 24 10 4 12-4 20-16 18-12-2-18-10-16-18 1-5 4-8 8-10Z" fill="#2e3a50" stroke="none"/>' +
    '<path d="M104 124c12-4 24 2 26 14 2 12-6 18-18 16-12-2-20-8-18-18 1-6 5-10 10-12Z" fill="#2e3a50" stroke="none"/>' +
    '<ellipse cx="152" cy="94" rx="30" ry="26" fill="#f4f7fb"/>' +
    '<path d="M132 74c-16-4-24-14-20-24 4-8 14-6 18 4 3 8 4 14 2 20Z" fill="#e8d9b6"/>' +
    '<path d="M170 72c14-6 22-18 18-28-4-8-16-4-20 6-3 8-2 16 2 22Z" fill="#e8d9b6"/>' +
    '<ellipse cx="158" cy="112" rx="20" ry="14" fill="#f6b4bf"/>' +
    '<circle cx="150" cy="112" r="3.4" fill="#c2727f" stroke="none"/>' +
    '<circle cx="166" cy="112" r="3.4" fill="#c2727f" stroke="none"/>' +
    '<circle cx="142" cy="88" r="4" fill="#1d2c46" stroke="none"/>' +
    '<circle cx="166" cy="88" r="4" fill="#1d2c46" stroke="none"/>'
  );

  A.goat = S(
    '<g class="legs">' +
      '<rect class="leg l1" x="68" y="128" width="13" height="48" rx="6" fill="#d8c8a8"/>' +
      '<rect class="leg l2" x="86" y="130" width="13" height="46" rx="6" fill="#f0e2c8"/>' +
      '<rect class="leg l3" x="108" y="128" width="13" height="48" rx="6" fill="#d8c8a8"/>' +
      '<rect class="leg l4" x="126" y="130" width="13" height="46" rx="6" fill="#f0e2c8"/>' +
    '</g>' +
    '<path d="M56 102c-8-10-6-20 4-22 8-2 12 6 10 14" fill="none" stroke="#f0e2c8" stroke-width="13"/>' +
    '<ellipse cx="96" cy="116" rx="48" ry="33" fill="#f0e2c8"/>' +
    '<path d="M128 112c8-10 14-22 18-34" fill="none" stroke="#f0e2c8" stroke-width="30"/>' +
    '<ellipse cx="156" cy="72" rx="25" ry="18" transform="rotate(-14 156 72)" fill="#f7ecd8"/>' +
    '<path d="M142 56c-10-8-14-20-8-26 6-4 14 4 16 14 1 6 0 10-8 12Z" fill="#cbbb98"/>' +
    '<path d="M164 54c-4-12 0-24 8-26 8-2 10 10 6 20-3 7-8 10-14 6Z" fill="#cbbb98"/>' +
    '<path d="M158 86c6 6 4 16-4 20-8 4-14 2-16-4 8-2 14-8 20-16Z" fill="#f7ecd8"/>' +
    '<path d="M156 104c2 12-4 18-12 16" fill="none" stroke="#dfd0b0" stroke-width="8"/>' +
    '<circle cx="162" cy="68" r="3.6" fill="#1d2c46" stroke="none"/>' +
    '<path d="M176 76l10 2" fill="none" stroke="#1d2c46" stroke-width="4"/>'
  );

  A.elephant = S(
    '<g class="legs">' +
      '<rect class="leg l1" x="56" y="118" width="22" height="56" rx="9" fill="#8e9bb2"/>' +
      '<rect class="leg l2" x="80" y="120" width="22" height="54" rx="9" fill="#a3b0c6"/>' +
      '<rect class="leg l3" x="110" y="118" width="22" height="56" rx="9" fill="#8e9bb2"/>' +
      '<rect class="leg l4" x="130" y="120" width="22" height="54" rx="9" fill="#a3b0c6"/>' +
    '</g>' +
    '<g class="tail"><path d="M46 100c-10 8-12 20-8 30" fill="none" stroke="#8e9bb2" stroke-width="8"/></g>' +
    '<ellipse cx="88" cy="106" rx="52" ry="37" fill="#a3b0c6"/>' +
    '<circle cx="148" cy="90" r="33" fill="#a3b0c6"/>' +
    '<ellipse cx="134" cy="88" rx="24" ry="28" fill="#8e9bb2"/>' +
    '<path d="M172 100c16 6 22 22 16 40-4 12-10 18-4 26" fill="none" stroke="#a3b0c6" stroke-width="19"/>' +
    '<path d="M168 118c7 3 11 9 11 16" fill="none" stroke="#fdf6e3" stroke-width="7"/>' +
    '<circle cx="160" cy="80" r="4" fill="#1d2c46" stroke="none"/>' +
    '<path d="M166 92c6 2 10 4 14 8" fill="none" stroke="#8e9bb2" stroke-width="5"/>'
  );

  A.lion = S(
    '<g class="legs">' +
      '<rect class="leg l1" x="62" y="130" width="15" height="46" rx="7" fill="#c38a3f"/>' +
      '<rect class="leg l2" x="80" y="132" width="15" height="44" rx="7" fill="#e0a45a"/>' +
      '<rect class="leg l3" x="106" y="130" width="15" height="46" rx="7" fill="#c38a3f"/>' +
      '<rect class="leg l4" x="124" y="132" width="15" height="44" rx="7" fill="#e0a45a"/>' +
    '</g>' +
    '<g class="tail"><path d="M52 104c-18 2-24 20-18 36" fill="none" stroke="#c38a3f" stroke-width="9"/><circle cx="36" cy="144" r="9" fill="#a26c2c"/></g>' +
    '<ellipse cx="90" cy="118" rx="48" ry="32" fill="#e0a45a"/>' +
    '<circle cx="146" cy="92" r="44" fill="#a86b25"/>' +
    '<g fill="#c38a3f" stroke="none">' +
      '<circle cx="118" cy="60" r="12"/><circle cx="146" cy="50" r="12"/><circle cx="174" cy="62" r="12"/>' +
      '<circle cx="110" cy="94" r="12"/><circle cx="182" cy="94" r="12"/><circle cx="122" cy="128" r="12"/><circle cx="172" cy="126" r="12"/>' +
      '<circle cx="146" cy="136" r="12"/>' +
    '</g>' +
    '<circle cx="146" cy="94" r="30" fill="#f0b56a"/>' +
    '<circle cx="134" cy="86" r="4" fill="#1d2c46" stroke="none"/>' +
    '<circle cx="158" cy="86" r="4" fill="#1d2c46" stroke="none"/>' +
    '<path d="M140 100l6 6 6-6Z" fill="#a8632c" stroke-width="3"/>' +
    '<path d="M146 106v6M146 112c-4 4-8 4-10 0M146 112c4 4 8 4 10 0" fill="none" stroke="#1d2c46" stroke-width="3.5"/>' +
    '<path d="M120 66l-16-10M172 66l16-10" fill="none" stroke="#a86b25" stroke-width="4"/>'
  );

  A.monkey = S(
    '<g class="legs">' +
      '<rect class="leg l1" x="70" y="128" width="15" height="46" rx="7" fill="#8d5a2c"/>' +
      '<rect class="leg l2" x="126" y="128" width="15" height="46" rx="7" fill="#8d5a2c"/>' +
    '</g>' +
    '<g class="tail"><path d="M60 108c-26 4-32 40-8 52 14 6 24-2 22-14" fill="none" stroke="#a9713c" stroke-width="11"/></g>' +
    '<ellipse cx="104" cy="116" rx="42" ry="38" fill="#a9713c"/>' +
    '<ellipse cx="106" cy="122" rx="26" ry="27" fill="#f0c99a"/>' +
    '<path d="M66 112c-14 8-18 26-8 38" fill="none" stroke="#a9713c" stroke-width="14"/>' +
    '<path d="M144 112c14 8 18 26 8 38" fill="none" stroke="#a9713c" stroke-width="14"/>' +
    '<circle cx="104" cy="66" r="34" fill="#a9713c"/>' +
    '<circle cx="70" cy="70" r="13" fill="#a9713c"/>' +
    '<circle cx="138" cy="70" r="13" fill="#a9713c"/>' +
    '<circle cx="70" cy="70" r="6" fill="#f0c99a" stroke="none"/>' +
    '<circle cx="138" cy="70" r="6" fill="#f0c99a" stroke="none"/>' +
    '<ellipse cx="104" cy="72" rx="24" ry="22" fill="#f0c99a"/>' +
    '<circle cx="94" cy="68" r="4" fill="#1d2c46" stroke="none"/>' +
    '<circle cx="114" cy="68" r="4" fill="#1d2c46" stroke="none"/>' +
    '<path d="M96 84c5 5 11 5 16 0" fill="none" stroke="#1d2c46" stroke-width="3.5"/>'
  );

  A.hen = S(
    '<path d="M56 118l-24-14 8 22-16 4 20 14" fill="#f0d9a4"/>' +
    '<ellipse cx="92" cy="118" rx="44" ry="36" fill="#fdf3da"/>' +
    '<g class="wing"><ellipse cx="86" cy="122" rx="27" ry="21" fill="#eed39b"/></g>' +
    '<circle cx="146" cy="76" r="26" fill="#fdf3da"/>' +
    '<path d="M132 52c0-10 6-14 6-22 6 6 8 14 6 20 6-8 14-8 18-2-6 4-10 8-12 14Z" fill="#e4463c"/>' +
    '<path d="M170 78l18 8-18 8Z" fill="#f7a531"/>' +
    '<path d="M150 92c-2 10 2 16 8 16 6 0 10-6 8-14Z" fill="#e4463c"/>' +
    '<circle cx="148" cy="70" r="4" fill="#1d2c46" stroke="none"/>' +
    '<path d="M80 154v16M80 170l-8 8M80 170l8 8M104 154v16M104 170l-8 8M104 170l8 8" fill="none" stroke="#f7a531" stroke-width="6"/>'
  );

  A.peacock = S(
    '<g class="fan">' +
      '<g fill="#2f9e8f" stroke="#1d6b62" stroke-width="4">' +
        '<ellipse cx="100" cy="70" rx="18" ry="40"/>' +
        '<ellipse cx="100" cy="70" rx="18" ry="40" transform="rotate(-28 100 112)"/>' +
        '<ellipse cx="100" cy="70" rx="18" ry="40" transform="rotate(28 100 112)"/>' +
        '<ellipse cx="100" cy="70" rx="18" ry="40" transform="rotate(-56 100 112)"/>' +
        '<ellipse cx="100" cy="70" rx="18" ry="40" transform="rotate(56 100 112)"/>' +
        '<ellipse cx="100" cy="70" rx="18" ry="40" transform="rotate(-84 100 112)"/>' +
        '<ellipse cx="100" cy="70" rx="18" ry="40" transform="rotate(84 100 112)"/>' +
      '</g>' +
      '<g fill="#2b6fd0" stroke="none">' +
        '<circle cx="100" cy="32" r="7"/><circle cx="66" cy="42" r="7"/><circle cx="134" cy="42" r="7"/>' +
        '<circle cx="40" cy="70" r="7"/><circle cx="160" cy="70" r="7"/><circle cx="28" cy="104" r="7"/><circle cx="172" cy="104" r="7"/>' +
      '</g>' +
      '<g fill="#ffd23f" stroke="none">' +
        '<circle cx="100" cy="32" r="3"/><circle cx="66" cy="42" r="3"/><circle cx="134" cy="42" r="3"/>' +
        '<circle cx="40" cy="70" r="3"/><circle cx="160" cy="70" r="3"/><circle cx="28" cy="104" r="3"/><circle cx="172" cy="104" r="3"/>' +
      '</g>' +
    '</g>' +
    '<ellipse cx="100" cy="140" rx="30" ry="36" fill="#2b6fd0"/>' +
    '<path d="M100 118c-4-16-2-28 2-38" fill="none" stroke="#2b6fd0" stroke-width="18"/>' +
    '<circle cx="103" cy="72" r="17" fill="#3f8ff0"/>' +
    '<path d="M103 56l-4-14M103 56l4-14M103 56l0-16" fill="none" stroke="#2b6fd0" stroke-width="3"/>' +
    '<path d="M116 72l14 6-14 6Z" fill="#f7a531"/>' +
    '<circle cx="108" cy="68" r="3.2" fill="#fff" stroke="none"/>'
  );

  A.fish = S(
    '<g class="tail"><path d="M64 104l-34-26v52Z" fill="#ff8b3d"/></g>' +
    '<ellipse cx="110" cy="104" rx="52" ry="35" fill="#ff8b3d"/>' +
    '<path d="M100 70c8-16 22-22 32-20-4 14-14 22-24 26" fill="#ffb066"/>' +
    '<path d="M92 106c10-8 22-8 32 0-10 8-22 8-32 0Z" fill="#ffd0a3" stroke-width="4"/>' +
    '<circle cx="140" cy="94" r="9" fill="#fff" stroke-width="4"/>' +
    '<circle cx="141" cy="94" r="4" fill="#1d2c46" stroke="none"/>' +
    '<path d="M84 80c4 14 4 34 0 48M106 76c4 16 4 40 0 56" fill="none" stroke="#e06a20" stroke-width="4" opacity=".7"/>' +
    '<circle cx="40" cy="62" r="7" fill="#bfe6ff" stroke="#7fc4ea" stroke-width="4"/>' +
    '<circle cx="24" cy="44" r="5" fill="#bfe6ff" stroke="#7fc4ea" stroke-width="3"/>'
  );

  A.rabbit = S(
    '<g class="legs">' +
      '<ellipse class="leg l1" cx="72" cy="156" rx="16" ry="12" fill="#e3d9c9"/>' +
      '<ellipse class="leg l2" cx="122" cy="156" rx="16" ry="12" fill="#f7f2ea"/>' +
    '</g>' +
    '<circle cx="52" cy="128" r="14" fill="#fffdf8"/>' +
    '<ellipse cx="96" cy="130" rx="44" ry="32" fill="#f7f2ea"/>' +
    '<ellipse cx="146" cy="98" rx="30" ry="26" fill="#fdf9f1"/>' +
    '<ellipse cx="134" cy="44" rx="12" ry="30" transform="rotate(-14 134 44)" fill="#fdf9f1"/>' +
    '<ellipse cx="166" cy="42" rx="12" ry="30" transform="rotate(12 166 42)" fill="#fdf9f1"/>' +
    '<ellipse cx="134" cy="46" rx="5" ry="19" transform="rotate(-14 134 46)" fill="#f6c3cf" stroke="none"/>' +
    '<ellipse cx="166" cy="44" rx="5" ry="19" transform="rotate(12 166 44)" fill="#f6c3cf" stroke="none"/>' +
    '<circle cx="136" cy="94" r="4" fill="#1d2c46" stroke="none"/>' +
    '<circle cx="160" cy="94" r="4" fill="#1d2c46" stroke="none"/>' +
    '<path d="M146 106l4 4 4-4Z" fill="#f0838f" stroke-width="3"/>' +
    '<path d="M150 112v5M150 117c-4 4-8 4-10 0M150 117c4 4 8 4 10 0" fill="none" stroke="#1d2c46" stroke-width="3"/>'
  );

  /* ================= BODY PARTS ================= */

  A.eye = S(
    '<path d="M26 106c26-40 84-50 122-18 12 10 20 22 26 32-30 32-104 38-148-14Z" fill="#fff"/>' +
    '<circle cx="106" cy="106" r="30" fill="#4b8bd6"/>' +
    '<circle cx="106" cy="106" r="14" fill="#14243c" stroke="none"/>' +
    '<circle cx="97" cy="97" r="7" fill="#fff" stroke="none" opacity=".9"/>' +
    '<path d="M40 84c10-14 22-22 34-26" fill="none" stroke="#c99a72" stroke-width="6"/>' +
    '<path d="M52 62c6-8 14-12 22-14M82 54c6-6 12-8 18-8M112 52c6-2 12-2 18 0" fill="none" stroke="#1d2c46" stroke-width="4"/>'
  );

  A.ear = S(
    '<path d="M74 38c-30 10-44 54-28 88 12 26 34 38 52 28 14-8 16-26 10-38-12-22-14-46-10-62 3-12-10-20-24-16Z" fill="#f6c9a8"/>' +
    '<path d="M80 62c-16 10-22 40-12 62 6 14 16 20 24 14 6-4 6-14 2-22-8-16-10-36-6-50 1-5-4-7-8-4Z" fill="#e3a887" stroke="none"/>' +
    '<path d="M86 44c-8-4-18-2-24 6" fill="none" stroke="#d9a179" stroke-width="5" opacity=".8"/>'
  );

  A.nose = S(
    '<path d="M96 40c-18 12-24 40-16 64 6 18 16 30 28 34 10 4 18-2 18-14 0-18-6-36-2-56 4-18-12-38-28-28Z" fill="#f6c9a8"/>' +
    '<path d="M80 74c-10 2-16 8-14 16 2 10 12 12 20 8" fill="#f6c9a8"/>' +
    '<ellipse cx="92" cy="132" rx="9" ry="6" fill="#c98d6d" stroke-width="4"/>' +
    '<path d="M82 86c4-4 8-4 12 0" fill="none" stroke="#c98d6d" stroke-width="4"/>'
  );

  A.mouth = S(
    '<path d="M44 100c18-24 40-30 56-16 16-14 38-8 56 16-16 30-40 44-56 44s-40-14-56-44Z" fill="#e8626f"/>' +
    '<path d="M44 100c18 10 40 14 56 14s38-4 56-14" fill="none" stroke="#1d2c46" stroke-width="5"/>' +
    '<path d="M78 132c8 6 16 8 22 8s14-2 22-8" fill="none" stroke="#c2454f" stroke-width="4" opacity=".8"/>' +
    '<path d="M64 84c6-4 14-4 20 0" fill="none" stroke="#ffb0b8" stroke-width="5"/>'
  );

  A.hand = S(
    '<rect x="66" y="92" width="72" height="72" rx="26" fill="#f6c9a8"/>' +
    '<rect x="64" y="60" width="22" height="52" rx="11" fill="#f6c9a8"/>' +
    '<rect x="86" y="46" width="22" height="62" rx="11" fill="#f6c9a8"/>' +
    '<rect x="108" y="54" width="22" height="56" rx="11" fill="#f6c9a8"/>' +
    '<rect x="130" y="70" width="20" height="46" rx="10" fill="#f6c9a8"/>' +
    '<rect x="44" y="94" width="30" height="20" rx="10" transform="rotate(-24 44 94)" fill="#f6c9a8"/>' +
    '<path d="M76 140c14-6 32-6 46 0" fill="none" stroke="#ddab8a" stroke-width="4"/>'
  );

  A.foot = S(
    '<path d="M54 96c0-22 14-34 30-34 16 0 26 10 30 26 4-14 12-20 22-18 10 2 14 12 12 26-2 16-10 30-22 40-16 14-42 18-58 10-10-6-14-26-14-50Z" fill="#f6c9a8"/>' +
    '<g fill="#f9dcc2" stroke-width="4">' +
      '<circle cx="62" cy="128" r="9"/><circle cx="82" cy="140" r="8"/><circle cx="104" cy="144" r="8"/><circle cx="126" cy="140" r="7"/>' +
    '</g>' +
    '<path d="M56 84c4-12 12-18 22-20" fill="none" stroke="#ddab8a" stroke-width="5"/>'
  );

  A.head = S(
    '<circle cx="100" cy="106" r="58" fill="#f6c9a8"/>' +
    '<path d="M48 86c6-28 26-44 52-44s46 16 52 44c-14-10-30-16-52-16s-38 6-52 16Z" fill="#2f3a55"/>' +
    '<circle cx="80" cy="106" r="7" fill="#1d2c46" stroke="none"/>' +
    '<circle cx="120" cy="106" r="7" fill="#1d2c46" stroke="none"/>' +
    '<path d="M86 132c8 8 20 8 28 0" fill="none" stroke="#1d2c46" stroke-width="5"/>' +
    '<circle cx="66" cy="122" r="8" fill="#f2a2ac" stroke="none" opacity=".6"/>' +
    '<circle cx="134" cy="122" r="8" fill="#f2a2ac" stroke="none" opacity=".6"/>' +
    '<circle cx="46" cy="110" r="11" fill="#f6c9a8"/><circle cx="154" cy="110" r="11" fill="#f6c9a8"/>'
  );

  A.hair = S(
    '<path d="M44 118c-8-40 16-72 56-72s64 32 56 72c-6-26-12-40-24-48-2 14 4 26 0 38-6-16-14-26-26-32-8 10-20 14-34 10 6 10 12 18 12 30-14-8-24-18-30-28-2 12 0 22 6 30Z" fill="#3a2a22"/>' +
    '<path d="M62 92c10-18 26-28 42-30M118 62c14 6 24 18 28 32" fill="none" stroke="#5c4234" stroke-width="5" opacity=".9"/>' +
    '<path d="M52 132c-2 20 6 34 18 40M148 132c2 20-6 34-18 40" fill="none" stroke="#3a2a22" stroke-width="12"/>'
  );

  A.teeth = S(
    '<path d="M64 56h72c8 0 14 6 14 14v18c0 10-8 16-16 16-6 0-10-4-14-10-4 6-8 10-14 10s-10-4-14-10c-4 6-8 10-14 10-8 0-16-6-16-16V70c0-8 6-14 14-14Z" fill="#fffdf5"/>' +
    '<path d="M72 58c-4 18-2 38 4 54M100 58c-2 18-2 38 0 56M128 58c4 18 2 38-4 54" fill="none" stroke="#d8cbb4" stroke-width="4"/>' +
    '<path d="M100 104v46M86 148c2 12 10 20 14 24 4-4 12-12 14-24" fill="none" stroke="#d8cbb4" stroke-width="4"/>' +
    '<path d="M64 56c14-8 56-8 72 0" fill="none" stroke="#f3a2aa" stroke-width="6"/>'
  );

  A.tongue = S(
    '<path d="M42 86c20-18 38-22 58-12 20-10 38-6 58 12-14 30-38 48-58 48s-44-18-58-48Z" fill="#a63a4a"/>' +
    '<path d="M100 106c16 0 30 10 34 24 4 16-8 28-34 28s-38-12-34-28c4-14 18-24 34-24Z" fill="#ef8494"/>' +
    '<path d="M84 128c6-4 26-4 32 0" fill="none" stroke="#d15c70" stroke-width="4"/>' +
    '<path d="M42 86c20-18 38-22 58-12 20-10 38-6 58 12" fill="none" stroke="#1d2c46" stroke-width="5"/>'
  );

  A.finger = S(
    '<path d="M78 104V62c0-10 6-16 14-16s14 6 14 16v34" fill="#f6c9a8"/>' +
    '<path d="M106 96V50c0-10 6-16 14-16s14 6 14 16v46" fill="#f6c9a8"/>' +
    '<rect x="66" y="94" width="74" height="66" rx="26" fill="#f6c9a8"/>' +
    '<path d="M134 96V76c0-10 6-16 14-16s14 6 14 16v34" fill="#f6c9a8"/>' +
    '<path d="M80 132c14-6 32-6 46 0" fill="none" stroke="#ddab8a" stroke-width="4"/>'
  );

  A.knee = S(
    '<path d="M74 28h34c10 0 16 8 16 18v46c10 12 16 26 16 42 0 26-18 44-44 44S52 160 52 134c0-16 6-30 16-42V46c0-10 6-18 6-18Z" fill="#f6c9a8"/>' +
    '<path d="M70 128c10-10 30-12 44-4 12 6 18 16 16 26-2 12-14 18-28 16-16-2-28-10-32-22-2-6 0-12 0-16Z" fill="#e8b795" stroke="none"/>' +
    '<path d="M76 104c8-6 20-6 28 0" fill="none" stroke="#ddab8a" stroke-width="5"/>' +
    '<path d="M84 168c10 4 22 4 32 0" fill="none" stroke="#ddab8a" stroke-width="4"/>'
  );

  /* ================= COLOUR SHAPES ================= */

  A['c-red'] = S('<circle cx="100" cy="104" r="62" fill="#f2453c"/><path d="M62 74c8-14 20-22 34-26" fill="none" stroke="#ff9b96" stroke-width="10" opacity=".85"/>');
  A['c-blue'] = S('<rect x="42" y="46" width="116" height="116" rx="24" fill="#3d8bff"/><path d="M66 74c8-10 18-16 30-18" fill="none" stroke="#a6caff" stroke-width="10" opacity=".9"/>');
  A['c-green'] = S('<path d="M100 36l68 122H32Z" fill="#25c05f"/><path d="M86 108c4-14 12-24 22-30" fill="none" stroke="#9ff0bd" stroke-width="9" opacity=".85"/>');
  A['c-yellow'] = S('<path d="M100 30l21 44 48 6-35 33 9 48-43-23-43 23 9-48-35-33 48-6Z" fill="#ffd23f"/><path d="M86 92c4-10 10-16 18-20" fill="none" stroke="#fff3b0" stroke-width="8" opacity=".9"/>');
  A['c-black'] = S('<path d="M100 34l58 33v66l-58 33-58-33V67Z" fill="#2b3444" stroke="#8494b0"/><path d="M66 84c8-12 18-20 30-24" fill="none" stroke="#5d6c85" stroke-width="9" opacity=".9"/>');
  A['c-white'] = S('<circle cx="100" cy="104" r="62" fill="#ffffff"/><circle cx="100" cy="104" r="27" fill="#101a2e"/><circle cx="100" cy="104" r="62" fill="none" stroke="#c9d8ec" stroke-width="4"/><path d="M68 76c6-12 16-20 28-24" fill="none" stroke="#e8f3ff" stroke-width="8" opacity=".7"/>');
  A['c-orange'] = S('<path d="M100 30l66 74-66 74-66-74Z" fill="#ff8c1a"/><path d="M84 90c4-12 10-20 18-26" fill="none" stroke="#ffd0a0" stroke-width="9" opacity=".9"/>');
  A['c-purple'] = S('<path d="M100 32l64 46-24 76H60L36 78Z" fill="#8b5cf6"/><path d="M80 80c2-10 8-18 16-22" fill="none" stroke="#cbb4ff" stroke-width="9" opacity=".9"/>');
  A['c-brown'] = S('<path d="M78 40h44v36h36v44h-36v36H78v-36H42V76h36Z" fill="#a06a3c"/><path d="M66 66c4-6 8-10 14-12" fill="none" stroke="#d9a97c" stroke-width="9" opacity=".85"/>');
  A['c-pink'] = S(
    '<g fill="#ff7ab8">' +
      '<circle cx="100" cy="56" r="24"/><circle cx="148" cy="92" r="24"/><circle cx="130" cy="148" r="24"/><circle cx="70" cy="148" r="24"/><circle cx="52" cy="92" r="24"/>' +
    '</g>' +
    '<circle cx="100" cy="104" r="24" fill="#ffd23f"/>'
  );

  /* ================= EXTRA ================= */

  A.speech = S(
    '<path d="M40 54h120c10 0 18 8 18 18v62c0 10-8 18-18 18h-52l-30 26v-26H40c-10 0-18-8-18-18V72c0-10 8-18 18-18Z" fill="#3f8ff0"/>' +
    '<path d="M64 88h72M64 114h44" fill="none" stroke="#eaf4ff" stroke-width="10"/>'
  );

  A.palette = S(
    '<path d="M100 34c38 0 66 26 66 56 0 18-14 26-28 24-14-2-20 6-20 16 0 12-8 18-22 18-36 0-62-28-62-58s28-56 66-56Z" fill="#f7f1e4"/>' +
    '<circle cx="74" cy="76" r="11" fill="#f2453c" stroke-width="4"/>' +
    '<circle cx="106" cy="64" r="11" fill="#ffd23f" stroke-width="4"/>' +
    '<circle cx="62" cy="112" r="11" fill="#3d8bff" stroke-width="4"/>' +
    '<circle cx="94" cy="126" r="11" fill="#25c05f" stroke-width="4"/>'
  );

  A.mystery = S(
    '<path d="M100 34l58 34v68l-58 34-58-34V68Z" fill="#2f8fd8"/>' +
    '<path d="M86 82c0-12 8-18 18-18s18 8 16 18c-2 10-14 12-14 24" fill="none" stroke="#eaf7ff" stroke-width="10"/>' +
    '<circle cx="106" cy="128" r="7" fill="#eaf7ff" stroke="none"/>'
  );

  window.SAY_ART = A;
})();
