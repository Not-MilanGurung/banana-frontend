"use client";
import { useState } from "react";
import Link from "next/link";
import { get, errorMessage } from "@/lib/client-api";
import { formatDateTime, type AdminGame, type AdminUser } from "@/lib/admin-types";
import { MODES, modeLabel, type Difficulty } from "@/lib/modes";

type Props = {
	initialGames: AdminGame[];
	userId?: string;
	users?: AdminUser[];
	games?: AdminGame[];
	onGamesChange?: (games: AdminGame[]) => void;
};

export default function AdminGamesTable({ initialGames, userId, users, games: controlledGames, onGamesChange }: Props) {
	const [internalGames, setInternalGames] = useState<AdminGame[]>(initialGames);
	const games = controlledGames ?? internalGames;

	const [selectedUserId, setSelectedUserId] = useState(userId ?? "");
	const [activeFilter, setActiveFilter] = useState<"" | "true" | "false">("");
	const [difficultyFilter, setDifficultyFilter] = useState<"" | Difficulty>("");
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");
	const [previewGameId, setPreviewGameId] = useState<string | null>(null);

	function updateGames(next: AdminGame[]) {
		if (onGamesChange) onGamesChange(next);
		else setInternalGames(next);
	}

	async function fetchGames(
		nextUserId = selectedUserId,
		nextActive = activeFilter,
		nextDifficulty = difficultyFilter,
	) {
		setLoading(true);
		setError("");
		try {
			const params = new URLSearchParams();
			if (!userId && nextUserId) params.set("userId", nextUserId);
			if (nextActive) params.set("active", nextActive);
			if (nextDifficulty) params.set("difficulty", nextDifficulty);

			const query = params.toString();
			const basePath = userId ? `/users/${userId}/games` : "/game";
			const res = await get(query ? `${basePath}?${query}` : basePath);
			if (!res.ok) {
				setError(await errorMessage(res));
				return;
			}
			updateGames(await res.json());
		} catch {
			setError("Failed to load games");
		} finally {
			setLoading(false);
		}
	}

	function handleApply(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();
		fetchGames();
	}

	function handleReset() {
		const resetUser = userId ?? "";
		setSelectedUserId(resetUser);
		setActiveFilter("");
		setDifficultyFilter("");
		fetchGames(resetUser, "", "");
	}

	return (
		<div>
			<form className="filter-bar" onSubmit={handleApply}>
				{!userId && users && (
					<select
						className="input"
						aria-label="Filter by user"
						value={selectedUserId}
						onChange={(e) => {
							const val = e.target.value;
							setSelectedUserId(val);
							fetchGames(val, activeFilter, difficultyFilter);
						}}
					>
						<option value="">All users</option>
						{users.map((u) => (
							<option key={u.id} value={u.id}>
								{u.username}
							</option>
						))}
					</select>
				)}

				<select
					className="input"
					aria-label="Filter by status"
					value={activeFilter}
					onChange={(e) => {
						const val = e.target.value as "" | "true" | "false";
						setActiveFilter(val);
						fetchGames(selectedUserId, val, difficultyFilter);
					}}
				>
					<option value="">All statuses</option>
					<option value="true">Live</option>
					<option value="false">Ended</option>
				</select>

				<select
					className="input"
					aria-label="Filter by difficulty"
					value={difficultyFilter}
					onChange={(e) => {
						const val = e.target.value as "" | Difficulty;
						setDifficultyFilter(val);
						fetchGames(selectedUserId, activeFilter, val);
					}}
				>
					<option value="">All difficulties</option>
					{MODES.map((m) => (
						<option key={m.value} value={m.value}>
							{m.label} ({m.value})
						</option>
					))}
				</select>

				<button type="submit" className="btn btn-primary" disabled={loading}>
					{loading ? "Loading..." : "Refresh"}
				</button>
				<button type="button" className="btn btn-secondary" onClick={handleReset} disabled={loading}>
					Reset
				</button>
			</form>

			{error && <p className="error" style={{ marginBottom: "0.75rem" }}>{error}</p>}

			{games.length === 0 ? (
				<p className="muted">No games match the current filters.</p>
			) : (
				<div className="table-wrap">
					<table className="admin-table">
						<thead>
							<tr>
								{!userId && <th>Player</th>}
								<th>Difficulty</th>
								<th>Streak</th>
								<th>Status</th>
								<th>Started</th>
								<th>Last Puzzle</th>
								<th>Puzzle</th>
							</tr>
						</thead>
						<tbody>
							{games.map((g) => (
								<tr key={g.id}>
									{!userId && (
										<td>
											<Link className="link" href={`/admin/users/${g.userId}`}>
												{g.username}
											</Link>
										</td>
									)}
									<td>{modeLabel(g.difficulty)}</td>
									<td>{g.streak}</td>
									<td>
										<span className={`badge ${g.active ? "badge-active" : "badge-ended"}`}>
											{g.active ? "Live" : "Ended"}
										</span>
									</td>
									<td>{formatDateTime(g.createdAt)}</td>
									<td>{formatDateTime(g.puzzleIssuedAt)}</td>
									<td>
										<button
											type="button"
											className="btn btn-secondary btn-sm"
											onClick={() => setPreviewGameId((cur) => (cur === g.id ? null : g.id))}
										>
											{previewGameId === g.id ? "Hide" : "Preview"}
										</button>
										{previewGameId === g.id && (
											<>
												{/* eslint-disable-next-line @next/next/no-img-element */}
												<img className="puzzle-thumb" src={g.currentQuestion} alt="Puzzle preview" />
											</>
										)}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</div>
	);
}
