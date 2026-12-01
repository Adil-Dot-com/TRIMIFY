"use strict";
globalThis.Trimify = globalThis.Trimify || {};
Trimify.TrimButton = {
    create(row) {
        if (row.querySelector('.trimify-button')) return false;
        if (!Trimify.DOM.getTrackInfo(row)) return false;
        const target = row.lastElementChild;
        if (!target) return false;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'trimify-button';
        button.title = 'Trim this song';
        button.setAttribute('aria-label', 'Trim this song');
        button.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="3"></circle><circle cx="6" cy="18" r="3"></circle><path d="M8.12 8.12 12 12 M20 4 8.12 15.88 M14.12 14.12 20 20"></path></svg>`;
        // Prevent the custom control from activating the Spotify row.
        button.addEventListener('pointerdown', event => event.stopPropagation());
        button.addEventListener('dblclick', event => event.stopPropagation());
        button.addEventListener('click', event => {
            event.preventDefault();
            event.stopPropagation();
            console.log('[Trimify] Trim button clicked. Build 0.0.10.2');
            try {
                const track = Trimify.DOM.getTrackInfo(row);
                if (!track) throw new Error('Song information is unavailable. Try another song or refresh Spotify.');
                if (typeof Trimify.Editor?.open !== 'function') {
                    throw new Error('Studio module unavailable. Check the manifest and reload Trimify, then refresh Spotify.');
                }
                Trimify.Editor.open(track, row);
            } catch (error) {
                console.error('[Trimify] Could not open Studio:', error);
                alert('Trimify: ' + (error?.message || 'Could not open the editor. Check the console.'));
            }
        });
        target.appendChild(button);
        return true;
    }
};
console.log('[Trimify] Button module loaded.');
