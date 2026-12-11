import { Checkbox as UICheckbox } from '@/Components/ui/checkbox';

// Keeps the native-checkbox API (`checked` + `onChange(e)` reading
// e.target.checked/name) so existing forms work unchanged.
export default function Checkbox({ name, checked, onChange, ...props }) {
    return (
        <UICheckbox
            name={name}
            checked={!!checked}
            onCheckedChange={(value) => onChange?.({ target: { name, checked: value === true } })}
            {...props}
        />
    );
}
