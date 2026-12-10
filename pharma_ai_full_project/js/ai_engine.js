// PharmaAI — AI Clinical Evaluation & Two-Medicine Combination Engine
// =========================================================================
    // 4. AI CLINICAL EVALUATION & COMBINATION ENGINE
    // =========================================================================
    function getMedRelevanceForProblem(med, problemTitle) {
      const q = problemTitle.toLowerCase();
      let hits = 0;
      med.indications.forEach(ind => {
        const words = ind.toLowerCase().split(/\s+/);
        if (q.includes(ind.toLowerCase())) hits += 2;
        else if (words.some(w => w.length > 3 && q.includes(w))) hits += 1;
      });
      if ((q.includes('fever') || q.includes('pain') || q.includes('ache')) && (med.id === 'paracetamol' || med.id === 'ibuprofen')) hits += 2;
      if ((q.includes('infection') || q.includes('bacterial') || q.includes('cough') || q.includes('respiratory')) && (med.drugClass.toLowerCase().includes('antibiotic') || med.drugClass.toLowerCase().includes('inhibitor'))) hits += 2;
      if ((q.includes('diabetes') || q.includes('sugar') || q.includes('glucose')) && med.drugClass.toLowerCase().includes('antidiabetic')) hits += 2;
      if ((q.includes('reflux') || q.includes('gerd') || q.includes('acid') || q.includes('nausea')) && (med.id === 'omeprazole' || med.id === 'domperidone')) hits += 2;
      if ((q.includes('allergy') || q.includes('asthma') || q.includes('rhinitis')) && (med.id === 'cetirizine' || med.id === 'montelukast')) hits += 2;
      if ((q.includes('hypertension') || q.includes('blood pressure') || q.includes('bp')) && (med.id === 'amlodipine' || med.id === 'losartan' || med.id === 'lisinopril')) hits += 2;
      return hits;
    }

    function checkPatientFlagConflicts(med, problem) {
      const conflicts = [];
      if (problem.flags.penicillin && med.contraindications.includes('penicillin')) {
        conflicts.push('Penicillin / Beta-Lactam Allergy');
      }
      if (problem.flags.gi && med.contraindications.includes('gi')) {
        conflicts.push('NSAID / GI Ulcer & Bleeding Risk');
      }
      if (problem.flags.renal && med.contraindications.includes('renal')) {
        conflicts.push('Renal Impairment');
      }
      if (problem.flags.hepatic && med.contraindications.includes('hepatic')) {
        conflicts.push('Hepatic Impairment');
      }
      if (problem.ageGroup === 'Pediatric' && med.contraindications.includes('pediatric')) {
        conflicts.push('Pediatric Reye Syndrome Risk');
      }
      return conflicts;
    }

    function evaluateCombination(medA, medB, problem) {
      if (!medA || !medB) {
        return {
          status: 'caution',
          badge: 'SELECT TWO MEDICINES',
          score: 0,
          synergyType: 'Incomplete',
          explanation: 'Select both Medicine A and Medicine B to run the AI evaluation.',
          swapRecommendation: null
        };
      }

      if (medA.id === medB.id) {
        return {
          status: 'danger',
          badge: 'DUPLICATE THERAPY — CHANGE NEEDED',
          score: 18,
          synergyType: 'Duplicate Agent',
          explanation: `${medA.name} is selected for both slots. Combining identical active ingredients risks overdose without therapeutic benefit.`,
          swapRecommendation: {
            slot: 'B',
            targetMedId: suggestAlternativeForSlot(medA, problem, medA.id),
            reason: 'Replace duplicate Medicine B with a complementary agent.'
          }
        };
      }

      const relA = getMedRelevanceForProblem(medA, problem.title);
      const relB = getMedRelevanceForProblem(medB, problem.title);
      const confA = checkPatientFlagConflicts(medA, problem);
      const confB = checkPatientFlagConflicts(medB, problem);

      const pairIds = [medA.id, medB.id].sort().join('+');
      let ddiStatus = 'neutral';
      let synergyType = 'Additive / Neutral';
      let ddiNote = '';
      let interactionSafetyScore = 82;

      if (pairIds === 'aspirin+ibuprofen' || pairIds === 'aspirin+warfarin' || pairIds === 'ibuprofen+warfarin') {
        ddiStatus = 'major';
        synergyType = 'Major Adverse Interaction';
        interactionSafetyScore = 22;
        ddiNote = `Major bleeding & GI toxicity risk when combining ${medA.name} and ${medB.name}. Ibuprofen can also blunt Aspirin's cardioprotective antiplatelet effect.`;
      } else if (pairIds === 'lisinopril+losartan') {
        ddiStatus = 'major';
        synergyType = 'Dual RAAS Blockade (Contraindicated)';
        interactionSafetyScore = 25;
        ddiNote = 'Combining an ACE inhibitor (Lisinopril) with an ARB (Losartan) increases risk of hyperkalemia, hypotension, and acute kidney injury.';
      } else if (pairIds === 'ibuprofen+paracetamol') {
        ddiStatus = 'synergy';
        synergyType = 'Synergistic';
        interactionSafetyScore = 92;
        ddiNote = 'Paracetamol acts centrally while Ibuprofen acts peripherally, delivering superior fever and pain relief at standard doses.';
      } else if (pairIds === 'amoxicillin+clavulanic_acid') {
        ddiStatus = 'synergy';
        synergyType = 'Synergistic (Beta-Lactamase Protection)';
        interactionSafetyScore = 95;
        ddiNote = 'Clavulanic acid protects Amoxicillin from enzymatic degradation by beta-lactamase producing bacteria.';
      } else if (pairIds === 'glimepiride+metformin') {
        ddiStatus = 'synergy';
        synergyType = 'Complementary Glycemic Synergy';
        interactionSafetyScore = 88;
        ddiNote = 'Targets both insulin resistance (Metformin) and insulin secretion (Glimepiride). Monitor for mild hypoglycemia.';
      } else if (pairIds === 'domperidone+omeprazole') {
        ddiStatus = 'synergy';
        synergyType = 'Synergistic GI Relief';
        interactionSafetyScore = 93;
        ddiNote = 'Combines acid suppression (Omeprazole) with gastric motility enhancement (Domperidone) for comprehensive GERD & nausea relief.';
      } else if (pairIds === 'cetirizine+montelukast') {
        ddiStatus = 'synergy';
        synergyType = 'Dual-Pathway Synergy';
        interactionSafetyScore = 94;
        ddiNote = 'Concurrent H1 histamine and leukotriene blockade provides stronger control of allergic rhinitis and airway inflammation.';
      } else if (pairIds === 'amlodipine+losartan' || pairIds === 'amlodipine+lisinopril') {
        ddiStatus = 'synergy';
        synergyType = 'Synergistic Antihypertensive';
        interactionSafetyScore = 94;
        ddiNote = 'Dual vasodilation lowers blood pressure effectively while ARB/ACEi counteracts calcium-channel-blocker peripheral edema.';
      } else if (pairIds === 'ibuprofen+omeprazole' || pairIds === 'aspirin+omeprazole') {
        ddiStatus = 'synergy';
        synergyType = 'Gastro-Protective Pairing';
        interactionSafetyScore = 90;
        ddiNote = 'Omeprazole reduces gastric acid to protect the stomach mucosa against NSAID-induced irritation.';
      } else if (medA.drugClass === medB.drugClass) {
        ddiStatus = 'caution';
        synergyType = 'Same-Class Overlap';
        interactionSafetyScore = 52;
        ddiNote = `Both medicines belong to ${medA.drugClass}, increasing cumulative side-effect risk without adding a new mechanism.`;
      }

      let score = 60;
      score += Math.min(relA, 3) * 7;
      score += Math.min(relB, 3) * 7;
      if (ddiStatus === 'synergy') score += 14;
      if (ddiStatus === 'caution') score -= 18;
      if (ddiStatus === 'major') score -= 45;
      if (confA.length > 0) score -= 35;
      if (confB.length > 0) score -= 35;
      if (relA === 0 && relB === 0) score -= 28;
      score = Math.max(5, Math.min(99, Math.round(score)));

      let status = 'correct';
      let badge = 'OKAY — CORRECT FOR THIS SITUATION';
      let swapRecommendation = null;

      if (ddiStatus === 'major' || confA.length > 0 || confB.length > 0 || (relA === 0 && relB === 0)) {
        status = 'danger';
        badge = 'NOT OKAY — CHANGE MEDICINE';
        if (confA.length > 0) {
          swapRecommendation = {
            slot: 'A',
            targetMedId: suggestAlternativeForSlot(medB, problem, medA.id),
            reason: `${medA.name} is contraindicated due to: ${confA.join(', ')}.`
          };
        } else if (confB.length > 0) {
          swapRecommendation = {
            slot: 'B',
            targetMedId: suggestAlternativeForSlot(medA, problem, medB.id),
            reason: `${medB.name} is contraindicated due to: ${confB.join(', ')}.`
          };
        } else if (ddiStatus === 'major') {
          swapRecommendation = {
            slot: 'B',
            targetMedId: suggestAlternativeForSlot(medA, problem, medB.id),
            reason: `Major interaction detected between ${medA.name} and ${medB.name}.`
          };
        } else {
          swapRecommendation = {
            slot: 'A',
            targetMedId: suggestBestPairForProblem(problem).medA,
            reason: `Neither medicine directly targets "${problem.title}".`
          };
        }
      } else if (ddiStatus === 'caution' || relA === 0 || relB === 0 || score < 75) {
        status = 'caution';
        badge = 'USE WITH CAUTION / ADJUSTMENT';
        if (relB === 0) {
          swapRecommendation = {
            slot: 'B',
            targetMedId: suggestAlternativeForSlot(medA, problem, medB.id),
            reason: `${medB.name} has low relevance to "${problem.title}".`
          };
        } else if (relA === 0) {
          swapRecommendation = {
            slot: 'A',
            targetMedId: suggestAlternativeForSlot(medB, problem, medA.id),
            reason: `${medA.name} has low relevance to "${problem.title}".`
          };
        }
      }

      const parts = [];
      if (ddiNote) parts.push(ddiNote);
      if (confA.length) parts.push(`Medicine A (${medA.name}) conflict: ${confA.join(', ')}.`);
      if (confB.length) parts.push(`Medicine B (${medB.name}) conflict: ${confB.join(', ')}.`);
      if (relA === 0 || relB === 0) {
        parts.push(`Relevance check: ${relA === 0 ? medA.name : medB.name} is not a primary agent for "${problem.title}".`);
      }
      if (parts.length === 0) {
        parts.push(`${medA.name} (${medA.formula}) and ${medB.name} (${medB.formula}) are compatible and clinically appropriate for "${problem.title}".`);
      }

      return {
        status,
        badge,
        score,
        synergyType,
        interactionSafetyScore,
        explanation: parts.join(' '),
        swapRecommendation,
        relA,
        relB
      };
    }

    function suggestBestPairForProblem(problem) {
      let bestPair = { medA: state.medicines[0].id, medB: state.medicines[1].id, score: -1 };
      for (let i = 0; i < state.medicines.length; i++) {
        for (let j = i + 1; j < state.medicines.length; j++) {
          const mA = state.medicines[i];
          const mB = state.medicines[j];
          const res = evaluateCombination(mA, mB, problem);
          if (res.score > bestPair.score) {
            bestPair = { medA: mA.id, medB: mB.id, score: res.score, verdict: res };
          }
        }
      }
      return bestPair;
    }

    function suggestAlternativeForSlot(otherMed, problem, excludeId) {
      let bestId = null;
      let bestScore = -1;
      state.medicines.forEach(candidate => {
        if (candidate.id === excludeId || candidate.id === otherMed.id) return;
        const res = evaluateCombination(otherMed, candidate, problem);
        if (res.score > bestScore) {
          bestScore = res.score;
          bestId = candidate.id;
        }
      });
      return bestId || state.medicines[0].id;
    }

function evaluateSingleMedicineSuitability(med, problem) {
      const conflicts = checkPatientFlagConflicts(med, problem);
      const rel = getMedRelevanceForProblem(med, problem.title);
      if (conflicts.length > 0) {
        return {
          isOkay: false,
          label: 'NOT OKAY',
          reason: `Conflict: ${conflicts.join(', ')}`
        };
      }
      if (rel > 0) {
        return {
          isOkay: true,
          label: 'OKAY',
          reason: `Suitable for "${problem.title}" with no active safety conflicts`
        };
      }
      return {
        isOkay: true,
        label: 'OKAY (Seasonal)',
        reason: `Safe under current patient flags (adjunct for ${state.activeSeason})`
      };
    }
