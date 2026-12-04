import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import AdminDashboard from '@/components/admin/AdminDashboard';
import { api } from '@/lib/api';
import { getUser } from '@/lib/session';
import type { AdminGame, AdminUser } from '@/lib/admin-types';

export const instant = false;

type Props = { searchParams: Promise<{ tab?: string }> }

async function AdminDashboardLoader({ searchParams }: Props) {
	const [user, params, usersRes, gamesRes] = await Promise.all([
		getUser(),
		searchParams,
		api('/users'),
		api('/game'),
	]);

	if (!user) redirect('/login');
	if (user.role !== 'ADMIN') redirect('/game');

	const initialUsers: AdminUser[] = usersRes.ok ? await usersRes.json() : [];
	const initialGames: AdminGame[] = gamesRes.ok ? await gamesRes.json() : [];
	const initialTab = params.tab === 'games' ? 'games' : 'users';

	return (
		<AdminDashboard
			initialUsers={initialUsers}
			initialGames={initialGames}
			initialTab={initialTab}
			currentAdminId={user.id}
		/>
	);
}

export default function AdminPage({ searchParams }: Props) {
	return (
		<main className="page page-admin">
			<Suspense fallback={<div className="admin-container"><section className="panel">Loading admin dashboard...</section></div>}>
				<AdminDashboardLoader searchParams={searchParams} />
			</Suspense>
		</main>
	);
}
