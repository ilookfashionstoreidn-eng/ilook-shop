import { Link } from '@inertiajs/react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/Components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

const Dropdown = ({ children }) => <DropdownMenu>{children}</DropdownMenu>;

const Trigger = ({ children }) => <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>;

const Content = ({ align = 'right', width = '48', contentClasses = '', children }) => (
    <DropdownMenuContent
        align={align === 'left' ? 'start' : 'end'}
        className={cn(width === '48' && 'w-48', contentClasses)}
    >
        {children}
    </DropdownMenuContent>
);

const DropdownLink = ({ className = '', children, ...props }) => (
    <DropdownMenuItem asChild>
        <Link {...props} className={cn('w-full cursor-pointer', className)}>
            {children}
        </Link>
    </DropdownMenuItem>
);

Dropdown.Trigger = Trigger;
Dropdown.Content = Content;
Dropdown.Link = DropdownLink;

export default Dropdown;
