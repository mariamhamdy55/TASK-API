const API_KEY = "dcb42e8da2014f03ab0215500252810";
const DEFAULT_CITY = "Cairo";

const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const statusEl = document.getElementById("status");
const cardsRow = document.getElementById("cardsRow");
const locationRow = document.getElementById("locationRow");
const locationName = document.getElementById("locationName");
const lastUpdate = document.getElementById("lastUpdate");
const messageEl = document.getElementById("message");

const days = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const cache = new Map();

function setLoading(text = "Loading...") {
  if (statusEl) statusEl.textContent = text;
  if (messageEl) messageEl.innerHTML = `<div class="spinner-border" role="status"><span class="visually-hidden">Loading...</span></div>`;
}

function setMessage(html) {
  if (statusEl) statusEl.textContent = "";
  if (messageEl) messageEl.innerHTML = html || "";
}

function dateToWeekday(dateStr) {
  const d = new Date(dateStr);
  return days[d.getDay()];
}

function renderForecast(data) {
  if (!locationRow || !locationName || !lastUpdate || !cardsRow) return;
  locationRow.classList.remove("d-none");
  locationName.textContent = `${data.location.name}, ${data.location.country}`;
  lastUpdate.textContent = `Local time: ${data.location.localtime}`;
  cardsRow.innerHTML = "";
  data.forecast.forecastday.forEach(day => {
    const weekday = dateToWeekday(day.date);
    const iconUrl = day.day.condition.icon;
    const condition = day.day.condition.text;
    const max = day.day.maxtemp_c;
    const min = day.day.mintemp_c;
    const avg = day.day.avgtemp_c;
    const humidity = day.day.avghumidity;
    const wind = day.day.maxwind_kph;
    const col = document.createElement("div");
    col.className = "col-12 col-md-4";
    col.innerHTML = `
      <div class="card-weather h-100">
        <div class="d-flex align-items-center justify-content-between mb-2">
          <div>
            <h5 class="mb-0">${weekday}</h5>
            <small class="text-muted">${day.date}</small>
          </div>
          <img src="https:${iconUrl}" alt="${condition}" class="weather-icon">
        </div>
        <h3 class="mb-1">${avg}°C</h3>
        <p class="mb-1">${condition}</p>
        <small class="text-muted">Max: ${max}°C • Min: ${min}°C</small>
        <hr>
        <small class="d-block">Humidity: ${humidity}%</small>
        <small class="d-block">Wind: ${wind} kph</small>
      </div>
    `;
    cardsRow.appendChild(col);
  });
  setMessage("");
}

async function fetchForecast(query) {
  try {
    if (!query) return setMessage(`<div class="alert alert-warning">Please enter a city name.</div>`);
    const key = query.toLowerCase();
    if (cache.has(key)) {
      renderForecast(cache.get(key));
      return;
    }
    setLoading("Fetching weather...");
    const url = `https://api.weatherapi.com/v1/forecast.json?key=${API_KEY}&q=${encodeURIComponent(query)}&days=3&aqi=no&alerts=no`;
    const res = await fetch(url);
    const text = await res.text();
    if (!res.ok) {
      let msg = text;
      try { msg = JSON.parse(text).error?.message || text; } catch(e){}
      throw new Error(`HTTP ${res.status} — ${msg}`);
    }
    const data = JSON.parse(text);
    cache.set(key, data);
    renderForecast(data);
  } catch (err) {
    console.error(err);
    setMessage(`<div class="alert alert-danger">Error: ${err.message}</div>`);
  }
}

function debounce(fn, delay = 400) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), delay);
  };
}

const debouncedFetch = debounce(q => fetchForecast(q), 400);

function onSearch() {
  const q = searchInput?.value.trim();
  if (!q) {
    setMessage(`<div class="alert alert-warning">Please enter a city name.</div>`);
    return;
  }
  fetchForecast(q);
}

function tryGeolocation() {
  if (!navigator.geolocation) {
    fetchForecast(DEFAULT_CITY);
    return;
  }
  setLoading("Getting your location...");
  navigator.geolocation.getCurrentPosition(
    pos => {
      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;
      fetchForecast(`${lat},${lon}`);
    },
    () => {
      fetchForecast(DEFAULT_CITY);
    },
    { timeout: 8000 }
  );
}

if (searchBtn) searchBtn.addEventListener("click", onSearch);
if (searchInput) {
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") onSearch();
  });
  searchInput.addEventListener("input", (e) => {
    const q = e.target.value.trim();
    if (!q) { setMessage(""); return; }
    debouncedFetch(q);
  });
}

tryGeolocation();
