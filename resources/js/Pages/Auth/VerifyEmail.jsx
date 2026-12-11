import { Alert, AlertDescription } from '@/Components/ui/alert';
import { Button } from '@/Components/ui/button';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';

export default function VerifyEmail({ status }) {
    const { post, processing } = useForm({});

    const submit = (e) => {
        e.preventDefault();

        post(route('verification.send'));
    };

    return (
        <GuestLayout>
            <Head title="Email Verification" />

            <div className="mb-6 space-y-1.5">
                <h1 className="text-lg font-semibold tracking-tight text-foreground">Email Verification</h1>
                <p className="text-sm text-muted-foreground">
                    Thanks for signing up! Before getting started, could you verify
                    your email address by clicking on the link we just emailed to
                    you? If you didn't receive the email, we will gladly send you
                    another.
                </p>
            </div>

            {status === 'verification-link-sent' && (
                <Alert variant="success" className="mb-4">
                    <AlertDescription className="font-medium">
                        A new verification link has been sent to the email address
                        you provided during registration.
                    </AlertDescription>
                </Alert>
            )}

            <form onSubmit={submit}>
                <div className="flex items-center justify-between gap-4">
                    <Button type="submit" disabled={processing}>
                        Resend Verification Email
                    </Button>

                    <Button variant="link" asChild className="px-0 text-muted-foreground hover:text-foreground">
                        <Link href={route('logout')} method="post" as="button">
                            Log Out
                        </Link>
                    </Button>
                </div>
            </form>
        </GuestLayout>
    );
}
