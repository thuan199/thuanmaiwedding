import LoginForm from './login-form';

export default async function Login({
    searchParams,
}: {
    searchParams: Promise<{ error?: string }>;
}) {
    const { error } = await searchParams;
    return (
        <main className="cover">
            <section className="envelope">
                <h1>Thuần &amp; Mai</h1>
                <p>Đăng nhập quản trị</p>
                <LoginForm hasError={Boolean(error)} />
            </section>
        </main>
    );
}
