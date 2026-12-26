import { useLayoutEffect, useRef, type ComponentProps } from "react";

type ModalProps = ComponentProps<"dialog"> & { onDismiss: () => void };

export function Modal({ onDismiss, ...props }: ModalProps) {
    const ref = useRef<HTMLDialogElement>(null);

    useLayoutEffect(() => {
        const dialog = ref.current!;
        dialog.showModal();
        return () => dialog.close();
    }, []);

    return (
        <dialog
            {...props}
            ref={ref}
            aria-modal="true"
            className="m-0 h-full w-full max-h-none max-w-none bg-transparent p-0 text-inherit backdrop:bg-transparent"
            onCancel={event => {
                event.preventDefault();
                onDismiss();
            }}
        />
    );
}
