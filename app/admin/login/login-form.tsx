'use client';

import { useFormStatus } from 'react-dom';
import type { KeyboardEvent } from 'react';
import { login } from '../actions';

function PasswordAndSubmit({ hasError }: { hasError: boolean }) {
    const { pending } = useFormStatus();

    function handlePasswordKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229) {
            return;
        }
        event.preventDefault();
        if (!pending && !event.repeat) {
            event.currentTarget.form?.requestSubmit();
        }
    }

    return (
        <>
            <label>
                Mật khẩu
                <input
                    type="password"
                    name="password"
                    required
                    autoComplete="current-password"
                    enterKeyHint="go"
                    onKeyDown={handlePasswordKeyDown}
                />
            </label>
            {hasError && <p role="alert">Đăng nhập thất bại hoặc không có quyền quản trị.</p>}
            <button type="submit" className="primary" disabled={pending}>
                {pending ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
        </>
    );
}

export default function LoginForm({ hasError }: { hasError: boolean }) {
    return (
        <form action={login} className="form">
            <label>
                Email
                <input type="email" name="email" required autoComplete="email" />
            </label>
            <PasswordAndSubmit hasError={hasError} />
        </form>
    );
}
