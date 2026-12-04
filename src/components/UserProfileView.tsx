"use client";

import Link from "next/link";
import { formatDateTime, type GameRecord } from "@/lib/admin-types";
import { MODES, modeLabel, type Scores } from "@/lib/modes";
import type { UserRole } from "@/lib/session";
import AdminGamesTable from "./admin/AdminGamesTable";

type Props<T extends GameRecord = GameRecord> = {
	username: string;
	role: UserRole;
	banned?: boolean;
	banReason?: string | null;
	bannedAt?: string | null;
	deletedAt?: string | null;
	scheduledDeletionAt?: string | null;
	userId?: string;
	email?: string | null;
	showPrivateFields?: boolean;
	legacyHighScore?: number;
	highScores?: Scores;
	createdAt: string;
	updatedAt?: string;
	totalGames?: number;
	liveGames?: number;
	bestStreak?: number;
	backHref?: string;
	backLabel?: string;
	headerActions?: React.ReactNode;
	notice?: string;
	error?: string;
	extraSections?: React.ReactNode;
	games: T[];
	gamesUserId?: string;
	gamesBasePath?: string;
	onGamesChange?: (games: T[]) => void;
};

export default function UserProfileView<T extends GameRecord = GameRecord>({
	username,
	role,
	banned = false,
	banReason,
	bannedAt,
	deletedAt,
	scheduledDeletionAt,
	userId,
	email,
	showPrivateFields = false,
	legacyHighScore,
	highScores,
	createdAt,
	updatedAt,
	totalGames,
	liveGames,
	bestStreak,
	backHref,
	backLabel,
	headerActions,
	notice,
	error,
	extraSections,
	games,
	gamesUserId,
	gamesBasePath,
	onGamesChange,
}: Props<T>) {
	const computedBestStreak = bestStreak ?? games.reduce((max, g) => Math.max(max, g.streak), 0);
	const computedLiveGames = liveGames ?? games.filter((g) => g.active).length;
	const computedTotalGames = totalGames ?? games.length;

	return (
		<div className="admin-container">
			<div className="admin-header">
				<div>
					{backHref && backLabel && (
						<Link className="link" href={backHref}>
							{backLabel}
						</Link>
					)}
					<h1 className="title" style={{ marginTop: backHref ? "0.35rem" : 0 }}>
						{username}{" "}
						<span className={`badge ${role === "ADMIN" ? "badge-admin" : "badge-player"}`}>
							{role}
						</span>{" "}
						<span className={`badge ${banned ? "badge-banned" : "badge-active"}`}>
							{banned ? "Banned" : "Active"}
						</span>
						{deletedAt && (
							<>
								{" "}
								<span className="badge badge-warning">Pending Deletion</span>
							</>
						)}
					</h1>
				</div>

				{headerActions && <div className="actions-cell">{headerActions}</div>}
			</div>

			{error && <p className="error">{error}</p>}
			{notice && <p className="success">{notice}</p>}

			<section className="panel">
				<h2 className="title">User Details</h2>

				{showPrivateFields && banned && (
					<div className="ban-banner">
						<strong>Banned</strong> on {formatDateTime(bannedAt)}
						<div style={{ marginTop: "0.25rem" }}>
							Note: {banReason || "No reason provided"}
						</div>
					</div>
				)}

				{showPrivateFields && deletedAt && (
					<div className="warning-banner">
						<strong>Account Scheduled for Deletion</strong> on {formatDateTime(scheduledDeletionAt)} (requested {formatDateTime(deletedAt)}).
					</div>
				)}

				<div className="user-meta-grid">
					{showPrivateFields && userId && (
						<div>
							<div className="stat-label">User ID</div>
							<div className="muted" style={{ wordBreak: "break-all" }}>
								{userId}
							</div>
						</div>
					)}
					{showPrivateFields && (
						<div>
							<div className="stat-label">Email</div>
							<div>{email || "—"}</div>
						</div>
					)}
					{legacyHighScore !== undefined && (
						<div>
							<div className="stat-label">Legacy High Score</div>
							<div>{legacyHighScore}</div>
						</div>
					)}
					<div>
						<div className="stat-label">Joined</div>
						<div>{formatDateTime(createdAt)}</div>
					</div>
					{showPrivateFields && updatedAt && (
						<div>
							<div className="stat-label">Last Updated</div>
							<div>{formatDateTime(updatedAt)}</div>
						</div>
					)}
				</div>
			</section>

			<div className="stat-grid">
				<div className="stat-card">
					<div className="stat-label">Total Games</div>
					<div className="stat-value">{computedTotalGames}</div>
				</div>
				<div className="stat-card">
					<div className="stat-label">Live Games</div>
					<div className="stat-value">{computedLiveGames}</div>
				</div>
				<div className="stat-card">
					<div className="stat-label">Best Streak</div>
					<div className="stat-value">{computedBestStreak}</div>
				</div>
			</div>

			{highScores && (
				<section className="panel">
					<h2 className="title" style={{ marginBottom: "0.75rem" }}>
						High Scores by Mode
					</h2>
					<div className="mode-scores-grid">
						{MODES.map((mode) => (
							<div key={mode.value} className="stat-card">
								<div className="stat-label">{modeLabel(mode.value)}</div>
								<div className="stat-value">{highScores[mode.value] ?? 0}</div>
							</div>
						))}
					</div>
				</section>
			)}

			{extraSections}

			<section className="panel">
				<h2 className="title" style={{ marginBottom: "0.75rem" }}>
					{username}&apos;s Games
				</h2>
				<AdminGamesTable
					initialGames={games}
					games={games}
					onGamesChange={onGamesChange}
					userId={gamesUserId}
					gamesBasePath={gamesBasePath}
				/>
			</section>
		</div>
	);
}
