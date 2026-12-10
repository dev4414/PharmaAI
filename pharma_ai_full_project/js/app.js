// PharmaAI — Application State, UI Rendering & Event Controllers
// =========================================================================
    // 2. APPLICATION STATE
    // =========================================================================
    const state = {
      user: null,
      activeTab: 'problem',
      medicines: JSON.parse(JSON.stringify(INITIAL_MEDICINES)),
      formulas: JSON.parse(JSON.stringify(INITIAL_FORMULAS)),
      patientName: '',
      patientFolders: (() => {
        try {
          return JSON.parse(localStorage.getItem('pharmaai_patient_folders') || '{}');
        } catch (e) {
          return {};
        }
      })(),
      problem: {
        title: 'High Fever & Acute Body Pain',
        notes: 'Patient presents with 102°F fever, myalgia, and headache.',
        ageGroup: 'Adult',
        severity: 'Moderate',
        flags: {
          penicillin: false,
          gi: false,
          renal: false,
          hepatic: false
        }
      },
      selectedMedA: 'paracetamol',
      selectedMedB: 'ibuprofen',
      activeSeason: 'Winter',
      quickTargetSlot: 'B',
      history: [],
      chartInstance: null
    };

    // =========================================================================
    // 3. UTILITIES & TOASTS
    // =========================================================================
    function showToast(message, type = 'info') {
      const container = document.getElementById('toast-container');
      const colors = {
        success: 'bg-emerald-700 text-white border-emerald-800',
        warning: 'bg-amber-600 text-white border-amber-700',
        error: 'bg-rose-700 text-white border-rose-800',
        info: 'bg-slate-800 text-white border-slate-900'
      };
      const el = document.createElement('div');
      el.className = `pointer-events-auto px-4 py-3 rounded-xl shadow-lg border text-xs font-medium flex items-center justify-between gap-3 fade-in ${colors[type] || colors.info}`;
      el.innerHTML = `<span>${escapeHtml(message)}</span>`;
      container.appendChild(el);
      setTimeout(() => {
        el.remove();
      }, 3400);
    }

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function formatFormulaHtml(formula) {
      return escapeHtml(formula).replace(/(\d+)/g, '<sub>$1</sub>');
    }

    function addHistoryEntry(action, detail, verdictLabel = null) {
      state.history.unshift({
        id: 'h_' + Date.now(),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        action,
        problem: state.problem.title,
        detail,
        verdictLabel
      });
      if (state.history.length > 40) state.history.pop();
    }

// =========================================================================
    // 5. RENDERING FUNCTIONS
    // =========================================================================
    function persistPatientFolders() {
      try {
        localStorage.setItem('pharmaai_patient_folders', JSON.stringify(state.patientFolders));
      } catch (e) {}
    }

    function saveCurrentToPatientFolder(downloadFile = false) {
      const rawName = (document.getElementById('patient-name').value || state.patientName || '').trim();
      if (!rawName) {
        showToast('Please enter a Patient Name first to save their folder.', 'warning');
        document.getElementById('patient-name').focus();
        return null;
      }
      state.patientName = rawName;
      const key = rawName.toLowerCase();
      const medA = state.medicines.find(m => m.id === state.selectedMedA) || state.medicines[0];
      const medB = state.medicines.find(m => m.id === state.selectedMedB) || state.medicines[1];
      const ev = evaluateCombination(medA, medB, state.problem);

      const record = {
        patientName: rawName,
        updatedAt: new Date().toLocaleString(),
        problem: JSON.parse(JSON.stringify(state.problem)),
        medA: { id: medA.id, name: medA.name, formula: medA.formula, dose: medA.dose },
        medB: { id: medB.id, name: medB.name, formula: medB.formula, dose: medB.dose },
        verdict: { badge: ev.badge, score: ev.score, synergyType: ev.synergyType }
      };

      if (!state.patientFolders[key]) {
        state.patientFolders[key] = { patientName: rawName, records: [] };
      }
      state.patientFolders[key].patientName = rawName;
      state.patientFolders[key].latest = record;
      state.patientFolders[key].records.unshift(record);
      if (state.patientFolders[key].records.length > 20) state.patientFolders[key].records.pop();
      persistPatientFolders();

      if (downloadFile) {
        try {
          const safeFolder = rawName.replace(/[^a-z0-9_-]/gi, '_') || 'patient';
          const content = JSON.stringify(state.patientFolders[key], null, 2);
          const blob = new Blob([content], { type: 'application/json;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${safeFolder}_pharma_record.json`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
        } catch (err) {}
      }

      renderPatientFoldersUI();
      renderHeader();
      return record;
    }

    function renderPatientFoldersUI() {
      const datalist = document.getElementById('saved-patients-list');
      const listEl = document.getElementById('patient-folders-list');
      const countEl = document.getElementById('patient-folder-count');
      const folders = Object.values(state.patientFolders);

      datalist.innerHTML = folders.map(f => `<option value="${escapeHtml(f.patientName)}"></option>`).join('');
      countEl.textContent = `${folders.length} saved`;

      if (folders.length === 0) {
        listEl.innerHTML = `<div class="text-[11px] text-slate-400">No patient folders saved yet. Enter a Patient Name and save.</div>`;
      } else {
        listEl.innerHTML = folders.filter(f => f && f.patientName && f.latest && f.latest.medA && f.latest.medB).map(f => {
          const latest = f.latest;
          return `
            <div class="p-2 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="font-semibold text-slate-800 truncate">${escapeHtml(f.patientName)}</div>
                <div class="text-[10px] text-slate-500 truncate">${escapeHtml(latest.medA.name)} + ${escapeHtml(latest.medB.name)}</div>
              </div>
              <button type="button" data-load-patient="${escapeHtml(f.patientName)}" class="load-patient-folder-btn px-2 py-1 rounded bg-teal-50 hover:bg-teal-700 hover:text-white text-teal-700 text-[11px] font-semibold shrink-0 transition">
                Load
              </button>
            </div>
          `;
        }).join('');

        listEl.querySelectorAll('.load-patient-folder-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const pName = btn.dataset.loadPatient;
            document.getElementById('patient-name').value = pName;
            state.patientName = pName;
            checkAndShowPreviousPatientMeds(pName, true);
          });
        });
      }
      checkAndShowPreviousPatientMeds(document.getElementById('patient-name').value || state.patientName, false);
    }

    function checkAndShowPreviousPatientMeds(rawName, autoApply = false) {
      const box = document.getElementById('patient-previous-meds-box');
      const key = (rawName || '').trim().toLowerCase();
      const folder = key ? state.patientFolders[key] : null;

      if (!folder || !folder.latest || !folder.latest.medA || !folder.latest.medB || !folder.latest.problem) {
        box.classList.add('hidden');
        box.innerHTML = '';
        return;
      }

      const prev = folder.latest;
      box.classList.remove('hidden');
      box.innerHTML = `
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div class="font-bold text-teal-900 flex items-center gap-1.5">
              <i data-lucide="history" class="w-3.5 h-3.5"></i>
              Previous Medicines Given to ${escapeHtml(folder.patientName)}
            </div>
            <div class="text-teal-800 mt-1">
              <strong>Medicines:</strong> ${escapeHtml(prev.medA.name)} (${formatFormulaHtml(prev.medA.formula)}) + ${escapeHtml(prev.medB.name)} (${formatFormulaHtml(prev.medB.formula)})
            </div>
            <div class="text-teal-700 text-[11px] mt-0.5">
              <strong>Previous Problem:</strong> ${escapeHtml(prev.problem.title)} • <strong>Saved:</strong> ${escapeHtml(prev.updatedAt)}
            </div>
          </div>
          <button id="recall-prev-meds-btn" type="button" class="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-[11px] font-semibold shrink-0 transition">
            Load Previous Problem &amp; Medicines
          </button>
        </div>
      `;

      const applyPrev = () => {
        document.getElementById('problem-title').value = prev.problem.title;
        document.getElementById('problem-notes').value = prev.problem.notes || '';
        document.getElementById('patient-age-group').value = prev.problem.ageGroup || 'Adult';
        document.getElementById('problem-severity').value = prev.problem.severity || 'Moderate';
        document.getElementById('flag-penicillin').checked = !!prev.problem.flags?.penicillin;
        document.getElementById('flag-gi').checked = !!prev.problem.flags?.gi;
        document.getElementById('flag-renal').checked = !!prev.problem.flags?.renal;
        document.getElementById('flag-hepatic').checked = !!prev.problem.flags?.hepatic;
        if (state.medicines.some(m => m.id === prev.medA.id)) state.selectedMedA = prev.medA.id;
        if (state.medicines.some(m => m.id === prev.medB.id)) state.selectedMedB = prev.medB.id;
        state.problem = JSON.parse(JSON.stringify(prev.problem));
        state.patientName = folder.patientName;
        renderAll();
        showToast(`Loaded previous medicines & problem for ${folder.patientName}.`, 'success');
      };

      document.getElementById('recall-prev-meds-btn').addEventListener('click', applyPrev);
      if (autoApply) applyPrev();
      if (window.lucide) lucide.createIcons();
    }

    function renderAll() {
      renderHeader();
      renderProblemPresets();
      renderProblemRecommendations();
      renderPatientFoldersUI();
      populateMedicineSelects();
      renderComparison();
      renderDatabase();
      renderFormulas();
      renderHistory();
      if (window.lucide) lucide.createIcons();
    }

    function renderHeader() {
      const pName = (state.patientName || '').trim();
      document.getElementById('header-patient-text').textContent = pName || 'Walk-in Patient';
      document.getElementById('header-problem-text').textContent = state.problem.title;
      document.getElementById('compare-active-problem-label').textContent = pName
        ? `${state.problem.title} (Patient: ${pName})`
        : state.problem.title;
      if (state.user) {
        document.getElementById('user-display-name').textContent = state.user.name;
        document.getElementById('user-display-role').textContent = state.user.role;
      }
    }

    function renderProblemPresets() {
      const container = document.getElementById('problem-presets');
      container.innerHTML = '';
      PROBLEM_PRESETS.forEach(p => {
        const isActive = state.problem.title.toLowerCase() === p.title.toLowerCase();
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `px-3 py-1.5 rounded-full text-xs font-medium border transition ${
          isActive
            ? 'bg-teal-700 text-white border-teal-700'
            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
        }`;
        btn.textContent = p.title;
        btn.addEventListener('click', () => {
          document.getElementById('problem-title').value = p.title;
          document.getElementById('problem-notes').value = p.notes;
          document.getElementById('problem-severity').value = p.severity;
          document.getElementById('patient-age-group').value = p.ageGroup;
          applyProblemUpdate('Preset selected');
        });
        container.appendChild(btn);
      });
    }

    function renderProblemRecommendations() {
      const container = document.getElementById('problem-recommendations');
      const scored = [];
      for (let i = 0; i < state.medicines.length; i++) {
        for (let j = i + 1; j < state.medicines.length; j++) {
          const mA = state.medicines[i];
          const mB = state.medicines[j];
          const ev = evaluateCombination(mA, mB, state.problem);
          if (ev.relA > 0 || ev.relB > 0) {
            scored.push({ mA, mB, ev });
          }
        }
      }
      scored.sort((a, b) => b.ev.score - a.ev.score);
      const top3 = scored.slice(0, 3);

      container.innerHTML = '';
      if (top3.length === 0) {
        container.innerHTML = `<div class="text-xs text-slate-500 p-3 bg-slate-50 rounded-lg">No exact keyword match yet. Try selecting medicines manually in the Comparator or adding a medicine in the Database.</div>`;
        return;
      }

      top3.forEach(({ mA, mB, ev }) => {
        const badgeColor = ev.status === 'correct'
          ? 'bg-emerald-100 text-emerald-800'
          : ev.status === 'caution'
          ? 'bg-amber-100 text-amber-800'
          : 'bg-rose-100 text-rose-800';
        const card = document.createElement('div');
        card.className = 'p-3.5 rounded-xl border border-slate-200 hover:border-teal-400 transition bg-slate-50/60';
        card.innerHTML = `
          <div class="flex items-center justify-between gap-2 mb-1.5">
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${badgeColor}">${ev.score}% Match</span>
            <span class="text-[11px] font-mono text-slate-500">${escapeHtml(mA.formula)} + ${escapeHtml(mB.formula)}</span>
          </div>
          <div class="text-xs font-bold text-slate-900 mb-1">${escapeHtml(mA.name)} + ${escapeHtml(mB.name)}</div>
          <div class="text-[11px] text-slate-600 mb-2.5">${escapeHtml(ev.synergyType)}</div>
          <button type="button" class="load-rec-btn w-full py-1.5 px-3 rounded-lg bg-white hover:bg-teal-700 hover:text-white border border-slate-200 text-xs font-semibold text-teal-700 transition">
            Compare This Pair
          </button>
        `;
        card.querySelector('.load-rec-btn').addEventListener('click', () => {
          state.selectedMedA = mA.id;
          state.selectedMedB = mB.id;
          switchTab('compare');
          renderComparison();
        });
        container.appendChild(card);
      });
    }

    function populateMedicineSelects() {
      const selA = document.getElementById('select-med-a');
      const selB = document.getElementById('select-med-b');
      const formulaFilter = document.getElementById('formula-med-filter');
      const classFilter = document.getElementById('db-class-filter');

      const optsHtml = state.medicines
        .map(m => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)} (${escapeHtml(m.formula)})</option>`)
        .join('');

      selA.innerHTML = optsHtml;
      selB.innerHTML = optsHtml;
      if (state.medicines.some(m => m.id === state.selectedMedA)) selA.value = state.selectedMedA;
      if (state.medicines.some(m => m.id === state.selectedMedB)) selB.value = state.selectedMedB;

      const prevFormulaFilter = formulaFilter.value || 'ALL';
      formulaFilter.innerHTML = `<option value="ALL">Show All Combination Formulas</option>` +
        state.medicines.map(m => `<option value="${escapeHtml(m.id)}">Occurs with: ${escapeHtml(m.name)} (${escapeHtml(m.formula)})</option>`).join('');
      if ([...formulaFilter.options].some(o => o.value === prevFormulaFilter)) formulaFilter.value = prevFormulaFilter;

      const classes = [...new Set(state.medicines.map(m => m.drugClass))].sort();
      const prevClassFilter = classFilter.value || 'ALL';
      classFilter.innerHTML = `<option value="ALL">All Drug Classes</option>` +
        classes.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
      if ([...classFilter.options].some(o => o.value === prevClassFilter)) classFilter.value = prevClassFilter;
    }

function renderSeasonalAndQuickMedicines() {
      const grid = document.getElementById('seasonal-medicines-grid');
      const quickBar = document.getElementById('quick-other-medicines');
      if (!grid || !quickBar) return;

      const list = SEASONAL_MEDICINES[state.activeSeason] || SEASONAL_MEDICINES.Winter;
      grid.innerHTML = '';

      list.forEach(item => {
        const med = state.medicines.find(m => m.id === item.id);
        if (!med) return;
        const suit = evaluateSingleMedicineSuitability(med, state.problem);
        const cardStyle = suit.isOkay
          ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
          : 'bg-rose-50 border-rose-300 text-rose-950';
        const pillStyle = suit.isOkay
          ? 'bg-emerald-600 text-white'
          : 'bg-rose-600 text-white';

        const card = document.createElement('div');
        card.className = `p-3.5 rounded-xl border ${cardStyle} flex flex-col justify-between gap-2.5`;
        card.innerHTML = `
          <div>
            <div class="flex items-center justify-between gap-2 mb-1">
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${pillStyle}">${escapeHtml(suit.label)}</span>
              <span class="text-[11px] font-mono font-semibold opacity-80">${formatFormulaHtml(med.formula)}</span>
            </div>
            <div class="text-xs font-bold">${escapeHtml(med.name)}</div>
            <div class="text-[11px] opacity-85 mt-0.5">${escapeHtml(item.seasonReason)}</div>
            <div class="text-[11px] font-medium mt-1">${escapeHtml(suit.reason)}</div>
          </div>
          <div class="flex items-center gap-1.5 pt-1">
            <button type="button" class="open-med-a-btn flex-1 py-1.5 px-2 rounded-lg bg-white/90 hover:bg-white border border-black/10 text-[11px] font-semibold text-slate-800 transition">
              Open as Med A
            </button>
            <button type="button" class="open-med-b-btn flex-1 py-1.5 px-2 rounded-lg bg-white/90 hover:bg-white border border-black/10 text-[11px] font-semibold text-slate-800 transition">
              Open as Med B
            </button>
          </div>
        `;
        card.querySelector('.open-med-a-btn').addEventListener('click', () => {
          state.selectedMedA = med.id;
          populateMedicineSelects();
          renderComparison();
          showToast(`Opened ${med.name} as Medicine A.`, 'info');
        });
        card.querySelector('.open-med-b-btn').addEventListener('click', () => {
          state.selectedMedB = med.id;
          populateMedicineSelects();
          renderComparison();
          showToast(`Opened ${med.name} as Medicine B.`, 'info');
        });
        grid.appendChild(card);
      });

      quickBar.innerHTML = '';
      state.medicines.forEach(med => {
        const suit = evaluateSingleMedicineSuitability(med, state.problem);
        const isSelected = med.id === state.selectedMedA || med.id === state.selectedMedB;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1.5 transition ${
          isSelected
            ? 'ring-2 ring-teal-600 bg-slate-900 text-white border-slate-900'
            : suit.isOkay
            ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-200'
            : 'bg-rose-50 hover:bg-rose-100 text-rose-900 border-rose-200'
        }`;
        const dotColor = suit.isOkay ? 'bg-emerald-500' : 'bg-rose-500';
        btn.innerHTML = `<span class="w-2 h-2 rounded-full ${dotColor} shrink-0"></span><span>${escapeHtml(med.name.split(' ')[0])}</span>`;
        btn.title = `${med.name} (${med.formula}) — ${suit.label}: ${suit.reason}`;
        btn.addEventListener('click', () => {
          if (state.quickTargetSlot === 'A') state.selectedMedA = med.id;
          else state.selectedMedB = med.id;
          populateMedicineSelects();
          renderComparison();
          showToast(`Opened ${med.name} in Medicine ${state.quickTargetSlot}.`, 'info');
        });
        quickBar.appendChild(btn);
      });
    }

function renderComparison() {
      const medA = state.medicines.find(m => m.id === state.selectedMedA) || state.medicines[0];
      const medB = state.medicines.find(m => m.id === state.selectedMedB) || state.medicines[1] || state.medicines[0];
      if (!medA || !medB) return;

      document.getElementById('med-a-quick-meta').innerHTML = `
        <span class="px-2 py-0.5 rounded bg-teal-50 text-teal-800 font-mono font-semibold">${formatFormulaHtml(medA.formula)}</span>
        <span>${escapeHtml(medA.drugClass)}</span>
      `;
      document.getElementById('med-b-quick-meta').innerHTML = `
        <span class="px-2 py-0.5 rounded bg-cyan-50 text-cyan-800 font-mono font-semibold">${formatFormulaHtml(medB.formula)}</span>
        <span>${escapeHtml(medB.drugClass)}</span>
      `;

      const ev = evaluateCombination(medA, medB, state.problem);
      const banner = document.getElementById('verdict-banner');
      const styles = {
        correct: 'bg-emerald-50 border-emerald-200 text-emerald-950',
        caution: 'bg-amber-50 border-amber-200 text-amber-950',
        danger: 'bg-rose-50 border-rose-200 text-rose-950'
      };
      const iconNames = {
        correct: 'check-circle-2',
        caution: 'alert-triangle',
        danger: 'shield-alert'
      };
      const pillStyles = {
        correct: 'bg-emerald-600 text-white',
        caution: 'bg-amber-600 text-white',
        danger: 'bg-rose-600 text-white'
      };

      banner.className = `rounded-xl border p-5 sm:p-6 shadow-sm transition-all ${styles[ev.status]}`;

      let swapHtml = '';
      if (ev.swapRecommendation) {
        const altMed = state.medicines.find(m => m.id === ev.swapRecommendation.targetMedId);
        if (altMed) {
          swapHtml = `
            <div class="mt-4 pt-3.5 border-t border-black/10 flex flex-wrap items-center justify-between gap-3">
              <div class="text-xs">
                <span class="font-bold">AI Change Recommendation:</span>
                Replace Medicine ${ev.swapRecommendation.slot} with <strong>${escapeHtml(altMed.name)}</strong> (${formatFormulaHtml(altMed.formula)}) — ${escapeHtml(ev.swapRecommendation.reason)}
              </div>
              <button id="apply-swap-btn" type="button" class="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition shrink-0">
                Apply Recommended Change
              </button>
            </div>
          `;
        }
      }

      banner.innerHTML = `
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="flex items-start gap-3.5">
            <div class="p-2.5 rounded-xl ${pillStyles[ev.status]} shrink-0">
              <i data-lucide="${iconNames[ev.status]}" class="w-5 h-5"></i>
            </div>
            <div>
              <div class="flex flex-wrap items-center gap-2 mb-1">
                <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide ${pillStyles[ev.status]}">${escapeHtml(ev.badge)}</span>
                <span class="text-xs font-semibold opacity-80">Synergy: ${escapeHtml(ev.synergyType)}</span>
              </div>
              <p class="text-sm leading-relaxed mt-1">${escapeHtml(ev.explanation)}</p>
            </div>
          </div>
          <div class="text-right shrink-0">
            <div class="text-2xl sm:text-3xl font-extrabold">${ev.score}%</div>
            <div class="text-[11px] font-semibold uppercase tracking-wider opacity-75">AI Suitability</div>
          </div>
        </div>
        ${swapHtml}
      `;

      const swapBtn = document.getElementById('apply-swap-btn');
      if (swapBtn && ev.swapRecommendation) {
        swapBtn.addEventListener('click', () => {
          if (ev.swapRecommendation.slot === 'A') state.selectedMedA = ev.swapRecommendation.targetMedId;
          else state.selectedMedB = ev.swapRecommendation.targetMedId;
          populateMedicineSelects();
          renderComparison();
          addHistoryEntry('Medicine Changed', `Applied AI swap for "${state.problem.title}"`);
          renderHistory();
          showToast('Updated combination based on AI recommendation.', 'success');
        });
      }

      document.getElementById('th-med-a').textContent = medA.name;
      document.getElementById('th-med-b').textContent = medB.name;
      document.getElementById('synergy-type-pill').textContent = ev.synergyType;

      const rows = [
        ['Chemical Formula', `<span class="font-mono font-bold text-teal-800">${formatFormulaHtml(medA.formula)}</span>`, `<span class="font-mono font-bold text-cyan-800">${formatFormulaHtml(medB.formula)}</span>`],
        ['Drug Class', escapeHtml(medA.drugClass), escapeHtml(medB.drugClass)],
        ['Mechanism of Action', escapeHtml(medA.mechanism), escapeHtml(medB.mechanism)],
        ['Standard Dose', escapeHtml(medA.dose), escapeHtml(medB.dose)],
        ['Problem Match', ev.relA > 0 ? '<span class="text-emerald-700 font-semibold">Direct Match</span>' : '<span class="text-amber-700 font-semibold">Low / Indirect</span>', ev.relB > 0 ? '<span class="text-emerald-700 font-semibold">Direct Match</span>' : '<span class="text-amber-700 font-semibold">Low / Indirect</span>'],
        ['Key Side Effects', escapeHtml(medA.sideEffects), escapeHtml(medB.sideEffects)],
        ['Contraindications', escapeHtml(medA.contraText), escapeHtml(medB.contraText)]
      ];

      document.getElementById('comparison-table-body').innerHTML = rows.map(([label, valA, valB]) => `
        <tr class="hover:bg-slate-50/80">
          <td class="px-4 py-3 font-semibold text-slate-700 bg-slate-50/40">${label}</td>
          <td class="px-4 py-3 text-slate-700">${valA}</td>
          <td class="px-4 py-3 text-slate-700">${valB}</td>
        </tr>
      `).join('');

      document.getElementById('combined-formula-box').innerHTML = `
        <div class="font-semibold text-slate-800 mb-1">Combined Molecular Formula</div>
        <div class="font-mono text-sm font-bold text-teal-800">${formatFormulaHtml(medA.formula)} + ${formatFormulaHtml(medB.formula)}</div>
        <div class="text-[11px] text-slate-500 mt-1">Target Problem: ${escapeHtml(state.problem.title)} (${escapeHtml(state.problem.severity)})</div>
      `;

      renderSeasonalAndQuickMedicines();
      renderComparisonChart(medA, medB, ev);
      if (window.lucide) lucide.createIcons();
    }

    function renderComparisonChart(medA, medB, ev) {
      try {
      const canvas = document.getElementById('comparison-chart');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (state.chartInstance) {
        state.chartInstance.destroy();
      }
      const effA = Math.min(100, medA.scores.efficacy + (ev.relA > 0 ? 5 : -20));
      const effB = Math.min(100, medB.scores.efficacy + (ev.relB > 0 ? 5 : -20));
      const combSafety = Math.round((medA.scores.safety + medB.scores.safety + ev.interactionSafetyScore) / 3);

      state.chartInstance = new Chart(ctx, {
        type: 'radar',
        data: {
          labels: ['Problem Efficacy', 'Safety Profile', 'Onset Speed', 'Interaction Safety', 'Formula Stability'],
          datasets: [
            {
              label: medA.name.split(' ')[0],
              data: [effA, medA.scores.safety, medA.scores.onset, ev.interactionSafetyScore, medA.scores.stability],
              borderColor: '#0f766e',
              backgroundColor: 'rgba(15, 118, 110, 0.16)',
              pointBackgroundColor: '#0f766e',
              borderWidth: 2
            },
            {
              label: medB.name.split(' ')[0],
              data: [effB, medB.scores.safety, medB.scores.onset, ev.interactionSafetyScore, medB.scores.stability],
              borderColor: '#0284c7',
              backgroundColor: 'rgba(2, 132, 199, 0.16)',
              pointBackgroundColor: '#0284c7',
              borderWidth: 2
            },
            {
              label: 'Combined Pair',
              data: [ev.score, combSafety, Math.round((medA.scores.onset + medB.scores.onset) / 2), ev.interactionSafetyScore, Math.round((medA.scores.stability + medB.scores.stability) / 2)],
              borderColor: '#f59e0b',
              backgroundColor: 'rgba(245, 158, 11, 0.08)',
              borderDash: [4, 4],
              borderWidth: 2
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            r: {
              min: 0,
              max: 100,
              ticks: { stepSize: 25, backdropColor: 'transparent', font: { size: 10 } },
              pointLabels: { font: { size: 11, weight: '600' } }
            }
          },
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } }
          }
        }
      });
      } catch (err) {}
    }

    function renderDatabase() {
      const q = (document.getElementById('db-search-input').value || '').toLowerCase().trim();
      const cls = document.getElementById('db-class-filter').value;
      const tbody = document.getElementById('db-table-body');

      const filtered = state.medicines.filter(m => {
        const matchClass = cls === 'ALL' || m.drugClass === cls;
        const matchSearch = !q ||
          m.name.toLowerCase().includes(q) ||
          m.formula.toLowerCase().includes(q) ||
          m.drugClass.toLowerCase().includes(q) ||
          m.indications.some(i => i.toLowerCase().includes(q));
        return matchClass && matchSearch;
      });

      if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="px-4 py-8 text-center text-slate-500 text-xs">No medicines match your search criteria.</td></tr>`;
        return;
      }

      tbody.innerHTML = '';
      filtered.forEach(m => {
        const occurrenceCount = state.formulas.filter(f => f.medA === m.id || f.medB === m.id).length;
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-slate-50/80 transition';
        tr.innerHTML = `
          <td class="px-4 py-3 font-semibold text-slate-900">${escapeHtml(m.name)}</td>
          <td class="px-4 py-3 font-mono font-bold text-teal-700">${formatFormulaHtml(m.formula)}</td>
          <td class="px-4 py-3 text-slate-600">${escapeHtml(m.drugClass)}</td>
          <td class="px-4 py-3 text-slate-600 max-w-xs">${escapeHtml(m.indications.join(', '))}</td>
          <td class="px-4 py-3 text-slate-600">${escapeHtml(m.dose)}</td>
          <td class="px-4 py-3 text-center">
            <button type="button" class="occ-link-btn inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 transition">
              <span>${occurrenceCount} formula${occurrenceCount === 1 ? '' : 's'}</span>
            </button>
          </td>
          <td class="px-4 py-3 text-right whitespace-nowrap">
            <button type="button" class="edit-med-btn px-2 py-1 rounded text-xs font-semibold text-slate-600 hover:bg-slate-100 mr-1">Edit</button>
            <button type="button" class="del-med-btn px-2 py-1 rounded text-xs font-semibold text-rose-600 hover:bg-rose-50">Delete</button>
          </td>
        `;

        tr.querySelector('.occ-link-btn').addEventListener('click', () => {
          document.getElementById('formula-med-filter').value = m.id;
          switchTab('formulas');
          renderFormulas();
        });
        tr.querySelector('.edit-med-btn').addEventListener('click', () => openMedicineModal(m));
        tr.querySelector('.del-med-btn').addEventListener('click', () => {
          if (state.medicines.length <= 2) {
            showToast('At least 2 medicines must remain in the database for comparison.', 'warning');
            return;
          }
          state.medicines = state.medicines.filter(item => item.id !== m.id);
          state.formulas = state.formulas.filter(f => f.medA !== m.id && f.medB !== m.id);
          if (state.selectedMedA === m.id) state.selectedMedA = state.medicines[0].id;
          if (state.selectedMedB === m.id) state.selectedMedB = state.medicines[1].id;
          renderAll();
          showToast(`Removed ${m.name} from database.`, 'info');
        });
        tbody.appendChild(tr);
      });
    }

    function renderFormulas() {
      const filterId = document.getElementById('formula-med-filter').value || 'ALL';
      const grid = document.getElementById('formulas-grid');
      const list = filterId === 'ALL'
        ? state.formulas
        : state.formulas.filter(f => f.medA === filterId || f.medB === filterId);

      grid.innerHTML = '';
      if (list.length === 0) {
        grid.innerHTML = `<div class="col-span-full p-8 text-center text-slate-500 text-xs bg-slate-50 rounded-xl border border-slate-200">No saved combination formulas include this medicine yet. Create one in the Comparator!</div>`;
        return;
      }

      list.forEach(f => {
        const mA = state.medicines.find(m => m.id === f.medA);
        const mB = state.medicines.find(m => m.id === f.medB);
        if (!mA || !mB) return;

        const card = document.createElement('div');
        card.className = 'p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between space-y-3 hover:border-teal-400 transition';
        card.innerHTML = `
          <div>
            <div class="flex items-center justify-between gap-2 mb-2">
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800">${escapeHtml(f.synergyType)}</span>
              <span class="text-[11px] font-mono font-bold text-slate-700">${formatFormulaHtml(mA.formula)} + ${formatFormulaHtml(mB.formula)}</span>
            </div>
            <h3 class="text-sm font-bold text-slate-900 mb-1">${escapeHtml(f.name)}</h3>
            <div class="text-xs font-semibold text-teal-700 mb-1.5">${escapeHtml(mA.name)} + ${escapeHtml(mB.name)}</div>
            <p class="text-xs text-slate-600 mb-2"><strong>Target Problem:</strong> ${escapeHtml(f.problem)}</p>
            <p class="text-[11px] text-slate-500 leading-relaxed">${escapeHtml(f.notes)}</p>
          </div>
          <button type="button" class="load-formula-btn w-full py-2 px-3 rounded-lg bg-white hover:bg-teal-700 hover:text-white border border-slate-200 text-xs font-semibold text-teal-700 transition">
            Load into Two-Medicine Comparator
          </button>
        `;
        card.querySelector('.load-formula-btn').addEventListener('click', () => {
          state.selectedMedA = mA.id;
          state.selectedMedB = mB.id;
          switchTab('compare');
          renderComparison();
          showToast(`Loaded ${f.name} into Comparator.`, 'info');
        });
        grid.appendChild(card);
      });
    }

    function renderHistory() {
      const container = document.getElementById('history-list');
      if (state.history.length === 0) {
        container.innerHTML = `<div class="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">No evaluations logged yet. Update a clinical problem or compare two medicines to record activity.</div>`;
        return;
      }
      container.innerHTML = state.history.map(h => `
        <div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <span class="font-bold text-slate-900">${escapeHtml(h.action)}</span>
            <span class="text-slate-400 mx-1.5">•</span>
            <span class="text-teal-700 font-semibold">${escapeHtml(h.problem)}</span>
            <div class="text-slate-600 mt-0.5">${escapeHtml(h.detail)}</div>
          </div>
          <div class="text-right shrink-0">
            ${h.verdictLabel ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-800 mr-2">${escapeHtml(h.verdictLabel)}</span>` : ''}
            <span class="text-slate-400 font-mono">${escapeHtml(h.time)}</span>
          </div>
        </div>
      `).join('');
    }

    // =========================================================================
    // 6. EVENT HANDLERS & WORKFLOWS
    // =========================================================================
    function switchTab(tabName) {
      state.activeTab = tabName;
      document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
      });
      document.querySelectorAll('.tab-panel').forEach(panel => {
        panel.classList.toggle('hidden', panel.id !== `tab-${tabName}`);
      });
      if (tabName === 'compare') renderComparison();
      if (tabName === 'database') renderDatabase();
      if (tabName === 'formulas') renderFormulas();
      if (tabName === 'history') renderHistory();
    }

    function applyProblemUpdate(sourceLabel = 'Problem Updated') {
      state.patientName = (document.getElementById('patient-name').value || '').trim();
      state.problem.title = document.getElementById('problem-title').value.trim() || 'General Clinical Condition';
      state.problem.notes = document.getElementById('problem-notes').value.trim();
      state.problem.ageGroup = document.getElementById('patient-age-group').value;
      state.problem.severity = document.getElementById('problem-severity').value;
      state.problem.flags = {
        penicillin: document.getElementById('flag-penicillin').checked,
        gi: document.getElementById('flag-gi').checked,
        renal: document.getElementById('flag-renal').checked,
        hepatic: document.getElementById('flag-hepatic').checked
      };
      document.getElementById('problem-modified-badge').classList.add('hidden');
      if (state.patientName) {
        saveCurrentToPatientFolder(false);
      }
      addHistoryEntry(sourceLabel, `${state.patientName ? 'Patient: ' + state.patientName + ' | ' : ''}Severity: ${state.problem.severity}, Age: ${state.problem.ageGroup}`);
      renderAll();
      showToast('Clinical problem updated & AI recommendations refreshed.', 'success');
    }

    function openMedicineModal(med = null) {
      document.getElementById('med-modal-title').textContent = med ? `Edit ${med.name}` : 'Add New Medicine';
      document.getElementById('med-edit-id').value = med ? med.id : '';
      document.getElementById('med-name').value = med ? med.name : '';
      document.getElementById('med-formula').value = med ? med.formula : '';
      document.getElementById('med-class').value = med ? med.drugClass : '';
      document.getElementById('med-dose').value = med ? med.dose : '';
      document.getElementById('med-indications').value = med ? med.indications.join(', ') : '';
      document.getElementById('med-mechanism').value = med ? med.mechanism : '';
      document.getElementById('med-side-effects').value = med ? med.sideEffects : '';
      document.getElementById('med-contra').value = med ? med.contraText : '';
      document.getElementById('med-modal').classList.remove('hidden');
    }

    function closeMedicineModal() {
      document.getElementById('med-modal').classList.add('hidden');
    }

    function loginUser(name, email, role) {
      state.user = { name, email, role };
      try {
        localStorage.setItem('pharmaai_session', JSON.stringify(state.user));
      } catch (e) {}
      document.getElementById('auth-view').classList.add('hidden');
      document.getElementById('app-view').classList.remove('hidden');
      addHistoryEntry('Session Started', `Authenticated as ${name} (${role})`);
      renderAll();
      showToast(`Welcome, ${name}!`, 'success');
    }

    document.getElementById('auth-tab-login').addEventListener('click', () => {
      document.getElementById('login-form').classList.remove('hidden');
      document.getElementById('register-form').classList.add('hidden');
      document.getElementById('auth-tab-login').className = 'flex-1 pb-3 text-sm font-semibold border-b-2 border-teal-600 text-teal-700 transition';
      document.getElementById('auth-tab-register').className = 'flex-1 pb-3 text-sm font-semibold border-b-2 border-transparent text-slate-500 hover:text-slate-700 transition';
    });

    document.getElementById('auth-tab-register').addEventListener('click', () => {
      document.getElementById('register-form').classList.remove('hidden');
      document.getElementById('login-form').classList.add('hidden');
      document.getElementById('auth-tab-register').className = 'flex-1 pb-3 text-sm font-semibold border-b-2 border-teal-600 text-teal-700 transition';
      document.getElementById('auth-tab-login').className = 'flex-1 pb-3 text-sm font-semibold border-b-2 border-transparent text-slate-500 hover:text-slate-700 transition';
    });

    document.getElementById('toggle-login-pwd').addEventListener('click', () => {
      const inp = document.getElementById('login-password');
      inp.type = inp.type === 'password' ? 'text' : 'password';
    });

    document.getElementById('login-form').addEventListener('submit', e => {
      e.preventDefault();
      const email = document.getElementById('login-email').value.trim();
      const role = document.getElementById('login-role').value;
      const name = email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
      loginUser(name || 'Dr. Sharma', email, role);
    });

    document.getElementById('demo-login-btn').addEventListener('click', () => {
      loginUser('Dr. A. Sharma', 'dr.sharma@pharmaai.org', 'Clinical Pharmacist');
    });

    document.getElementById('register-form').addEventListener('submit', e => {
      e.preventDefault();
      const name = document.getElementById('reg-name').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const role = document.getElementById('reg-role').value;
      loginUser(name, email, role);
    });

    document.getElementById('logout-btn').addEventListener('click', () => {
      state.user = null;
      try { localStorage.removeItem('pharmaai_session'); } catch (e) {}
      document.getElementById('app-view').classList.add('hidden');
      document.getElementById('auth-view').classList.remove('hidden');
      showToast('Logged out safely.', 'info');
    });

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    document.getElementById('problem-title').value = state.problem.title;
    document.getElementById('problem-notes').value = state.problem.notes;

    ['problem-title', 'problem-notes', 'patient-age-group', 'problem-severity', 'flag-penicillin', 'flag-gi', 'flag-renal', 'flag-hepatic'].forEach(id => {
      document.getElementById(id).addEventListener('input', () => {
        document.getElementById('problem-modified-badge').classList.remove('hidden');
      });
    });

    document.getElementById('patient-name').addEventListener('input', e => {
      state.patientName = e.target.value.trim();
      renderHeader();
      checkAndShowPreviousPatientMeds(state.patientName, false);
    });

    document.getElementById('problem-form').addEventListener('submit', e => {
      e.preventDefault();
      applyProblemUpdate('Problem Saved / Modified');
    });

    document.getElementById('save-problem-btn').addEventListener('click', e => {
      e.preventDefault();
      applyProblemUpdate('Problem Saved / Modified');
    });

    document.getElementById('go-to-compare-btn').addEventListener('click', () => {
      applyProblemUpdate('Problem Applied to Comparator');
      switchTab('compare');
    });

    document.getElementById('save-patient-file-btn').addEventListener('click', () => {
      applyProblemUpdate('Patient Folder Saved');
      const rec = saveCurrentToPatientFolder(true);
      if (rec) {
        showToast(`Saved & downloaded folder record for ${rec.patientName}.`, 'success');
      }
    });

    document.getElementById('save-patient-compare-btn').addEventListener('click', () => {
      const rec = saveCurrentToPatientFolder(true);
      if (rec) {
        addHistoryEntry('Patient Folder Updated', `Saved ${rec.medA.name} + ${rec.medB.name} for ${rec.patientName}`, rec.verdict.badge);
        renderHistory();
        showToast(`Saved & downloaded ${rec.patientName}'s medicine combination.`, 'success');
      }
    });

    document.querySelectorAll('.season-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeSeason = btn.dataset.season;
        document.querySelectorAll('.season-btn').forEach(b => {
          const active = b.dataset.season === state.activeSeason;
          b.className = `season-btn px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
            active ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`;
        });
        renderSeasonalAndQuickMedicines();
      });
    });

    document.getElementById('quick-slot-a').addEventListener('click', () => {
      state.quickTargetSlot = 'A';
      document.getElementById('quick-slot-a').className = 'px-2.5 py-1 rounded-md bg-teal-700 text-white transition';
      document.getElementById('quick-slot-b').className = 'px-2.5 py-1 rounded-md text-slate-600 hover:text-slate-900 transition';
    });
    document.getElementById('quick-slot-b').addEventListener('click', () => {
      state.quickTargetSlot = 'B';
      document.getElementById('quick-slot-b').className = 'px-2.5 py-1 rounded-md bg-teal-700 text-white transition';
      document.getElementById('quick-slot-a').className = 'px-2.5 py-1 rounded-md text-slate-600 hover:text-slate-900 transition';
    });

    document.getElementById('select-med-a').addEventListener('change', e => {
      state.selectedMedA = e.target.value;
      renderComparison();
    });
    document.getElementById('select-med-b').addEventListener('change', e => {
      state.selectedMedB = e.target.value;
      renderComparison();
    });

    document.getElementById('ai-suggest-pair-btn').addEventListener('click', () => {
      const best = suggestBestPairForProblem(state.problem);
      state.selectedMedA = best.medA;
      state.selectedMedB = best.medB;
      populateMedicineSelects();
      renderComparison();
      addHistoryEntry('AI Auto-Selected Pair', `Selected optimal pair for "${state.problem.title}"`, `${best.score}%`);
      renderHistory();
      showToast('AI selected the highest-scoring compatible medicine pair.', 'success');
    });

    document.getElementById('save-formula-btn').addEventListener('click', () => {
      const mA = state.medicines.find(m => m.id === state.selectedMedA);
      const mB = state.medicines.find(m => m.id === state.selectedMedB);
      if (!mA || !mB || mA.id === mB.id) {
        showToast('Select two distinct medicines to save a combination formula.', 'warning');
        return;
      }
      const ev = evaluateCombination(mA, mB, state.problem);
      const exists = state.formulas.some(f =>
        (f.medA === mA.id && f.medB === mB.id) || (f.medA === mB.id && f.medB === mA.id)
      );
      if (exists) {
        showToast('This two-medicine formula is already in the Formula Program.', 'info');
        return;
      }
      state.formulas.unshift({
        id: 'f_' + Date.now(),
        name: `${mA.name.split(' ')[0]} + ${mB.name.split(' ')[0]} Custom Formula`,
        medA: mA.id,
        medB: mB.id,
        problem: state.problem.title,
        synergyType: ev.synergyType,
        notes: ev.explanation
      });
      renderDatabase();
      renderFormulas();
      addHistoryEntry('Formula Saved', `${mA.formula} + ${mB.formula} for ${state.problem.title}`, ev.badge);
      renderHistory();
      showToast('Saved combination to Formula Occurrence Program.', 'success');
    });

    document.getElementById('db-search-input').addEventListener('input', renderDatabase);
    document.getElementById('db-class-filter').addEventListener('change', renderDatabase);
    document.getElementById('formula-med-filter').addEventListener('change', renderFormulas);
    document.getElementById('open-add-med-btn').addEventListener('click', () => openMedicineModal(null));
    document.getElementById('close-med-modal').addEventListener('click', closeMedicineModal);
    document.getElementById('cancel-med-modal').addEventListener('click', closeMedicineModal);

    document.getElementById('med-form').addEventListener('submit', e => {
      e.preventDefault();
      const editId = document.getElementById('med-edit-id').value;
      const name = document.getElementById('med-name').value.trim();
      const formula = document.getElementById('med-formula').value.trim();
      const drugClass = document.getElementById('med-class').value.trim();
      const dose = document.getElementById('med-dose').value.trim();
      const indications = document.getElementById('med-indications').value.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
      const mechanism = document.getElementById('med-mechanism').value.trim() || 'Targeted receptor/enzyme modulation';
      const sideEffects = document.getElementById('med-side-effects').value.trim() || 'Mild GI discomfort';
      const contraText = document.getElementById('med-contra').value.trim() || 'Hypersensitivity to active ingredient';

      const contraFlags = [];
      const lc = contraText.toLowerCase();
      if (lc.includes('renal') || lc.includes('kidney')) contraFlags.push('renal');
      if (lc.includes('hepatic') || lc.includes('liver')) contraFlags.push('hepatic');
      if (lc.includes('ulcer') || lc.includes('gi') || lc.includes('bleed')) contraFlags.push('gi');
      if (lc.includes('penicillin')) contraFlags.push('penicillin');

      if (editId) {
        const idx = state.medicines.findIndex(m => m.id === editId);
        if (idx !== -1) {
          state.medicines[idx] = {
            ...state.medicines[idx],
            name, formula, drugClass, dose, indications, mechanism, sideEffects,
            contraindications: contraFlags, contraText
          };
          showToast(`Updated ${name} (${formula}).`, 'success');
        }
      } else {
        const newId = 'med_' + Date.now();
        state.medicines.unshift({
          id: newId,
          name, formula, drugClass, dose, indications, mechanism, sideEffects,
          contraindications: contraFlags, contraText,
          scores: { efficacy: 85, safety: 84, onset: 80, stability: 88 }
        });
        showToast(`Added ${name} (${formula}) to database.`, 'success');
      }

      closeMedicineModal();
      renderAll();
    });

    document.getElementById('export-csv-btn').addEventListener('click', () => {
      const headers = ['Name', 'Chemical Formula', 'Drug Class', 'Indications', 'Standard Dose', 'Contraindications'];
      const rows = state.medicines.map(m => [
        `"${m.name.replace(/"/g, '""')}"`,
        `"${m.formula}"`,
        `"${m.drugClass.replace(/"/g, '""')}"`,
        `"${m.indications.join('; ')}"`,
        `"${m.dose.replace(/"/g, '""')}"`,
        `"${m.contraText.replace(/"/g, '""')}"`
      ].join(','));
      const csv = [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'pharmaai_medicines_database.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Exported medicines database as CSV.', 'success');
    });

    document.getElementById('clear-history-btn').addEventListener('click', () => {
      state.history = [];
      renderHistory();
      showToast('Audit log cleared.', 'info');
    });

    window.addEventListener('DOMContentLoaded', () => {
      if (window.lucide) lucide.createIcons();
    });
