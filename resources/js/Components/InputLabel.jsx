import { Label } from '@/Components/ui/label';

export default function InputLabel({ value, children, ...props }) {
    return <Label {...props}>{value ? value : children}</Label>;
}
