import { Dialog, DialogContent, DialogTitle } from '@/Components/ui/dialog';
import { cn } from '@/lib/utils';

export default function Modal({ children, show = false, maxWidth = '2xl', closeable = true, onClose = () => {} }) {
    const maxWidthClass = {
        sm: 'sm:max-w-sm',
        md: 'sm:max-w-md',
        lg: 'sm:max-w-lg',
        xl: 'sm:max-w-xl',
        '2xl': 'sm:max-w-2xl',
    }[maxWidth];

    return (
        <Dialog open={show} onOpenChange={(open) => !open && closeable && onClose()}>
            <DialogContent
                hideClose={!closeable}
                aria-describedby={undefined}
                className={cn('block p-0', maxWidthClass)}
            >
                <DialogTitle className="sr-only">Dialog</DialogTitle>
                {children}
            </DialogContent>
        </Dialog>
    );
}
