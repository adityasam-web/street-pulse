(() => {
  const KEY = "streetpulse.reports.v1";
  const COLORS = { Low: "#2e9e5b", Medium: "#e0a100", High: "#d92d20" };
  let reports = load();
  let picked = null;      // {lat, lng} chosen for new report
  let pickMarker = null;

  const map = L.map("map").setView([18.5204, 73.8567], 13); // Pune default
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);
  const layer = L.layerGroup().addTo(map);

  const $ = id => document.getElementById(id);

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(reports)); }
    catch { alert("Storage full – try smaller photos or export and clear."); }
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function setPick(lat, lng) {
    picked = { lat, lng };
    if (pickMarker) pickMarker.setLatLng([lat, lng]);
    else pickMarker = L.marker([lat, lng], { opacity: 0.7 }).addTo(map);
    $("locHint").textContent = `Location set: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }

  map.on("click", e => setPick(e.latlng.lat, e.latlng.lng));

  $("locBtn").addEventListener("click", () => {
    if (!navigator.geolocation) return alert("Geolocation is not supported.");
    navigator.geolocation.getCurrentPosition(
      p => { setPick(p.coords.latitude, p.coords.longitude); map.setView([p.coords.latitude, p.coords.longitude], 16); },
      () => alert("Could not get your location. Click the map instead.")
    );
  });

  // Resize photo to keep localStorage small
  function readPhoto(file) {
    return new Promise(resolve => {
      if (!file) return resolve("");
      const img = new Image();
      const fr = new FileReader();
      fr.onload = () => { img.src = fr.result; };
      img.onload = () => {
        const max = 640, s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = img.width * s; c.height = img.height * s;
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.7));
      };
      img.onerror = () => resolve("");
      fr.readAsDataURL(file);
    });
  }

  $("reportForm").addEventListener("submit", async e => {
    e.preventDefault();
    if (!picked) return alert("Please click the map or use “My location” first.");
    const photo = await readPhoto($("photo").files[0]);
    reports.unshift({
      id: Date.now(),
      title: $("title").value.trim(),
      category: $("category").value,
      severity: $("severity").value,
      description: $("description").value.trim(),
      photo,
      lat: picked.lat, lng: picked.lng,
      status: "Open",
      votes: 0,
      created: new Date().toISOString()
    });
    save();
    e.target.reset();
    if (pickMarker) { map.removeLayer(pickMarker); pickMarker = null; }
    picked = null;
    $("locHint").textContent = "Report submitted. Click the map to set another spot.";
    render();
  });

  function filtered() {
    const c = $("fCategory").value, s = $("fStatus").value;
    return reports.filter(r => (!c || r.category === c) && (!s || r.status === s));
  }

  function render() {
    // category filter options
    const fc = $("fCategory");
    if (fc.options.length === 1) {
      [...$("category").options].forEach(o => fc.add(new Option(o.value, o.value)));
    }

    const list = filtered();
    layer.clearLayers();
    list.forEach(r => {
      L.circleMarker([r.lat, r.lng], {
        radius: 9, color: "#fff", weight: 2, fillColor: COLORS[r.severity], fillOpacity: 0.95
      }).addTo(layer).bindPopup(`<b>${esc(r.title)}</b><br>${esc(r.category)} · ${esc(r.severity)}<br>${esc(r.status)}`);
    });

    $("list").innerHTML = list.length ? "" : "<li>No reports yet. Click the map and submit one.</li>";
    list.forEach(r => {
      const li = document.createElement("li");
      li.innerHTML = `
        <h3>${esc(r.title)}</h3>
        <div class="meta">${esc(r.category)} · ${new Date(r.created).toLocaleString()}</div>
        <span class="badge sev-${r.severity}">${r.severity}</span>
        <span class="badge st-${r.status}">${r.status}</span>
        ${r.photo ? `<img src="${r.photo}" alt="">` : ""}
        ${r.description ? `<p>${esc(r.description)}</p>` : ""}
        <div class="actions">
          <button class="secondary" data-act="vote">👍 ${r.votes}</button>
          <button class="secondary" data-act="view">View</button>
          <select data-act="status">
            ${["Open", "In Progress", "Resolved"].map(s => `<option ${s === r.status ? "selected" : ""}>${s}</option>`).join("")}
          </select>
          <button class="danger" data-act="del">✕</button>
        </div>`;
      li.addEventListener("click", ev => {
        const act = ev.target.dataset.act;
        if (act === "vote") { r.votes++; save(); render(); }
        else if (act === "view") map.setView([r.lat, r.lng], 17);
        else if (act === "del" && confirm("Delete this report?")) { reports = reports.filter(x => x.id !== r.id); save(); render(); }
      });
      li.querySelector("select").addEventListener("change", ev => { r.status = ev.target.value; save(); render(); });
      $("list").appendChild(li);
    });

    const count = s => reports.filter(r => r.status === s).length;
    $("stats").innerHTML = [
      ["Total", reports.length], ["Open", count("Open")],
      ["In Progress", count("In Progress")], ["Resolved", count("Resolved")]
    ].map(([l, n]) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`).join("");
  }

  $("fCategory").addEventListener("change", render);
  $("fStatus").addEventListener("change", render);

  $("exportBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(reports, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "streetpulse-reports.json";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $("clearBtn").addEventListener("click", () => {
    if (reports.length && confirm("Delete ALL reports?")) { reports = []; save(); render(); }
  });

  render();
})();
