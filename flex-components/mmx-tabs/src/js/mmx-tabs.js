/**
 * MMX / TAB LIST
 */
window.MMX_Tabs ??= class MMX_Tabs extends MMX_Element {

	static get props() {
		return {};
	}

	styleResourceCodes = ['mmx-base', 'mmx-tabs'];
	renderUniquely = true;

	static instance = 0;

	static #registry = new Set();

	static {
		window.addEventListener('hashchange', () => {
			MMX_Tabs.#registry.forEach(tabs => tabs.#applyHash());
		});
	}

	#instance;
	#originalId;
	#id;
	#desktopBreakpoint = window.matchMedia('(min-width: 60em)');

	constructor() {
		super();
		this.makeComponent();
		this.#initialize();
		this.#bindComponentEvents();
	}

	#initialize() {
		MMX_Tabs.instance += 1;

		this.#instance = MMX_Tabs.instance;
		this.#originalId = this.getAttribute('id');
		this.#id = this.#originalId ?? `${this.nodeName.toLowerCase()}-${this.#instance}`;
	}

	connected() {
		// Register before applying the hash so #firstOpenerOf() can find this element
		MMX_Tabs.#registry.add(this);

		// mmx-tab is defined after mmx-tabs, so its tabs are not focusable (no tabindex) until upgraded
		customElements.whenDefined('mmx-tab').then(() => {
			if (this.isConnected) {
				this.#applyHash();
			}
		});
	}

	disconnected() {
		MMX_Tabs.#registry.delete(this);
	}

	// Rendering
	render() {
		return /*html*/`
			<div part="wrapper" class="mmx-tabs">
				${this.#desktopBreakpoint.matches ? this.#renderDesktopLayout() : this.#renderMobileLayout()}
			</div>
		`;
	}

	#renderDesktopLayout() {
		this.#tabs().forEach(tab => {
			tab.setAttribute('slot', 'tab');
		});

		this.#tabPanels().forEach(tabPanel => {
			tabPanel.setAttribute('slot', 'tab-panel');
		});

		return /*html*/`
			<slot name="tab"></slot>
			<slot name="tab-panel"></slot>
		`;
	}

	#renderMobileLayout() {
		this.#tabs().forEach(tab => {
			tab.removeAttribute('slot');
		});

		this.#tabPanels().forEach(tabPanel => {
			tabPanel.removeAttribute('slot');
		});

		return /*html*/`
			<slot></slot>
		`;
	}

	afterRender() {
		this.#identifyElements();
		this.#setSelectedTab();
	}

	#identifyElements() {
		const tabPanels = Array.from(this.#tabPanels());

		this.setAttribute('id', this.#id);

		Array.from(this.#tabs()).forEach((tab, i) => {
			const tabPanel = tabPanels.at(i);
			const tabId = `${this.#id}__tab-${i+1}`;
			const panelId = `${this.#id}__tab-panel-${i+1}`;

			tab.id = tabId;
			tab.setAttribute('data-controls', panelId);

			tabPanel?.setAttribute?.('data-labelledby', tabId);
		});
	}

	// Events
	#bindComponentEvents() {
		this.addEventListener('keydown', (e) => {
			this.#onKeyDown(e);
		});

		this.#desktopBreakpoint.addEventListener('change', () => {
			this.#onDesktopBreakpointChange();
		});

		this.addEventListener('tab:selected', (e) => {
			this.#setSelectedTab(e?.detail?.tab);
		});
	}

	#onKeyDown(e) {
		const targetedTabIndex = Array.from(this.#tabs()).findIndex(tab => tab === e.target);

		if (targetedTabIndex === -1) {
			return;
		}

		if ([' ', 'Enter'].includes(e.key)) {
			this.#selectTabAtIndex(targetedTabIndex);
			e.preventDefault();
		}
		else if (this.#desktopBreakpoint.matches) {
			if (e.key === 'ArrowRight') {
				e.preventDefault();
				this.#selectNextTab();
			}
			else if (e.key === 'ArrowLeft') {
				e.preventDefault();
				this.#selectPreviousTab();
			}
		}
		else {
			if (e.key === 'ArrowDown') {
				e.preventDefault();
				this.#selectNextTab();
			}
			else if (e.key === 'ArrowUp') {
				e.preventDefault();
				this.#selectPreviousTab();
			}
		}
	}

	#onDesktopBreakpointChange() {
		this.forceUpdate();
	}

	// Methods
	#setSelectedTab(selectedTab = this.#selectedTab()) {
		const tabPanels = Array.from(this.#tabPanels());

		Array.from(this.#tabs()).forEach((tab, i) => {
			const isSelected = tab === selectedTab;
			const tabPanel = tabPanels.at(i);

			tab.setAttribute('data-selected', isSelected);

			if (isSelected) {
				tabPanel.removeAttribute('hidden');
			} else {
				tabPanel.setAttribute('hidden', '');
			}
		});
	}

	#selectNextTab() {
		this.#selectTabAtIndex(this.#currentTabIndex() + 1);
	}

	#selectPreviousTab() {
		this.#selectTabAtIndex(this.#currentTabIndex() - 1);
	}

	#currentTabIndex() {
		const selectedTab = this.#selectedTab();
		return Array.from(this.#tabs()).findIndex(tab => tab === selectedTab);
	}

	#selectTabAtIndex(index = 0) {
		const lastIndex = this.#tabs().length - 1;

		if (index < 0) {
			index = lastIndex;
		}
		else if (index > lastIndex) {
			index = 0;
		}

		const tab = Array.from(this.#tabs()).at(index);
		this.#selectTab(tab);
	}

	#selectTab(tab, {focus = true, scrollIntoView = true} = {}) {
		// The tab:selected listener sets the selected tab; dispatchEvent() is synchronous, so it is selected before it is focused
		this.#notifyTabSelected(tab);

		if (focus) {
			tab.focus({preventScroll: !scrollIntoView});
		}

		if (scrollIntoView) {
			tab.scrollIntoView({
				behavior: 'smooth'
			});
		}
	}

	#notifyTabSelected(tab) {
		tab.dispatchEvent(new CustomEvent('tab:selected', {
			bubbles: true,
			composed: true,
			detail: {
				tab
			}
		}));
	}

	// Open Tab: public API and identifier resolution
	static openTab(identifier, {focus = false, scrollIntoView = false} = {}) {
		if (identifier?.localName === 'mmx-tab') {
			const owner = identifier.parentElement;
			const tab = owner instanceof MMX_Tabs ? owner.openTab(identifier, {focus, scrollIntoView}) : undefined;

			return tab ? [tab] : [];
		}

		if (typeof identifier !== 'string') {
			return [];
		}

		const openedTabs = [];

		MMX_Tabs.#registry.forEach(tabs => {
			// Only the first opened tab receives focus / scroll
			const options = openedTabs.length ? {} : {focus, scrollIntoView};
			const tab = tabs.openTab(identifier, options);

			if (tab) {
				openedTabs.push(tab);
			}
		});

		return openedTabs;
	}

	openTab(identifier, {focus = false, scrollIntoView = false} = {}) {
		const tab = this.#resolveTab(identifier);

		if (!tab) {
			return undefined;
		}

		this.#selectTab(tab, {focus, scrollIntoView});

		return tab;
	}

	// MMX.slugify() matches MivaScript (case and edge hyphens preserved); tabs compare case-insensitively without edge hyphens
	static #slug(value) {
		return MMX.slugify(String(value ?? '').trim()).replace(/^-+|-+$/g, '').toLowerCase();
	}

	// Hash: parses the tab and tab-focus parameters (tab-focus also opens its tab, as the highest priority slug)
	static #parseHash() {
		const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
		const focus = MMX_Tabs.#slug(params.get('tab-focus') ?? '');
		const tabSlugs = MMX.splitString(params.get('tab') ?? '').map(value => MMX_Tabs.#slug(value));

		return {
			slugs: [focus, ...tabSlugs].filter(Boolean),
			focus
		};
	}

	// List order is priority; unmatched slugs are ignored
	#hashTab(slugs) {
		for (const slug of slugs) {
			const tab = this.#findTabBySlug(slug);

			if (tab) {
				return tab;
			}
		}

		return undefined;
	}

	#applyHash() {
		const {slugs, focus} = MMX_Tabs.#parseHash();
		const tab = this.#hashTab(slugs);

		if (!tab) {
			return;
		}

		// The focus slug only applies to a tab that the tab list actually opened
		const shouldFocus = Boolean(focus) && this.#tabSlug(tab) === focus && this.#firstOpenerOf(focus, slugs);

		this.openTab(tab, {focus: shouldFocus, scrollIntoView: shouldFocus});
	}

	// Duplicate slugs across elements: only the first one in registry order takes focus
	#firstOpenerOf(slug, slugs) {
		const opener = Array.from(MMX_Tabs.#registry).find(tabs => {
			const tab = tabs.#hashTab(slugs);
			return tab && tabs.#tabSlug(tab) === slug;
		});

		return opener === this;
	}

	#resolveTab(identifier) {
		const tabs = Array.from(this.#tabs());

		if (identifier?.localName === 'mmx-tab') {
			return tabs.includes(identifier) ? identifier : undefined;
		}

		if (Number.isInteger(identifier) && identifier >= 0) {
			return tabs.at(identifier);
		}

		if (typeof identifier === 'string') {
			return this.#findTabBySlug(MMX_Tabs.#slug(identifier));
		}

		return undefined;
	}

	revealElement(element) {
		const panel = MMX.closestElement('mmx-tab-panel', element);
		const index = panel ? Array.from(this.#tabPanels()).indexOf(panel) : -1;
		const tab = index > -1 ? Array.from(this.#tabs()).at(index) : null;

		if (!tab) {
			return;
		}

		this.#setSelectedTab(tab);
	}

	// Elements
	#tabs() {
		return this.querySelectorAll(':scope > mmx-tab');
	}

	#tabSlug(tab) {
		return MMX_Tabs.#slug(tab.textContent);
	}

	#findTabBySlug(slug) {
		return Array.from(this.#tabs()).find(tab => this.#tabSlug(tab) === slug);
	}

	#tabPanels() {
		return this.querySelectorAll(':scope > mmx-tab-panel');
	}

	#selectedTab() {
		return this.querySelector(':scope > mmx-tab[data-selected="true"]') ?? this.querySelector(':scope > mmx-tab');
	}
};

if (!customElements.get('mmx-tabs')) {
	customElements.define('mmx-tabs', MMX_Tabs);
}

/**
 * MMX / TAB
 */
window.MMX_Tab ??= class MMX_Tab extends MMX_Element {

	static get props() {
		return {};
	}

	styleResourceCodes = ['mmx-base', 'mmx-tabs'];
	renderUniquely = true;

	constructor() {
		super();
		this.makeComponent();
		this.#bindComponentEvents();
	}

	// Rendering
	render() {
		return /*html*/`
			<button part="wrapper" typ="button" class="mmx-tab" tabindex="-1">
				<slot></slot>
			</button>
		`;
	}

	afterRender() {
		this.setAttribute('tabindex', this.hasAttribute('data-selected') ? 0 : -1);
	}

	// Events
	#bindComponentEvents() {
		this.addEventListener('click', () => {
			this.#notifyTabSelected();
		});
	}

	#notifyTabSelected() {
		this.dispatchEvent(new CustomEvent('tab:selected', {
			bubbles: true,
			composed: true,
			detail: {
				tab: this
			}
		}));
	}
};

if (!customElements.get('mmx-tab')) {
	customElements.define('mmx-tab', MMX_Tab);
}

/**
 * MMX / TAB PANEL
 */
window.MMX_TabPanel ??= class MMX_TabPanel extends MMX_Element {

	static get props() {
		return {};
	}

	styleResourceCodes = ['mmx-base', 'mmx-tabs'];
	renderUniquely = true;

	constructor() {
		super();
		this.makeComponent();
	}

	render() {
		return /*html*/`
			<div part="wrapper" class="mmx-tab-panel">
				<slot></slot>
			</div>
		`;
	}
};

if (!customElements.get('mmx-tab-panel')) {
	customElements.define('mmx-tab-panel', MMX_TabPanel);
}