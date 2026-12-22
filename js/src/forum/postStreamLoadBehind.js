import { extend } from 'flarum/common/extend';

/**
 * A long discussion opened at its end has only its last few posts loaded, and
 * core asks for the ones before them on the first scroll up. Adding them moves
 * everything on the page, twice (placeholders, then the posts), just as the
 * reader's finger starts to move, and a phone drops frames over it.
 *
 * So ask for them once the page has been left alone for a moment. It is the
 * page core would load anyway on that scroll, only sooner; the cost is a
 * request that a reader who never scrolls up didn't need. Hence only at the end
 * of a discussion, where up is the only way to go, and only on touch screens.
 */
const LEFT_ALONE_FOR = 1000;

// Core loads a page once the reader, scrolling, is within four viewports of it
// (flarum/framework#5645). Two more cover a reader who gets there in a moment.
const WITHIN_VIEWPORTS = 6;

export default function extendPostStreamLoadBehind() {
    if (!('ontouchstart' in window)) return;

    // PostStream is lazy-loaded, so extend it by module path rather than by import.
    extend('flarum/forum/components/PostStream', 'beginSettling', function () {
        const target = this.settlingTarget;

        setTimeout(() => {
            // Core holds the post in place until the reader does something, so
            // while it still holds this one, nobody has touched the page.
            if (this.settling && this.settlingTarget === target && !document.hidden) loadBehind(this);
        }, LEFT_ALONE_FOR);
    });
}

function loadBehind({ stream, element }) {
    // Before #5645 core only loads near the edge, not on the first scroll.
    if (typeof stream.endAfterLoadingPrevious !== 'function') return;

    if (stream.paused || stream.pagesLoading || stream.visibleStart <= 0 || stream.visibleEnd < stream.count()) return;

    // Never unload posts for this.
    if (stream.endAfterLoadingPrevious() !== stream.visibleEnd) return;

    const first = element.querySelector(`.PostStream-item[data-index="${stream.visibleStart}"]`);

    if (!first || first.getBoundingClientRect().top < -WITHIN_VIEWPORTS * window.innerHeight) return;

    stream.loadPrevious();
}
