import { Suspense } from 'react';
import AuthForm from '@/components/AuthForm';

type Props = { searchParams: Promise<{ deletedUntil?: string }> }

async function LoginLoader({ searchParams }: Props) {
	const { deletedUntil } = await searchParams;
	return <AuthForm mode="login" deletedUntil={deletedUntil} />;
}

export default function Page({ searchParams }: Props) {
	return (
		<main className="page page-center page-login">
			<Suspense fallback={<section className="panel">Loading...</section>}>
				<LoginLoader searchParams={searchParams} />
			</Suspense>
		</main>
	);
}