import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import AdminUserDetail from '@/components/admin/AdminUserDetail';
import { api } from '@/lib/api';
import { getUser } from '@/lib/session';
import type { AdminGame, AdminUser } from '@/lib/admin-types';

export const instant = false;

type Props = { params: Promise<{ userId: string }> }

async function AdminUserDetailLoader({ params }: Props) {
	const [admin, { userId }] = await Promise.all([getUser(), params]);
	if (!admin) redirect('/login');
	if (admin.role !== 'ADMIN') redirect('/game');

	const [userRes, gamesRes] = await Promise.all([
		api(`/users/${userId}`),
		api(`/users/${userId}/games`),
	]);

	if (!userRes.ok) {
		return (
			<div className="admin-container">
				<section className="panel">
					<h1 className="title">User Not Found</h1>
					<p className="muted">Could not load user {userId}.</p>
					<Link className="link" href="/admin">← Back to Admin Dashboard</Link>
				</section>
			</div>
		);
	}

	const targetUser: AdminUser = await userRes.json();
	const games: AdminGame[] = gamesRes.ok ? await gamesRes.json() : [];

	return (
		<AdminUserDetail
			initialUser={targetUser}
			initialGames={games}
			currentAdminId={admin.id}
		/>
	);
}

export default function AdminUserPage({ params }: Props) {
	return (
		<main className="page page-admin">
			<Suspense fallback={<div className="admin-container"><section className="panel">Loading user details...</section></div>}>
				<AdminUserDetailLoader params={params} />
			</Suspense>
		</main>
	);
}
