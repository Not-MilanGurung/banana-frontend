import { api } from "@/lib/api";
import { getUser } from "@/lib/session";
import { modeLabel, type Difficulty } from "@/lib/modes";

type Entry = { username: string; highScore: number };

export default async function Leaderboard({ difficulty }: { difficulty: Difficulty }) {
  const [res, user] = await Promise.all([api(`/scores/leaderboard?difficulty=${difficulty}`), getUser()]);
  const entries: Entry[] = res.ok ? await res.json() : [];

  return (
    <>
      <h2 className="title">Leaderboard · {modeLabel(difficulty)}</h2>
      {entries.length === 0 ? (
        <p>No scores yet.</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th className="col-rank">#</th>
              <th className="col-user">Username</th>
              <th className="col-score">Score</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e, i) => {
              const classes = [e.username === user?.username ? "row-me" : "", i < 3 ? "row-top" : ""].filter(Boolean).join(" ");

              return (
                <tr key={e.username} className={classes || undefined}>
                  <td className="col-rank">{i + 1}</td>
                  <td className="col-user" title={e.username}>
                    {e.username}
                  </td>
                  <td className="col-score">{e.highScore}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </>
  );
}
