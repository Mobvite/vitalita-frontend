/**
 * Copies the header of each column into the data-label of its cells, so the global styles can
 * show every row as a card on phones (PrimeVue 5 no longer has the stack layout).
 * @param {HTMLElement} element - Root of a PrimeVue DataTable.
 */
function labelCells(element) {
    const headers = [...element.querySelectorAll('thead th')].map(header => header.textContent.trim());
    element.querySelectorAll('tbody tr').forEach(row => {
        [...row.children].forEach((cell, index) => {
            const label = cell.hasAttribute('colspan') ? '' : headers[index];
            if (label) {
                if (cell.getAttribute('data-label') !== label) cell.setAttribute('data-label', label);
            } else {
                cell.removeAttribute('data-label');
            }
        });
    });
}

/** v-stack-table: card view of a DataTable on screens of 768 px or less. */
export const stackTable = {
    mounted(element) {
        element.classList.add('vt-stack-table');
        labelCells(element);
        // Pages, filters and new rows replace the cells; only child changes are observed, so
        // setting the labels does not trigger the observer again.
        element._stackTableObserver = new MutationObserver(() => labelCells(element));
        element._stackTableObserver.observe(element, {childList: true, subtree: true, characterData: true});
    },
    unmounted(element) {
        element._stackTableObserver?.disconnect();
    }
};
