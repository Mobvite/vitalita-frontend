import {ref} from "vue";

/**
 * Guards a save action against a double click or a second Enter: while a request is
 * running, new calls are ignored. Bind isSubmitting to the :loading of the save button,
 * which also disables it.
 *
 * @example
 * const {isSubmitting, guard} = useSubmitGuard();
 * const save = () => guard(async () => { ... });
 *
 * @returns {{isSubmitting: import('vue').Ref<boolean>, guard: <T>(action: () => Promise<T>) => Promise<T|undefined>}}
 */
export function useSubmitGuard() {
    const isSubmitting = ref(false);

    /**
     * Runs the action unless another one is still running.
     * @template T
     * @param {() => Promise<T>} action - Save action.
     * @returns {Promise<T|undefined>} Result of the action, or undefined when it was ignored.
     */
    async function guard(action) {
        if (isSubmitting.value) return undefined;
        isSubmitting.value = true;
        try {
            return await action();
        } finally {
            isSubmitting.value = false;
        }
    }

    return {isSubmitting, guard};
}
