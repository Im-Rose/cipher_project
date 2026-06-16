/* ============================================================
   NAVIGATION
   ============================================================ */
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.cipher').forEach(s => s.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.target).classList.add('active');
  });
});

const A = 65; // 'A' char code
const isLetter = ch => /[A-Za-z]/.test(ch);

/* ============================================================
   1. MONOALPHABETIC CIPHER
   ============================================================ */
function monoEncryptDecrypt(text, key, decrypt){
  key = key.toUpperCase();
  let map = {};
  for(let i=0;i<26;i++){
    const plain = String.fromCharCode(A+i);
    const cipher = key[i];
    if(decrypt) map[cipher] = plain;
    else map[plain] = cipher;
  }
  let result = '';
  for(const ch of text){
    if(/[A-Z]/.test(ch)) result += map[ch];
    else if(/[a-z]/.test(ch)) result += map[ch.toUpperCase()].toLowerCase();
    else result += ch;
  }
  return result;
}

function validateMonoKey(key){
  key = key.toUpperCase().trim();
  if(key.length !== 26) return 'Key must be exactly 26 letters (A–Z, each used once).';
  const seen = new Set();
  for(const ch of key){
    if(!/[A-Z]/.test(ch)) return 'Key may only contain letters A–Z.';
    if(seen.has(ch)) return `Key contains duplicate letter "${ch}".`;
    seen.add(ch);
  }
  if(seen.size !== 26) return 'Key must contain every letter of the alphabet exactly once.';
  return null;
}

document.getElementById('mono-randomize').addEventListener('click', () => {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  for(let i = letters.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i+1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  document.getElementById('mono-key').value = letters.join('');
  document.getElementById('mono-table-wrap').innerHTML = '';
});

document.getElementById('mono-show-table').addEventListener('click', () => {
  const key = document.getElementById('mono-key').value.toUpperCase();
  const err = validateMonoKey(key);
  const wrap = document.getElementById('mono-table-wrap');
  if(err){ wrap.innerHTML = `<p class="error-text">${err}</p>`; return; }
  let plainRow = '<tr><th>Plain</th>';
  let cipherRow = '<tr><th>Cipher</th>';
  for(let i=0;i<26;i++){
    plainRow += `<td>${String.fromCharCode(A+i)}</td>`;
    cipherRow += `<td>${key[i]}</td>`;
  }
  plainRow += '</tr>'; cipherRow += '</tr>';
  wrap.innerHTML = `<table class="map-table">${plainRow}${cipherRow}</table>`;
});

function runMono(decrypt){
  const key = document.getElementById('mono-key').value;
  const text = document.getElementById('mono-input').value;
  const out = document.getElementById('mono-output');
  const err = validateMonoKey(key);
  if(err){ out.innerHTML = `<span class="error-text">${err}</span>`; return; }
  out.textContent = monoEncryptDecrypt(text, key.toUpperCase(), decrypt);
}
document.getElementById('mono-encrypt').addEventListener('click', () => runMono(false));
document.getElementById('mono-decrypt').addEventListener('click', () => runMono(true));
document.getElementById('mono-clear').addEventListener('click', () => {
  document.getElementById('mono-input').value = '';
  document.getElementById('mono-output').textContent = '—';
});


/* ============================================================
   2. PLAYFAIR CIPHER
   ============================================================ */
function buildPlayfairSquare(keyword){
  keyword = keyword.toUpperCase().replace(/J/g, 'I').replace(/[^A-Z]/g, '');
  const used = new Set();
  let square = [];
  for(const ch of keyword){
    if(!used.has(ch)){ used.add(ch); square.push(ch); }
  }
  for(let i=0;i<26;i++){
    const ch = String.fromCharCode(A+i);
    if(ch === 'J') continue;
    if(!used.has(ch)){ used.add(ch); square.push(ch); }
  }
  return square; // 25 letters, row-major 5x5
}

function pfPosition(square, ch){
  const idx = square.indexOf(ch);
  return [Math.floor(idx/5), idx%5];
}

function pfPrepare(text){
  let letters = text.toUpperCase().replace(/J/g,'I').replace(/[^A-Z]/g,'');
  let digraphs = [];
  let i = 0;
  while(i < letters.length){
    let a = letters[i];
    let b = (i+1 < letters.length) ? letters[i+1] : 'X';
    if(a === b){
      digraphs.push([a,'X']);
      i += 1;
    } else {
      digraphs.push([a,b]);
      i += 2;
    }
  }
  if(digraphs.length && digraphs[digraphs.length-1][1] === undefined){
    digraphs[digraphs.length-1][1] = 'X';
  }
  return digraphs;
}

function pfProcess(text, decrypt){
  const keyword = document.getElementById('pf-key').value;
  const square = buildPlayfairSquare(keyword);
  if(square.length !== 25){
    return { result: null, log: 'Error: could not build a valid 5x5 key square.' };
  }
  const digraphs = pfPrepare(text);
  let result = '';
  let log = `Key square (row-major):\n${square.join('')}\n\nDigraph steps:\n`;
  const shift = decrypt ? -1 : 1;

  for(const [a,b] of digraphs){
    let [ra,ca] = pfPosition(square, a);
    let [rb,cb] = pfPosition(square, b);
    let na, nb;
    if(ra === rb){
      na = square[ra*5 + ((ca + shift + 5) % 5)];
      nb = square[rb*5 + ((cb + shift + 5) % 5)];
      log += `${a}${b} → same row → ${na}${nb}\n`;
    } else if(ca === cb){
      na = square[(((ra + shift + 5) % 5))*5 + ca];
      nb = square[(((rb + shift + 5) % 5))*5 + cb];
      log += `${a}${b} → same column → ${na}${nb}\n`;
    } else {
      na = square[ra*5 + cb];
      nb = square[rb*5 + ca];
      log += `${a}${b} → rectangle → ${na}${nb}\n`;
    }
    result += na + nb;
  }
  return { result, log };
}

document.getElementById('pf-build').addEventListener('click', () => {
  const keyword = document.getElementById('pf-key').value;
  const square = buildPlayfairSquare(keyword);
  let html = '<table class="map-table">';
  for(let r=0;r<5;r++){
    html += '<tr>';
    for(let c=0;c<5;c++){
      html += `<td>${square[r*5+c]}</td>`;
    }
    html += '</tr>';
  }
  html += '</table>';
  document.getElementById('pf-square-wrap').innerHTML = html;
});
// build initial square on load
document.getElementById('pf-build').click();

function runPlayfair(decrypt){
  const text = document.getElementById('pf-input').value;
  const out = document.getElementById('pf-output');
  const logEl = document.getElementById('pf-log');
  const { result, log } = pfProcess(text, decrypt);
  if(result === null){
    out.innerHTML = `<span class="error-text">${log}</span>`;
    logEl.textContent = '';
    return;
  }
  out.textContent = result;
  logEl.textContent = log;
}
document.getElementById('pf-encrypt').addEventListener('click', () => runPlayfair(false));
document.getElementById('pf-decrypt').addEventListener('click', () => runPlayfair(true));
document.getElementById('pf-clear').addEventListener('click', () => {
  document.getElementById('pf-input').value = '';
  document.getElementById('pf-output').textContent = '—';
  document.getElementById('pf-log').textContent = 'Digraph steps will appear here after encryption or decryption.';
});


/* ============================================================
   3. HILL CIPHER (2x2)
   ============================================================ */
function mod(n, m){ return ((n % m) + m) % m; }

function modInverse(a, m){
  a = mod(a, m);
  for(let x = 1; x < m; x++){
    if(mod(a * x, m) === 1) return x;
  }
  return null;
}

function getHillKey(){
  const k00 = parseInt(document.getElementById('hill-k00').value, 10);
  const k01 = parseInt(document.getElementById('hill-k01').value, 10);
  const k10 = parseInt(document.getElementById('hill-k10').value, 10);
  const k11 = parseInt(document.getElementById('hill-k11').value, 10);
  return [[k00,k01],[k10,k11]];
}

function hillDeterminant(K){
  return mod(K[0][0]*K[1][1] - K[0][1]*K[1][0], 26);
}

function hillInverseKey(K){
  const det = hillDeterminant(K);
  const detInv = modInverse(det, 26);
  if(detInv === null) return null;
  // adjugate of [[a,b],[c,d]] = [[d,-b],[-c,a]]
  const a = K[0][0], b = K[0][1], c = K[1][0], d = K[1][1];
  return [
    [ mod(d*detInv, 26), mod(-b*detInv, 26) ],
    [ mod(-c*detInv, 26), mod(a*detInv, 26) ]
  ];
}

function checkHillKey(){
  const K = getHillKey();
  const logEl = document.getElementById('hill-key-log');
  for(let r=0;r<2;r++) for(let c=0;c<2;c++){
    if(isNaN(K[r][c]) || K[r][c] < 0 || K[r][c] > 25){
      logEl.innerHTML = '<span class="error-text">All key values must be integers between 0 and 25.</span>';
      return null;
    }
  }
  const det = hillDeterminant(K);
  const detInv = modInverse(det, 26);
  if(detInv === null){
    logEl.innerHTML = `<span class="error-text">Determinant = ${det}. Not invertible mod 26 (gcd(${det},26) ≠ 1). Choose a different key.</span>`;
    return null;
  }
  const Kinv = hillInverseKey(K);
  logEl.textContent =
`Key matrix K = [[${K[0][0]}, ${K[0][1]}], [${K[1][0]}, ${K[1][1]}]]
det(K) mod 26 = ${det}
det⁻¹ mod 26  = ${detInv}
Inverse key K⁻¹ = [[${Kinv[0][0]}, ${Kinv[0][1]}], [${Kinv[1][0]}, ${Kinv[1][1]}]]
✓ Valid key — invertible mod 26.`;
  return { K, Kinv };
}
document.getElementById('hill-check').addEventListener('click', checkHillKey);
checkHillKey(); // run once on load

function hillProcess(text, decrypt){
  const keyInfo = checkHillKey();
  if(!keyInfo) return { result: null, log: 'Fix the key matrix first (see Key Setup panel).' };
  const matrix = decrypt ? keyInfo.Kinv : keyInfo.K;
  let letters = text.toUpperCase().replace(/[^A-Z]/g, '');
  if(letters.length === 0) return { result: null, log: 'Enter at least one letter.' };
  while(letters.length % 2 !== 0) letters += 'X';

  let result = '';
  let log = `Using ${decrypt ? "inverse key K⁻¹" : "key K"} = [[${matrix[0][0]}, ${matrix[0][1]}], [${matrix[1][0]}, ${matrix[1][1]}]]\n\nBlock steps:\n`;

  for(let i=0;i<letters.length;i+=2){
    const p1 = letters.charCodeAt(i) - A;
    const p2 = letters.charCodeAt(i+1) - A;
    const c1 = mod(matrix[0][0]*p1 + matrix[0][1]*p2, 26);
    const c2 = mod(matrix[1][0]*p1 + matrix[1][1]*p2, 26);
    const out1 = String.fromCharCode(A + c1);
    const out2 = String.fromCharCode(A + c2);
    result += out1 + out2;
    log += `[${letters[i]}${letters[i+1]}] = [${p1},${p2}] → [${c1},${c2}] = "${out1}${out2}"\n`;
  }
  return { result, log };
}

function runHill(decrypt){
  const text = document.getElementById('hill-input').value;
  const out = document.getElementById('hill-output');
  const logEl = document.getElementById('hill-log');
  const { result, log } = hillProcess(text, decrypt);
  if(result === null){
    out.innerHTML = `<span class="error-text">${log}</span>`;
    logEl.textContent = '';
    return;
  }
  out.textContent = result;
  logEl.textContent = log;
}
document.getElementById('hill-encrypt').addEventListener('click', () => runHill(false));
document.getElementById('hill-decrypt').addEventListener('click', () => runHill(true));
document.getElementById('hill-clear').addEventListener('click', () => {
  document.getElementById('hill-input').value = '';
  document.getElementById('hill-output').textContent = '—';
  document.getElementById('hill-log').textContent = 'Block-by-block matrix steps will appear here.';
});