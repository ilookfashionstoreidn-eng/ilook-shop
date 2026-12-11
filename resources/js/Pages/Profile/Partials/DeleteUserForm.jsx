import { useForm } from '@inertiajs/react';
import { useRef, useState } from 'react';
import { Button } from '@/Components/ui/button';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/Components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { cn } from '@/lib/utils';

export default function DeleteUserForm({ className = '', isAdmin = false }) {
    const [confirmingUserDeletion, setConfirmingUserDeletion] = useState(false);
    const passwordInput = useRef();

    const {
        data,
        setData,
        delete: destroy,
        processing,
        reset,
        errors,
        clearErrors,
    } = useForm({
        password: '',
    });

    const confirmUserDeletion = () => {
        setConfirmingUserDeletion(true);
    };

    const deleteUser = (e) => {
        e.preventDefault();

        destroy(route('profile.destroy'), {
            preserveScroll: true,
            onSuccess: () => closeModal(),
            onError: () => passwordInput.current.focus(),
            onFinish: () => reset(),
        });
    };

    const closeModal = () => {
        setConfirmingUserDeletion(false);

        clearErrors();
        reset();
    };

    // Storefront uses the quiet editorial look (thin borders, serif titles); admin keeps the default card styling.
    const sf = !isAdmin;
    const btnCls = cn(sf && 'h-11 px-6 text-xs font-semibold uppercase tracking-[0.18em]');

    return (
        <Card className={cn(sf && 'rounded-md border-destructive/25 shadow-none', isAdmin && 'border-destructive/30', className)}>
            <CardHeader className={cn(sf && 'p-6 sm:p-8')}>
                <CardTitle className={cn('text-destructive', sf ? 'font-display text-2xl font-medium tracking-normal' : 'text-base')}>
                    Hapus Akun
                </CardTitle>
                <CardDescription className={cn(sf && 'leading-relaxed')}>
                    {isAdmin
                        ? 'Setelah akun Anda dihapus, semua sumber daya dan datanya akan dihapus secara permanen.'
                        : 'Setelah akun Anda dihapus, semua data belanja dan pesanan Anda akan terhapus secara permanen.'}
                </CardDescription>
            </CardHeader>

            <CardFooter className={cn('border-t pt-6', sf && 'px-6 pb-6 sm:px-8')}>
                <Button type="button" variant="destructive" onClick={confirmUserDeletion} className={btnCls}>
                    Hapus Akun Saya
                </Button>
            </CardFooter>

            <Dialog
                open={confirmingUserDeletion}
                onOpenChange={(open) => (open ? setConfirmingUserDeletion(true) : closeModal())}
            >
                <DialogContent className={cn(sf && 'rounded-md sm:p-8')}>
                    <form onSubmit={deleteUser} className="space-y-4">
                        <DialogHeader className={cn(sf && 'border-b pb-3')}>
                            <DialogTitle className={cn(sf ? 'font-display text-2xl font-medium tracking-normal' : 'text-base')}>
                                {isAdmin
                                    ? 'Apakah Anda yakin ingin menghapus akun Anda?'
                                    : 'Konfirmasi Hapus Akun'}
                            </DialogTitle>
                        </DialogHeader>

                        <DialogDescription className="leading-relaxed">
                            {isAdmin
                                ? 'Setelah akun Anda dihapus, semua sumber daya dan datanya akan dihapus secara permanen. Silakan masukkan kata sandi Anda untuk mengonfirmasi tindakan ini.'
                                : 'Tindakan ini tidak dapat dibatalkan. Seluruh data belanja, profil, dan riwayat pesanan Anda akan dihapus secara permanen. Silakan masukkan kata sandi untuk melanjutkan.'}
                        </DialogDescription>

                        <div className="space-y-2">
                            <Label htmlFor="password">
                                Kata Sandi
                            </Label>
                            <Input
                                id="password"
                                type="password"
                                name="password"
                                ref={passwordInput}
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                className={cn(sf && 'h-11')}
                                placeholder={isAdmin ? 'Masukkan kata sandi Anda' : 'Password Anda'}
                                required
                            />
                            {errors.password && (
                                <p className="text-xs text-destructive">
                                    {errors.password}
                                </p>
                            )}
                        </div>

                        <DialogFooter className={cn('pt-3', sf && 'mt-6 border-t pt-4')}>
                            <Button type="button" variant="outline" onClick={closeModal} className={btnCls}>
                                Batal
                            </Button>
                            <Button type="submit" variant="destructive" disabled={processing} className={btnCls}>
                                Hapus Akun
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </Card>
    );
}
