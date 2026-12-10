// PharmaAI — Medicines, Formulas, Presets & Seasonal Database
// =========================================================================
    // 1. VERIFIED MEDICINES & FORMULA DATABASE
    // =========================================================================
    const INITIAL_MEDICINES = [
      {
        id: 'paracetamol',
        name: 'Paracetamol (Acetaminophen)',
        formula: 'C8H9NO2',
        drugClass: 'Analgesic / Antipyretic',
        indications: ['fever', 'pain', 'body ache', 'headache', 'migraine'],
        dose: '500–650 mg every 6–8 hrs',
        mechanism: 'Central COX inhibition & descending serotonergic pain modulation',
        sideEffects: 'Rare rash; hepatotoxicity in overdose',
        contraindications: ['hepatic'],
        contraText: 'Severe hepatic impairment',
        scores: { efficacy: 88, safety: 94, onset: 85, stability: 95 }
      },
      {
        id: 'ibuprofen',
        name: 'Ibuprofen',
        formula: 'C13H18O2',
        drugClass: 'NSAID',
        indications: ['fever', 'pain', 'inflammation', 'body ache', 'arthritis', 'headache'],
        dose: '400 mg every 6–8 hrs with food',
        mechanism: 'Non-selective reversible COX-1 and COX-2 enzyme inhibition',
        sideEffects: 'Gastric irritation, dyspepsia, mild fluid retention',
        contraindications: ['gi', 'renal'],
        contraText: 'Active GI ulcer, severe renal disease',
        scores: { efficacy: 90, safety: 74, onset: 82, stability: 90 }
      },
      {
        id: 'aspirin',
        name: 'Aspirin (Acetylsalicylic Acid)',
        formula: 'C9H8O4',
        drugClass: 'NSAID / Antiplatelet',
        indications: ['pain', 'fever', 'cardiovascular', 'inflammation', 'clot prevention'],
        dose: '75–325 mg/day (antiplatelet) or 500 mg (pain)',
        mechanism: 'Irreversible COX-1/COX-2 acetylation; inhibits thromboxane A2',
        sideEffects: 'GI bleeding, heartburn, tinnitus at high doses',
        contraindications: ['gi', 'pediatric'],
        contraText: 'GI ulcer/bleeding, pediatric viral fever (Reye syndrome)',
        scores: { efficacy: 82, safety: 65, onset: 80, stability: 86 }
      },
      {
        id: 'amoxicillin',
        name: 'Amoxicillin',
        formula: 'C16H19N3O5S',
        drugClass: 'Beta-Lactam Antibiotic',
        indications: ['bacterial infection', 'respiratory infection', 'ear infection', 'throat infection', 'uti'],
        dose: '500 mg every 8 hrs',
        mechanism: 'Inhibits bacterial cell wall peptidoglycan cross-linking',
        sideEffects: 'Diarrhea, mild nausea, hypersensitivity rash',
        contraindications: ['penicillin'],
        contraText: 'Penicillin / beta-lactam hypersensitivity',
        scores: { efficacy: 91, safety: 84, onset: 80, stability: 88 }
      },
      {
        id: 'clavulanic_acid',
        name: 'Clavulanic Acid',
        formula: 'C8H9NO5',
        drugClass: 'Beta-Lactamase Inhibitor',
        indications: ['bacterial infection', 'respiratory infection', 'resistant bacteria'],
        dose: '125 mg combined with Amoxicillin 500/875 mg',
        mechanism: 'Irreversibly binds beta-lactamase enzymes to protect beta-lactam antibiotics',
        sideEffects: 'GI upset, loose stools',
        contraindications: ['penicillin', 'hepatic'],
        contraText: 'Penicillin allergy, prior cholestatic jaundice',
        scores: { efficacy: 86, safety: 82, onset: 78, stability: 85 }
      },
      {
        id: 'azithromycin',
        name: 'Azithromycin',
        formula: 'C38H72N2O12',
        drugClass: 'Macrolide Antibiotic',
        indications: ['bacterial infection', 'respiratory infection', 'throat infection', 'pneumonia'],
        dose: '500 mg Day 1, then 250 mg once daily',
        mechanism: 'Binds 50S ribosomal subunit to inhibit bacterial protein synthesis',
        sideEffects: 'Mild abdominal cramping, nausea, QT prolongation risk',
        contraindications: ['hepatic'],
        contraText: 'Severe hepatic dysfunction, QT-prolonging arrhythmias',
        scores: { efficacy: 89, safety: 86, onset: 84, stability: 92 }
      },
      {
        id: 'metformin',
        name: 'Metformin',
        formula: 'C4H11N5',
        drugClass: 'Biguanide (Antidiabetic)',
        indications: ['diabetes', 'type 2 diabetes', 'hyperglycemia', 'insulin resistance'],
        dose: '500–1000 mg twice daily with meals',
        mechanism: 'Suppresses hepatic gluconeogenesis and improves peripheral insulin sensitivity',
        sideEffects: 'Nausea, bloating, diarrhea, rare lactic acidosis',
        contraindications: ['renal'],
        contraText: 'Severe renal impairment (eGFR < 30 mL/min)',
        scores: { efficacy: 93, safety: 89, onset: 76, stability: 96 }
      },
      {
        id: 'glimepiride',
        name: 'Glimepiride',
        formula: 'C24H34N4O5S',
        drugClass: 'Sulfonylurea (Antidiabetic)',
        indications: ['diabetes', 'type 2 diabetes', 'hyperglycemia'],
        dose: '1–4 mg once daily before breakfast',
        mechanism: 'Stimulates pancreatic beta-cell insulin secretion via K-ATP channels',
        sideEffects: 'Hypoglycemia, mild weight gain',
        contraindications: ['renal', 'hepatic'],
        contraText: 'Type 1 diabetes, severe renal/hepatic failure',
        scores: { efficacy: 87, safety: 76, onset: 84, stability: 90 }
      },
      {
        id: 'omeprazole',
        name: 'Omeprazole',
        formula: 'C17H19N3O3S',
        drugClass: 'Proton Pump Inhibitor (PPI)',
        indications: ['acid reflux', 'gerd', 'gastritis', 'ulcer', 'heartburn', 'gi protection'],
        dose: '20–40 mg once daily before breakfast',
        mechanism: 'Irreversibly inhibits gastric parietal cell H+/K+ ATPase pump',
        sideEffects: 'Headache, mild constipation, B12/Mg drop on long-term use',
        contraindications: ['hepatic'],
        contraText: 'Hypersensitivity to benzimidazoles; caution in severe liver disease',
        scores: { efficacy: 92, safety: 90, onset: 78, stability: 91 }
      },
      {
        id: 'domperidone',
        name: 'Domperidone',
        formula: 'C22H24ClN5O2',
        drugClass: 'Prokinetic / Antiemetic',
        indications: ['nausea', 'vomiting', 'acid reflux', 'gerd', 'bloating', 'gastroparesis'],
        dose: '10 mg 3 times daily before meals',
        mechanism: 'Peripheral dopamine D2 receptor antagonist enhancing GI motility',
        sideEffects: 'Dry mouth, headache, rare QT prolongation',
        contraindications: ['hepatic'],
        contraText: 'Moderate-to-severe hepatic impairment, GI obstruction',
        scores: { efficacy: 85, safety: 80, onset: 88, stability: 89 }
      },
      {
        id: 'cetirizine',
        name: 'Cetirizine',
        formula: 'C21H25ClN2O3',
        drugClass: '2nd-Gen Antihistamine',
        indications: ['allergy', 'allergic rhinitis', 'urticaria', 'sneezing', 'itching'],
        dose: '10 mg once daily',
        mechanism: 'Selective peripheral histamine H1 receptor antagonist',
        sideEffects: 'Mild drowsiness, dry mouth',
        contraindications: ['renal'],
        contraText: 'End-stage renal disease (dose adjustment required)',
        scores: { efficacy: 89, safety: 92, onset: 90, stability: 95 }
      },
      {
        id: 'montelukast',
        name: 'Montelukast',
        formula: 'C35H36ClNO3S',
        drugClass: 'Leukotriene Receptor Antagonist',
        indications: ['asthma', 'allergic rhinitis', 'allergy', 'bronchospasm'],
        dose: '10 mg once daily in the evening',
        mechanism: 'Blocks cysteinyl leukotriene (CysLT1) receptors in airways',
        sideEffects: 'Headache, mild abdominal pain, rare sleep/mood changes',
        contraindications: [],
        contraText: 'Not for acute asthma rescue attacks',
        scores: { efficacy: 86, safety: 88, onset: 74, stability: 93 }
      },
      {
        id: 'amlodipine',
        name: 'Amlodipine',
        formula: 'C20H25ClN2O5',
        drugClass: 'Calcium Channel Blocker',
        indications: ['hypertension', 'high blood pressure', 'angina'],
        dose: '5–10 mg once daily',
        mechanism: 'Inhibits L-type calcium influx in vascular smooth muscle, causing vasodilation',
        sideEffects: 'Peripheral ankle edema, flushing, dizziness',
        contraindications: ['hepatic'],
        contraText: 'Severe hypotension, cardiogenic shock',
        scores: { efficacy: 91, safety: 87, onset: 75, stability: 95 }
      },
      {
        id: 'losartan',
        name: 'Losartan',
        formula: 'C22H23ClN6O',
        drugClass: 'ARB (Angiotensin II Receptor Blocker)',
        indications: ['hypertension', 'high blood pressure', 'diabetic nephropathy', 'heart failure'],
        dose: '50–100 mg once daily',
        mechanism: 'Selectively blocks AT1 angiotensin II receptors to lower vascular resistance',
        sideEffects: 'Dizziness, hyperkalemia',
        contraindications: ['renal'],
        contraText: 'Pregnancy, bilateral renal artery stenosis',
        scores: { efficacy: 90, safety: 88, onset: 77, stability: 94 }
      },
      {
        id: 'warfarin',
        name: 'Warfarin',
        formula: 'C19H16O4',
        drugClass: 'Anticoagulant (Vitamin K Antagonist)',
        indications: ['thrombosis', 'dvt', 'atrial fibrillation', 'clot prevention'],
        dose: '2–5 mg once daily (INR-guided)',
        mechanism: 'Inhibits vitamin K epoxide reductase, reducing clotting factors II, VII, IX, X',
        sideEffects: 'Bleeding, bruising',
        contraindications: ['gi', 'hepatic'],
        contraText: 'Active bleeding, severe liver disease, pregnancy',
        scores: { efficacy: 88, safety: 58, onset: 62, stability: 80 }
      },
      {
        id: 'lisinopril',
        name: 'Lisinopril',
        formula: 'C21H31N3O5',
        drugClass: 'ACE Inhibitor',
        indications: ['hypertension', 'high blood pressure', 'heart failure'],
        dose: '10–20 mg once daily',
        mechanism: 'Inhibits angiotensin-converting enzyme, reducing angiotensin II',
        sideEffects: 'Dry cough, dizziness, hyperkalemia',
        contraindications: ['renal'],
        contraText: 'History of angioedema, pregnancy, severe renal stenosis',
        scores: { efficacy: 90, safety: 85, onset: 79, stability: 92 }
      }
    ];

    const INITIAL_FORMULAS = [
      {
        id: 'f_para_ibu',
        name: 'Dual Antipyretic-Analgesic Formula',
        medA: 'paracetamol',
        medB: 'ibuprofen',
        problem: 'High Fever & Acute Body Pain',
        synergyType: 'Synergistic',
        notes: 'Central COX modulation (Paracetamol) + peripheral anti-inflammatory COX inhibition (Ibuprofen) provides superior fever & pain control.'
      },
      {
        id: 'f_amox_clav',
        name: 'Co-Amoxiclav Broad-Spectrum Formula',
        medA: 'amoxicillin',
        medB: 'clavulanic_acid',
        problem: 'Bacterial Respiratory Infection',
        synergyType: 'Synergistic (Protective)',
        notes: 'Clavulanic acid neutralizes bacterial beta-lactamase, restoring Amoxicillin efficacy against resistant strains.'
      },
      {
        id: 'f_met_glim',
        name: 'Dual Glycemic Control Formula',
        medA: 'metformin',
        medB: 'glimepiride',
        problem: 'Type 2 Diabetes (Uncontrolled)',
        synergyType: 'Complementary',
        notes: 'Metformin reduces hepatic glucose output while Glimepiride enhances insulin secretion for additive HbA1c reduction.'
      },
      {
        id: 'f_ome_dom',
        name: 'Gastro-Prokinetic Acid Relief Formula',
        medA: 'omeprazole',
        medB: 'domperidone',
        problem: 'GERD / Acid Reflux & Nausea',
        synergyType: 'Synergistic',
        notes: 'Omeprazole suppresses gastric acid secretion while Domperidone accelerates gastric emptying and reduces reflux nausea.'
      },
      {
        id: 'f_cet_mont',
        name: 'Dual Airway & Allergy Formula',
        medA: 'cetirizine',
        medB: 'montelukast',
        problem: 'Allergic Rhinitis & Asthma',
        synergyType: 'Synergistic',
        notes: 'Blocks both H1 histamine receptors and leukotriene pathways for superior nasal and bronchial symptom relief.'
      },
      {
        id: 'f_aml_los',
        name: 'Dual Antihypertensive Formula',
        medA: 'amlodipine',
        medB: 'losartan',
        problem: 'Hypertension & Cardiovascular Risk',
        synergyType: 'Synergistic',
        notes: 'Vasodilation via calcium channel blockade paired with ARB blockade lowers BP while reducing Amlodipine-related ankle edema.'
      }
    ];

    const PROBLEM_PRESETS = [
      {
        title: 'High Fever & Acute Body Pain',
        notes: 'Patient presents with 102°F fever, myalgia, and headache.',
        severity: 'Moderate',
        ageGroup: 'Adult'
      },
      {
        title: 'Bacterial Respiratory Infection',
        notes: 'Productive cough, sinus congestion, suspected beta-lactamase producing bacteria.',
        severity: 'Moderate',
        ageGroup: 'Adult'
      },
      {
        title: 'Type 2 Diabetes (Uncontrolled)',
        notes: 'Fasting glucose elevated; monotherapy insufficient for glycemic target.',
        severity: 'Moderate',
        ageGroup: 'Adult'
      },
      {
        title: 'GERD / Acid Reflux & Nausea',
        notes: 'Post-prandial heartburn, acid regurgitation, and delayed gastric emptying.',
        severity: 'Mild',
        ageGroup: 'Adult'
      },
      {
        title: 'Allergic Rhinitis & Asthma',
        notes: 'Persistent sneezing, nasal congestion, and mild nocturnal wheezing.',
        severity: 'Moderate',
        ageGroup: 'Adult'
      },
      {
        title: 'Hypertension & Cardiovascular Risk',
        notes: 'Stage 2 hypertension requiring dual-pathway blood pressure control.',
        severity: 'Moderate',
        ageGroup: 'Adult'
      }
    ];

const SEASONAL_MEDICINES = {
      Winter: [
        { id: 'paracetamol', seasonReason: 'Winter fever, chills & viral body aches' },
        { id: 'cetirizine', seasonReason: 'Winter cold & allergic rhinitis' },
        { id: 'azithromycin', seasonReason: 'Winter bacterial respiratory tract infection' }
      ],
      Summer: [
        { id: 'omeprazole', seasonReason: 'Summer heat-induced acidity & gastritis' },
        { id: 'paracetamol', seasonReason: 'Summer fever & heat headache' },
        { id: 'domperidone', seasonReason: 'Summer GI upset, nausea & bloating' }
      ],
      Monsoon: [
        { id: 'amoxicillin', seasonReason: 'Monsoon bacterial throat & chest infection' },
        { id: 'montelukast', seasonReason: 'Monsoon dampness-triggered wheezing & asthma' },
        { id: 'cetirizine', seasonReason: 'Monsoon pollen & mold allergy relief' }
      ]
    };
