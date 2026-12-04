import { cache } from 'react';
import { api } from './api';

export type UserRole = 'PLAYER' | 'ADMIN'
export type User = { id: string; username: string; role: UserRole }

export type SessionResult =
	| { status: 'authenticated'; user: User }
	| { status: 'banned'; message: string }
	| { status: 'pending_deletion'; message: string }
	| { status: 'unauthenticated' }

// cache() dedupes the call within one render pass
export const getSession = cache(async (): Promise<SessionResult> => {
	const res = await api('/users/me');
	if (res.ok) {
		return { status: 'authenticated', user: await res.json() };
	}
	if (res.status === 403) {
		try {
			const data = await res.json();
			const errorType = typeof data?.error === 'string' ? data.error : '';
			const message = typeof data?.message === 'string' ? data.message : 'Your account has been banned.';
			if (errorType === 'Account Pending Deletion') {
				return { status: 'pending_deletion', message };
			}
			return { status: 'banned', message };
		} catch {
			return { status: 'banned', message: 'Your account has been banned.' };
		}
	}
	return { status: 'unauthenticated' };
});

export const getUser = cache(async (): Promise<User | null> => {
	const session = await getSession();
	return session.status === 'authenticated' ? session.user : null;
});
