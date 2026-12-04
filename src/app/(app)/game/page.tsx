import { Suspense } from 'react';
import Game from '@/components/Game';
import Leaderboard from '@/components/Leaderboard';
import { api } from '@/lib/api';
import { EMPTY_SCORES, parseMode, type Scores } from '@/lib/modes';

export const instant = false;

type Props = { searchParams: Promise<{ mode?: string }> }

/**
 * Parses the game mode from the search params and loads the users scores and returns the game element
 */
async function GameLoader({ searchParams }: Props) {
	const mode = parseMode((await searchParams).mode);
	const res = await api('/scores/me');
	const scores: Scores = res.ok ? { ...EMPTY_SCORES, ...(await res.json()) } : EMPTY_SCORES;
	return <Game initialScores={scores} initialMode={mode} />;
}

/**
 * Get the game mode from the search param
 * @returns Leaderboard element
 */
async function LeaderboardLoader({ searchParams }: Props) {
	const mode = parseMode((await searchParams).mode);
	return <Leaderboard difficulty={mode} />;
}

export default function Page({ searchParams }: Props) {
	return (
		<main className="page page-game">
			<div className="game-layout">
				<Suspense fallback={<section className="panel">Loading...</section>}>
					<GameLoader searchParams={searchParams} />
				</Suspense>
				<aside className="sidebar">
					<Suspense fallback={<p>Loading...</p>}>
						<LeaderboardLoader searchParams={searchParams} />
					</Suspense>
				</aside>
			</div>
		</main>
	);
}