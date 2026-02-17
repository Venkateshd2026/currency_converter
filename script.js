/**
 * Currency Converter - Vanilla JS
 * Uses open.er-api.com (rates base: USD)
 */

const API_URL = 'https://open.er-api.com/v6/latest/USD';

// Currency code to country code for flag icons (FlagCDN)
const CURRENCY_TO_COUNTRY = {
  USD: 'us', EUR: 'eu', GBP: 'gb', JPY: 'jp', CHF: 'ch', CAD: 'ca', AUD: 'au',
  CNY: 'cn', INR: 'in', BRL: 'br', ZAR: 'za', KRW: 'kr', MXN: 'mx', RUB: 'ru',
  HKD: 'hk', SGD: 'sg', NOK: 'no', SEK: 'se', DKK: 'dk', NZD: 'nz', TRY: 'tr',
  PLN: 'pl', THB: 'th', IDR: 'id', HUF: 'hu', CZK: 'cz', ILS: 'il', CLP: 'cl',
  PHP: 'ph', AED: 'ae', COP: 'co', SAR: 'sa', MYR: 'my', RON: 'ro', BGN: 'bg',
  EGP: 'eg', PKR: 'pk', BDT: 'bd', NGN: 'ng', VND: 'vn', UAH: 'ua', IQD: 'iq',
  MAD: 'ma', KWD: 'kw', QAR: 'qa', OMR: 'om', TWD: 'tw', PEN: 'pe', ARS: 'ar',
  UYU: 'uy', LKR: 'lk', KES: 'ke', GHS: 'gh', TZS: 'tz', NGN: 'ng', XOF: 'sn',
};

// DOM elements
let ratesData = null;
const form = document.getElementById('converter-form');
const amountInput = document.getElementById('amount');
const fromSelect = document.getElementById('from-currency');
const toSelect = document.getElementById('to-currency');
const swapBtn = document.getElementById('swap-btn');
const convertBtn = document.getElementById('convert-btn');
const loadingEl = document.getElementById('loading');
const errorEl = document.getElementById('error-message');
const errorText = errorEl.querySelector('.error-text');
const retryBtn = document.getElementById('retry-btn');
const resultValue = document.getElementById('result-value');
const resultDetail = document.getElementById('result-detail');
const fromFlag = document.getElementById('from-flag');
const toFlag = document.getElementById('to-flag');

/**
 * Show loading UI and hide form/error
 */
function setLoading(show) {
  loadingEl.setAttribute('aria-hidden', !show);
  form.setAttribute('aria-hidden', show);
  errorEl.setAttribute('aria-hidden', true);
  convertBtn.disabled = show;
}

/**
 * Show error UI and hide form/loading
 */
function setError(message) {
  errorText.textContent = message;
  errorEl.setAttribute('aria-hidden', false);
  form.setAttribute('aria-hidden', true);
  loadingEl.setAttribute('aria-hidden', true);
  convertBtn.disabled = false;
}

/**
 * Show form and hide loading/error
 */
function showForm() {
  form.setAttribute('aria-hidden', false);
  loadingEl.setAttribute('aria-hidden', true);
  errorEl.setAttribute('aria-hidden', true);
  convertBtn.disabled = false;
}

/**
 * Fetch exchange rates from API
 */
async function fetchRates() {
  setLoading(true);
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.result !== 'success' || !data.rates) throw new Error('Invalid API response');
    ratesData = data;
    showForm();
    populateDropdowns();
    updateFlags();
    convert(); // Default conversion on load
  } catch (err) {
    const message = err.message || 'Could not load exchange rates. Check your connection.';
    setError(message);
  }
}

/**
 * Populate From and To currency dropdowns from API rates
 */
function populateDropdowns() {
  if (!ratesData || !ratesData.rates) return;
  const codes = Object.keys(ratesData.rates).sort();
  const options = codes.map((code) => `<option value="${code}">${code}</option>`).join('');

  fromSelect.innerHTML = options;
  toSelect.innerHTML = options;

  // Default: USD -> EUR
  const usdIdx = codes.indexOf('USD');
  const eurIdx = codes.indexOf('EUR');
  if (usdIdx !== -1) fromSelect.selectedIndex = usdIdx;
  if (eurIdx !== -1) toSelect.selectedIndex = eurIdx;
}

/**
 * Get country code for flag (fallback: first 2 chars of currency in lowercase)
 */
function getCountryCode(currencyCode) {
  const mapped = CURRENCY_TO_COUNTRY[currencyCode];
  if (mapped) return mapped;
  // Special cases
  if (currencyCode === 'NGN') return 'ng';
  return currencyCode.slice(0, 2).toLowerCase();
}

/**
 * Update flag placeholders next to dropdowns (using emoji or img)
 */
function updateFlags() {
  const fromCode = fromSelect.value;
  const toCode = toSelect.value;
  const countryFrom = getCountryCode(fromCode);
  const countryTo = getCountryCode(toCode);
  fromFlag.innerHTML = `<img src="https://flagcdn.com/w40/${countryFrom}.png" alt="" width="28" height="20">`;
  toFlag.innerHTML = `<img src="https://flagcdn.com/w40/${countryTo}.png" alt="" width="28" height="20">`;
}

/**
 * Convert amount from one currency to another
 * API rates are relative to USD: rate[code] = amount of that currency per 1 USD
 */
function convert() {
  if (!ratesData || !ratesData.rates) return;
  const amount = parseFloat(amountInput.value, 10);
  if (Number.isNaN(amount) || amount < 0) {
    resultValue.textContent = '—';
    resultDetail.textContent = '';
    return;
  }
  const from = fromSelect.value;
  const to = toSelect.value;
  const rateFrom = ratesData.rates[from];
  const rateTo = ratesData.rates[to];
  if (!rateFrom || !rateTo) {
    resultValue.textContent = '—';
    resultDetail.textContent = '';
    return;
  }
  // amount (in From) -> USD -> To
  const converted = (amount / rateFrom) * rateTo;
  const rate = rateTo / rateFrom;
  resultValue.textContent = formatResult(converted);
  resultDetail.textContent = `1 ${from} = ${formatResult(rate)} ${to}`;
}

/**
 * Format number for display (max 2 decimals for large numbers, more for small)
 */
function formatResult(num) {
  if (num >= 1000) return num.toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (num >= 1) return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (num >= 0.01) return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  return num.toLocaleString('en-US', { maximumFractionDigits: 6 });
}

/**
 * Swap From and To currencies
 */
function swapCurrencies() {
  if (!ratesData) return;
  const fromIdx = fromSelect.selectedIndex;
  const toIdx = toSelect.selectedIndex;
  fromSelect.selectedIndex = toIdx;
  toSelect.selectedIndex = fromIdx;
  updateFlags();
  convert();
}

// Event listeners
form.addEventListener('submit', (e) => {
  e.preventDefault();
  convert();
});

amountInput.addEventListener('input', convert);
amountInput.addEventListener('change', convert);
fromSelect.addEventListener('change', () => {
  updateFlags();
  convert();
});
toSelect.addEventListener('change', () => {
  updateFlags();
  convert();
});

swapBtn.addEventListener('click', swapCurrencies);
retryBtn.addEventListener('click', fetchRates);

// Initial load
fetchRates();
