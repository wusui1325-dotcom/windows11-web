export function renderCalculator(body) {
  let current = '0';
  let prev = null;
  let op = null;
  let resetNext = false;

  const keys = [
    { l: '%', t: 'op' }, { l: 'CE', t: 'op' }, { l: 'C', t: 'op' }, { l: '⌫', t: 'op' },
    { l: '1/x', t: 'op' }, { l: 'x²', t: 'op' }, { l: '√x', t: 'op' }, { l: '÷', t: 'op' },
    { l: '7' }, { l: '8' }, { l: '9' }, { l: '×', t: 'op' },
    { l: '4' }, { l: '5' }, { l: '6' }, { l: '−', t: 'op' },
    { l: '1' }, { l: '2' }, { l: '3' }, { l: '+', t: 'op' },
    { l: '±' }, { l: '0' }, { l: '.' }, { l: '=', t: 'eq' }
  ];

  body.innerHTML = `
    <div class="calc-app">
      <div class="calc-display">
        <div class="calc-expr"></div>
        <div class="calc-val">0</div>
      </div>
      <div class="calc-keys">
        ${keys.map(k => `<button class="calc-key ${k.t || ''}" data-k="${k.l}" type="button">${k.l}</button>`).join('')}
      </div>
    </div>
  `;

  const exprEl = body.querySelector('.calc-expr');
  const valEl = body.querySelector('.calc-val');

  function refresh() {
    valEl.textContent = current;
    exprEl.textContent = prev !== null && op ? `${prev} ${op}` : '';
  }

  function compute(a, b, operator) {
    if (operator === '+') return a + b;
    if (operator === '−') return a - b;
    if (operator === '×') return a * b;
    if (operator === '÷') return b === 0 ? '無法除以零' : a / b;
    return b;
  }

  function press(k) {
    if (/^[0-9]$/.test(k)) {
      current = (current === '0' || resetNext) ? k : current + k;
      resetNext = false;
    } else if (k === '.') {
      if (resetNext) { current = '0.'; resetNext = false; }
      else if (!current.includes('.')) current += '.';
    } else if (k === 'C') {
      current = '0'; prev = null; op = null; resetNext = false;
    } else if (k === 'CE') {
      current = '0';
    } else if (k === '⌫') {
      current = current.length > 1 ? current.slice(0, -1) : '0';
    } else if (k === '±') {
      current = String(-parseFloat(current));
    } else if (k === 'x²') {
      current = String(Math.pow(parseFloat(current), 2)); resetNext = true;
    } else if (k === '√x') {
      current = String(Math.sqrt(parseFloat(current))); resetNext = true;
    } else if (k === '1/x') {
      const n = parseFloat(current);
      current = n === 0 ? '無法除以零' : String(1 / n); resetNext = true;
    } else if (k === '%') {
      current = String(parseFloat(current) / 100); resetNext = true;
    } else if (['+', '−', '×', '÷'].includes(k)) {
      if (op && prev !== null && !resetNext) {
        const res = compute(parseFloat(prev), parseFloat(current), op);
        current = typeof res === 'number' ? String(Number(res.toPrecision(12))) : res;
      }
      prev = current;
      op = k;
      resetNext = true;
    } else if (k === '=' && op && prev !== null) {
      const res = compute(parseFloat(prev), parseFloat(current), op);
      exprEl.textContent = `${prev} ${op} ${current} =`;
      current = typeof res === 'number' ? String(Number(res.toPrecision(12))) : res;
      prev = null;
      op = null;
      resetNext = true;
      valEl.textContent = current;
      return;
    }
    refresh();
  }

  body.querySelectorAll('.calc-key').forEach(btn => {
    btn.onclick = () => press(btn.dataset.k);
  });
}
