import type { Difficulty } from './modes'
import type { UserRole } from './session'

export type AdminUser = {
	id: string
	username: string
	email: string | null
	highScore: number
	role: UserRole
	banned: boolean
	banReason: string | null
	bannedAt: string | null
	createdAt: string
	updatedAt: string
}

export type AdminGame = {
	id: string
	userId: string
	username: string
	streak: number
	active: boolean
	difficulty: Difficulty
	currentQuestion: string
	createdAt: string
	puzzleIssuedAt: string | null
}

export function formatDateTime(value?: string | null) {
	if (!value) return '—'
	const date = new Date(value)
	if (Number.isNaN(date.getTime())) return value
	return new Intl.DateTimeFormat(undefined, {
		dateStyle: 'medium',
		timeStyle: 'short',
	}).format(date)
}
