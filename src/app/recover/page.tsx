import AuthForm from '@/components/AuthForm';

export default function RecoverPage() {
	return (
		<main className="page page-center page-login">
			<AuthForm mode="recover" />
		</main>
	);
}
