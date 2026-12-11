import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { Input } from '@/Components/ui/input';

export default forwardRef(function TextInput({ type = 'text', isFocused = false, ...props }, ref) {
    const localRef = useRef(null);

    useImperativeHandle(ref, () => ({
        focus: () => localRef.current?.focus(),
    }));

    useEffect(() => {
        if (isFocused) {
            localRef.current?.focus();
        }
    }, [isFocused]);

    return <Input {...props} type={type} ref={localRef} />;
});
