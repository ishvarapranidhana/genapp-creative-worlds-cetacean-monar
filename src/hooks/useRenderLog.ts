
import { useRef, useEffect, useId } from 'react';
import { useDebugStore } from '@/stores/useDebugStore';

export const useRenderLog = (componentName: string) => {
    const { addLog } = useDebugStore();
    const instanceId = useId();
    const renderCount = useRef(0);
    const isMounted = useRef(false);

    useEffect(() => {
        if (!isMounted.current) {
            addLog({
                type: 'MOUNT',
                component: componentName,
                instanceId,
            });
            isMounted.current = true;
        }

        return () => {
            addLog({
                type: 'UNMOUNT',
                component: componentName,
                instanceId,
            });
            isMounted.current = false;
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [componentName, instanceId]);

    renderCount.current += 1;
    addLog({
        type: 'RENDER',
        component: componentName,
        instanceId,
        message: `render count: ${renderCount.current}`
    });
};
