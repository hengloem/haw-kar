import { Directive, ElementRef, NgZone, OnDestroy, OnInit, inject } from '@angular/core';
import { TranslationService } from '../services/translation.service';

interface PanelOption {
  index: number;
  label: string;
  group: string | null;
  disabled: boolean;
}

/**
 * Adds a search box to a native <select>.
 *
 * The <select> stays in the page as the source of truth: it keeps its styling, and
 * [(ngModel)] / (change) bindings keep working because choosing an option sets the
 * select's selectedIndex and fires the same 'change' event the browser would.
 * Opening the select shows a floating panel (search + filtered options) instead of
 * the browser's own list.
 *
 * Opt out per element with the `data-native-select` attribute; `multiple` selects are skipped.
 */
@Directive({
  selector: 'select:not([multiple]):not([data-native-select])',
  standalone: true
})
export class SearchableSelectDirective implements OnInit, OnDestroy {
  private readonly host = inject<ElementRef<HTMLSelectElement>>(ElementRef);
  private readonly zone = inject(NgZone);
  private readonly i18n = inject(TranslationService);
  private touchStart: { x: number; y: number } | null = null;

  private panel: HTMLDivElement | null = null;
  private searchInput: HTMLInputElement | null = null;
  private list: HTMLDivElement | null = null;
  private options: PanelOption[] = [];
  private visible: PanelOption[] = [];
  private activePos = -1;
  private readonly listId = `ss-list-${Math.random().toString(36).slice(2, 9)}`;
  private cleanupFns: (() => void)[] = [];
  private panelCleanupFns: (() => void)[] = [];

  ngOnInit(): void {
    const select = this.host.nativeElement;
    this.zone.runOutsideAngular(() => {
      // Block the native dropdown and open ours instead (mouse, pen and touch).
      this.listen(select, 'mousedown', (e: Event) => this.onPointerOpen(e as MouseEvent));
      this.listen(select, 'touchstart', (e: Event) => {
        const t = (e as TouchEvent).touches[0];
        this.touchStart = t ? { x: t.clientX, y: t.clientY } : null;
      }, { passive: true });
      this.listen(select, 'touchend', (e: Event) => {
        // Only a tap opens the panel; a swipe that starts on the select just scrolls the page.
        const t = (e as TouchEvent).changedTouches[0];
        const start = this.touchStart;
        this.touchStart = null;
        if (start && t && Math.hypot(t.clientX - start.x, t.clientY - start.y) > 10) return;
        this.onPointerOpen(e);
      }, { passive: false });
      this.listen(select, 'keydown', (e: Event) => this.onSelectKeydown(e as KeyboardEvent));
    });
  }

  ngOnDestroy(): void {
    this.close(false);
    this.cleanupFns.forEach(fn => fn());
    this.cleanupFns = [];
  }

  // ---------------------------------------------------------------- open / close

  private onPointerOpen(event: Event): void {
    const select = this.host.nativeElement;
    if (select.disabled) return;
    if (event instanceof MouseEvent && event.button !== 0) return;
    event.preventDefault();
    if (this.panel) {
      this.close(true);
    } else {
      select.focus({ preventScroll: true });
      this.open();
    }
  }

  private onSelectKeydown(event: KeyboardEvent): void {
    if (this.host.nativeElement.disabled) return;
    const opensPanel =
      event.key === 'Enter' ||
      event.key === ' ' ||
      event.key === 'F4' ||
      (event.altKey && (event.key === 'ArrowDown' || event.key === 'ArrowUp'));
    if (opensPanel && !this.panel) {
      event.preventDefault();
      this.open();
    }
    // Plain arrow keys keep the native behaviour (step through options without opening).
  }

  private open(): void {
    const select = this.host.nativeElement;
    this.options = this.readOptions();

    const panel = document.createElement('div');
    panel.className = 'ss-panel';
    panel.setAttribute('role', 'dialog');

    const searchWrap = document.createElement('div');
    searchWrap.className = 'ss-search';
    const icon = document.createElement('i');
    icon.className = 'fa-solid fa-magnifying-glass';
    icon.setAttribute('aria-hidden', 'true');
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'ss-search-input';
    input.placeholder = this.isEnglish() ? 'Search…' : 'ស្វែងរក…';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-expanded', 'true');
    input.setAttribute('aria-controls', this.listId);
    input.setAttribute('aria-autocomplete', 'list');
    const label = select.getAttribute('aria-label') || select.labels?.[0]?.textContent?.trim();
    if (label) input.setAttribute('aria-label', label);
    searchWrap.append(icon, input);

    const list = document.createElement('div');
    list.className = 'ss-list';
    list.id = this.listId;
    list.setAttribute('role', 'listbox');

    panel.append(searchWrap, list);
    document.body.appendChild(panel);

    this.panel = panel;
    this.searchInput = input;
    this.list = list;
    select.setAttribute('aria-expanded', 'true');

    this.render('');
    this.position();
    // Focus the search box without scrolling the page under the panel.
    input.focus({ preventScroll: true });

    const onInput = () => this.render(input.value);
    const onKey = (e: Event) => this.onPanelKeydown(e as KeyboardEvent);
    const onOutside = (e: Event) => {
      const t = e.target as Node;
      if (!panel.contains(t) && t !== select) this.close(false);
    };
    const onScroll = (e: Event) => {
      if (panel.contains(e.target as Node)) return;
      this.position();
    };
    const onResize = () => this.position();
    const onListPointer = (e: Event) => {
      // Keep focus in the search box while clicking an option.
      e.preventDefault();
    };
    const onListClick = (e: Event) => {
      const item = (e.target as HTMLElement).closest<HTMLElement>('.ss-option');
      if (!item || item.getAttribute('aria-disabled') === 'true') return;
      this.choose(Number(item.dataset['index']));
    };

    input.addEventListener('input', onInput);
    input.addEventListener('keydown', onKey);
    list.addEventListener('mousedown', onListPointer);
    list.addEventListener('click', onListClick);
    document.addEventListener('mousedown', onOutside, true);
    document.addEventListener('touchstart', onOutside, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    this.panelCleanupFns = [
      () => document.removeEventListener('mousedown', onOutside, true),
      () => document.removeEventListener('touchstart', onOutside, true),
      () => window.removeEventListener('scroll', onScroll, true),
      () => window.removeEventListener('resize', onResize)
    ];
  }

  private close(refocus: boolean): void {
    if (!this.panel) return;
    this.panelCleanupFns.forEach(fn => fn());
    this.panelCleanupFns = [];
    this.panel.remove();
    this.panel = null;
    this.searchInput = null;
    this.list = null;
    this.host.nativeElement.setAttribute('aria-expanded', 'false');
    if (refocus) this.host.nativeElement.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- options

  private readOptions(): PanelOption[] {
    return Array.from(this.host.nativeElement.options).map(opt => ({
      index: opt.index,
      label: (opt.label || opt.textContent || '').trim(),
      group: opt.parentElement instanceof HTMLOptGroupElement ? opt.parentElement.label : null,
      disabled: opt.disabled || (opt.parentElement instanceof HTMLOptGroupElement && opt.parentElement.disabled)
    }));
  }

  private static normalize(text: string): string {
    // Case-insensitive; strip Khmer zero-width spaces and Latin accents so typing matches more loosely.
    return text
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f\u200b\u200c\u200d]/g, '')
      .trim();
  }

  private render(query: string): void {
    if (!this.list) return;
    const q = SearchableSelectDirective.normalize(query);
    const terms = q.split(/\s+/).filter(Boolean);
    this.visible = this.options.filter(o => {
      const hay = SearchableSelectDirective.normalize(`${o.label} ${o.group ?? ''}`);
      return terms.every(t => hay.includes(t));
    });

    const selectedIndex = this.host.nativeElement.selectedIndex;
    this.list.replaceChildren();

    if (this.visible.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'ss-empty';
      empty.textContent = this.isEnglish() ? 'No matches' : 'រកមិនឃើញ';
      this.list.appendChild(empty);
      this.activePos = -1;
      this.searchInput?.removeAttribute('aria-activedescendant');
      return;
    }

    let lastGroup: string | null = null;
    this.visible.forEach((o, pos) => {
      if (o.group && o.group !== lastGroup) {
        const g = document.createElement('div');
        g.className = 'ss-group';
        g.textContent = o.group;
        this.list!.appendChild(g);
      }
      lastGroup = o.group;

      const item = document.createElement('div');
      item.className = 'ss-option';
      item.id = `${this.listId}-${o.index}`;
      item.dataset['index'] = String(o.index);
      item.dataset['pos'] = String(pos);
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', String(o.index === selectedIndex));
      if (o.disabled) item.setAttribute('aria-disabled', 'true');
      if (o.index === selectedIndex) item.classList.add('is-selected');
      item.appendChild(this.highlight(o.label || '\u00a0', terms));
      this.list!.appendChild(item);
    });

    // Start on the current value when not searching, otherwise on the first match.
    const selectedPos = this.visible.findIndex(o => o.index === selectedIndex);
    const firstEnabled = this.visible.findIndex(o => !o.disabled);
    this.setActive(terms.length === 0 && selectedPos >= 0 ? selectedPos : firstEnabled);
  }

  private highlight(label: string, terms: string[]): DocumentFragment {
    const frag = document.createDocumentFragment();
    const lower = label.toLowerCase();
    const term = terms.find(t => lower.includes(t));
    if (!term) {
      frag.append(label);
      return frag;
    }
    const at = lower.indexOf(term);
    const mark = document.createElement('mark');
    mark.textContent = label.slice(at, at + term.length);
    frag.append(label.slice(0, at), mark, label.slice(at + term.length));
    return frag;
  }

  private setActive(pos: number): void {
    if (!this.list) return;
    this.list.querySelector('.ss-option.is-active')?.classList.remove('is-active');
    this.activePos = pos;
    if (pos < 0) {
      this.searchInput?.removeAttribute('aria-activedescendant');
      return;
    }
    const el = this.list.querySelector<HTMLElement>(`.ss-option[data-pos="${pos}"]`);
    if (!el) return;
    el.classList.add('is-active');
    el.scrollIntoView({ block: 'nearest' });
    this.searchInput?.setAttribute('aria-activedescendant', el.id);
  }

  private moveActive(step: number): void {
    if (this.visible.length === 0) return;
    let pos = this.activePos;
    for (let i = 0; i < this.visible.length; i++) {
      pos = (pos + step + this.visible.length) % this.visible.length;
      if (!this.visible[pos].disabled) break;
    }
    this.setActive(pos);
  }

  private onPanelKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.moveActive(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.moveActive(-1);
        break;
      case 'Home':
      case 'End':
        if (this.searchInput?.value) return; // let the text caret move while typing
        event.preventDefault();
        this.setActive(event.key === 'Home' ? 0 : this.visible.length - 1);
        break;
      case 'Enter': {
        event.preventDefault();
        const opt = this.visible[this.activePos];
        if (opt && !opt.disabled) this.choose(opt.index);
        break;
      }
      case 'Escape':
        event.preventDefault();
        event.stopPropagation(); // don't also close a surrounding modal
        this.close(true);
        break;
      case 'Tab':
        this.close(true);
        break;
    }
  }

  private choose(index: number): void {
    const select = this.host.nativeElement;
    const changed = select.selectedIndex !== index;
    this.close(true);
    if (!changed) return;
    this.zone.run(() => {
      select.selectedIndex = index;
      // Same events the browser fires, so ngModel and (change) handlers update as usual.
      select.dispatchEvent(new Event('input', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }

  // ---------------------------------------------------------------- layout & helpers

  private position(): void {
    if (!this.panel) return;
    const rect = this.host.nativeElement.getBoundingClientRect();
    // Close if the select scrolled out of view.
    if (rect.bottom < 0 || rect.top > window.innerHeight) {
      this.close(false);
      return;
    }
    const margin = 8;
    const width = Math.min(Math.max(rect.width, 220), window.innerWidth - margin * 2);
    const left = Math.min(Math.max(rect.left, margin), window.innerWidth - width - margin);
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openUp = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(160, Math.min(340, (openUp ? spaceAbove : spaceBelow) - 4));

    const p = this.panel.style;
    p.left = `${left}px`;
    p.width = `${width}px`;
    p.maxHeight = `${maxHeight}px`;
    if (openUp) {
      p.top = '';
      p.bottom = `${window.innerHeight - rect.top + 4}px`;
    } else {
      p.bottom = '';
      p.top = `${rect.bottom + 4}px`;
    }
  }

  private isEnglish(): boolean {
    return this.i18n.isEnglish();
  }

  private listen(target: EventTarget, type: string, fn: (e: Event) => void, opts?: AddEventListenerOptions): void {
    target.addEventListener(type, fn, opts);
    this.cleanupFns.push(() => target.removeEventListener(type, fn, opts));
  }
}
