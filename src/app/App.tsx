import { useState } from "react";
import { Link, NavLink, Route, Routes } from "react-router-dom";
import { Players } from "../features/Players";
import { Game, NewGame } from "../features/Game";
import { History, MatchDetail, Statistics } from "../features/Insights";
function Home() {
  return (
    <section className="hero">
      <p className="eyebrow">THE CLASSIC. REIMAGINED.</p>
      <h1>
        Rock. Paper.
        <br />
        Scissors.
      </h1>
      <p>Challenge a friend or face the computer. First to two wins.</p>
      <div className="hero-icons" aria-hidden="true">
        ✊ ✋ ✌️
      </div>
      <Link className="primary" to="/arena">
        Play now
      </Link>
    </section>
  );
}
export function App() {
  const [dark, setDark] = useState(
    () => localStorage.getItem("theme") !== "light",
  );
  return (
    <div className="shell" data-theme={dark ? "dark" : "light"}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header>
        <Link className="brand" to="/">
          ✊ RPS<span>ARENA</span>
        </Link>
        <nav aria-label="Main navigation">
          <NavLink to="/" end>
            Home
          </NavLink>
          <NavLink to="/arena">Play</NavLink>
          <NavLink to="/players">Players</NavLink>
          <NavLink to="/history">History</NavLink>
          <NavLink to="/statistics">Stats</NavLink>
        </nav>
        <button
          aria-label="Toggle color theme"
          onClick={() => {
            localStorage.setItem("theme", dark ? "light" : "dark");
            setDark(!dark);
          }}
        >
          {dark ? "☀" : "☾"}
        </button>
      </header>
      <main id="main-content" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/players" element={<Players />} />
          <Route path="/arena" element={<NewGame />} />
          <Route path="/arena/:id" element={<Game />} />
          <Route path="/history" element={<History />} />
          <Route path="/history/:id" element={<MatchDetail />} />
          <Route path="/statistics" element={<Statistics />} />
          <Route
            path="*"
            element={
              <>
                <h1>Page not found</h1>
                <Link to="/">Home</Link>
              </>
            }
          />
        </Routes>
      </main>
      <footer>RPS Arena · v0.3.0 · Portfolio project</footer>
    </div>
  );
}
