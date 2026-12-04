import type { Difficulty, Scores } from './modes';
import type { UserRole } from './session';

export type AdminUser = {
	id: string
	username: string
	email: string | null
	highScore: number
	role: UserRole
	banned: boolean
	banReason: string | null
	bannedAt: string | null
	deletedAt: string | null
	scheduledDeletionAt: string | null
	createdAt: string
	updatedAt: string
}

export type UserProfile = {
	id: string
	username: string
	email: string | null
	role: UserRole
	highScore: number
	highScores: Scores
	totalGames: number
	liveGames: number
	bestStreak: number
	createdAt: string
	updatedAt: string
	deletedAt: string | null
	scheduledDeletionAt: string | null
}

export type PublicProfile = {
	username: string
	role: UserRole
	banned: boolean
	highScores: Scores
	totalGames: number
	liveGames: number
	bestStreak: number
	createdAt: string
}

export type GameRecord = {
	id: string
	userId?: string
	username: string
	streak: number
	active: boolean
	difficulty: Difficulty
	currentQuestion: string
	createdAt: string
	puzzleIssuedAt: string | null
}

export type AdminGame = GameRecord & {
	userId: string
}

export function formatDateTime(value?: string | null) {
	if (!value) return '—';
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return value;
	return new Intl.DateTimeFormat(undefined, {
		dateStyle: 'medium',
		timeStyle: 'short',
	}).format(date);
}
