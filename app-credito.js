/* ==========================================================================
   Lógica Interactiva de Validación HTML5 y Base de Datos Local
   Proyecto: Grupo Aduanero & Logístico Panamericano, C.A. (UNIPAP)
   ========================================================================== */

(() => {
  const STORAGE_KEY = "unipap_gp_credito_db_v1";

  const form = document.getElementById("credit-form");
  const feedbackEl = document.getElementById("form-feedback");
  const progressFill = document.getElementById("progress-fill");
  const progressText = document.getElementById("progress-text");
  const obsInput = document.getElementById("observaciones");
  const obsCounter = document.getElementById("obs-counter");

  const dbTbody = document.getElementById("db-tbody");
  const dbSearch = document.getElementById("db-search");
  const dbFilterStatus = document.getElementById("db-filter-status");
  const sqlPreview = document.getElementById("sql-preview");

  const kpiTotal = document.getElementById("kpi-total");
  const kpiMonto = document.getElementById("kpi-monto");
  const kpiAprobadas = document.getElementById("kpi-aprobadas");

  const SAMPLE_RECORDS = [
    {
      folio: "SOL-2026-0001",
      fecha_registro: "2026-12-01",
      tipo_gestion: "Solicitud de Crédito",
      tipo_persona: "Jurídica",
      rif: "J-30458192-7",
      razon_social: "Importadora Industrial Carabobo, C.A.",
      representante: "Carlos Mendoza",
      correo: "finanzas@indcarabobo.com.ve",
      telefono: "+58 414 4521098",
      sitio_web: "https://www.indcarabobo.com.ve",
      direccion: "Zona Industrial Castillito, Galpón 14, Valencia, Edo. Carabobo",
      servicio: "Importación Definitiva",
      aduana: "Puerto Cabello",
      monto_credito: 25000,
      plazo_dias: 30,
      moneda: "USD",
      fecha_embarque: "2026-12-18",
      banco: "Banesco",
      cuenta_ref: "0134008812",
      documentos: ["RIF Vigente", "Registro Mercantil", "Estados Financieros"],
      observaciones: "Importación mensual de 4 contenedores FCL de materia prima.",
      estado: "Aprobada"
    },
    {
      folio: "SOL-2026-0002",
      fecha_registro: "2026-12-05",
      tipo_gestion: "Nuevo Cliente",
      tipo_persona: "Jurídica",
      rif: "J-41209384-1",
      razon_social: "Agroexportadora del Centro, S.A.",
      representante: "María Fernanda Silva",
      correo: "operaciones@agrocentro.com",
      telefono: "+58 412 8893412",
      sitio_web: "",
      direccion: "Av. Bolívar Norte, Torre Empresarial Piso 6, Puerto Cabello",
      servicio: "Exportación",
      aduana: "Puerto Cabello",
      monto_credito: 12000,
      plazo_dias: 15,
      moneda: "Mixta",
      fecha_embarque: "2026-12-22",
      banco: "Mercantil",
      cuenta_ref: "0105442190",
      documentos: ["RIF Vigente", "Registro Mercantil"],
      observaciones: "Primer embarque de exportación agrícola hacia el Caribe.",
      estado: "En Revisión"
    }
  ];

  // Campos que participan en validación visual individual
  const validatedFields = Array.from(
    form.querySelectorAll("input:not([type='radio']):not([type='checkbox']), select, textarea")
  );
  const acceptTerms = document.getElementById("acepta_terminos");

  function loadDatabase() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        saveDatabase(SAMPLE_RECORDS);
        return [...SAMPLE_RECORDS];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveDatabase(records) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = String(text ?? "");
    return div.innerHTML;
  }

  function escapeSql(value) {
    return String(value ?? "").replace(/'/g, "''");
  }

  function formatCurrency(amount) {
    return "$" + Number(amount || 0).toLocaleString("en-US");
  }

  function getCustomErrorMessage(field) {
    const v = field.validity;
    if (v.valid) return "";
    if (v.valueMissing) return "Este campo es obligatorio.";
    if (v.typeMismatch) {
      if (field.type === "email") return "Ingrese un correo electrónico válido (ej: nombre@empresa.com).";
      if (field.type === "url") return "Ingrese una URL válida (ej: https://www.empresa.com).";
    }
    if (v.patternMismatch) return field.title || "El formato ingresado no coincide con el patrón requerido.";
    if (v.tooShort) return `Debe tener al menos ${field.minLength} caracteres.`;
    if (v.rangeUnderflow) return `El valor mínimo permitido es ${field.min}.`;
    if (v.rangeOverflow) return `El valor máximo permitido es ${field.max}.`;
    if (v.stepMismatch) return `Ingrese un múltiplo válido de ${field.step}.`;
    return field.validationMessage || "Valor inválido.";
  }

  function validateField(field, showSuccess = true) {
    const msgEl = document.getElementById(`msg-${field.id}`);
    const isRequired = field.hasAttribute("required");
    const hasValue = field.type === "checkbox" ? field.checked : field.value.trim() !== "";

    if (!isRequired && !hasValue) {
      field.classList.remove("is-valid", "is-invalid");
      if (msgEl) {
        msgEl.textContent = "";
        msgEl.classList.remove("valid");
      }
      return true;
    }

    if (field.checkValidity()) {
      field.classList.remove("is-invalid");
      if (showSuccess && field.type !== "checkbox") {
        field.classList.add("is-valid");
      }
      if (msgEl) {
        msgEl.textContent = showSuccess && field.type !== "checkbox" ? "✓ Válido" : "";
        msgEl.classList.add("valid");
      }
      return true;
    } else {
      field.classList.remove("is-valid");
      field.classList.add("is-invalid");
      if (msgEl) {
        msgEl.textContent = getCustomErrorMessage(field);
        msgEl.classList.remove("valid");
      }
      return false;
    }
  }

  function updateProgress() {
    const requiredControls = [
      ...validatedFields.filter((f) => f.hasAttribute("required")),
      acceptTerms
    ];
    const validCount = requiredControls.filter((f) => f.checkValidity()).length;
    const pct = Math.round((validCount / requiredControls.length) * 100);
    progressFill.style.width = `${pct}%`;
    progressText.textContent = `${pct}% completado (${validCount}/${requiredControls.length} requisitos)`;
  }

  function showFeedback(message, type) {
    feedbackEl.textContent = message;
    feedbackEl.className = `form-feedback show ${type}`;
  }

  function hideFeedback() {
    feedbackEl.className = "form-feedback";
    feedbackEl.textContent = "";
  }

  function generateFolio(records) {
    const maxNum = records.reduce((max, r) => {
      const match = String(r.folio || "").match(/(\d+)$/);
      return match ? Math.max(max, parseInt(match[1], 10)) : max;
    }, 0);
    return `SOL-2026-${String(maxNum + 1).padStart(4, "0")}`;
  }

  function renderTableAndSql() {
    const records = loadDatabase();
    const query = dbSearch.value.trim().toLowerCase();
    const statusFilter = dbFilterStatus.value;

    // KPIs globales
    kpiTotal.textContent = records.length;
    const totalMonto = records.reduce((sum, r) => sum + Number(r.monto_credito || 0), 0);
    kpiMonto.textContent = formatCurrency(totalMonto);
    kpiAprobadas.textContent = records.filter((r) => r.estado === "Aprobada").length;

    const filtered = records.filter((r) => {
      const matchesStatus = statusFilter === "Todos" || r.estado === statusFilter;
      const matchesQuery =
        !query ||
        r.folio.toLowerCase().includes(query) ||
        r.rif.toLowerCase().includes(query) ||
        r.razon_social.toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });

    if (filtered.length === 0) {
      dbTbody.innerHTML = `
        <tr>
          <td colspan="9" style="text-align:center; padding: 1.5rem; color: #64748b;">
            No hay registros que coincidan con el filtro actual.
          </td>
        </tr>
      `;
    } else {
      dbTbody.innerHTML = filtered
        .map((r) => {
          const badgeClass =
            r.estado === "Aprobada"
              ? "badge-aprobada"
              : r.estado === "En Revisión"
              ? "badge-revision"
              : "badge-pendiente";

          return `
            <tr>
              <td><strong>${escapeHtml(r.folio)}</strong><br><small>${escapeHtml(r.fecha_registro)}</small></td>
              <td>${escapeHtml(r.rif)}<br><small>${escapeHtml(r.tipo_persona)}</small></td>
              <td><strong>${escapeHtml(r.razon_social)}</strong><br><small>${escapeHtml(r.correo)}</small></td>
              <td>${escapeHtml(r.tipo_gestion)}</td>
              <td>${escapeHtml(r.servicio)}<br><small>${escapeHtml(r.aduana)}</small></td>
              <td><strong>${formatCurrency(r.monto_credito)}</strong><br><small>${escapeHtml(r.moneda)}</small></td>
              <td>${Number(r.plazo_dias) === 0 ? "Contado" : `${escapeHtml(r.plazo_dias)} días`}</td>
              <td><span class="badge ${badgeClass}">${escapeHtml(r.estado)}</span></td>
              <td>
                <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
                  <button type="button" class="btn btn-outline btn-sm" data-action="cycle" data-folio="${escapeHtml(r.folio)}" title="Cambiar estado">Estado</button>
                  <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-folio="${escapeHtml(r.folio)}" title="Eliminar registro">Eliminar</button>
                </div>
              </td>
            </tr>
          `;
        })
        .join("");
    }

    sqlPreview.textContent = buildSqlScript(records);
  }

  function buildSqlScript(records) {
    const ddl = `-- Esquema Relacional Consolidado (MySQL / PostgreSQL / SQLite)
CREATE TABLE IF NOT EXISTS clientes (
  rif VARCHAR(14) PRIMARY KEY,
  tipo_persona VARCHAR(20) NOT NULL,
  razon_social VARCHAR(120) NOT NULL,
  representante VARCHAR(80) NOT NULL,
  correo VARCHAR(120) NOT NULL,
  telefono VARCHAR(20) NOT NULL,
  sitio_web VARCHAR(150),
  direccion VARCHAR(200) NOT NULL
);

CREATE TABLE IF NOT EXISTS solicitudes_credito (
  folio VARCHAR(20) PRIMARY KEY,
  cliente_rif VARCHAR(14) NOT NULL REFERENCES clientes(rif),
  fecha_registro DATE NOT NULL,
  tipo_gestion VARCHAR(40) NOT NULL,
  servicio VARCHAR(60) NOT NULL,
  aduana VARCHAR(40) NOT NULL,
  monto_credito DECIMAL(12,2) NOT NULL CHECK (monto_credito BETWEEN 500 AND 250000),
  plazo_dias INT NOT NULL,
  moneda VARCHAR(10) NOT NULL,
  fecha_embarque DATE NOT NULL,
  banco VARCHAR(50) NOT NULL,
  estado VARCHAR(20) NOT NULL DEFAULT 'Pendiente'
);`;

    if (records.length === 0) {
      return `${ddl}\n\n-- Sin registros actualmente en la base de datos local.`;
    }

    const dml = records
      .map(
        (r) =>
          `INSERT INTO clientes (rif, tipo_persona, razon_social, representante, correo, telefono, sitio_web, direccion) VALUES ('${escapeSql(r.rif)}', '${escapeSql(r.tipo_persona)}', '${escapeSql(r.razon_social)}', '${escapeSql(r.representante)}', '${escapeSql(r.correo)}', '${escapeSql(r.telefono)}', '${escapeSql(r.sitio_web)}', '${escapeSql(r.direccion)}');\n` +
          `INSERT INTO solicitudes_credito (folio, cliente_rif, fecha_registro, tipo_gestion, servicio, aduana, monto_credito, plazo_dias, moneda, fecha_embarque, banco, estado) VALUES ('${escapeSql(r.folio)}', '${escapeSql(r.rif)}', '${escapeSql(r.fecha_registro)}', '${escapeSql(r.tipo_gestion)}', '${escapeSql(r.servicio)}', '${escapeSql(r.aduana)}', ${Number(r.monto_credito)}, ${Number(r.plazo_dias)}, '${escapeSql(r.moneda)}', '${escapeSql(r.fecha_embarque)}', '${escapeSql(r.banco)}', '${escapeSql(r.estado)}');`
      )
      .join("\n\n");

    return `${ddl}\n\n-- Sentencias DML generadas desde los registros capturados (${records.length})\n${dml}`;
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Eventos de validación en tiempo real
  validatedFields.forEach((field) => {
    field.addEventListener("input", () => {
      validateField(field);
      updateProgress();
      hideFeedback();
    });
    field.addEventListener("blur", () => {
      validateField(field);
      updateProgress();
    });
  });

  acceptTerms.addEventListener("change", () => {
    validateField(acceptTerms, false);
    updateProgress();
  });

  obsInput.addEventListener("input", () => {
    obsCounter.textContent = `${obsInput.value.length} / 400 caracteres`;
  });

  // Envío del formulario
  form.addEventListener("submit", (e) => {
    e.preventDefault();

    let firstInvalid = null;
    let allValid = true;

    [...validatedFields, acceptTerms].forEach((field) => {
      const ok = validateField(field);
      if (!ok && !firstInvalid) {
        firstInvalid = field;
        allValid = false;
      } else if (!ok) {
        allValid = false;
      }
    });

    if (!allValid) {
      showFeedback(
        "Por favor corrija los campos marcados en rojo antes de registrar la solicitud.",
        "error"
      );
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const records = loadDatabase();
    const folio = generateFolio(records);
    const docs = Array.from(form.querySelectorAll("input[name='documentos']:checked")).map(
      (cb) => cb.value
    );
    const tipoGestion =
      form.querySelector("input[name='tipo_gestion']:checked")?.value || "Nuevo Cliente";

    const newRecord = {
      folio,
      fecha_registro: new Date().toISOString().slice(0, 10),
      tipo_gestion: tipoGestion,
      tipo_persona: document.getElementById("tipo_persona").value,
      rif: document.getElementById("rif").value.trim().toUpperCase(),
      razon_social: document.getElementById("razon_social").value.trim(),
      representante: document.getElementById("representante").value.trim(),
      correo: document.getElementById("correo").value.trim(),
      telefono: document.getElementById("telefono").value.trim(),
      sitio_web: document.getElementById("sitio_web").value.trim(),
      direccion: document.getElementById("direccion").value.trim(),
      servicio: document.getElementById("servicio").value,
      aduana: document.getElementById("aduana").value,
      monto_credito: Number(document.getElementById("monto_credito").value),
      plazo_dias: Number(document.getElementById("plazo_dias").value),
      moneda: document.getElementById("moneda").value,
      fecha_embarque: document.getElementById("fecha_embarque").value,
      banco: document.getElementById("banco").value,
      cuenta_ref: document.getElementById("cuenta_ref").value.trim(),
      documentos: docs,
      observaciones: obsInput.value.trim(),
      estado: "Pendiente"
    };

    records.unshift(newRecord);
    saveDatabase(records);
    renderTableAndSql();

    form.reset();
    validatedFields.forEach((f) => f.classList.remove("is-valid", "is-invalid"));
    document.querySelectorAll(".validation-msg").forEach((m) => (m.textContent = ""));
    obsCounter.textContent = "0 / 400 caracteres";
    updateProgress();

    showFeedback(
      `Registro guardado exitosamente en la base de datos bajo el folio ${folio}.`,
      "success"
    );
  });

  form.addEventListener("reset", () => {
    setTimeout(() => {
      validatedFields.forEach((f) => f.classList.remove("is-valid", "is-invalid"));
      acceptTerms.classList.remove("is-invalid");
      document.querySelectorAll(".validation-msg").forEach((m) => (m.textContent = ""));
      obsCounter.textContent = "0 / 400 caracteres";
      updateProgress();
      hideFeedback();
    }, 0);
  });

  // Cargar ejemplo válido para pruebas rápidas
  document.getElementById("btn-fill-demo").addEventListener("click", () => {
    document.getElementById("tipo_persona").value = "Jurídica";
    document.getElementById("rif").value = "J-50192837-6";
    document.getElementById("razon_social").value = "Logística Marítima del Caribe, C.A.";
    document.getElementById("representante").value = "Luis Alejandro Torres";
    document.getElementById("correo").value = "credito@maritimacaribe.com";
    document.getElementById("telefono").value = "+58 424 7129088";
    document.getElementById("sitio_web").value = "https://www.maritimacaribe.com";
    document.getElementById("direccion").value = "Av. Bolívar, Edif. Aduana Sur, Piso 2, Puerto Cabello";
    document.getElementById("servicio").value = "Importación Definitiva";
    document.getElementById("aduana").value = "Puerto Cabello";
    document.getElementById("monto_credito").value = "18500";
    document.getElementById("plazo_dias").value = "30";
    document.getElementById("moneda").value = "USD";
    document.getElementById("fecha_embarque").value = "2026-12-28";
    document.getElementById("banco").value = "Banesco";
    document.getElementById("cuenta_ref").value = "0134998811";
    obsInput.value = "Cliente recurrente con 6 operaciones trimestrales en Puerto Cabello.";
    obsCounter.textContent = `${obsInput.value.length} / 400 caracteres`;
    acceptTerms.checked = true;

    [...validatedFields, acceptTerms].forEach((f) => validateField(f));
    updateProgress();
    hideFeedback();
  });

  // Filtros y acciones sobre la tabla de base de datos
  dbSearch.addEventListener("input", renderTableAndSql);
  dbFilterStatus.addEventListener("change", renderTableAndSql);

  dbTbody.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;

    const action = btn.dataset.action;
    const folio = btn.dataset.folio;
    let records = loadDatabase();

    if (action === "cycle") {
      const order = ["Pendiente", "En Revisión", "Aprobada"];
      records = records.map((r) => {
        if (r.folio !== folio) return r;
        const nextIdx = (order.indexOf(r.estado) + 1) % order.length;
        return { ...r, estado: order[nextIdx] };
      });
      saveDatabase(records);
      renderTableAndSql();
    } else if (action === "delete") {
      records = records.filter((r) => r.folio !== folio);
      saveDatabase(records);
      renderTableAndSql();
    }
  });

  document.getElementById("btn-seed-db").addEventListener("click", () => {
    saveDatabase(SAMPLE_RECORDS);
    renderTableAndSql();
  });

  document.getElementById("btn-clear-db").addEventListener("click", () => {
    saveDatabase([]);
    renderTableAndSql();
  });

  document.getElementById("btn-export-sql").addEventListener("click", () => {
    const sql = buildSqlScript(loadDatabase());
    downloadFile("base_datos_panamericano.sql", sql, "application/sql;charset=utf-8");
  });

  document.getElementById("btn-export-json").addEventListener("click", () => {
    const json = JSON.stringify(loadDatabase(), null, 2);
    downloadFile("clientes_credito_panamericano.json", json, "application/json;charset=utf-8");
  });

  document.getElementById("btn-export-csv").addEventListener("click", () => {
    const records = loadDatabase();
    const headers = [
      "folio",
      "fecha_registro",
      "tipo_gestion",
      "tipo_persona",
      "rif",
      "razon_social",
      "correo",
      "telefono",
      "servicio",
      "aduana",
      "monto_credito",
      "plazo_dias",
      "moneda",
      "estado"
    ];
    const csvRows = [
      headers.join(","),
      ...records.map((r) =>
        headers.map((h) => `"${String(r[h] ?? "").replace(/"/g, '""')}"`).join(",")
      )
    ];
    downloadFile("clientes_credito_panamericano.csv", csvRows.join("\n"), "text/csv;charset=utf-8");
  });

  // Inicialización
  updateProgress();
  renderTableAndSql();
})();
