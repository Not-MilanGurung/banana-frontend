"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { post, errorMessage } from "@/lib/client-api";
import { MODES, type Difficulty, type Scores } from "@/lib/modes";

type GameState = {
  gameId: number;
  question: string;
  streak: number;
  difficulty: Difficulty;
  timeLimitMs: number; // 0 = no limit
};
type Reason = "WRONG" | "TIMEOUT" | null;
type AnswerResult = {
  correct: boolean;
  gameOver: boolean;
  reason: Reason;
  streak: number;
  highScore: number;
  nextQuestion: string | null;
};
type Phase = "idle" | "playing" | "over";

export default function Game({ initialScores, initialMode }: { initialScores: Scores; initialMode: Difficulty }) {
  const router = useRouter();
  const busy = useRef(false); // blocks double submits and submit/timeout races
  const [phase, setPhase] = useState<Phase>("idle");
  const [mode, setMode] = useState<Difficulty>(initialMode);
  const [scores, setScores] = useState<Scores>(initialScores);
  const [game, setGame] = useState<GameState | null>(null);
  const [finalStreak, setFinalStreak] = useState(0);
  const [reason, setReason] = useState<Reason>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  // countdown: starts when the puzzle image has loaded
  const [timerStart, setTimerStart] = useState<number | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);

  const [imgLoaded, setImgLoaded] = useState(false);

  function changeMode(m: Difficulty) {
    if (phase === "playing") return;
    setMode(m);
    router.replace(`?mode=${m}`, { scroll: false }); // leaderboard follows the URL
  }

  const handleResult = useCallback(
    (result: AnswerResult) => {
      setScores((s) => ({ ...s, [mode]: result.highScore }));
      setTimerStart(null);
      setRemaining(null);
      if (result.gameOver) {
        setFinalStreak(result.streak);
        setReason(result.reason);
        setPhase("over");
        router.refresh(); // refresh the leaderboard
      } else if (result.nextQuestion) {
        const next = result.nextQuestion;
        setGame((g) => (g ? { ...g, question: next, streak: result.streak } : g));
        if (result.highScore > scores[mode]) router.refresh();
      }
    },
    [mode, scores, router],
  );

  async function start() {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError("");
    try {
      const res = await post("/game/start", { difficulty: mode });
      if (res.status === 401) return router.replace("/login");
      if (!res.ok) return setError(await errorMessage(res));
      setGame(await res.json());
      setReason(null);
      setTimerStart(null);
      setRemaining(null);
      setPhase("playing");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  const submit = useCallback(
    async (answer: number) => {
      if (busy.current || !game) return;
      busy.current = true;
      setPending(true);
      setError("");
      try {
        const res = await post("/game/answer", { gameId: game.gameId, answer });
        if (res.status === 401) return router.replace("/login");
        if (!res.ok) return setError(await errorMessage(res));
        handleResult(await res.json());
      } finally {
        busy.current = false;
        setPending(false);
      }
    },
    [game, handleResult, router],
  );

  const timeUp = useCallback(async () => {
    if (busy.current || !game) return;
    busy.current = true;
    setPending(true);
    try {
      const body = { gameId: game.gameId };
      let res = await post("/game/timeout", body);
      if (res.status === 400) {
        // the client timer started at image load, so the server can be a hair behind: retry once
        await new Promise((r) => setTimeout(r, 400));
        res = await post("/game/timeout", body);
      }
      if (res.status === 401) return router.replace("/login");
      if (!res.ok) return setError(await errorMessage(res));
      handleResult(await res.json());
    } finally {
      busy.current = false;
      setPending(false);
    }
  }, [game, handleResult, router]);

  // countdown
  useEffect(() => {
    if (phase !== "playing" || !game || game.timeLimitMs === 0 || timerStart === null) return;
    const limit = game.timeLimitMs;
    const id = setInterval(() => {
      const left = limit - (performance.now() - timerStart);
      if (left <= 0) {
        clearInterval(id);
        setRemaining(0);
        setTimerStart(null);
        timeUp();
      } else {
        setRemaining(left);
      }
    }, 50);
    return () => clearInterval(id);
  }, [phase, game, timerStart, timeUp]);

  // keyboard: press 0-9 to answer
  useEffect(() => {
    if (phase !== "playing") return;
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) submit(Number(e.key));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, submit]);

  
  const untimedModes = MODES.filter((m) => !m.timed);
  const timedModes = MODES.filter((m) => m.timed);
  const modeInfo = MODES.find((m) => m.value === mode);
  const timed = game ? game.timeLimitMs > 0 : !!modeInfo?.timed;
  const playing = phase === "playing" && !!game;

  const message =
    phase === "over"
      ? `${reason === "TIMEOUT" ? "Time's up!" : "Wrong!"} Your streak was ${finalStreak}.`
      : playing
        ? "Which digit is missing? (press 0–9)"
        : "Pick a mode, then press Start.";

  return (
    <section className="panel">
      {/* Mode picker, grouped with headings */}
      <div className="mode-groups">
        {[
          { title: "Relaxed", list: untimedModes },
          { title: "Timed", list: timedModes },
        ].map((g) => (
          <div key={g.title} className="mode-group">
            <div className="group-label">{g.title}</div>
            <div className="modes">
              {g.list.map((m) => (
                <button
                  key={m.value}
                  className={`btn ${mode === m.value ? "btn-primary" : "btn-secondary"}`}
                  disabled={phase === "playing"}
                  onClick={() => changeMode(m.value)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="stats">
        <div>
          <div className="stat-label">Mode</div>
          <div className="stat-value stat-small">{modeInfo?.label}</div>
        </div>
        <div>
          <div className="stat-label">Streak</div>
          <div className="stat-value">{phase === "playing" ? game?.streak : phase === "over" ? finalStreak : 0}</div>
        </div>
        <div>
          <div className="stat-label">Best</div>
          <div className="stat-value">{scores[mode]}</div>
        </div>
      </div>

      {/* Timer slot: always occupies the same height */}
      <div className="timer-slot">
        {timed ? (
          <div className="timer">
            <div
              className="timer-fill"
              style={{
                width: playing && game ? `${((remaining ?? game.timeLimitMs) / game.timeLimitMs) * 100}%` : "100%",
                opacity: playing ? 1 : 0.3,
              }}
            />
          </div>
        ) : (
          <div className="no-limit">No time limit, take your time</div>
        )}
      </div>

      {/* Puzzle frame: fixed size whether or not there's an image */}
      <div className="puzzle-frame">
        {playing && game ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={`${game.gameId}-${game.streak}`}
              className="puzzle"
              style={{ visibility: imgLoaded ? "visible" : "hidden" }}
              src={game.question}
              alt="Find the missing digit"
              onLoad={() => {
                setImgLoaded(true);
                setTimerStart(performance.now());
                setRemaining(game.timeLimitMs);
              }}
              onError={() => setError("Puzzle image failed to load")}
            />
            {!imgLoaded && <span className="puzzle-placeholder">Loading puzzle…</span>}
          </>
        ) : (
          <span className="puzzle-placeholder">{phase === "over" ? "Game over" : "Your puzzle will appear here"}</span>
        )}
      </div>

      {/* Message + error slots reserve their height */}
      <p className={`message ${phase === "over" ? "error" : ""}`}>{message}</p>
      <p className="error error-slot">{error}</p>

      {/* Digit pad always present, just disabled when not playing */}
      <div className="digits">
        {Array.from({ length: 10 }, (_, d) => (
          <button key={d} className="btn btn-primary" disabled={pending || !playing || !imgLoaded} onClick={() => submit(d)}>
            {d}
          </button>
        ))}
      </div>

      <button className="btn btn-secondary btn-start" disabled={pending || phase === "playing"} onClick={start}>
        {pending ? "..." : phase === "over" ? "Play again" : "Start"}
      </button>
    </section>
  );
}
