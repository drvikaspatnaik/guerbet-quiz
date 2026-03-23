import { useState, useEffect, useCallback, useRef } from "react";

// ─── QUESTIONS (correct answers: A×3, B×2, C×2, D×3) ─────────────────────────
const QUESTIONS = [
  {
    q: "In which year did Wilhelm Röntgen discover X-rays?",
    options: ["1895", "1885", "1901", "1910"],
    correct: 0, // A
    fact: "Röntgen discovered X-rays on Nov 8, 1895 — and won the very first Nobel Prize in Physics in 1901.",
  },
  {
    q: "Which imaging study typically delivers the highest radiation dose?",
    options: ["Chest X-ray", "Mammogram", "Bone Density Scan", "CT Abdomen-Pelvis"],
    correct: 3, // D
    fact: "A CT Abdomen-Pelvis delivers ~10 mSv — roughly equivalent to 500 chest X-rays!",
  },
  {
    q: "Hounsfield Units (HU) in CT scan measure the degree of:",
    options: ["Magnetic susceptibility", "X-ray attenuation", "Acoustic impedance", "Radiotracer uptake"],
    correct: 1, // B
    fact: "Water = 0 HU, air = −1000 HU, cortical bone ≈ +1000 HU. Named after Sir Godfrey Hounsfield, CT's inventor.",
  },
  {
    q: "ALARA — the guiding principle of radiation protection — stands for:",
    options: [
      "As Low As Reasonably Achievable",
      "Always Learn And Reduce Absorbed radiation",
      "Avoid Large Amounts of Radiation Always",
      "All Labs And Radiology Accounted",
    ],
    correct: 0, // A
    fact: "ALARA is the cornerstone of radiation safety — minimise dose while maintaining diagnostic quality.",
  },
  {
    q: "Gadolinium-based contrast agents enhance images primarily in:",
    options: ["CT", "PET Scan", "MRI", "Ultrasound"],
    correct: 2, // C
    fact: "Gadolinium shortens T1 relaxation time, producing bright enhancement on T1-weighted MRI sequences.",
  },
  {
    q: "Hampton's Hump and Westermark Sign are classic radiological findings in:",
    options: ["Aortic dissection", "Cardiac tamponade", "Tension pneumothorax", "Pulmonary embolism"],
    correct: 3, // D
    fact: "Hampton's Hump is a pleural-based wedge opacity from pulmonary infarction; Westermark Sign is focal oligaemia — both point to PE.",
  },
  {
    q: "The 'Double Bubble' sign on neonatal abdominal X-ray is pathognomonic of:",
    options: ["Duodenal atresia", "Pyloric stenosis", "Hirschsprung's disease", "Jejunal atresia"],
    correct: 0, // A
    fact: "Two air-fluid levels — one in stomach, one in proximal duodenum — indicate complete duodenal obstruction, most often duodenal atresia.",
  },
  {
    q: "BI-RADS 5 on a mammography report means the finding is:",
    options: ["Probably benign", "Highly suggestive of malignancy", "Needs short-interval follow-up", "Known biopsy-proven malignancy"],
    correct: 1, // B
    fact: "BI-RADS 5 carries ≥95% likelihood of malignancy and warrants biopsy. BI-RADS 6 = biopsy-proven; BI-RADS 3 = probably benign.",
  },
  {
    q: "The 'Pseudokidney' or 'Target' sign on abdominal ultrasound is characteristic of:",
    options: ["Renal cell carcinoma", "Acute appendicitis", "Intussusception", "Mesenteric lymphadenopathy"],
    correct: 2, // C
    fact: "Bowel telescoping into bowel creates echogenic centre (inner bowel) with hypoechoic rim (oedematous wall) — the hallmark target sign of intussusception.",
  },
  {
    q: "Lipiodol — used in TACE for hepatocellular carcinoma — is manufactured by:",
    options: ["Bayer", "Bracco", "GE Healthcare", "Guerbet"],
    correct: 3, // D
    fact: "🎉 Guerbet's Lipiodol has been a pillar of interventional oncology for over a century — just like Guerbet, celebrating 100 years in 2026!",
  },
];

const TOTAL_TIME = 100;
const POINTS_PER_CORRECT = 100;
const TIME_BONUS_MULTIPLIER = 3;
const STORAGE_KEY = "rml-leaderboard-v3";

// ─── STORAGE: load once at startup, save on every change ─────────────────────
async function loadFromStorage() {
  try {
    const res = await window.storage.get(STORAGE_KEY);
    if (res && res.value) return JSON.parse(res.value);
    return [];
  } catch { return []; }
}
function saveToStorage(data) {
  // Fire-and-forget — UI never waits on this
  try { window.storage.set(STORAGE_KEY, JSON.stringify(data)); } catch {}
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function sortedBoard(entries) {
  return [...entries].sort((a, b) => b.score - a.score);
}

// ─── SHARED VISUALS ───────────────────────────────────────────────────────────
function ScanLines() {
  return (
    <div style={{
      position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0,
      background: "repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,255,200,0.015) 2px,rgba(0,255,200,0.015) 4px)",
    }} />
  );
}
function GlowOrb({ color, x, y, size = 300, opacity = 0.12 }) {
  return (
    <div style={{
      position: "fixed", left: x, top: y, width: size, height: size,
      borderRadius: "50%", background: color, opacity, filter: "blur(80px)",
      pointerEvents: "none", zIndex: 0, transform: "translate(-50%,-50%)",
    }} />
  );
}

// ─── LEADERBOARD LIST ─────────────────────────────────────────────────────────
function LeaderboardList({ entries, onRemove, onReset }) {
  const [confirmReset, setConfirmReset] = useState(false);
  const medals = ["🥇", "🥈", "🥉"];
  const board = sortedBoard(entries).slice(0, 10);

  return (
    <div>
      {board.length === 0 ? (
        <div style={{ textAlign: "center", color: "#4a6a7a", padding: "32px 0", fontFamily: "Georgia, serif", fontStyle: "italic" }}>
          No entries yet — be the first to play!
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 8, maxHeight: 360, overflowY: "auto" }}>
          {board.map((entry, i) => (
            <div key={entry.id} style={{ ...S.leaderRow, ...(i === 0 ? S.leaderRowFirst : {}) }}>
              <span style={{ fontSize: i < 3 ? 22 : 14, width: 30, textAlign: "center", color: i >= 3 ? "#3a5a6a" : undefined }}>
                {i < 3 ? medals[i] : i + 1}
              </span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: i === 0 ? "#d4a843" : "#c0d8e4" }}>{entry.name}</div>
                <div style={{ fontSize: 11, color: "#3a5a6a", fontFamily: "'Courier New',monospace" }}>
                  {entry.specialty} · {entry.correct}/{QUESTIONS.length} correct
                </div>
              </div>
              <div style={{ fontSize: 22, fontWeight: 900, color: i === 0 ? "#d4a843" : "#00bfff", marginRight: 6 }}>{entry.score}</div>
              <button onClick={() => onRemove(entry.id)} style={S.removeBtn} title="Remove">✕</button>
            </div>
          ))}
        </div>
      )}

      <div style={{ marginTop: 14, display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 8 }}>
        {!confirmReset ? (
          <button onClick={() => setConfirmReset(true)} style={S.btnDanger}>🗑 Reset All</button>
        ) : (
          <>
            <span style={{ fontSize: 12, color: "#ff6060", fontFamily: "'Courier New',monospace" }}>Sure?</span>
            <button onClick={() => { onReset(); setConfirmReset(false); }} style={{ ...S.btnDanger, padding: "6px 14px" }}>Yes, clear</button>
            <button onClick={() => setConfirmReset(false)} style={{ ...S.btnSecondary, padding: "6px 14px", fontSize: 12 }}>Cancel</button>
          </>
        )}
      </div>
    </div>
  );
}

// ─── SPLASH SCREEN ────────────────────────────────────────────────────────────
function SplashScreen({ onStart, leaderboardEntries, onRemove, onReset }) {
  const [pulse, setPulse] = useState(false);
  const [tab, setTab] = useState("play");
  useEffect(() => { const t = setInterval(() => setPulse(p => !p), 1200); return () => clearInterval(t); }, []);

  return (
    <div style={S.screen}>
      <ScanLines />
      <GlowOrb color="#d4a843" x="20%" y="30%" size={400} opacity={0.15} />
      <GlowOrb color="#00bfff" x="80%" y="70%" size={350} opacity={0.1} />

      <div style={{ ...S.card, maxWidth: 580, position: "relative", zIndex: 1 }}>
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <div style={S.badge100}>
            <span style={{ fontSize: 38, fontWeight: 900, letterSpacing: "-1px", color: "#d4a843" }}>100</span>
            <span style={{ fontSize: 11, fontWeight: 600, color: "#d4a843", letterSpacing: "3px", textTransform: "uppercase", marginTop: 2 }}>Years</span>
          </div>
          <div style={{ marginBottom: 4 }}><span style={S.tagline}>GUERBET</span></div>
          <div style={{ fontSize: 12, letterSpacing: "4px", color: "#6b8a9a", textTransform: "uppercase", fontFamily: "'Courier New',monospace" }}>
            1926 — 2026
          </div>
        </div>

        <div style={S.divider} />

        <div style={S.tabRow}>
          {["play", "leaderboard"].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ ...S.tabBtn, ...(tab === t ? S.tabBtnActive : {}) }}>
              {t === "play" ? "🎮  Play" : "🏅  Leaderboard"}
            </button>
          ))}
        </div>

        {tab === "play" && (
          <div style={{ textAlign: "center" }}>
            <h1 style={{ ...S.heroTitle, fontSize: 44, marginTop: 8 }}>Radiology<br />Challenge</h1>
            <p style={{ color: "#7a9ab0", fontSize: 15, lineHeight: 1.7, marginBottom: 4, fontFamily: "Georgia,serif" }}>
              10 questions · 100 second countdown
            </p>
            <p style={{ color: "#4a6a7a", fontSize: 13, marginBottom: 28, fontFamily: "'Courier New',monospace", letterSpacing: "1px" }}>
              RML — Radiology Teaching Course 2026
            </p>
            <div style={S.scoringInfo}>
              <div style={S.scoreItem}><span style={S.scoreIcon}>✓</span><span>100 pts per correct answer</span></div>
              <div style={S.scoreItem}><span style={S.scoreIcon}>⚡</span><span>Time remaining × 3 bonus pts</span></div>
            </div>
            <button
              onClick={onStart}
              style={{ ...S.btnPrimary, ...(pulse ? S.btnPulse : {}) }}
              onMouseEnter={e => e.currentTarget.style.transform = "scale(1.03)"}
              onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
            >
              START CHALLENGE
            </button>
          </div>
        )}

        {tab === "leaderboard" && (
          <div>
            <LeaderboardList entries={leaderboardEntries} onRemove={onRemove} onReset={onReset} />
            <button onClick={onStart} style={{ ...S.btnPrimary, marginTop: 20 }}>START CHALLENGE</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── NAME SCREEN ──────────────────────────────────────────────────────────────
function NameScreen({ onSubmit }) {
  const [name, setName] = useState("");
  const [specialty, setSpecialty] = useState("");

  return (
    <div style={S.screen}>
      <ScanLines />
      <GlowOrb color="#00bfff" x="50%" y="50%" size={500} opacity={0.08} />
      <div style={{ ...S.card, maxWidth: 480, position: "relative", zIndex: 1 }}>
        <div style={{ fontSize: 11, letterSpacing: "4px", color: "#00bfff", textTransform: "uppercase", marginBottom: 28, fontFamily: "'Courier New',monospace" }}>
          ▶ Registration
        </div>
        <h2 style={{ fontSize: 30, fontWeight: 800, color: "#e8f4f8", marginBottom: 8 }}>Who's<br />playing?</h2>
        <p style={{ color: "#4a6a7a", fontSize: 14, marginBottom: 32, fontFamily: "Georgia,serif" }}>Your name will appear on the leaderboard.</p>

        <label style={S.label}>Your Name</label>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Dr. ..." style={S.input} maxLength={30}
          onKeyDown={e => e.key === "Enter" && name.trim() && specialty && onSubmit(name.trim(), specialty)} />

        <label style={{ ...S.label, marginTop: 20 }}>Specialty</label>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {["Radiologist", "Interventional", "Resident", "Other"].map(s => (
            <button key={s} onClick={() => setSpecialty(s)} style={{ ...S.chip, ...(specialty === s ? S.chipActive : {}) }}>{s}</button>
          ))}
        </div>

        <button onClick={() => name.trim() && specialty && onSubmit(name.trim(), specialty)}
          disabled={!name.trim() || !specialty}
          style={{ ...S.btnPrimary, marginTop: 36, opacity: (!name.trim() || !specialty) ? 0.4 : 1 }}>
          LET'S GO →
        </button>
      </div>
    </div>
  );
}

// ─── QUIZ SCREEN ──────────────────────────────────────────────────────────────
function QuizScreen({ name, onFinish }) {
  const [qIdx, setQIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TOTAL_TIME);
  const [selected, setSelected] = useState(null);
  const [showFact, setShowFact] = useState(false);
  const [score, setScore] = useState(0);

  const timerRef    = useRef(null);
  const factRef     = useRef(null);
  const timeRef     = useRef(TOTAL_TIME);   // mirror of timeLeft, readable in closures
  const answersRef  = useRef([]);            // accumulates booleans
  const finishedRef = useRef(false);

  const finish = useCallback((finalAnswers, finalTime) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearInterval(timerRef.current);
    clearTimeout(factRef.current);
    const correct = finalAnswers.filter(Boolean).length;
    const finalScore = correct * POINTS_PER_CORRECT + Math.max(0, finalTime) * TIME_BONUS_MULTIPLIER;
    // Call synchronously — no async, no race condition
    onFinish({ score: finalScore, correct, total: QUESTIONS.length, timeUsed: TOTAL_TIME - finalTime });
  }, [onFinish]);

  const startTick = useCallback(() => {
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      timeRef.current -= 1;
      setTimeLeft(timeRef.current);
      if (timeRef.current <= 0) finish(answersRef.current, 0);
    }, 1000);
  }, [finish]);

  useEffect(() => {
    startTick();
    return () => { clearInterval(timerRef.current); clearTimeout(factRef.current); };
  }, [startTick]);

  const handleAnswer = (idx) => {
    if (selected !== null || showFact || finishedRef.current) return;
    clearInterval(timerRef.current);

    const isCorrect = QUESTIONS[qIdx].correct === idx;
    setSelected(idx);
    setShowFact(true);
    answersRef.current = [...answersRef.current, isCorrect];
    if (isCorrect) setScore(s => s + POINTS_PER_CORRECT);

    factRef.current = setTimeout(() => {
      setShowFact(false);
      setSelected(null);
      const next = qIdx + 1;
      if (next >= QUESTIONS.length) {
        finish(answersRef.current, timeRef.current);
      } else {
        setQIdx(next);
        startTick();
      }
    }, 2200);
  };

  const q = QUESTIONS[qIdx];
  const pct = (timeLeft / TOTAL_TIME) * 100;
  const tColor = timeLeft > 30 ? "#00e5a0" : timeLeft > 10 ? "#f0c040" : "#ff4f4f";

  return (
    <div style={S.screen}>
      <ScanLines />
      <GlowOrb color={tColor} x="90%" y="10%" size={300} opacity={0.12} />

      <div style={S.quizHeader}>
        <div>
          <div style={{ fontSize: 11, color: "#4a6a7a", letterSpacing: "3px", textTransform: "uppercase", fontFamily: "'Courier New',monospace" }}>RML 2026</div>
          <div style={{ fontSize: 14, color: "#7a9ab0", fontWeight: 600 }}>{name}</div>
        </div>
        <div style={{ ...S.timerCircle, borderColor: tColor, color: tColor, boxShadow: `0 0 20px ${tColor}44` }}>
          <span style={{ fontSize: 28, fontWeight: 900, fontFamily: "'Courier New',monospace" }}>{timeLeft}</span>
          <span style={{ fontSize: 10, letterSpacing: "2px", color: "#4a6a7a" }}>SECS</span>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 11, color: "#4a6a7a", letterSpacing: "3px", textTransform: "uppercase", fontFamily: "'Courier New',monospace" }}>Score</div>
          <div style={{ fontSize: 22, color: "#d4a843", fontWeight: 900 }}>{score + Math.max(0, timeLeft) * TIME_BONUS_MULTIPLIER}</div>
        </div>
      </div>

      <div style={S.timerBarBg}>
        <div style={{ ...S.timerBarFill, width: `${pct}%`, background: tColor, boxShadow: `0 0 8px ${tColor}88` }} />
      </div>

      <div style={{ ...S.questionArea, zIndex: 1, position: "relative" }}>
        <div style={{ display: "flex", gap: 6, marginBottom: 24 }}>
          {QUESTIONS.map((_, i) => (
            <div key={i} style={{ width: i === qIdx ? 20 : 8, height: 8, borderRadius: 4, transition: "all 0.3s",
              background: i < qIdx ? "#00e5a0" : i === qIdx ? "#00bfff" : "#1a3040" }} />
          ))}
        </div>
        <div style={{ fontSize: 11, color: "#4a6a7a", letterSpacing: "3px", marginBottom: 12, fontFamily: "'Courier New',monospace" }}>
          QUESTION {qIdx + 1} OF {QUESTIONS.length}{qIdx === QUESTIONS.length - 1 ? " · 🎯 FINAL" : ""}
        </div>
        <h2 style={S.questionText}>{q.q}</h2>

        <div style={S.optionsGrid}>
          {q.options.map((opt, i) => {
            let st = { ...S.optionBtn };
            if (showFact) {
              if (i === q.correct) st = { ...st, ...S.optionCorrect };
              else if (i === selected) st = { ...st, ...S.optionWrong };
            }
            return (
              <button key={i} onClick={() => handleAnswer(i)} style={st} disabled={selected !== null}>
                <span style={S.optionLetter}>{["A","B","C","D"][i]}</span>
                <span style={{ fontSize: 15, lineHeight: 1.4 }}>{opt}</span>
              </button>
            );
          })}
        </div>

        {showFact && (
          <div style={{ ...S.factBox, borderColor: selected === q.correct ? "#00e5a0" : "#ff4f4f" }}>
            <span style={{ fontSize: 18, marginRight: 10 }}>{selected === q.correct ? "✓" : "✗"}</span>
            <span style={{ fontFamily: "Georgia,serif", color: "#a0c4d8", fontSize: 14, lineHeight: 1.6 }}>{q.fact}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── RESULT SCREEN ────────────────────────────────────────────────────────────
function ResultScreen({ name, result, rank, total, onViewLeaderboard, onPlayAgain }) {
  const { score, correct, timeUsed } = result;
  const pct = Math.round((correct / QUESTIONS.length) * 100);
  const grade = correct === QUESTIONS.length ? "🏆 Perfect Score!"
    : correct >= 8 ? "🎖️ Excellent!"
    : correct >= 5 ? "👍 Good Effort!"
    : "📚 Keep Learning!";

  return (
    <div style={S.screen}>
      <ScanLines />
      <GlowOrb color="#d4a843" x="30%" y="40%" size={400} opacity={0.15} />
      <GlowOrb color="#00e5a0" x="70%" y="60%" size={300} opacity={0.1} />

      <div style={{ ...S.card, maxWidth: 500, textAlign: "center", position: "relative", zIndex: 1 }}>
        <div style={{ fontSize: 40, marginBottom: 8 }}>{grade.split(" ")[0]}</div>
        <h2 style={{ fontSize: 28, fontWeight: 900, color: "#e8f4f8", marginBottom: 4 }}>{grade.split(" ").slice(1).join(" ")}</h2>
        <p style={{ color: "#4a6a7a", fontFamily: "'Courier New',monospace", fontSize: 13, marginBottom: 8 }}>{name}</p>

        {/* Rank badge */}
        <div style={{ display: "inline-block", background: "rgba(212,168,67,0.1)", border: "1px solid rgba(212,168,67,0.3)",
          borderRadius: 20, padding: "4px 16px", marginBottom: 24, fontSize: 13, color: "#d4a843", fontWeight: 700 }}>
          🏅 Rank #{rank} of {total} {total === 1 ? "player" : "players"}
        </div>

        <div style={S.scoreRing}>
          <div style={{ fontSize: 48, fontWeight: 900, color: "#d4a843", lineHeight: 1 }}>{score}</div>
          <div style={{ fontSize: 12, color: "#4a6a7a", letterSpacing: "3px", textTransform: "uppercase" }}>points</div>
        </div>

        <div style={S.statsRow}>
          <div style={S.stat}><div style={S.statNum}>{correct}/{QUESTIONS.length}</div><div style={S.statLabel}>Correct</div></div>
          <div style={S.stat}><div style={S.statNum}>{timeUsed}s</div><div style={S.statLabel}>Time Used</div></div>
          <div style={S.stat}><div style={S.statNum}>{pct}%</div><div style={S.statLabel}>Accuracy</div></div>
        </div>

        <div style={{ ...S.divider, margin: "24px 0" }} />
        <p style={{ fontSize: 12, color: "#4a6a7a", fontFamily: "Georgia,serif", fontStyle: "italic", marginBottom: 28 }}>
          "Celebrating 100 years of advancing imaging — Guerbet, 1926–2026"
        </p>

        <div style={{ display: "flex", gap: 12 }}>
          <button onClick={onViewLeaderboard} style={{ ...S.btnPrimary, flex: 1 }}>🏅 LEADERBOARD</button>
          <button onClick={onPlayAgain} style={{ ...S.btnSecondary, flex: 1 }}>↩ PLAY AGAIN</button>
        </div>
      </div>
    </div>
  );
}

// ─── LEADERBOARD SCREEN ───────────────────────────────────────────────────────
function LeaderboardScreen({ entries, highlightId, onRemove, onReset, onBack }) {
  const board = sortedBoard(entries).slice(0, 10);
  const medals = ["🥇", "🥈", "🥉"];
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div style={S.screen}>
      <ScanLines />
      <GlowOrb color="#d4a843" x="50%" y="20%" size={400} opacity={0.12} />

      <div style={{ ...S.card, maxWidth: 520, position: "relative", zIndex: 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 11, color: "#d4a843", letterSpacing: "4px", textTransform: "uppercase", fontFamily: "'Courier New',monospace", marginBottom: 6 }}>
              Hall of Fame
            </div>
            <h2 style={{ fontSize: 30, fontWeight: 900, color: "#e8f4f8", margin: 0 }}>Leaderboard</h2>
          </div>
          <div style={S.badge100Small}>100<br /><span style={{ fontSize: 9 }}>YRS</span></div>
        </div>

        {board.length === 0 ? (
          <div style={{ textAlign: "center", color: "#4a6a7a", padding: "32px 0", fontFamily: "Georgia,serif", fontStyle: "italic" }}>
            No entries yet — be the first to play!
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 400, overflowY: "auto" }}>
            {board.map((entry, i) => (
              <div key={entry.id} style={{
                ...S.leaderRow,
                ...(i === 0 ? S.leaderRowFirst : {}),
                ...(entry.id === highlightId ? S.leaderRowHighlight : {}),
              }}>
                <span style={{ fontSize: i < 3 ? 22 : 14, width: 30, textAlign: "center", color: i >= 3 ? "#3a5a6a" : undefined }}>
                  {i < 3 ? medals[i] : i + 1}
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: i === 0 ? "#d4a843" : entry.id === highlightId ? "#00e5a0" : "#c0d8e4" }}>
                    {entry.name} {entry.id === highlightId ? "← you" : ""}
                  </div>
                  <div style={{ fontSize: 11, color: "#3a5a6a", fontFamily: "'Courier New',monospace" }}>
                    {entry.specialty} · {entry.correct}/{QUESTIONS.length} correct
                  </div>
                </div>
                <div style={{ fontSize: 22, fontWeight: 900, color: i === 0 ? "#d4a843" : "#00bfff", marginRight: 6 }}>{entry.score}</div>
                <button onClick={() => onRemove(entry.id)} style={S.removeBtn} title="Remove">✕</button>
              </div>
            ))}
          </div>
        )}

        <div style={{ marginTop: 14, display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 8 }}>
          {!confirmReset ? (
            <button onClick={() => setConfirmReset(true)} style={S.btnDanger}>🗑 Reset All</button>
          ) : (
            <>
              <span style={{ fontSize: 12, color: "#ff6060", fontFamily: "'Courier New',monospace" }}>Sure?</span>
              <button onClick={() => { onReset(); setConfirmReset(false); }} style={{ ...S.btnDanger, padding: "6px 14px" }}>Yes, clear</button>
              <button onClick={() => setConfirmReset(false)} style={{ ...S.btnSecondary, padding: "6px 14px", fontSize: 12 }}>Cancel</button>
            </>
          )}
        </div>

        <button onClick={onBack} style={{ ...S.btnSecondary, marginTop: 16, width: "100%" }}>← BACK TO HOME</button>
      </div>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen]           = useState("splash");
  const [player, setPlayer]           = useState(null);
  const [result, setResult]           = useState(null);
  const [lastEntryId, setLastEntryId] = useState(null);

  // ── Single source of truth for ALL leaderboard data ──
  const [lbEntries, setLbEntries] = useState([]);
  const [lbLoaded, setLbLoaded]   = useState(false);

  // Load from storage once on mount
  useEffect(() => {
    loadFromStorage().then(data => {
      setLbEntries(data);
      setLbLoaded(true);
    });
  }, []);

  // Persist to storage whenever entries change (after initial load)
  useEffect(() => {
    if (lbLoaded) saveToStorage(lbEntries);
  }, [lbEntries, lbLoaded]);

  const handleNameSubmit = (name, specialty) => {
    setPlayer({ name, specialty });
    setScreen("quiz");
  };

  // ── This is now synchronous — no async, no race ──
  const handleFinish = useCallback((res) => {
    const newEntry = {
      id: Date.now().toString(),
      name: player?.name ?? "Unknown",
      specialty: player?.specialty ?? "",
      score: res.score,
      correct: res.correct,
    };
    setLbEntries(prev => [...prev, newEntry]);  // instant, synchronous update
    setLastEntryId(newEntry.id);
    setResult(res);
    setScreen("result");
  }, [player]);

  const handleRemove = useCallback((id) => {
    setLbEntries(prev => prev.filter(e => e.id !== id));
  }, []);

  const handleReset = useCallback(() => {
    setLbEntries([]);
  }, []);

  // Compute rank for result screen
  const rank = (() => {
    if (!result || !lastEntryId) return 1;
    const sorted = sortedBoard(lbEntries);
    const idx = sorted.findIndex(e => e.id === lastEntryId);
    return idx === -1 ? sorted.length : idx + 1;
  })();

  if (!lbLoaded) {
    return (
      <div style={{ ...S.root, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ color: "#4a6a7a", fontFamily: "'Courier New',monospace", letterSpacing: "3px" }}>LOADING...</div>
      </div>
    );
  }

  return (
    <div style={S.root}>
      {screen === "splash" && (
        <SplashScreen
          onStart={() => setScreen("name")}
          leaderboardEntries={lbEntries}
          onRemove={handleRemove}
          onReset={handleReset}
        />
      )}
      {screen === "name" && <NameScreen onSubmit={handleNameSubmit} />}
      {screen === "quiz" && <QuizScreen name={player?.name} onFinish={handleFinish} />}
      {screen === "result" && result && (
        <ResultScreen
          name={player?.name}
          result={result}
          rank={rank}
          total={lbEntries.length}
          onViewLeaderboard={() => setScreen("leaderboard")}
          onPlayAgain={() => { setPlayer(null); setResult(null); setLastEntryId(null); setScreen("name"); }}
        />
      )}
      {screen === "leaderboard" && (
        <LeaderboardScreen
          entries={lbEntries}
          highlightId={lastEntryId}
          onRemove={handleRemove}
          onReset={handleReset}
          onBack={() => setScreen("splash")}
        />
      )}
    </div>
  );
}

// ─── STYLES ───────────────────────────────────────────────────────────────────
const S = {
  root: { minHeight: "100vh", background: "#060e14", fontFamily: "'Segoe UI','Helvetica Neue',sans-serif", color: "#e8f4f8", overflowX: "hidden" },
  screen: { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px 20px", position: "relative", overflow: "hidden" },
  card: { background: "rgba(8,18,28,0.92)", border: "1px solid rgba(0,191,255,0.12)", borderRadius: 20, padding: "40px 36px", width: "100%", backdropFilter: "blur(20px)", boxShadow: "0 24px 80px rgba(0,0,0,0.6)" },
  badge100: { display: "inline-flex", flexDirection: "column", alignItems: "center", border: "2px solid #d4a843", borderRadius: 12, padding: "8px 16px", marginBottom: 20, boxShadow: "0 0 30px rgba(212,168,67,0.3)" },
  badge100Small: { display: "flex", flexDirection: "column", alignItems: "center", border: "2px solid #d4a843", borderRadius: 10, padding: "6px 12px", fontSize: 16, fontWeight: 900, color: "#d4a843", lineHeight: 1.2, textAlign: "center" },
  tagline: { fontSize: 13, letterSpacing: "8px", color: "#00bfff", textTransform: "uppercase", fontWeight: 700 },
  heroTitle: { fontSize: 52, fontWeight: 900, color: "#e8f4f8", letterSpacing: "-2px", lineHeight: 1.05, margin: "16px 0 10px" },
  divider: { height: 1, background: "linear-gradient(90deg,transparent,rgba(0,191,255,0.3),transparent)", margin: "20px 0" },
  scoringInfo: { background: "rgba(0,191,255,0.04)", border: "1px solid rgba(0,191,255,0.1)", borderRadius: 12, padding: "16px 20px", marginBottom: 28, textAlign: "left" },
  scoreItem: { display: "flex", alignItems: "center", gap: 10, marginBottom: 8, fontSize: 13, color: "#7a9ab0" },
  scoreIcon: { color: "#00e5a0", fontSize: 16, width: 20 },
  btnPrimary: { width: "100%", padding: "16px", background: "linear-gradient(135deg,#0070a8,#00bfff)", color: "#fff", border: "none", borderRadius: 12, fontSize: 14, fontWeight: 800, letterSpacing: "2px", cursor: "pointer", transition: "all 0.2s", boxShadow: "0 8px 24px rgba(0,191,255,0.3)", textTransform: "uppercase" },
  btnPulse: { boxShadow: "0 8px 40px rgba(0,191,255,0.6)", transform: "scale(1.01)" },
  btnSecondary: { padding: "14px 20px", background: "transparent", color: "#7a9ab0", border: "1px solid rgba(0,191,255,0.2)", borderRadius: 12, fontSize: 13, fontWeight: 700, letterSpacing: "2px", cursor: "pointer", textTransform: "uppercase", transition: "all 0.2s" },
  btnDanger: { padding: "8px 16px", background: "rgba(255,80,80,0.08)", color: "#ff6060", border: "1px solid rgba(255,80,80,0.25)", borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: "pointer", letterSpacing: "1px" },
  removeBtn: { width: 26, height: 26, background: "rgba(255,80,80,0.08)", border: "1px solid rgba(255,80,80,0.2)", borderRadius: 6, color: "#ff6060", fontSize: 11, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  label: { display: "block", fontSize: 11, letterSpacing: "3px", color: "#4a6a7a", textTransform: "uppercase", marginBottom: 10, fontFamily: "'Courier New',monospace" },
  input: { width: "100%", background: "rgba(0,191,255,0.04)", border: "1px solid rgba(0,191,255,0.2)", borderRadius: 10, padding: "14px 16px", color: "#e8f4f8", fontSize: 16, outline: "none", boxSizing: "border-box", fontFamily: "'Segoe UI',sans-serif" },
  chip: { padding: "8px 16px", background: "rgba(0,191,255,0.04)", border: "1px solid rgba(0,191,255,0.15)", borderRadius: 20, color: "#4a6a7a", fontSize: 13, cursor: "pointer", transition: "all 0.2s" },
  chipActive: { background: "rgba(0,191,255,0.15)", borderColor: "#00bfff", color: "#00bfff", boxShadow: "0 0 12px rgba(0,191,255,0.2)" },
  tabRow: { display: "flex", gap: 8, marginBottom: 24 },
  tabBtn: { flex: 1, padding: "12px", background: "rgba(0,191,255,0.04)", border: "1px solid rgba(0,191,255,0.12)", borderRadius: 10, color: "#4a6a7a", fontSize: 14, fontWeight: 700, cursor: "pointer", letterSpacing: "1px", transition: "all 0.2s" },
  tabBtnActive: { background: "rgba(0,191,255,0.12)", borderColor: "#00bfff", color: "#00bfff", boxShadow: "0 0 16px rgba(0,191,255,0.15)" },
  quizHeader: { position: "fixed", top: 0, left: 0, right: 0, zIndex: 10, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 28px", background: "rgba(6,14,20,0.95)", borderBottom: "1px solid rgba(0,191,255,0.08)", backdropFilter: "blur(20px)" },
  timerCircle: { width: 72, height: 72, borderRadius: "50%", border: "3px solid", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", transition: "border-color 0.5s,box-shadow 0.5s,color 0.5s" },
  timerBarBg: { position: "fixed", top: 73, left: 0, right: 0, height: 3, background: "#0a1a24", zIndex: 10 },
  timerBarFill: { height: "100%", transition: "width 1s linear,background 0.5s" },
  questionArea: { marginTop: 100, width: "100%", maxWidth: 640, padding: "0 20px" },
  questionText: { fontSize: 24, fontWeight: 800, color: "#e8f4f8", lineHeight: 1.3, marginBottom: 28, letterSpacing: "-0.3px" },
  optionsGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 },
  optionBtn: { display: "flex", alignItems: "flex-start", gap: 12, padding: "16px", background: "rgba(8,18,28,0.9)", border: "1px solid rgba(0,191,255,0.15)", borderRadius: 12, color: "#c0d8e4", fontSize: 15, cursor: "pointer", textAlign: "left", transition: "all 0.15s", lineHeight: 1.4 },
  optionCorrect: { background: "rgba(0,229,160,0.12)", borderColor: "#00e5a0", color: "#00e5a0", boxShadow: "0 0 16px rgba(0,229,160,0.2)" },
  optionWrong: { background: "rgba(255,79,79,0.1)", borderColor: "#ff4f4f", color: "#ff7070" },
  optionLetter: { background: "rgba(0,191,255,0.1)", color: "#00bfff", borderRadius: 6, width: 24, height: 24, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, flexShrink: 0, marginTop: 1, fontFamily: "'Courier New',monospace" },
  factBox: { display: "flex", alignItems: "flex-start", gap: 12, background: "rgba(0,191,255,0.04)", border: "1px solid", borderRadius: 12, padding: "14px 18px", marginTop: 8 },
  scoreRing: { width: 140, height: 140, borderRadius: "50%", border: "3px solid rgba(212,168,67,0.4)", margin: "0 auto 28px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", boxShadow: "0 0 40px rgba(212,168,67,0.2)" },
  statsRow: { display: "flex", justifyContent: "space-around", gap: 10 },
  stat: { textAlign: "center" },
  statNum: { fontSize: 26, fontWeight: 900, color: "#e8f4f8" },
  statLabel: { fontSize: 11, color: "#4a6a7a", letterSpacing: "2px", textTransform: "uppercase" },
  leaderRow: { display: "flex", alignItems: "center", gap: 14, padding: "14px 16px", background: "rgba(0,191,255,0.03)", border: "1px solid rgba(0,191,255,0.08)", borderRadius: 12 },
  leaderRowFirst: { background: "rgba(212,168,67,0.08)", borderColor: "rgba(212,168,67,0.25)", boxShadow: "0 0 20px rgba(212,168,67,0.1)" },
  leaderRowHighlight: { background: "rgba(0,229,160,0.07)", borderColor: "rgba(0,229,160,0.3)", boxShadow: "0 0 16px rgba(0,229,160,0.1)" },
};
