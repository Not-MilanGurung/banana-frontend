import { api } from '@/lib/api'
import { getUser } from '@/lib/session'
import { modeLabel, type Difficulty } from '@/lib/modes'

type Entry = { username: string; highScore: number }

export default async function Leaderboard({ difficulty }: { difficulty: Difficulty }) {
  const [res, user] = await Promise.all([
    api(`/scores/leaderboard?difficulty=${difficulty}`),
    getUser(),
  ])
  const entries: Entry[] = res.ok ? await res.json() : []

  return (
    <>
      <h2 className="title">Leaderboard · {modeLabel(difficulty)}</h2>
      {entries.length === 0 ? (
        <p>No scores yet.</p>
      ) : (
        <table className="table">
          <tbody>
            {entries.map((e, i) => (
              <tr key={e.username} className={e.username === user?.username ? 'row-me' : undefined}>
                <td>{i + 1}</td>
                <td>{e.username}</td>
                <td>{e.highScore}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}