/* mmx-bundle-component: mmx-base */
/**
 * MMX / BASE
 */

window.MMX ??= {};

MMX.variableType = (value) => {
	const [input, type] = Object.prototype.toString.call(value).match(/\[object (\w+)\]/);
	return type.toLowerCase();
};

MMX.isTruthy = (value) => {
	return [true, 'true', 'yes', 'y', 'on', '1', 1].includes(typeof value === 'string' ? value.toLowerCase() : value);
};

MMX.isFalsy = (value) => {
	return [null, undefined, false, 'false', 'no', 'n', 'off', '0', 0].includes(typeof value === 'string' ? value.toLowerCase() : value);
};

MMX.copy = (value) => {
	if(typeof value === 'object') {
		try {
			return JSON.parse(JSON.stringify(value));
		} catch(err) {
			return null;
		}
	}

	return value;
};

MMX.assign = (...args) => {
	return Object.assign(...args.map(MMX.copy));
};

MMX.coerceNumber = (value, fallback = 0) => {
	const valueType = MMX.variableType(value);

	if(['null', 'undefined'].includes(valueType)) {
		return fallback;
	}

	if(valueType === 'string' && !value.trim().length) {
		return fallback;
	}

	return isNaN(value) ? fallback : Number(value);
};

MMX.coerceString = (value = '', {prefix = '', suffix = '', fallback = ''} = {}) => {
	const isValidValue = (typeof value === 'string' && value.length) || typeof value === 'number';

	if (isValidValue) {
		return `${prefix}${value}${suffix}`;
	}

	return fallback;
};

MMX.splitString = (value, {separator = ',', trim = true} = {}) => {
	return String(value).split(separator).map(part => trim ? part.trim() : part);
};

MMX.SLUGIFY_MAP = Object.entries({
	A: 'ÀÁÂÃÄÅ', AE: 'Æ', C: 'Ç', D: 'Ð', E: 'ÈÉÊË', I: 'ÌÍÎÏ', N: 'Ñ', O: 'ÒÓÔÕÖØ', U: 'ÙÚÛÜ', Y: 'Ý',
	a: 'àáâãäå', ae: 'æ', c: 'ç', e: 'èéêë', i: 'ìíîï', n: 'ñ', o: 'ðòóôõöø', u: 'ùúûü', y: 'ýÿ', x: '×', 1: '¹', 2: '²', 3: '³'
}).reduce((map, [ascii, chars]) => {
	[...chars].forEach((c) => map[c] = ascii);
	return map;
}, {});

MMX.slugify = (value = '') => {
	return String(value ?? '')
		.replace(/[\u00a1-\u00ff]/g, (c) => MMX.SLUGIFY_MAP[c] ?? '')
		.replace(/[^A-Za-z0-9_ \t\n\v\f\r-]/g, '')
		.replace(/[ \t\n\v\f\r-]+/g, '-');
};

MMX.normalizeCode = (value) => {
	const valueType = MMX.variableType(value);

	if (['string', 'number', 'boolean'].includes(valueType)) {
		return String(value).trim();
	}

	return '';
};

MMX.scriptSafeJSONStringify = (data) => {
	return JSON.stringify(data).replace(/\//gi, '\\/');
};

MMX.upsertJsonLd = ({data = {}, parent = document, attributes = {type: 'application/ld+json'}} = {}) => {
	 const script = parent?.querySelector?.(':scope > script[type="application/ld+json"]') || MMX.createElement({
		type: 'script',
		attributes,
		parent
	});

	if (MMX.valueIsEmpty(data)) {
		script.remove();

		return null;
	}
	else {
		script.textContent = MMX.scriptSafeJSONStringify({
			'@context': 'https://schema.org',
			...data
		});
	}

	return script;
};

MMX.getCustomFieldValueFromRecord = (customField = '', record = {}) => {
	const customFieldParts = customField?.split?.(':');

	if (customFieldParts?.length !== 2) {
		return '';
	}

	const [moduleCode, fieldCode] = customFieldParts;

	return record?.CustomField_Values?.[moduleCode]?.[fieldCode];
};

MMX.getParam = (params = {}, name = '') => {
	const lowerName = name.toLowerCase();
	const key = Object.keys(params ?? {}).find(key => key.toLowerCase() === lowerName);

	return key === undefined ? undefined : params[key];
};

MMX.valueIsEmpty = (value) => {
	if (value === null)											return true;
	else if (typeof value === 'object')							return Object.keys(value).length === 0 && value.constructor === Object;
	else if (typeof value === 'undefined')						return true;
	else if (typeof value === 'string' && value.length == 0)	return true;

	// type is boolean, number, function, non-zero length string, etc
	return false;
};

MMX.isPlainObject = (value) => {
	return value !== null && typeof value === 'object' && !Array.isArray(value);
};

MMX.deepMerge = (target, source) => {
	for (const [key, value] of Object.entries(source)) {
		if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
			continue;
		}

		target[key] = MMX.isPlainObject(value) && MMX.isPlainObject(target[key]) ? MMX.deepMerge(target[key], value) : value;
	}

	return target;
};

MMX.arrayIsEmpty = (arr) => {
	return !Array.isArray(arr) || arr.length === 0;
};

MMX.cacheKeysFilters = (entities) => {
	const values = []
		.concat(entities ?? [])
		.map(entity => {
			return MMX.coerceNumber(entity?.dt_updated?.time_t ?? entity?.dt_updated ?? entity);
		})
		.filter(value => value > 0);

	if (!values.length) {
		return [];
	}

	return [{
		name: 'cache_keys',
		value: values
	}];
};

MMX.keyToCssProp = (key = '') => {
	return MMX.snakeToKebabCase(MMX.camelToKebabCase(key));
};

MMX.camelToKebabCase = (value = '') => {
	return String(value)
		.replace(/([A-Z])([A-Z][a-z])/g, '$1-$2') // withASingleCharacterWord
		.replace(/([a-z0-9])([A-Z])/g, '$1-$2') // commonCamelCase
		.toLowerCase();
};

MMX.snakeToKebabCase = (value = '') => {
	return String(value).replace(/_/g, '-').toLowerCase();
};

MMX.objectToCssShorthand = (obj, {key = 'padding_%side%'} = {}) => {
	const first = MMX.composeUnitValue(obj?.[key.replace('%side%', 'top').replace('%corner%', 'top_left')]);
	const second = MMX.composeUnitValue(obj?.[key.replace('%side%', 'right').replace('%corner%', 'top_right')]);
	const third = MMX.composeUnitValue(obj?.[key.replace('%side%', 'bottom').replace('%corner%', 'bottom_right')]);
	const fourth = MMX.composeUnitValue(obj?.[key.replace('%side%', 'left').replace('%corner%', 'bottom_left')]);

	if (first === second && first === third && first === fourth) {
		return first;
	}

	return `${first ?? 0} ${second ?? 0} ${third ?? 0} ${fourth ?? 0}`;
};

MMX.composeUnitValue = (obj, {fallbackUnit = 'px'} = {}) => {
	if (MMX.valueIsEmpty(obj?.value)) {
		return undefined;
	}

	const value = MMX.coerceNumber(obj?.value);

	if (value === 0) {
		return `${value}`;
	}

	return `${value}${MMX.coerceString(obj?.unit, {fallback: fallbackUnit})}`;
};

MMX.boxShadowObjectToCssValue = (obj) => {
	if (!obj?.box_shadow_enabled?.value) {
		return undefined;
	}

	const inset = obj?.box_shadow_inset?.value;
	const offsetX = MMX.composeUnitValue(obj?.box_shadow_offset_x) ?? 0;
	const offsetY = MMX.composeUnitValue(obj?.box_shadow_offset_y) ?? 0;
	const blur = MMX.composeUnitValue(obj?.box_shadow_blur) ?? 0;
	const spread = MMX.composeUnitValue(obj?.box_shadow_spread) ?? 0;
	const color = obj?.box_shadow_color?.value;

	return `${inset} ${offsetX} ${offsetY} ${blur} ${spread} ${color}`;
};

MMX.objectToInlineStyles = (styles = {}) => {
	return Object.entries(styles).reduce((inlineStyles, [key, value]) => {
		const isValidValue = (typeof value === 'string' && value.length) || typeof value === 'number';

		if (isValidValue) {
			const prop = String(key).startsWith('--') ? key : MMX.keyToCssProp(key);
			inlineStyles.push(`${prop}: ${value}`);
		}

		return inlineStyles;
	}, []).join(';');
};

MMX.renderBreakpointStyle = ({selector = ':root', breakpoint = {}, match = {}} = {}) => {
	if (MMX.isFalsy(breakpoint?.breakpoint_available) || MMX.valueIsEmpty(match)) {
		return '';
	}

	return /*html*/`
		<style>
			@media ${MMX.buildMediaQuery(breakpoint)} {
				${selector} {
					${MMX.objectToInlineStyles(match)}
				}
			}
		</style>
	`;
};

MMX.getBreakpoints = () => {
	return structuredClone(window.MMThemeBreakpoints ?? []);
};

MMX.getBreakpoint = (code) => {
	return MMX.getBreakpoints().find(breakpoint => String(breakpoint.code) === String(code));
};

MMX.buildMediaQuery = (rules = {}) => {
	const parts = [];

	const minWidth = MMX.composeUnitValue({
		value: rules?.breakpoint?.start?.value,
		unit: rules?.breakpoint?.start?.unit
	});

	const maxWidth = MMX.composeUnitValue({
		value: rules?.breakpoint?.end?.value,
		unit: rules?.breakpoint?.end?.unit
	});

	if (typeof minWidth !== 'undefined') {
		parts.push(`(min-width: ${minWidth})`);
	}

	if (typeof maxWidth !== 'undefined') {
		parts.push(`(max-width: ${maxWidth})`);
	}

	return parts.join(' and ');
};

MMX.watchData = (obj, callback) => {
	return new Proxy(obj, MMX.proxyHandler(callback));
};

MMX.proxyHandler = (callback) => {
	return {
		get(obj, prop) {
			// Deep-watch the object (i.e. recursively bind a watcher to objects & arrays with the same callback)
			const valueType = MMX.variableType(obj[prop]);
			if (['object', 'array'].includes(valueType)) {
				return MMX.watchData(obj[prop], callback);
			}

			return obj[prop];
		},
		set(obj, prop, value) {
			obj[prop] = value;
			if (typeof callback === 'function') {
				callback();
			}
			return true;
		}
	};
};

MMX.createElement = ({type, content, attributes, data, parent} = {}) => {
	if (typeof type === 'undefined') {
		return undefined;
	}
	let element = document.createElement(type);

	if (typeof content === 'string') {
		element.innerHTML = content;
	}

	if (typeof attributes === 'object') {
		MMX.setElementAttributes(element, attributes);
	}

	if (typeof data === 'object') {
		element.data = MMX.watchData(data, () => {
			element.forceUpdate?.();
		});
	}
	else if (typeof data === 'string') {
		element.data = JSON.stringify(data);
	}

	if (typeof parent !== 'undefined') {
		if (typeof parent === 'string' && parent === 'currentScript') {
			const currentScript = document.scripts[document.scripts.length - 1];
			return currentScript.insertAdjacentElement('afterEnd', element);
		} else if (typeof parent?.appendChild === 'function') {
			return parent.appendChild(element);
		}
	}

	return element;
};

MMX.setElementAttributes = (element, attributes) => {
	if (!attributes) {
		return element;
	}

	for (const attribute in attributes) {
		if (!Object.hasOwnProperty.call(attributes, attribute)) {
			continue;
		}

		const value = attributes[attribute];

		if (typeof value === 'undefined') {
			element.removeAttribute(attribute);
			continue;
		}

		if (attribute === 'name') {
			element.name = value;
		} else if (attribute === 'class') {
			element.className = value;
		} else {
			element.setAttribute(attribute, value);
		}
	}

	return element;
};

MMX.setElementStyles = ({element, styles = {}, suffix = ''} = {}) => {
	if (!element) {
		return;
	}

	for (const prop in styles) {
		const value = typeof styles?.[prop] === 'undefined' ? '' : styles?.[prop] + suffix;
		element.style[prop] = value;
	}
};

MMX.closestElement = (selector, node) => {
	if (!node || node === document || node === window) {
		return null;
	}

	return (
		node.closest?.(selector) ||
		node.parentElement?.closest?.(selector) ||
		MMX.closestElement(selector, node?.getRootNode?.()?.host)
	);
};

MMX.querySelector = (selector, root = document) => {
	if (selector === ':shadow') {
		return root?.shadowRoot;
	}

	if (typeof root.querySelector === 'function') {
		return root.querySelector(selector);
	}

	return null;
};

MMX.querySelectorList = (selectors = [], root = document) => {
	let lastElement = root;

	if (!Array.isArray(selectors) || selectors.length === 0) {
		return null;
	}

	for (const selector of selectors) {
		const element = MMX.querySelector(selector, lastElement);

		if (!element) {
			lastElement = null;
			break;
		}

		lastElement = element;
	}

	return lastElement;
};

MMX.on = (events, selector, handler, { root = document, eventOptions = {} } = {}) => {
	events = MMX.splitString(events);

	events.forEach(event => {
		root.addEventListener(event, (e) => {
			const matched = e.target?.closest?.(selector);

			if (!matched || (root !== document && !root.contains(matched))) {
				return;
			}

			handler(e, matched);
		}, eventOptions);
	});
};

MMX.encodeEntities = (input) => {
	return String(input ?? '')
			.replace(/&reg;/g, '®')
			.replace(/&trade;/g, '™')
			.replace(/&/g, '&amp;')
			.replace(/"/g, '&quot;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/\(/g, '&#40;')
			.replace(/\)/g, '&#41;')
			.replace(/®/g, '&reg;')
			.replace(/™/g, '&trade;');
};

MMX.encodeEntitiesURI = (input) => {
	return MMX.encodeEntities(encodeURI(input));
};

MMX.encodeSrcset = (input) => {
	return encodeURI(input);
};

MMX.getResponsiveImageData = (device, image) => {
	const responsiveImageData = image?.responsive_image_data?.[device];
	const responsiveImage = image?.responsive_images?.[device];

	if (!MMX.valueIsEmpty(responsiveImageData?.srcset) || !MMX.valueIsEmpty(responsiveImageData?.image)) {
		const isSrcset = !MMX.valueIsEmpty(responsiveImageData?.srcset);

		return {
			image: isSrcset ? responsiveImageData.srcset : responsiveImageData.image,
			width: responsiveImageData.width,
			height: responsiveImageData.height,
			isSrcset
		};
	}

	if (!MMX.valueIsEmpty(responsiveImage)) {
		return {
			image: responsiveImage,
			isSrcset: false
		};
	}

	return undefined;
};

MMX.isEqual = (a, b) => {
	return JSON.stringify(a) === JSON.stringify(b);
};

MMX.setBooleanAttribute = (node, attribute_name, value, optional_enabled_values) => {
	if (Array.isArray(optional_enabled_values) &&
		 optional_enabled_values.indexOf(value) !== -1)	node.setAttribute(attribute_name, value);
	else if (MMX.isTruthy(value))						node.setAttribute(attribute_name, '');
	else												node.removeAttribute(attribute_name);
};

MMX.getBooleanAttribute = (node, attribute_name, optional_enabled_values) => {
	var value;

	if (!node.hasAttribute(attribute_name)) {
		return false;
	}
	else {
		value = node.getAttribute(attribute_name);

		if (Array.isArray(optional_enabled_values) &&
			 optional_enabled_values.indexOf(value) !== -1)	return true;
		else if (value === null || value === '')			return true;
		else												return MMX.isTruthy(value);
	}
};

MMX.elementInViewport = (element) => {
	var elementPosition = element.getBoundingClientRect();

	return (
		elementPosition.top >= 0 &&
		elementPosition.left >= 0 &&
		elementPosition.bottom <= window.innerHeight &&
		elementPosition.right <= window.innerWidth
	);
};

/**
 * Update an element's DOM to match a provided HTML string
 * @param {Node} element
 * @param {String} template
 */
MMX.renderTemplate = (element, template) => {
	element.innerHTML = template;
};

MMX.debounce = (func, timeout = 100) => {
	let timer;
	return (...args) => {
		clearTimeout(timer);
		timer = setTimeout(() => { func.apply(this, args); }, timeout);
	};
};

MMX.concatenateSortBy = (sortBy, customField) => {
	if (MMX.valueIsEmpty(customField)) {
		return sortBy;
	}
	else {
		return `${sortBy}:${customField}`;
	}
};

window.MMX_FetchQueue ??= class MMX_FetchQueue {
	#id = 0;
	#max = 3;
	#todo = new Map();
	#doing = new Map();
	#cache = new Map();

	constructor({max} = {}) {
		this.#max = MMX.coerceNumber(max, this.#max);
		this.#doNext();
	}

	request(...params) {
		return new Promise((resolve, reject) => {
			this.#todo.set(this.#id++, {
				params,
				resolve,
				reject
			});

			this.#doNext();
		});
	}

	#doNext() {
		if (this.#todo.size === 0 || this.#doing.size >= this.#max) {
			return;
		}

		const [nextId, next] = this.#todo.entries().next().value;
		this.#doing.set(nextId, next);
		this.#todo.delete(nextId);

		fetch(...next.params)
			.then(next.resolve)
			.catch(next.reject)
			.finally(() => {
				this.#doing.delete(nextId);
				this.#doNext();
			});
	}

	requestCached(...params) {
		const key = JSON.stringify(params);

		if (!this.#cache.has(key)) {
			this.#cache.set(key, this.request(...params).catch(error => {
				this.#cache.delete(key);
				throw error;
			}));
		}

		return this.#cache.get(key)
			.then(response => {
				return response?.clone?.() ?? response;
			});
	}
};

MMX.fetchQueue ??= new MMX_FetchQueue();

window.MMX_StyleManager ??= class MMX_StyleManager {
	#cache = new Map();
	#bundlePromises = new Map();

	// Main Functions
	adoptStyleSheets(shadowRoot, resourceCodes = []) {
		if (!shadowRoot || !(shadowRoot instanceof ShadowRoot)) {
			return Promise.resolve(null);
		}

		return this.#resolveBundle()
			.then(() => {
				return Promise.all([
					...this.#resolveStyleSheets(resourceCodes),
					...this.#resolveLinkSheets(resourceCodes),
					...this.#resolveCachedSheets(resourceCodes)
				]);
			})
			.then((sheets) => {
				shadowRoot.adoptedStyleSheets = [...new Set(sheets.filter(sheet => this.#isAdoptableSheet(sheet)))];
			});
	}

	// Bundle: one stylesheet containing every component's CSS, separated by
	// per-component markers, so a single request can populate the cache
	// instead of one request per component
	#resolveBundle() {
		const bundleLinks = this.#getBundleLinks();

		if (!bundleLinks.length) {
			return Promise.resolve(null);
		}

		return Promise.all(bundleLinks.map(link => this.#fetchBundle(link)));
	}

	#getBundleLinks() {
		return [...document.querySelectorAll('link[href][data-resource-code="mmx-bundle-light"], link[href][data-resource-code="mmx-bundle"]')];
	}

	#fetchBundle(link) {
		if (!this.#bundlePromises.has(link.href)) {
			this.#bundlePromises.set(link.href, this.#fetchCssFromLink(link)
				.then(css => this.#cacheBundleCss(css))
				.catch(error => {
					this.#bundlePromises.delete(link.href);
					console.warn('MMX_StyleManager: failed to fetch or parse the CSS bundle', error);
					return null;
				}));
		}

		return this.#bundlePromises.get(link.href);
	}

	#cacheBundleCss(css) {
		const parts = css.split(/\/\* mmx-bundle-component: ([\w-]+) \*\//);
		const sheets = [];

		for (let i = 1; i < parts.length; i += 2) {
			const resourceCode = parts[i];
			const componentCss = parts[i + 1] ?? '';

			if (componentCss.trim().length) {
				sheets.push(this.#addCssToCache(resourceCode, componentCss));
			}
		}

		return Promise.all(sheets);
	}

	#resolveCachedSheets(resourceCodes = []) {
		return resourceCodes.map(resourceCode => this.#cache.get(resourceCode)).filter(Boolean);
	}

	// Cache
	#addCssToCache(key, css) {
		if (!this.#cache.has(key)) {
			this.#cache.set(key, this.#createSheet(css, key));
		}

		return this.#cache.get(key);
	}

	#createSheet(css, layer = 'mmx-adopted') {
		css = /*css*/`
			@layer ${layer} {
				${css}
			}
		`;

		const sheet = new CSSStyleSheet();
		return sheet.replace(css);
	}

	// Links
	#resolveLinkSheets(resourceCodes = []) {
		return this.#getIncludedLinkElements(resourceCodes).map((link) => {
			return this.#getStyleSheetFromLink(link);
		});
	}

	#getIncludedLinkElements(resourceCodes) {
		return this.#getAllLinkElements().filter(link => {
			return this.#shouldIncludeElement(link, resourceCodes);
		});
	}

	#getAllLinkElements() {
		const selector = 'link[href][data-resource-code]';
		const links = [...document.querySelectorAll(selector)];

		[...document.querySelectorAll('template.mmx-resources')].forEach(template => {
			const templateLinks = template.content.querySelectorAll(selector);
			if (templateLinks.length) {
				links.push(...templateLinks);
			}
		});

		return links;
	}

	#shouldIncludeElement(element, resourceCodes = []) {
		return this.isAdoptableResource(element) && resourceCodes.includes(this.#getStyleSheetKey(element));
	}

	// Styles
	#resolveStyleSheets(resourceCodes = []) {
		return this.#getIncludedStyleElements(resourceCodes).map((style) => {
			return this.#getStyleSheetFromStyle(style);
		});
	}

	#getIncludedStyleElements(resourceCodes = []) {
		return this.#getAllStyleElements().filter(style => {
			return this.#shouldIncludeElement(style, resourceCodes);
		});
	}

	#getAllStyleElements() {
		return [...document.querySelectorAll('style[data-resource-code]')];
	}

	// CSSStyleSheet Building and Caching
	isAdoptableResource(element) {
		return element instanceof Element && element.matches?.('[data-mmx-resource-type~="adoptable"]');
	};

	#isAdoptableSheet(sheet) {
		return sheet instanceof CSSStyleSheet;
	}

	#getStyleSheetKey(element) {
		return element.dataset.resourceCode;
	}

	#getStyleSheetFromStyle(style) {
		const key = this.#getStyleSheetKey(style);

		if (!key) {
			return null;
		}

		return this.#addCssToCache(key, style.textContent);
	}

	#getStyleSheetFromLink(link) {
		const key = this.#getStyleSheetKey(link);

		if (!(link instanceof HTMLElement) || !key) {
			return Promise.resolve(null);
		}

		if (!this.#cache.has(key)) {
			this.#cache.set(key, this.#fetchCssFromLink(link)
				.then(css => this.#createSheet(css, key))
				.catch(error => {
					this.#cache.delete(key);
					throw error;
				}));
		}

		return this.#cache.get(key);
	}

	#fetchCssFromLink(link) {
		const options = {};

		if (link.integrity) {
			options.integrity = link.integrity;
		}

		if (link.hasAttribute('crossorigin')) {
			options.credentials = link.crossOrigin === 'use-credentials' ? 'include' : 'same-origin';
		}

		return fetch(link.href, options)
			.then(response => {
				if (!response.ok) {
					throw new Error(`Failed to fetch stylesheet: ${link.href} (${response.status})`);
				}
				return response.text();
			});
	}
};

MMX.styleManager ??= new MMX_StyleManager();

MMX.Runtime_CAPTCHA_Prepare = (body) => {
	if (typeof window.AJAX_Runtime_CAPTCHA_Prepare !== 'function') {
		return Promise.resolve(body);
	}

	const endpoint = {Function: MMX.getParam(body, 'Function')};

	if (endpoint.Function === 'Module') {
		endpoint.Module_Code = MMX.getParam(body, 'Module_Code');
		endpoint.Module_Function = MMX.getParam(body, 'Module_Function');
	}

	return window.AJAX_Runtime_CAPTCHA_Prepare(endpoint, body)
		.catch(error => Promise.reject({
			success: false,
			error_code: 'MMX-Runtime_CAPTCHA_Prepare-00001',
			error_message: `Runtime_CAPTCHA_Prepare errored. Verification failed for ${Object.values(endpoint).join(' / ')}. Error: ${error?.message ?? error}`
		}));
};

MMX.Runtime_JSON_API_Call = ({jsonUrl, storeCode, params = {}, cached = false} = {}) => {
	jsonUrl = jsonUrl ?? window?.json_url;
	storeCode = storeCode ?? window?.Store_Code;

	if (!jsonUrl?.length || MMX.valueIsEmpty(storeCode)) {
		return Promise.reject({
			success: false,
			error_code: 'MMX-Runtime_JSON_API_Call-00001',
			error_message: 'Runtime_JSON_API_Call halted. Cannot call Miva JSON API. jsonUrl and/or storeCode is not provided'
		});
	}

	const body = MMX.assign({Session_Type: 'runtime', Store_Code: storeCode}, params);

	return MMX.Runtime_CAPTCHA_Prepare(body)
		.then(preparedBody => {
			const fetchParams = {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify(preparedBody)
			};

			return cached ? MMX.fetchQueue.requestCached(jsonUrl, fetchParams) : MMX.fetchQueue.request(jsonUrl, fetchParams);
		})
		.then(async (response) => {
			const text = await response.text();
			try {
				return JSON.parse(text);
			} catch(err) {
				return Promise.reject({
					success: false,
					error_code: 'MMX-Runtime_JSON_API_Call-00002',
					error_message: `Did not receive valid JSON from API. Received: "${text}"`
				});
			}
		})
		.then(data => {
			if (data?.success) {
				return Promise.resolve(data);
			}

			return Promise.reject(data);
		});
};

MMX.fetchForm = (form, fetchOptions = {}) => {
	if (!(form instanceof HTMLFormElement) || MMX.variableType(fetchOptions) !== 'object') {
		return Promise.reject(new TypeError());
	}

	return MMX.fetchQueue.request(form.action, {
		method: 'POST',
		body: new FormData(form),
		...fetchOptions
	});
};

MMX.longMerchantUrl = (searchParams = {}, {merchantUrl, storeCode = window.Store_Code} = {}) => {
	let url;

	if (typeof merchantUrl !== 'string') {
		if (typeof window.json_url === 'string') {
			merchantUrl = window.json_url.replace('json.mvc', 'merchant.mvc');
		} else {
			return undefined;
		}
	}

	try {
		url = new URL(merchantUrl);
	}
	catch (error) {
		throw new TypeError(`${error.message} when parsing 'merchantUrl'`);
	}

	if (MMX.variableType(searchParams) !== 'object') {
		throw new TypeError("'searchParams' must be an 'Object'");
	}

	if (['string', 'number'].includes(typeof storeCode) && !('Store_Code' in searchParams)) {
		searchParams = {
			Store_Code: storeCode,
			...searchParams
		};
	}

	Object.entries(searchParams).forEach(([key, value]) => {
		url.searchParams.append(key, value);
	});

	return url.toString();
};

MMX.pluralize = (singular, count, plural) => {
	return count === 1 ? `${singular}` : plural ?? `${singular}s`;
};

MMX.setWindowLocation = (href) => {
	window.location.href = href;
};

window.MMX_Element ??= class MMX_Element extends HTMLElement {

	themeResourcePattern;
	styleResourceCodes = ['mmx-base'];
	hideOnEmpty = false;
	renderUniquely = false;
	lifecycleReady = true;

	static baseProps = {
		init: {
			isObject: true,
			isJson: true,
			options: [
				'script',
				'innerHTML'
			],
			default: null
		}
	};

	createElement = MMX.createElement;
	data = this.data || {};

	/**
	 * Web Component Lifecycle Hooks
	 */

	constructor() {
		super();
	}

	makeComponent() {
		this.makeShadow();
		this.makeStates();
	}

	makeShadow() {
		this.attachShadow({
			mode: 'open'
		});
	}

	makeStates() {
		this.makeInternals();
		this.setInitialStates();
	}

	connectedCallback() {
		// Render Immediately
		this.#adoptStyleSheets();
		this.renderTemplate();
		this.connected?.();

		// Re-Render onload to catch when component's inner DOM is not completely available at connectedCallback()
		this.ownerDocument.addEventListener('DOMContentLoaded', () => {
			this.renderOnFrame();
		});

		// Re-Render when the innerHTML / child-nodes are updated
		this.observer = new MutationObserver((records) => {
			const validRecords = records.filter(record => {
				if (MMX.closestElement('.mmx-skip-mutation', record.target)) {
					return false;
				}

				return ![...record.addedNodes, ...record.removedNodes].find(node => {
					return MMX.closestElement('.mmx-skip-mutation', node);
				});
			});

			if (!validRecords.length) {
				return;
			}

			this.renderOnFrame();
		});

		this.observer.observe(this, {
			subtree: true,
			characterData: true,
			childList: true
		});
	}

	disconnectedCallback() {
		this.disconnected?.();
		this.observer?.disconnect();
	}

	// Re-Render when attributes are modified
	attributeChangedCallback() {
		this.attributeChanged?.(...arguments);
		this.debouncedRender();
	}

	static get observedAttributes() {
		return this.propsToAttributeNames;
	}

	static get propsToAttributeNames() {
		if (typeof this.props !== 'object') {
			return [];
		}

		return Object.keys(this.props).map(prop => 'data-' + prop);
	}

	/**
	 * Internals
	 */

	#internals;

	makeInternals() {
		try {
			this.#internals = this.attachInternals();
		}
		catch {
			// already attached
		}
	}

	/**
	 * Form
	 */

	setFormValue(...args) {
		return this.constructor.formAssociated ? this.#internals?.setFormValue(...args) : undefined;
	}

	setValidity(...args) {
		return this.constructor.formAssociated ? this.#internals?.setValidity(...args) : undefined;
	}

	checkValidity() {
		return this.constructor.formAssociated ? this.#internals?.checkValidity() : undefined;
	}

	reportValidity() {
		return this.constructor.formAssociated ? this.#internals?.reportValidity() : undefined;
	}

	get validity() {
		return this.constructor.formAssociated ? this.#internals?.validity : undefined;
	}

	get validationMessage() {
		return this.constructor.formAssociated ? this.#internals?.validationMessage : undefined;
	}

	/**
	 * States
	 */

	setInitialStates() {
		this.addStates(['mmx', 'initial']);
	}

	addState(state) {
		this.#internals?.states?.add?.(state);
	}

	addStates(states = []) {
		states.forEach(state => {
			this.#internals?.states?.add?.(state);
		});
	}

	removeState(state) {
		this.#internals?.states?.delete?.(state);
	}

	clearStates() {
		this.#internals?.states?.clear?.();
	}

	/**
	 * Render Functions
	 */
	renderOnFrame() {
		if (this.requestId) {
			window.cancelAnimationFrame(this.requestId);
		}

		this.requestId = window.requestAnimationFrame(() => {
			this.renderTemplate();
		});
	}

	debouncedRender = MMX.debounce(() => {
		this.renderOnFrame();
	}, 50);

	renderTemplate() {
		this.initData();
		this.checkDataChange();

		const element = this.shadowRoot || this;
		const template =  this.getTemplate();
		const renderRequired = template !== this?.lastTemplate;

		if (this.renderUniquely && !renderRequired) {
			return;
		}

		this.beforeRender?.();
		MMX.renderTemplate(element, template);
		this.lastTemplate = template;

		this.addState('rendered');

		if (this.isLifecycleReady()) {
			this.addState('ready');
		}

		this.afterRender?.();
		this.debouncedDispatchContentUpdated();
	}

	isLifecycleReady() {
		return this.lifecycleReady;
	}

	setLifecycleReady(value = true) {
		this.lifecycleReady = Boolean(value);
	}

	debouncedDispatchContentUpdated = MMX.debounce(() => {
		this.dispatchContentUpdated();
	}, 100);

	dispatchContentUpdated() {
		this.dispatchEvent(new CustomEvent('contentUpdated'));
	}

	getTemplate() {
		if (this.hideOnEmpty && this.isEmpty() && this.slotsAreEmpty()) {
			return '';
		}
		return this.renderStyles() + this.output('render');
	}

	isEmpty() {
		return this.textContent.trim().length === 0;
	}

	slotsAreEmpty() {
		return !this.slotsHaveContent();
	}

	slotsHaveContent() {
		return Array.from(this.querySelectorAll('slot')).some(slot => {
			return Array.from(slot.assignedElements()).some(element => {
				return this.hasTextContent(element);
			});
		});
	}

	hasTextContent(element = this) {
		return element?.textContent?.trim?.()?.length > 0;
	}

	forceUpdate() {
		this.setLifecycleReady(true);

		if (!this.lastTemplate) {
			return;
		}

		this.lastTemplate = null;
		this.renderTemplate();
	}

	checkDataChange() {
		const currentDataString = JSON.stringify(this.data);
		const sameData = currentDataString === this.lastDataString;
		if (currentDataString !== '{}' && !sameData) {
			this.lastDataString = currentDataString;
			this.onDataChange?.();
		}
	}

	initData() {
		const init = this.loadPropertyData('init');

		if (MMX.variableType(init) !== 'object' || MMX.isEqual(this.data, init)) {
			return;
		}

		this.data = init;
	}

	/**
	 * Utility / Helper Functions
	 */

	on(events, selector, handler, options = {}) {
		return MMX.on(events, selector, handler, {
			root: this.shadowRoot || this,
			...options
		});
	}

	output(name) {
		return typeof this[name] === 'function' ? this[name]() : '';
	}

	getPropValueWithoutDefault(name) {
		const prop = this.constructor.props[name] || MMX_Element.baseProps[name];
		let value = name in this.data ? this.data[name] : (this.getAttribute('data-' + name) || '').trim();

		// Empty arrays keep falling back to the default, as they did with the .length check
		if (typeof prop === 'undefined' || MMX.valueIsEmpty(value) || (Array.isArray(value) && !value.length)) {
			return null;
		}

		// Plain objects are only valid for isObject props, as they were with the .length check
		if (typeof value === 'object' && !Array.isArray(value) && !prop?.isObject) {
			return null;
		}

		// Coerce numeric & boolean data values to strings so option-matching & downstream string handling behave consistently
		if (typeof value === 'number' || typeof value === 'boolean') {
			value = String(value);
		}

		if (prop?.options?.length && prop.options.includes(value)) {
			return value;
		}

		if (prop?.isBoolean) {
			return MMX.isTruthy(value);
		}

		if (prop?.isObject && typeof value === 'object') {
			return value;
		}

		if (prop?.isJson && typeof value === 'string') {
			try {
				return JSON.parse(value);
			} catch(err) {
				return null;
			}
		}

		if (prop.allowAny) {
			if (prop.isNumeric && !isNaN(value)) {
				return Number(value);
			}

			if (prop.isPercentage && !isNaN(value)) {
				return value + '%';
			}

			return value;
		}

		return null;
	}

	hasPropValue(name) {
		const propValue = this.getPropValueWithoutDefault(name);
		const propValueType = MMX.variableType(propValue);
		return propValueType !== 'null' && propValueType !== 'undefined';
	}

	getPropValue(name) {
		return this.getPropValueWithoutDefault(name) ?? this.constructor.props[name]?.default;
	}

	inheritAttrs() {
		const attributeNames = this.getAttributeNames();

		if (!attributeNames.length) {
			return '';
		}

		return attributeNames.reduce((attributes, attributeName) => {
			const attributeValue = this.getAttribute(attributeName);

			if (attributeName === 'part' || attributeName.indexOf('data-') === 0) {
				return attributes;
			}

			if (attributeValue) {
				attributes.push(`${attributeName}="${MMX.encodeEntities(attributeValue)}"`);
			} else {
				attributes.push(attributeName);
			}

			return attributes;
		}, []).join(' ');
	}

	propExists() {
		return propKey in this.constructor.props || propKey in MMX_Element.baseProps;
	}

	loadPropertyData(propKey) {
		const data = this.getPropValue(propKey);

		if (!data) {
			return undefined;
		}

		if (data === 'innerHTML' ) {
			return this.parseData(this.innerHTML);
		}

		if (data === 'script') {
			// Merge every JSON island owned by this component, in document order
			const scripts = Array.from(this.querySelectorAll(':scope > script[type$="/json"]'));

			return scripts.reduce((merged, script) => {
				const jsonData = this.parseData(script.innerHTML);
				return MMX.isPlainObject(jsonData) ? MMX.deepMerge(merged, jsonData) : merged;
			}, {});
		}

		return this.parseData(data);
	}

	parseData(data) {
		if (typeof data === 'object') {
			return data;
		}

		try {
			return JSON.parse(data);
		} catch(err) {
			return null;
		}
	}

	/**
	 * Visibility Helpers
	 */
	getLoadingAttributeString() {
		const {loading, fetchpriority} = this.getLoadingAttributes();
		return `loading="${loading}" fetchpriority="${fetchpriority}"`;
	}

	getLoadingAttributes() {
		const isInViewport = MMX.elementInViewport(this);

		return {
			loading: this.getLoading(isInViewport),
			fetchpriority: this.getFetchPriority(isInViewport)
		};
	}

	getFetchPriority(isInViewport) {
		return (isInViewport || MMX.elementInViewport(this)) ? 'high' : 'low';
	}

	getLoading(isInViewport) {
		return (isInViewport || MMX.elementInViewport(this)) ? 'eager' : 'lazy';
	}

	/**
	 * Rendering Helpers
	 */
	typographyThemeClass(property) {
		if (!property?.theme_available || MMX.valueIsEmpty(property?.classname)) {
			return '';
		}

		return ` ${MMX.encodeEntities(property.classname)}`;
	}

	renderTextProperty(property = {}, {className = '', prefix = '', field = 'normal', defaultStyle = 'paragraph-s', defaultTag = 'div'}) {
		if (MMX.valueIsEmpty(property?.value)) {
			return '';
		}

		const theme_available = property?.textsettings?.fields?.[field]?.typography_theme?.theme_available ?? false;

		const text = MMX.createElement({
			type: 'mmx-text',
			attributes: {
				class: className,
				'data-source': property.source,
				'data-theme': theme_available,
				'data-theme-class': property?.textsettings?.fields?.[field]?.typography_theme?.classname ?? '',
				'data-style': property?.textsettings?.fields?.[field]?.[`${prefix}style`]?.value || defaultStyle,
				'data-tag': property?.textsettings?.fields?.[field]?.[`${prefix}tag`]?.value || defaultTag,
			},
			content: `
				${this.renderLegacyStylesTemplate(theme_available, property?.textsettings?.styles?.[field] ?? '')}
				${this.renderThemeStylesheetTemplate(theme_available)}
				${property.source === 'markdown' ? property.value : MMX.encodeEntities(property.value)}
			`
		});

		return text.outerHTML;
	}

	renderButtonProperty(property = {}, {className = '', field = 'normal', prefix = 'button_', defaultStyle = 'primary', defaultSize = 's'}) {
		if (MMX.valueIsEmpty(property?.value)) {
			return '';
		}

		const button = MMX.createElement({
			type: 'mmx-button',
			attributes: {
				class: className,
				'data-style': property?.textsettings?.fields?.[field]?.[`${prefix}style`]?.value || defaultStyle,
				'data-size': property?.textsettings?.fields?.[field]?.[`${prefix}size`]?.value || defaultSize,
				'data-theme': property?.textsettings?.fields?.[field]?.[`${prefix}theme`]?.theme_available ?? false,
				'data-theme-class': property?.textsettings?.fields?.[field]?.[`${prefix}theme`]?.classname || ''
			},
			content: `
				${this.renderThemeStylesheetTemplate(property?.textsettings?.fields?.[field]?.[`${prefix}theme`]?.theme_available || false)}
				${MMX.encodeEntities(property.value)}
			`
		});

		return button.outerHTML;
	}

	renderBadgeMessage({badgeTheme = {}, style = '', content = '', attributes = {}} = {}) {
		const theme_available = MMX.isTruthy(badgeTheme?.theme_available);

		const message = MMX.createElement({
			type: 'mmx-message',
			attributes: {
				...attributes,
				'data-style': style,
				'data-theme': theme_available,
				'data-theme-class': theme_available ? (badgeTheme?.classname ?? '') : ''
			},
			content: `
				${this.renderThemeStylesheetTemplate(theme_available)}
				${content}
			`
		});

		return message.outerHTML;
	}

	renderThemeStylesheetTemplate(theme_available) {
		if (!theme_available) {
			return '';
		}

		return /*html*/`
			<template data-theme-stylesheet>
				${this.querySelector(':scope > template[data-theme-stylesheet]')?.content?.textContent ?? ''}
			</template>
		`;
	}

	renderLegacyStylesTemplate(theme_available, styles) {
		if (theme_available || !styles?.length) {
			return '';
		}

		return /*html*/`
			<template data-legacy-styles>
				${styles}
			</template>
		`;
	}

	getStylesFromGroup(group = {}) {
		return Object.keys(group).reduce((styles, key) => {
			if (key === 'style' || key === 'button_theme' || key === 'typography_theme') {
				return styles;
			}

			let newStyles = [];

			if (key === 'font') {
				if (!MMX.valueIsEmpty(group[key]?.font?.family))	newStyles.push(`font-family: ${group[key]?.font.family}`);
				if (!MMX.valueIsEmpty(group[key]?.weight))			newStyles.push(`font-weight: ${group[key]?.weight}`);
				if (!MMX.valueIsEmpty(group[key]?.style))			newStyles.push(`font-style: ${group[key]?.style}`);
			}
			else {
				let value = group[key]?.value;

				if (!MMX.valueIsEmpty(value)) {
					if (key === 'font_size') {
						value += 'px';
					}

					if (key === 'font_color') {
						key = 'color';
					}

					newStyles.push(`${MMX.snakeToKebabCase(key)}: ${value}`);
				}
			}

			if (newStyles.length === 0) {
				return styles;
			}

			if (styles.length) {
				styles += '; ';
			}

			return `${styles}${newStyles.join(';')}`;
		}, '');
	}

	/**
	 * Fragment Helpers
	 */
	renderContentIntoLightDomSlot({slotName, content} = {}) {
		if (typeof slotName !== 'string' || typeof content !== 'string') {
			return '';
		}

		const existingLightElement = this.querySelector(`[slot="${MMX.encodeEntities(slotName)}"]`);
		existingLightElement?.remove();

		const contentFragment = document.createRange().createContextualFragment(content);
		const lightElement = MMX.createElement({
			type: 'div',
			attributes: {
				slot: slotName,
				class: 'mmx-skip-mutation',
			}
		});
		lightElement.appendChild(contentFragment);
		this.appendChild(lightElement);

		return /*html*/`
			<slot name="${MMX.encodeEntities(slotName)}"></slot>
		`;
	}

	renderProductFragment({product, fragmentCode, slotName} = {}) {
		const fragmentContent = product?.fragments?.[fragmentCode]?.trim?.();
		slotName = slotName ?? `fragment__${fragmentCode}--${product?.code}`;

		if (MMX.valueIsEmpty(fragmentContent)) {
			return '';
		}

		return this.renderContentIntoLightDomSlot({
			slotName,
			content: fragmentContent
		});
	}

	/**
	 * Responsive Helper
	 */
	getResponsiveImageHeight(img) {
		const widthRatio = img.width / img.naturalWidth;
		return img.naturalHeight * widthRatio;
	}

	/**
	 * CSS Helper Functions
	 */

	setSpacing(settings = {}) {
		MMX.setElementStyles({
			element: this,
			styles: {
				marginTop: settings?.top?.value,
				marginBottom: settings?.bottom?.value,
				marginRight: settings?.right?.value,
				marginLeft: settings?.left?.value
			},
			suffix: 'px'
		});
	}

	/**
	 * Stylesheet Functions
	 */

	#adoptStyleSheets() {
		return MMX.styleManager.adoptStyleSheets(this.shadowRoot, this.styleResourceCodes)
			.finally(() => {
				this.addStates(['styled', 'adopted-styles']);
			});
	}

	renderStyles() {
		return /*html*/`
			${this.renderStyleElements()}
			${this.renderStylesheetLinks()}
			<style>
				${this.output('styles')}
			</style>
		`;
	}

	renderStyleElements() {
		const mmxStyleElements = [...document.querySelectorAll('style[data-resource-code]')].filter(style => {
			return this.#shouldRenderStyleElement(style);
		});

		return mmxStyleElements.map(this.renderStyleElement).join('\n');
	}

	#shouldRenderStyleElement(style) {
		return this.shouldIncludeStyleElement(style) && !MMX.styleManager.isAdoptableResource(style);
	}

	shouldIncludeStyleElement(style) {
		return (style.hasAttribute('data-resource-code') && this.styleResourceCodes.indexOf(style.getAttribute('data-resource-code')) !== -1);
	}

	renderStyleElement(style) {
		return style.outerHTML;
	}

	renderStylesheetLinks() {
		const availableSheets = [...document.querySelectorAll('link[rel="stylesheet"][href]')];
		[...document.querySelectorAll('template.mmx-resources')].forEach(template => {
			const templateLinks = template.content.querySelectorAll('link[rel="stylesheet"][href]');
			if (templateLinks.length) {
				availableSheets.push(...templateLinks);
			}
		});

		const mmxStyleSheets = availableSheets.filter(sheet => {
			return this.#shouldRenderStylesheetLink(sheet);
		});
		return mmxStyleSheets.map(this.renderStylesheetLink).join('\n');
	}

	#shouldRenderStylesheetLink(sheet) {
		return this.shouldIncludeSheet(sheet) && !MMX.styleManager.isAdoptableResource(sheet);
	}

	shouldIncludeSheet(sheet) {
		return ((MMX.variableType(this.themeResourcePattern) === 'regexp' && sheet.href && (this.themeResourcePattern).test(sheet.href)) || (sheet.hasAttribute('data-resource-code') && this.styleResourceCodes.indexOf(sheet.getAttribute('data-resource-code')) !== -1));
	}

	renderStylesheetLink(sheet) {
		return sheet.outerHTML;
	}

	/**
	 * Reveal Element Functions
	 */
	bindRevealElement() {
		this.addEventListener('revealElement', (e) => {
			this.onRevealElement(e);
		});
	}

	onRevealElement(e) {
		this.revealElementFromSelectorList(e.detail?.preview_property_selector);
	}

	revealElementFromSelectorList(selectors) {
		const element = MMX.querySelectorList(selectors, this);

		if (!element) {
			return;
		}

		this.revealElement?.(element);
	}
};

/* mmx-bundle-component: mmx-text */
/**
 * MMX / TEXT
 */
window.MMX_Text ??= class MMX_Text extends MMX_Element {

	static get props() {
		return {
			align: {
				options: [
					'left',
					'center',
					'right'
				],
				default: 'unset'
			},
			tag: {
				options: [
					'h1',
					'h2',
					'h3',
					'h4',
					'h5',
					'h6',
					'p',
					'div',
					'span'
				],
				default: 'div'
			},
			theme: {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'theme-class': {
				allowAny: true,
				default: ''
			},
			style: {
				options: [
					'display-1',
					'display-2',
					'display-3',
					'title-1',
					'title-2',
					'title-3',
					'title-4',
					'subheading-l',
					'subheading-s',
					'subheading-xs',
					'paragraph-l',
					'paragraph-s',
					'paragraph-xs',
					'call-to-action'
				],
				allowAny: true,
				default: 'paragraph-s'
			},
			'chars-per-line': {
				options: [
					'auto',
					'ideal',
					'none'
				],
				default: 'auto',
				allowAny: true
			},
			'max-words': {
				allowAny: true,
				isNumeric: true
			},
			'max-chars': {
				allowAny: true,
				isNumeric: true
			},
			'trim-suffix': {
				options: [
					'',
					'...'
				],
				default: '',
				allowAny: true
			},
			dom: {
				options: ['light', 'shadow'],
				default: 'light'
			},
			source: {
				options: ['markdown'],
				default: '',
				allowAny: true
			},
			'hide-on-empty': {
				allowAny: true,
				isBoolean: true,
				default: true
			},
			spacing: {
				options: ['auto', 'none'],
				default: 'auto'
			}
		};
	}

	styleResourceCodes = ['mmx-base', 'mmx-text', 'mm-theme-styles'];

	copyTypes = [
		'paragraph-l',
		'paragraph-s',
		'paragraph-xs',
		'call-to-action'
	];

	headingTagToStyle = {
		h1: 'display-2',
		h2: 'display-3',
		h3: 'title-1',
		h4: 'title-2',
		h5: 'title-3',
		h6: 'title-4'
	};

	idealCharsPerLine = 28; // An ideal count for larger fonts like headings & promo content

	constructor() {
		super();
		this.makeComponent();
	}

	render() {
		const theme = this.getPropValue('theme');

		if (theme)	return this.#renderTheme();
		else		return this.#renderLegacy();
	}

	get hideOnEmpty() {
		return this.getPropValue('hide-on-empty');
	}

	#renderLegacy() {
		const tag = this.getPropValue('tag');
		const legacy_styles = this.#renderLegacyStyles();

		if (legacy_styles?.length) {
			this.setAttribute('style', legacy_styles);
		}

		return /*html*/`
			<${tag} class="mmx-text type-${this.getStyleProp()} ${this.getStyleState()} ${this.#getSpacingClass()}" part="text" ${this.inheritAttrs()}>
				<span class="mmx-text__inner" part="text__inner">
					${this.renderContent()}
				</span>
			</${tag}>
		`;
	}

	#renderLegacyStyles() {
		return this.querySelector(':scope > template[data-legacy-styles]')?.content?.textContent?.trim?.() ?? '';
	}

	#renderTheme() {
		const tag = this.getPropValue('tag');
		const theme_class = this.getPropValue('theme-class');

		return /*html*/`
			${this.#renderThemeStylesheet()}
			<${tag} class="mmx-theme-text ${MMX.encodeEntities(theme_class)} ${this.#getSpacingClass()}" ${this.inheritAttrs()}>
				<span class="mmx-text__inner" part="text__inner">
					${this.renderContent()}
				</span>
			</${tag}>
		`;
	}

	#renderThemeStylesheet() {
		const theme_stylesheet = this.querySelector(':scope > template[data-theme-stylesheet]');

		if (!theme_stylesheet) {
			return '';
		}

		return /*html*/`
			<style type="text/css">
				${theme_stylesheet.content.textContent}
			</style>
		`;
	}

	styles() {
		return /*css*/`
			:host {
				--mmx-text__inner--max-width: ${this.getInnerMaxWidth()};
				--mmx-text__text-align: ${this.getPropValue('align')};
			}

			${this.shadowDomStyles()}
		`;
	}

	shadowDomStyles() {
		const style = this.getAttribute('style');

		if (!style || !this.shouldRenderInShadowDom()) {
			return '';
		}

		return /*css*/`
			:where(h1, h2, h3, h4, h5, h6) {
				${style};
			}
		`;
	}

	renderContent() {
		const maxChars = this.getPropValue('max-chars');
		const maxWords = this.getPropValue('max-words');

		if (typeof maxChars === 'number') {
			return this.renderContentByMaxChars(maxChars);
		}

		return this.renderContentByMaxWords(maxWords);
	}

	renderContentByMaxChars(maxChars) {
		return this.renderMaxContent(maxChars, '', '');
	}

	renderContentByMaxWords(maxWords) {
		return this.renderMaxContent(maxWords, /\s+/, ' ');
	}

	renderMaxContent(maxCount = 0, splitOn = '', joinWith = '') {
		const parts = this.textContent.trim().split(splitOn);
		if (typeof maxCount === 'undefined' || maxCount === 0 || parts.length <= maxCount) {
			return this.renderSlottedContent();
		}

		const trimmedParts = parts.slice(0, maxCount).join(joinWith);
		return trimmedParts + this.getPropValue('trim-suffix');
	}

	shouldRenderInShadowDom() {
		return this.getPropValue('source') === 'markdown' || this.getPropValue('dom') === 'shadow';
	}

	renderSlottedContent() {
		if (this.shouldRenderInShadowDom()) {
			return this.innerHTML;
		}

		return '<slot></slot>';
	}

	getInnerMaxWidth() {
		const charsPerLine = this.getPropValue('chars-per-line');

		if (charsPerLine === 'none') {
			return 'unset';
		}
		else if (charsPerLine === 'ideal') {
			return this.idealCharsPerLine + 'ch';
		}
		else if (charsPerLine === 'auto') {
			const type = this.getPropValue('style');
			const isCopyType = this.copyTypes.includes(type);

			if (isCopyType) {
				return 'unset';
			} else {
				return this.idealCharsPerLine + 'ch';
			}
		}
		else if (!isNaN(charsPerLine)) {
			return charsPerLine + 'ch';
		}

		return charsPerLine;
	}

	getStyleWithoutDefault() {
		if (this.hasPropValue('style')) {
			return this.getPropValue('style');
		}

		if (this.hasPropValue('tag')) {
			const tag = this.getPropValue('tag');
			if (tag in this.headingTagToStyle) {
				return this.headingTagToStyle[tag];
			}
		}

		return '';
	}

	getStyleProp() {
		return this.getStyleWithoutDefault() || MMX_Text.props.style.default;
	}

	getStyleState() {
		if (this.getStyleWithoutDefault()) {
			return 'mmx-text--styled';
		}

		return 'mmx-text--unstyled';
	}

	#getSpacingClass() {
		return 'mmx-text__spacing--' + this.getPropValue('spacing');
	}
};

if (!customElements.get('mmx-text')) {
	customElements.define('mmx-text', MMX_Text);
}

/* mmx-bundle-component: mmx-icons */
/**
 * MMX / ICON
 */

window.MMX_Icon ??= class MMX_Icon extends MMX_Element {

	static get props() {
		const iconsNames = Object.keys(this.icons);
		return {
			name: {
				options: iconsNames,
				default: null
			},
			color: {
				allowAny: true,
				default: 'currentcolor'
			},
			size: {
				allowAny: true,
				default: '1em'
			}
		};
	}

	static get icons() {
		return {
			'add-circle': '<path d="M-0.128 447.616c0 282.77 229.23 512 512 512s512-229.23 512-512c0-282.77-229.23-512-512-512v0c-282.659 0.273-511.727 229.34-512 511.973v0.027zM50.752 447.616c0-254.599 206.393-460.992 460.992-460.992s460.992 206.393 460.992 460.992c0 254.599-206.393 460.992-460.992 460.992v0c-254.478-0.237-460.7-206.504-460.864-460.977v-0.015zM484.768 244.608v176h-176.384v54.4h176.384v176h54.016v-176h176v-54.4h-176v-176z" transform="translate(0,960) scale(1,-1)" />',
			'add': '<path d="M431.168 960v-431.168h-431.168v-161.696h431.168v-431.136h161.696v431.168h431.136v161.664h-431.168v431.168z" transform="translate(0,960) scale(1,-1)" />',
			'alert': '<path d="M676.48 84.768c-4.738-83.2-73.364-148.875-157.328-148.875s-152.589 65.674-157.309 148.457l-0.019 0.418h-245.216c-0.029 0-0.062 0-0.096 0-28.973 0-52.462 23.478-52.48 52.446v52.578c0.018 58.007 47.046 105.024 105.056 105.024 0.011 0 0.022 0 0.034 0h-0.002s0 210.048 0 210.048c0 0.028 0 0.061 0 0.094 0 149.331 93.465 276.832 225.088 327.195l2.4 0.807v4.576c0 67.67 54.858 122.528 122.528 122.528s122.528-54.858 122.528-122.528v0-4.576c134.057-51.153 227.552-178.671 227.552-328.026 0-0.013 0-0.026 0-0.039v0.001-210.048c57.974-0.073 104.951-47.050 105.024-105.017v-52.583c-0.073-29-23.598-52.48-52.608-52.48 0 0 0 0 0 0v0zM606.272 84.768h-174.24c4.565-44.47 41.826-78.865 87.12-78.865s82.555 34.395 87.089 78.492l0.031 0.373zM904.256 154.784v35.008c-0.109 19.358-15.827 35.008-35.199 35.008 0 0 0 0-0.001 0v0c-0.009 0-0.021 0-0.032 0-38.616 0-69.92 31.304-69.92 69.92 0 0.034 0 0.067 0 0.101v-0.005 210.080c0 0.002 0 0.003 0 0.005 0 126.977-84.474 234.225-200.29 268.61l-1.982 0.505-25.312 7.328v56.192c0 29.002-23.51 52.512-52.512 52.512s-52.512-23.51-52.512-52.512v0-56.192l-25.312-7.328c-117.795-34.867-202.272-142.102-202.272-269.067 0-0.019 0-0.037 0-0.056v0.003-210.048c-0.018-38.639-31.318-69.961-69.947-70.016h-0.005c0 0 0 0-0.001 0-19.373 0-35.090-15.65-35.199-34.998v-35.018z" transform="translate(0,960) scale(1,-1)" />',
			'arrow-down': '<path d="M477.376 960v-855.2l-191.008 191.040-62.208-62.208 297.6-297.6 297.6 297.6-62.208 62.208-191.008-191.040v855.2z" transform="translate(0,960) scale(1,-1)" />',
			'arrow-left': '<path d="M1024 482.624h-855.2l191.040 191.008-62.208 62.208-297.6-297.6 297.6-297.6 62.208 62.208-191.040 191.008h855.2z" transform="translate(0,960) scale(1,-1)" />',
			'arrow-right': '<path d="M0 394.048h855.2l-191.040-191.008 62.208-62.208 297.6 297.6-297.6 297.6-62.208-62.208 191.040-191.008h-855.2z" transform="translate(0,960) scale(1,-1)" />',
			'arrow-up': '<path d="M565.952-64v855.2l191.008-191.040 62.208 62.208-297.6 297.6-297.6-297.6 62.208-62.208 191.008 191.040v-855.2z" transform="translate(0,960) scale(1,-1)" />',
			'bag-full': '<path d="M863.84 761.984c-69.455 0-125.76-56.305-125.76-125.76s56.305-125.76 125.76-125.76c69.455 0 125.76 56.305 125.76 125.76v0c0 0.009 0 0.021 0 0.032 0 69.438-56.29 125.728-125.728 125.728-0.011 0-0.023 0-0.034 0h0.002zM865.12 121.824c-0.091-73.908-59.98-133.797-133.879-133.888h-480.009c-73.908 0.091-133.797 59.98-133.888 133.879v520.681h146.624v-83.2c0-14.651 11.877-26.528 26.528-26.528s26.528 11.877 26.528 26.528v0 83.2h300.256c0.562 19.574 3.342 38.242 8.098 56.103l-0.386-1.703h-307.2v33.344c-0.003 0.359-0.004 0.784-0.004 1.209 0 95.435 77.365 172.8 172.8 172.8 80.614 0 148.335-55.202 167.425-129.868l0.26-1.197c12.378 17.906 26.3 33.433 41.939 47.039l0.301 0.257c-35.38 82.245-115.462 138.912-208.85 139.52h-0.59c-125.693-0.58-227.362-102.608-227.362-228.382 0-0.361 0.001-0.722 0.003-1.082v0.056-33.824h-173.184c-0.135 0.002-0.293 0.004-0.452 0.004-14.236 0-25.808-11.407-26.075-25.579v-548.185c0.434-103.107 83.902-186.574 186.967-187.008h480.041c103.107 0.434 186.574 83.902 187.008 186.967v272.329c-15.828-3.866-34.053-6.187-52.785-6.399l-0.143-0.001z" transform="translate(0,960) scale(1,-1)" />',
			'bag': '<path d="M523.104 960c-125.718-0.525-227.428-102.56-227.428-228.35 0-0.496 0.002-0.991 0.005-1.486v0.076-33.472h-173.152c-0.125 0.002-0.272 0.003-0.419 0.003-14.421 0-26.112-11.691-26.112-26.112 0-0.147 0.001-0.295 0.004-0.442v0.022-547.2c0.398-103.139 83.901-186.641 187.002-187.040h480.262c103.139 0.398 186.641 83.901 187.040 187.002v547.238c0.002 0.125 0.003 0.272 0.003 0.419 0 14.421-11.691 26.112-26.112 26.112-0.147 0-0.295-0.001-0.442-0.004h-173.194v33.472c0.003 0.4 0.004 0.873 0.004 1.346 0 125.815-101.721 227.871-227.408 228.414h-0.052zM350.048 730.272c-0.031 1.214-0.048 2.644-0.048 4.078 0 95.665 77.551 173.216 173.216 173.216s173.216-77.551 173.216-173.216c0-1.434-0.017-2.864-0.052-4.289l0.004 0.211v-33.472h-346.336zM897.248 642.528v-520.704c-0.037-73.947-59.973-133.884-133.917-133.92h-480.483c-73.947 0.037-133.884 59.973-133.92 133.917v520.707h146.72v-83.2c0-14.66 11.884-26.544 26.544-26.544s26.544 11.884 26.544 26.544v83.2h347.552v-83.2c0-14.66 11.884-26.544 26.544-26.544s26.544 11.884 26.544 26.544v83.2z" transform="translate(0,960) scale(1,-1)" />',
			'balance': '<path d="M-0.032 416.736c5.093-90.074 79.378-161.188 170.272-161.188s165.179 71.114 170.252 160.738l0.020 0.449c0.025 0.378 0.039 0.819 0.039 1.263 0 2.58-0.472 5.049-1.334 7.327l0.047-0.142-138.496 382.048h246.912c6.97-20.31 22.684-36.003 42.528-42.801l0.48-0.143v-694.24h-109.92c-54.237-0.073-98.176-44.057-98.176-98.304 0-0.023 0-0.045 0-0.068v0.004c0-11.788 9.556-21.344 21.344-21.344v0h416c11.788 0 21.344 9.556 21.344 21.344v0 0.256c-0.055 54.177-43.94 98.085-98.103 98.176h-109.769v694.176c20.332 6.899 36.045 22.612 42.803 42.467l0.141 0.477h246.912l-138.496-382.016c-0.809-2.178-1.278-4.693-1.278-7.318 0-0.397 0.011-0.792 0.032-1.184l-0.002 0.055c5.093-90.074 79.378-161.188 170.272-161.188s165.179 71.114 170.252 160.738l0.020 0.449c0.025 0.378 0.039 0.819 0.039 1.263 0 2.58-0.472 5.049-1.334 7.327l0.047-0.142-149.248 410.688c-0.070 0.159-0.156 0.296-0.258 0.419l0.002-0.003c-0.288 0.736-0.8 1.408-1.152 2.144-0.843 1.632-1.812 3.040-2.932 4.311l0.020-0.023c-0.549 0.615-1.135 1.17-1.763 1.674l-0.029 0.022c-1.29 1.15-2.752 2.152-4.332 2.954l-0.116 0.054c-0.64 0.288-1.216 0.64-1.856 0.896-2.256 0.969-4.877 1.552-7.63 1.6h-277.106c-6.905 20.373-22.642 36.12-42.53 42.898l-0.478 0.142v45.664c0 11.797-9.563 21.36-21.36 21.36s-21.36-9.563-21.36-21.36v0-45.696c-20.366-6.92-36.103-22.667-42.867-42.562l-0.141-0.478h-277.376c-2.771-0.048-5.392-0.631-7.783-1.651l0.135 0.051c-0.64-0.256-1.216-0.608-1.856-0.896-1.696-0.856-3.158-1.858-4.468-3.026l0.020 0.018c-0.648-0.542-1.233-1.096-1.781-1.684l-0.011-0.012c-1.080-1.253-2.046-2.659-2.851-4.164l-0.061-0.124c-0.388-0.594-0.772-1.287-1.108-2.007l-0.044-0.105c-0.070-0.159-0.156-0.296-0.258-0.419l0.002 0.003-148.992-410.656c-0.792-2.173-1.25-4.681-1.25-7.296 0-0.428 0.012-0.853 0.036-1.275l-0.003 0.058zM694.368-6.976h-364.8c8.546 20.285 28.228 34.284 51.189 34.368h262.411c22.972-0.084 42.654-14.083 51.063-34.003l0.137-0.365zM170.112 298.304c-60.109 0.041-110.522 41.508-124.234 97.394l-0.182 0.878h248.832c-13.894-56.764-64.307-98.231-124.411-98.272h-0.005zM51.552 439.104l118.56 326.784 118.784-326.656zM486.656 828.64c0.018 13.979 11.336 25.308 25.309 25.344h0.195c13.935-0.091 25.198-11.399 25.216-25.342v-0.002c0-14.032-11.376-25.408-25.408-25.408s-25.408 11.376-25.408 25.408v0zM972.352 439.232h-237.12l118.56 326.784zM853.792 298.432c-60.109 0.041-110.522 41.508-124.234 97.394l-0.182 0.878h248.832c-13.894-56.764-64.307-98.231-124.411-98.272h-0.005z" transform="translate(0,960) scale(1,-1)" />',
			'calendar': '<path d="M73.312-63.744c-0.047 0-0.104 0-0.16 0-40.367 0-73.097 32.697-73.152 73.051v755.749c0.055 40.395 32.814 73.12 73.216 73.12 0.034 0 0.068 0 0.101 0h73.051v73.248c0.127 26.833 21.89 48.54 48.732 48.576h97.38c26.845-0.036 48.609-21.743 48.736-48.564v-73.26h341.376v73.248c0.181 26.811 21.912 48.486 48.727 48.576h97.321c26.872-0.036 48.665-21.728 48.864-48.557v-73.267h72.992c40.361-0.055 73.065-32.759 73.12-73.115v-0.005l0.32-755.744c-0.308-40.358-33.051-72.967-73.431-73.056h-0.009zM48.736 9.632c0-0.010 0-0.021 0-0.032 0-13.52 10.96-24.48 24.48-24.48 0.034 0 0.068 0 0.101 0h877.243c0.029 0 0.062 0 0.096 0 13.52 0 24.48 10.96 24.48 24.48 0 0.011 0 0.023 0 0.034v-0.002 535.936h-926.368zM48.736 765.056v-170.624h926.368v170.624c-0.109 13.42-11.012 24.256-24.447 24.256-0.045 0-0.091 0-0.136 0h-72.985v-72.928h-194.944v72.992h-341.376v-72.992h-194.88v73.312h-73.056c-13.545-0.108-24.49-11.087-24.544-24.635v-0.005zM731.36 765.056h97.312v146.368h-97.312zM195.104 765.056h97.376v146.368h-97.376zM762.592 131.168v48.736h97.632v-48.736zM567.648 131.168v48.736h97.632v-48.736zM372.768 131.168v48.736h97.312v-48.736zM762.592 253.344v48.448h97.632v-48.448zM567.648 253.344v48.448h97.632v-48.448zM372.768 253.344v48.448h97.312v-48.448zM762.592 374.944v48.736h97.632v-48.736zM567.648 374.944v48.736h97.632v-48.736z" transform="translate(0,960) scale(1,-1)" />',
			'cart-add': '<path d="M434.784 287.776h-1.088c-57.459-0.018-104.032-46.602-104.032-104.064 0-57.473 46.591-104.064 104.064-104.064s104.064 46.591 104.064 104.064c0 0.022 0 0.045 0 0.067v-0.003c0.001 0.171 0.002 0.374 0.002 0.577 0 56.974-46.069 103.188-102.987 103.423h-0.023zM471.648 145.728c-9.732-9.722-23.172-15.735-38.016-15.735-29.709 0-53.792 24.083-53.792 53.792s24.083 53.792 53.792 53.792c29.709 0 53.792-24.083 53.792-53.792 0-0.015 0-0.029 0-0.044v0.002c-0.008-14.85-6.036-28.291-15.775-38.015l-0.001-0.001zM884.8 528.8v0zM884.928 528.8l-45.792-156.032h-516.608l-84.224 286.976h506.144c-2.944 9.779-5.204 21.296-6.342 33.141l-0.058 0.747c-0.416 5.152-1.536 10.144-1.536 15.456v0.736h-512.96l-30.624 104.224c-3.141 10.457-12.679 17.946-23.967 17.952h-143.905c-13.447-0.496-24.161-11.517-24.161-25.040s10.713-24.544 24.116-25.039l0.045-0.001h125.344l30.080-102.4c0.229-1.326 0.585-2.508 1.064-3.624l-0.040 0.104 98.304-335.392c3.119-10.458 12.651-17.952 23.932-17.952 0.013 0 0.025 0 0.038 0h554.078c11.945 0.028 21.928 8.389 24.448 19.576l0.032 0.168 53.92 183.84c-5.216-0.512-10.464-1.12-15.808-1.12-12.622 0.090-24.881 1.414-36.732 3.857l1.212-0.209zM729.696 287.776h-1.248c-57.459-0.018-104.032-46.602-104.032-104.064 0-57.473 46.591-104.064 104.064-104.064s104.064 46.591 104.064 104.064c0 0.022 0 0.045 0 0.067v-0.003c0.001 0.172 0.002 0.375 0.002 0.578 0 56.918-45.978 103.096-102.819 103.422h-0.031zM766.592 145.76c-9.732-9.722-23.172-15.735-38.016-15.735-29.709 0-53.792 24.083-53.792 53.792s24.083 53.792 53.792 53.792c29.709 0 53.792-24.083 53.792-53.792 0-0.015 0-0.029 0-0.044v0.002c-0.008-14.85-6.036-28.291-15.775-38.015l-0.001-0.001zM997.92 735.328h-51.2v51.2c-0.506 13.988-11.967 25.135-26.032 25.135s-25.526-11.147-26.031-25.089l-0.001-0.046v-51.2h-51.2c-13.988-0.506-25.135-11.967-25.135-26.032s11.147-25.526 25.089-26.031l0.046-0.001h51.2v-51.2c-0.010-0.272-0.016-0.592-0.016-0.913 0-14.386 11.662-26.048 26.048-26.048s26.048 11.662 26.048 26.048c0 0.321-0.006 0.641-0.017 0.959l0.001-0.046v51.2h51.2c0.272-0.010 0.592-0.016 0.913-0.016 14.386 0 26.048 11.662 26.048 26.048s-11.662 26.048-26.048 26.048c-0.321 0-0.641-0.006-0.959-0.017l0.046 0.001z" transform="translate(0,960) scale(1,-1)" />',
			'cart-empty': '<path d="M188.032 672.992l-31.232 106.752h-130.688c-14.040 0.507-25.229 12.011-25.229 26.128s11.189 25.621 25.183 26.127l0.046 0.001h150.048c11.761-0.009 21.7-7.801 24.944-18.503l0.048-0.185 32-108.8h764.8c0.008 0 0.017 0 0.027 0 14.404 0 26.080-11.676 26.080-26.080 0-2.612-0.384-5.134-1.098-7.513l0.048 0.185-102.784-349.792c-2.637-11.867-13.073-20.608-25.551-20.608-0.017 0-0.034 0-0.051 0h-577.821c-11.773 0.002-21.72 7.813-24.944 18.536l-0.048 0.184-102.72 349.856c-0.439 1.051-0.805 2.286-1.039 3.567l-0.017 0.113zM491.552 195.68c-10.153 10.133-24.169 16.399-39.648 16.399-30.999 0-56.128-25.129-56.128-56.128s25.129-56.128 56.128-56.128c30.999 0 56.128 25.129 56.128 56.128 0 0.006 0 0.012 0 0.018v-0.001c-0.001 15.514-6.3 29.556-16.479 39.711l-0.001 0.001zM451.84 264.416c59.897-0.044 108.435-48.609 108.435-108.512 0-59.93-48.582-108.512-108.512-108.512s-108.512 48.582-108.512 108.512c0 29.968 12.148 57.099 31.789 76.736v0c19.558 19.63 46.616 31.776 76.511 31.776 0.102 0 0.203 0 0.304 0h-0.016zM799.36 195.68c-10.153 10.133-24.169 16.399-39.648 16.399-30.999 0-56.128-25.129-56.128-56.128s25.129-56.128 56.128-56.128c30.999 0 56.128 25.129 56.128 56.128 0 0.006 0 0.012 0 0.018v-0.001c0 0.011 0 0.023 0 0.036 0 15.503-6.299 29.534-16.478 39.674l-0.002 0.002zM759.648 264.416c59.897-0.044 108.435-48.609 108.435-108.512 0-59.93-48.582-108.512-108.512-108.512s-108.512 48.582-108.512 108.512c0 29.968 12.148 57.099 31.789 76.736v0c19.544 19.63 46.589 31.777 76.471 31.777 0.116 0 0.231 0 0.347-0.001h-0.018zM875.232 353.088l87.968 299.232h-714.72l87.84-299.264z" transform="translate(0,960) scale(1,-1)" />',
			'cart-full': '<path d="M438.24 281.568c-58.113-0.018-105.216-47.132-105.216-105.248 0-58.127 47.121-105.248 105.248-105.248s105.248 47.121 105.248 105.248c0 0.034 0 0.067 0 0.101v-0.005c0.001 0.162 0.001 0.354 0.001 0.546 0 57.773-46.835 104.608-104.608 104.608-0.237 0-0.473-0.001-0.71-0.002h0.036zM476.64 137.888c-9.838-9.805-23.411-15.867-38.4-15.867-30.044 0-54.4 24.356-54.4 54.4s24.356 54.4 54.4 54.4c30.044 0 54.4-24.356 54.4-54.4 0-0.047 0-0.094 0-0.141v0.007c-0.038-15.007-6.146-28.58-15.999-38.399l-0.001-0.001zM895.008 525.344l-46.336-157.792h-522.464l-85.184 290.208h512c-2.966 9.957-5.228 21.676-6.345 33.727l-0.055 0.737c-0.416 5.216-1.536 10.272-1.536 15.616v0.576h-518.976l-30.912 105.44c-3.207 10.577-12.869 18.144-24.3 18.144-0.007 0-0.014 0-0.021 0h-145.535c-13.604-0.499-24.444-11.648-24.444-25.328s10.839-24.829 24.398-25.327l0.045-0.001h126.624l30.432-103.552c0.22-1.334 0.577-2.528 1.063-3.652l-0.039 0.1 99.584-339.2c3.125-10.607 12.767-18.221 24.19-18.24h560.546c12.088 0.012 22.197 8.475 24.736 19.799l0.032 0.169 54.688 186.016c-5.28-0.512-10.592-1.12-16-1.12-12.799 0.062-25.249 1.399-37.276 3.89l1.212-0.21zM736.736 281.568c-58.113-0.018-105.216-47.132-105.216-105.248 0-58.127 47.121-105.248 105.248-105.248s105.248 47.121 105.248 105.248c0 0.034 0 0.067 0 0.101v-0.005c0.001 0.162 0.001 0.354 0.001 0.546 0 57.773-46.835 104.608-104.608 104.608-0.237 0-0.473-0.001-0.71-0.002h0.036zM775.328 137.952c-9.838-9.805-23.411-15.867-38.4-15.867-30.044 0-54.4 24.356-54.4 54.4s24.356 54.4 54.4 54.4c30.044 0 54.4-24.356 54.4-54.4 0-0.047 0-0.094 0-0.141v0.007c-0.038-15.007-6.146-28.58-15.999-38.399l-0.001-0.001zM931.072 800.8c-51.252 0-92.8-41.548-92.8-92.8s41.548-92.8 92.8-92.8c51.252 0 92.8 41.548 92.8 92.8v0c-0.127 51.201-41.599 92.673-92.788 92.8h-0.012z" transform="translate(0,960) scale(1,-1)" />',
			'check': '<path d="M890.176 832l-67.2-66.528-460.704-460.64-243.968 195.2-118.4-147.872 376.448-300.96 60.64 59.872 587.008 587.072z" transform="translate(0,960) scale(1,-1)" />',
			'chevron-down': '<path d="M113.376 768l-113.376-112 512-510.88 512 510.88-113.376 112-398.624-398.656z" transform="translate(0,960) scale(1,-1)" />',
			'chevron-left': '<path d="M814.88 846.624l-112 113.376-510.88-512 510.88-512 112 113.376-398.656 398.624z" transform="translate(0,960) scale(1,-1)" />',
			'chevron-right': '<path d="M192 49.376l112-113.376 510.88 512-510.88 512-112-113.376 398.656-398.624z" transform="translate(0,960) scale(1,-1)" />',
			'chevron-up': '<path d="M910.624 145.12l113.376 112-512 510.88-512-510.88 113.376-112 398.624 398.656z" transform="translate(0,960) scale(1,-1)" />',
			'contact': '<path d="M149.376 66.496c-14.259 8.849-23.613 24.42-23.613 42.176 0 2.723 0.22 5.394 0.643 7.997l-0.038-0.285 26.016 159.488c-91.554 51.734-152.351 148.415-152.351 259.296 0 163.936 132.896 296.832 296.832 296.832 0.090 0 0.18 0 0.269 0h429.746c163.962 0 296.88-132.918 296.88-296.88s-132.918-296.88-296.88-296.88v0h-297.984l-224.512-168.992c-7.948-6.245-18.097-10.016-29.127-10.016-0.042 0-0.085 0-0.127 0h0.007c-9.526 0.084-18.406 2.774-25.984 7.391l0.224-0.127zM127.392 704.864c-43.685-43.381-70.726-103.475-70.726-169.884 0-95.782 56.252-178.426 137.521-216.698l1.461-0.619 19.2-9.376-29.248-182.112 224 168.864h317.248c132.548 0 240 107.452 240 240s-107.452 240-240 240v0h-429.76c-66.229-0.119-126.18-26.904-169.707-70.187l0.011 0.011zM645.408 534.112c0 0.076-0.001 0.166-0.001 0.256 0 27.411 22.221 49.632 49.632 49.632s49.632-22.221 49.632-49.632c0-27.366-22.148-49.559-49.496-49.632h-0.007c-27.347 0.017-49.539 22.063-49.792 49.352v0.024zM446.656 534.112c-0.010 0.376-0.016 0.818-0.016 1.262 0 27.482 22.278 49.76 49.76 49.76s49.76-22.278 49.76-49.76c0-0.444-0.006-0.886-0.017-1.327l0.001 0.065c-0.705-26.933-22.706-48.498-49.744-48.498s-49.039 21.565-49.743 48.433l-0.001 0.065zM248.256 534.112c0.091 27.561 22.445 49.87 50.014 49.888h0.002c26.633-0.987 47.85-22.816 47.85-49.6s-21.217-48.613-47.76-49.597l-0.090-0.003c-0.058 0-0.127 0-0.196 0-27.363 0-49.587 22.001-49.948 49.278v0.034z" transform="translate(0,960) scale(1,-1)" />',
			'controls': '<path d="M44.32 403.584h539.52c18.923-67.536 79.934-116.239 152.32-116.239s133.397 48.702 152.053 115.127l0.267 1.112h91.136c0.153-0.002 0.334-0.003 0.515-0.003 24.051 0 43.582 19.353 43.869 43.336v0.763c0.026 0.558 0.041 1.211 0.041 1.868 0 22.787-17.934 41.384-40.458 42.448l-0.096 0.004h-93.92c-19.32 67.277-80.071 115.765-152.228 116.288h-0.060c-72.273-1.328-132.979-49.363-153.292-115.13l-0.308-1.158h-539.36c-24.477 0-44.32-19.843-44.32-44.32s19.843-44.32 44.32-44.32v0zM734.944 520.096h2.496c0.394 0.008 0.859 0.012 1.325 0.012 38.554 0 69.896-30.879 70.642-69.255l0.001-0.070v-2.656c0-39.765-32.235-72-72-72s-72 32.235-72 72v0c-0.006 0.355-0.010 0.774-0.010 1.194 0 38.645 30.997 70.050 69.484 70.709l0.062 0.001zM981.28 843.616h-537.6c-18.79 67.637-79.822 116.452-152.256 116.452s-133.466-48.816-151.992-115.343l-0.264-1.109h-94.784c-0.048 0-0.104 0-0.16 0-24.386 0-44.165-19.723-44.256-44.088v-0.457c-0.006-0.28-0.010-0.609-0.010-0.939 0-23.62 18.872-42.831 42.359-43.38l0.051-0.001h96.736c18.79-67.637 79.822-116.452 152.256-116.452s133.466 48.816 151.992 115.343l0.264 1.109h535.936c0.221-0.004 0.481-0.006 0.742-0.006 23.973 0 43.455 19.228 43.865 43.104l0.001 0.038v1.184c0.001 0.128 0.002 0.28 0.002 0.432 0 23.832-18.988 43.229-42.661 43.887l-0.061 0.001zM293.888 727.104h-2.176c0 0 0 0 0 0-39.779 0-72.037 32.202-72.128 71.959v0.009c0.925 39.334 32.57 70.979 71.817 71.902l0.087 0.002c39.673-0.127 71.805-32.236 71.968-71.888v-0.016c0.008-0.394 0.012-0.859 0.012-1.325 0-38.554-30.879-69.896-69.255-70.642l-0.070-0.001zM981.472 140.96h-537.824c-18.878 67.564-79.892 116.3-152.288 116.3s-133.41-48.736-152.022-115.189l-0.266-1.111h-94.784c-0.124 0.001-0.271 0.002-0.418 0.002-24.091 0-43.65-19.403-43.902-43.434v-0.472c-0.001-0.128-0.002-0.28-0.002-0.432 0-23.832 18.988-43.229 42.661-43.887l0.061-0.001h96.256c18.878-67.564 79.892-116.3 152.288-116.3s133.41 48.736 152.022 115.189l0.266 1.111h535.936c0.124-0.001 0.271-0.002 0.418-0.002 24.091 0 43.65 19.403 43.902 43.434v0.472c0.006 0.28 0.010 0.609 0.010 0.939 0 23.62-18.872 42.831-42.359 43.38l-0.051 0.001zM363.168 96.64c-0.127-39.66-32.244-71.777-71.892-71.904h-0.012c-0.019 0-0.041 0-0.064 0-39.747 0-71.968 32.221-71.968 71.968s32.221 71.968 71.968 71.968c39.713 0 71.913-32.166 71.968-71.867v-0.005z" transform="translate(0,60)" />',
			'credit-card': '<path d="M128.512 74.368c-0.019 0-0.041 0-0.064 0-70.94 0-128.448 57.508-128.448 128.448 0 0.022 0 0.045 0 0.067v-0.003 468.32c0 0.038 0 0.083 0 0.128 0 70.995 57.525 128.553 128.507 128.608h766.821c71.035-0.127 128.581-57.696 128.672-128.727v-468.329c-0.218-70.944-57.716-128.385-128.66-128.512h-0.012zM51.424 202.88c0.018-42.55 34.506-77.038 77.054-77.056h766.85c0.048 0 0.104 0 0.16 0 42.563 0 77.070 34.495 77.088 77.055v252.258h-921.152zM51.424 506.56h921.152v78.496h-921.152zM51.424 671.2v-33.312h921.152v33.312c0 0.047 0 0.104 0 0.16 0 42.61-34.542 77.152-77.152 77.152-0.034 0-0.068 0-0.101 0h-766.811c-42.582-0.036-77.088-34.565-77.088-77.152 0-0.056 0-0.112 0-0.169v0.009zM707.424 262.080c-14.215 0.143-25.699 11.638-25.824 25.844v0.012c0 0 0 0.001 0 0.002 0 14.138 11.462 25.6 25.6 25.6 0.101 0 0.202-0.001 0.303-0.002h124.497c0.086 0.001 0.187 0.002 0.288 0.002 14.138 0 25.6-11.462 25.6-25.6 0-0.001 0-0.001 0-0.002v0c0-14.298-11.59-25.888-25.888-25.888v0z" transform="translate(0,960) scale(1,-1)" />',
			'cross': '<path d="M903.84 960.032l-391.872-391.872-391.808 391.872-120.192-120.192 391.872-391.808-391.872-391.872 120.192-120.128 391.808 391.808 391.872-391.808 120.128 120.128-391.808 391.872 391.808 391.808z" transform="translate(0,960) scale(1,-1)" />',
			'customer-credit': '<path d="M909.6 667.232c-46.189 22.656-100.523 35.906-157.953 35.906-2.441 0-4.877-0.024-7.307-0.072l0.364 0.006c-2.104 0.044-4.583 0.068-7.069 0.068-57.387 0-111.679-13.251-159.983-36.86l2.156 0.951c-13.171-6.818-24.519-14.354-34.958-22.955l0.334 0.267v68.032c0.26 2.528 0.408 5.463 0.408 8.432s-0.148 5.904-0.437 8.797l0.030-0.365v86.144c5.152 50.272-34.496 87.136-75.456 108.448-46.229 22.734-100.625 36.031-158.126 36.031-2.381 0-4.756-0.023-7.126-0.068l0.355 0.005c-2.126 0.045-4.633 0.070-7.146 0.070-57.361 0-111.627-13.252-159.903-36.861l2.153 0.951c-47.136-24.416-75.936-59.68-75.936-99.712v-589.504c4.461-45.792 34.257-83.657 75.031-99.688l0.809-0.28c46.196-22.612 100.529-35.835 157.95-35.835 2.307 0 4.61 0.021 6.907 0.064l-0.345-0.005v-36.864c8.873-41.252 37.087-74.428 74.467-90.029l0.829-0.307c46.248-22.753 100.668-36.061 158.197-36.061 2.356 0 4.706 0.022 7.051 0.067l-0.351-0.005c1.735-0.030 3.783-0.047 5.834-0.047 57.628 0 112.137 13.351 160.604 37.128l-2.15-0.953c47.104 24.384 75.936 59.648 75.936 99.968 0.076 1.272 0.12 2.759 0.12 4.256s-0.044 2.984-0.129 4.46l0.009-0.204v53.792c46.015 3.516 88.445 15.609 126.788 34.687l-1.988-0.895c37.457 15.985 65.361 48.095 75.266 87.365l0.19 0.891v3.2c0.26 2.528 0.408 5.463 0.408 8.432s-0.148 5.904-0.437 8.797l0.030-0.365v81.088c0.26 2.528 0.408 5.463 0.408 8.432s-0.148 5.904-0.437 8.797l0.030-0.365v80.992c0.275 2.539 0.432 5.483 0.432 8.464s-0.157 5.926-0.463 8.826l0.031-0.362v86.4c5.152 50.272-34.496 87.136-75.456 108.448zM502.816 530.88v-12.48c-3.84-24.64-30.912-44.352-51.872-55.2-40.274-19.58-87.61-31.025-137.62-31.025-2.536 0-5.066 0.029-7.588 0.088l0.375-0.007c-2.102-0.049-4.577-0.078-7.060-0.078-50.56 0-98.393 11.672-140.953 32.468l1.901-0.839c-23.168 12.32-52.864 33.28-52.352 62.464h0.736v17.12c51.937-35.525 116.115-56.729 185.244-56.729 4.21 0 8.402 0.079 12.574 0.235l-0.602-0.018c3.42-0.126 7.438-0.197 11.472-0.197 69.248 0 133.576 21.067 186.924 57.141l-1.18-0.752v-4.544l-1.6-1.248c0.638-1.796 1.194-3.95 1.567-6.166l0.033-0.234zM502.4 629.12v-12.352c-3.872-24.896-30.912-44.256-51.872-55.2-40.299-19.559-87.658-30.992-137.687-30.992-2.523 0-5.040 0.029-7.55 0.087l0.373-0.007c-2.113-0.050-4.602-0.078-7.098-0.078-50.045 0-97.42 11.432-139.655 31.827l1.922-0.837c-23.168 11.936-52.352 33.28-52.352 62.464l-0.512 0.672v17.344c51.995-35.579 116.249-56.817 185.462-56.817 4.133 0 8.249 0.076 12.346 0.226l-0.592-0.017c3.599-0.14 7.825-0.219 12.070-0.219 69.044 0 133.171 21.054 186.311 57.092l-1.165-0.745v-4.8l-1.6-1.248c0.597-1.749 1.151-3.901 1.555-6.106l0.045-0.294zM160 885.44c40.255 19.561 87.566 30.995 137.548 30.995 2.561 0 5.115-0.030 7.662-0.090l-0.378 0.007c2.752 0.085 5.988 0.133 9.236 0.133 49.511 0 96.4-11.225 138.262-31.269l-1.93 0.832c32.384-17.248 52.352-38.912 52.352-61.6v-5.92h-1.248c-8.18-25.647-27.136-45.778-51.407-55.377l-0.593-0.207c-40.269-19.479-87.578-30.864-137.545-30.864-2.517 0-5.028 0.029-7.531 0.086l0.373-0.007c-2.241-0.056-4.88-0.088-7.526-0.088-49.866 0-97.081 11.352-139.201 31.612l1.927-0.836c-32.448 17.248-52.416 39.136-52.416 61.6s20.128 44.128 52.416 60.992zM107.584 745.6c52.142-35.631 116.559-56.896 185.943-56.896 3.976 0 7.935 0.070 11.877 0.208l-0.572-0.016c3.514-0.13 7.641-0.204 11.786-0.204 69.23 0 133.64 20.639 187.412 56.1l-1.278-0.792v-10.496l-1.6-1.248c0.638-1.796 1.194-3.95 1.567-6.166l0.033-0.234v-11.072l-1.376-0.256c-3.872-24.896-30.912-44.256-51.872-55.2-40.269-19.479-87.578-30.864-137.545-30.864-2.517 0-5.028 0.029-7.531 0.086l0.373-0.007c-1.853-0.038-4.037-0.060-6.226-0.060-50.378 0-98.046 11.606-140.475 32.289l1.902-0.837c-23.232 12.064-52.416 33.28-52.416 62.464zM303.712 189.984v-47.104c-1.852-0.038-4.036-0.060-6.225-0.060-49.959 0-97.25 11.426-139.401 31.807l1.914-0.834c-23.168 11.936-52.352 33.28-52.352 62.464v10.368c51.535-35.54 115.324-56.766 184.071-56.766 4.24 0 8.462 0.081 12.663 0.241l-0.606-0.018zM305.696 291.392c-1.258-5.432-1.981-11.671-1.984-18.078v-39.714c-1.826-0.037-3.978-0.059-6.135-0.059-49.989 0-97.31 11.425-139.494 31.806l1.917-0.835c-23.168 12.32-52.864 33.28-52.352 62.464v20.864c51.58-35.525 115.407-56.74 184.19-56.74 4.863 0 9.701 0.106 14.512 0.316l-0.685-0.024zM328.736 336.192c-8.021-0.67-17.36-1.051-26.788-1.051-51.801 0-100.91 11.521-144.906 32.141l2.094-0.882c-23.168 11.936-52.352 33.28-52.352 62.464v17.248c51.956-35.505 116.145-56.695 185.283-56.695 4.197 0 8.375 0.078 12.533 0.233l-0.6-0.018c3.575-0.138 7.772-0.216 11.988-0.216 69.080 0 133.237 21.078 186.39 57.153l-1.163-0.744v-4.672l-1.6-1.248c0.638-1.796 1.194-3.95 1.567-6.166l0.033-0.234v-12.32c-0.912-5.506-2.667-10.443-5.145-14.926l0.121 0.238h-0.768c-43.239-4.25-82.828-16.077-118.726-34.159l1.926 0.879c-19.424-9.668-35.982-22.045-49.968-36.874l-0.080-0.086zM741.728 85.184l-1.6-1.248c0.638-1.796 1.194-3.95 1.567-6.166l0.033-0.234v-8l-0.384 0.352c-1.344-26.752-30.176-47.552-52.224-59.040-40.543-19.844-88.227-31.447-138.621-31.447-2.094 0-4.183 0.020-6.267 0.060l0.312-0.005c-2.356-0.062-5.131-0.097-7.913-0.097-49.744 0-96.847 11.307-138.879 31.492l1.928-0.834c-23.168 11.936-52.352 33.28-52.352 62.464v17.728c9.408-7.449 19.984-14.313 31.182-20.148l1.106-0.524c46.181-22.677 100.512-35.939 157.941-35.939 2.457 0 4.907 0.024 7.352 0.073l-0.366-0.006c2.146-0.045 4.675-0.071 7.21-0.071 57.519 0 111.929 13.312 160.317 37.023l-2.151-0.952c12.123 6.259 22.542 13.007 32.23 20.64l-0.422-0.32zM741.728 183.712l-1.6-1.248c0.638-1.796 1.194-3.95 1.567-6.166l0.033-0.234v-12.352l-0.736-0.224c-3.872-24.896-30.912-44.256-51.872-55.2-40.225-19.479-87.488-30.864-137.409-30.864-2.52 0-5.033 0.029-7.539 0.087l0.372-0.007c-1.986-0.044-4.327-0.069-6.673-0.069-50.229 0-97.764 11.537-140.098 32.106l1.908-0.836c-23.168 11.936-52.352 33.28-52.352 62.464v22.784c9.416-7.523 19.992-14.439 31.2-20.313l1.088-0.519c46.181-22.677 100.512-35.939 157.941-35.939 2.457 0 4.907 0.024 7.352 0.073l-0.366-0.006c1.843-0.034 4.018-0.053 6.196-0.053 57.912 0 112.675 13.485 161.319 37.487l-2.139-0.954c12.121 6.254 22.54 13.013 32.219 20.666l-0.411-0.314zM741.728 267.488c-8.083-25.621-27.023-45.725-51.282-55.221l-0.59-0.203c-40.282-19.566-87.625-31.004-137.64-31.004-2.698 0-5.388 0.033-8.070 0.099l0.397-0.008c-2.137-0.051-4.653-0.080-7.177-0.080-50.029 0-97.388 11.433-139.607 31.828l1.919-0.836c-32.288 16.864-52.352 38.4-52.352 61.6s19.968 44.352 52.352 61.6c39.901 19.142 86.741 30.325 136.193 30.325 3.049 0 6.088-0.043 9.116-0.127l-0.445 0.010c2.136 0.051 4.651 0.080 7.174 0.080 50.019 0 97.368-11.433 139.576-31.828l-1.918 0.836c32.288-16.864 52.352-38.4 52.352-61.6zM743.36 372.288c-11.968 0-23.552 0.48-34.88 1.472-33.973 17.173-73.558 28.996-115.395 33.167l-1.405 0.113c-23.715 10.447-40.812 32.053-44.748 57.981l-0.052 0.419v23.040c51.997-35.616 116.267-56.877 185.503-56.877 4.097 0 8.176 0.074 12.236 0.222l-0.587-0.017c3.529-0.134 7.673-0.211 11.835-0.211 69.148 0 133.361 21.125 186.539 57.273l-1.158-0.743v-10.496l-1.6-1.248c0.638-1.796 1.194-3.95 1.567-6.166l0.033-0.234v-12.384c-3.872-24.896-30.912-44.256-51.872-55.2-39.906-19.163-86.756-30.359-136.222-30.359-3.455 0-6.898 0.055-10.327 0.163l0.501-0.013zM941.44 281.792l-1.6-1.248c0.638-1.796 1.194-3.95 1.567-6.166l0.033-0.234v-12.32c-3.872-24.896-30.912-44.256-51.872-55.2-30.549-15.267-66.173-25.546-103.818-28.727l-1.078-0.073 0.224 0.288v53.888c58.976 3.584 112.695 23.421 157.503 55.042l-0.959-0.642zM941.44 379.552l-1.6-1.248c0.638-1.796 1.194-3.95 1.567-6.166l0.033-0.234v-12.352c-3.872-24.896-30.912-44.256-51.872-55.2-30.549-15.267-66.173-25.546-103.818-28.727l-1.078-0.073 0.704 0.384c-0.872 20.093-8.16 38.33-19.849 52.881l0.137-0.177c65.798 0.739 126.609 21.473 176.812 56.394l-1.036-0.682zM889.6 505.92c-40.302-19.58-87.667-31.025-137.706-31.025-2.539 0-5.072 0.029-7.597 0.088l0.376-0.007c-2.12-0.050-4.618-0.079-7.123-0.079-50.040 0-97.406 11.444-139.625 31.859l1.916-0.836c-69.76 36.096-69.76 86.176 0 122.528 40.549 19.8 88.228 31.377 138.612 31.377 1.973 0 3.942-0.018 5.907-0.053l-0.295 0.004c2.12 0.050 4.618 0.079 7.123 0.079 50.040 0 97.406-11.444 139.625-31.859l-1.916 0.836c32.384-17.248 52.352-38.912 52.352-61.6v-5.792h0.224c-2.592-20.544-22.4-40.032-51.872-55.424z" transform="translate(0,960) scale(1,-1)" />',
			'document': '<path d="M119.808 960c-12.731-0.989-22.819-11.077-23.802-23.719l-0.006-0.089v-976.384c0.492-12.946 10.862-23.316 23.762-23.807l0.046-0.001h762.048c12.946 0.492 23.316 10.862 23.807 23.762l0.001 0.046v762.048c-0.011 6.68-2.71 12.728-7.073 17.121l-214.399 214.399c-4.307 4.101-10.149 6.624-16.581 6.624-0.032 0-0.064 0-0.096 0h0.005zM143.616 912.384h500.096v-190.496c0.492-12.946 10.862-23.316 23.762-23.807l0.046-0.001h190.496v-714.464h-714.4zM691.2 878.88l133.376-133.28h-133.376zM238.88 555.168c-13.149 0-23.808-10.659-23.808-23.808s10.659-23.808 23.808-23.808h523.904c13.149 0 23.808 10.659 23.808 23.808s-10.659 23.808-23.808 23.808v0zM238.88 364.672c-13.149 0-23.808-10.659-23.808-23.808s10.659-23.808 23.808-23.808h523.904c13.149 0 23.808 10.659 23.808 23.808s-10.659 23.808-23.808 23.808v0zM238.88 174.176c-13.149 0-23.808-10.659-23.808-23.808s10.659-23.808 23.808-23.808h523.904c13.149 0 23.808 10.659 23.808 23.808s-10.659 23.808-23.808 23.808v0z" transform="translate(0,960) scale(1,-1)" />',
			'edit': '<path d="M36.256-63.744c-0.057 0-0.125-0.001-0.192-0.001-9.985 0-19.047 3.953-25.707 10.379l0.011-0.011c-6.413 6.535-10.371 15.499-10.371 25.387 0 0.176 0.001 0.352 0.004 0.528v-0.027 888.512c-0.002 0.133-0.003 0.291-0.003 0.448 0 19.988 16.204 36.192 36.192 36.192 0.023 0 0.047 0 0.070 0h580.252c19.66-0.601 35.368-16.682 35.368-36.432s-15.708-35.831-35.313-36.431l-0.055-0.001h-544v-816h816v544c0 0 0 0 0 0 0 19.988 16.204 36.192 36.192 36.192s36.192-16.204 36.192-36.192v-580.256c0.002-0.149 0.003-0.325 0.003-0.501 0-9.888-3.958-18.852-10.377-25.392l0.006 0.006c-6.621-6.402-15.648-10.352-25.597-10.368h-0.003zM380.64 280.64c-19.825 0.488-35.769 16.432-36.255 36.21l-0.001 0.046v105.984c0.283 9.973 4.491 18.912 11.128 25.368l501 500.872c6.483 6.572 15.431 10.699 25.342 10.88h0.034c10.005-0.244 19.005-4.353 25.603-10.883l-0.003 0.003 105.888-105.6c6.491-6.63 10.496-15.715 10.496-25.736 0-0.053 0-0.107 0-0.16v0.008c-0.016-9.904-4.023-18.87-10.498-25.378l-501.118-500.862c-6.466-6.712-15.531-10.88-25.57-10.88-0.010 0-0.021 0-0.031 0h0.002zM416.896 407.904v-54.4h54.624l464.736 464.256-54.4 54.4z" transform="translate(0,960) scale(1,-1)" />',
			'envelope': '<path d="M23.808 800c-13.149 0-23.808-10.659-23.808-23.808v0-642.976c0.018-13.141 10.667-23.79 23.806-23.808h976.386c13.141 0.018 23.79 10.667 23.808 23.806v642.978c0 13.149-10.659 23.808-23.808 23.808v0zM91.52 752.384h840.96l-420.48-338.624zM47.616 726.784l449.504-361.6c4.035-3.259 9.227-5.232 14.88-5.232s10.845 1.973 14.925 5.267l-0.045-0.035 449.504 361.6v-569.6h-928.768z" transform="translate(0,960) scale(1,-1)" />',
			'error': '<path d="M512.032 666.944c-0.010 0-0.021 0-0.032 0-24.177 0-43.776-19.599-43.776-43.776 0-0.011 0-0.023 0-0.034v0.002-175.168c0-24.177 19.599-43.776 43.776-43.776s43.776 19.599 43.776 43.776v0 175.168c-0.018 24.165-19.584 43.753-43.739 43.808h-0.005zM468.224 272.864c0-24.194 19.614-43.808 43.808-43.808s43.808 19.614 43.808 43.808v0c0 24.194-19.614 43.808-43.808 43.808s-43.808-19.614-43.808-43.808v0zM1010.048 673.92l-272.128 272.192c-8.622 8.538-20.471 13.831-33.557 13.888h-384.715c-13.079-0.042-24.913-5.339-33.506-13.89l-272.19-272.254c-8.615-8.475-13.952-20.259-13.952-33.289 0-0.076 0-0.151 0.001-0.227v0.012-384.704c0.006-13.095 5.312-24.95 13.888-33.536v0l272.256-272.256c8.583-8.557 20.425-13.85 33.503-13.856h384.705c13.097 0.057 24.946 5.35 33.572 13.892l271.996 272.252c8.645 8.55 14.017 20.394 14.080 33.492v384.716c0 0.055 0 0.12 0 0.185 0 13.060-5.336 24.873-13.948 33.378l-0.005 0.005zM947.776 296.16c-0.005-19.111-7.757-36.41-20.287-48.927l-214.721-214.689c-12.551-12.517-29.864-20.264-48.987-20.288h-303.557c-0.047 0-0.103 0-0.159 0-19.092 0-36.372 7.755-48.864 20.286l-214.69 214.626c-12.495 12.477-20.224 29.723-20.224 48.775 0 0.076 0 0.152 0 0.229v-0.012 303.616c0 0.017 0 0.037 0 0.057 0 19.099 7.768 36.384 20.317 48.868l214.563 214.723c12.527 12.535 29.837 20.288 48.958 20.288 0.023 0 0.046 0 0.069 0h303.58c19.119-0.076 36.416-7.811 48.996-20.292l214.716-214.716c12.474-12.554 20.208-29.83 20.288-48.913v-0.015z" transform="translate(0,960) scale(1,-1)" />',
			'exit-circle': '<path d="M-0.128 448c0.109 282.581 229.212 511.616 511.808 511.616 282.664 0 511.808-229.144 511.808-511.808 0-282.596-229.035-511.699-511.605-511.808h-0.011c-282.623 0.364-511.636 229.377-512 511.965v0.035zM51.072 448c0.182-254.355 206.42-460.48 460.8-460.48 254.493 0 460.8 206.307 460.8 460.8 0 254.425-206.198 460.69-460.597 460.8h-0.011c-254.541-0.255-460.81-206.569-460.992-461.103v-0.017zM521.184 409.888l-124.512-124.512-38.4 38.112 124.512 124.512-124.512 124.64 38.4 38.112 124.512-124.512 124.512 124.512 38.4-38.112-124.512-124.64 124.512-124.512-38.4-38.112z" transform="translate(0,960) scale(1,-1)" />',
			'eye-closed': '<path d="M175.936 106.112c-3.364 3.301-5.448 7.895-5.448 12.976s2.085 9.675 5.446 12.973l0.003 0.003 323.744 324.736 45.184 45.696 0.512 0.928 0.512-0.256 258.624 259.36c3.28 3.357 7.853 5.438 12.912 5.438s9.632-2.081 12.909-5.435l0.003-0.003c3.253-3.34 5.259-7.908 5.259-12.944s-2.006-9.604-5.263-12.948l0.004 0.004-628.416-630.592c-3.291-3.36-7.874-5.443-12.944-5.443s-9.653 2.083-12.941 5.44l-0.003 0.003zM344.384 198.304l69.504 69.312c28.246-16.060 62.053-25.527 98.071-25.527 111.093 0 201.152 90.059 201.152 201.152 0 36.018-9.467 69.825-26.047 99.069l0.521-0.998 98.752 98.944c33.521-18.849 61.425-36.729 88.279-55.983l-2.839 1.935c39.871-28.866 74.964-58.376 107.806-90.197l-0.254 0.245c11.2-10.432 38.176-38.88 40.128-41.12 2.763-3.18 4.448-7.361 4.448-11.936s-1.684-8.756-4.467-11.958l0.019 0.022c-1.952-2.24-28.8-30.432-40.128-41.12-32.543-31.538-67.642-60.941-104.775-87.696l-2.777-1.904c-114.688-82.176-236.256-131.488-359.744-131.488-60.188 0.438-117.735 11.154-171.164 30.475l3.58-1.131zM152.384 300.416c-40.037 28.563-75.225 57.973-108.035 89.819l0.227-0.219c-11.328 10.688-38.176 38.88-40.128 41.12-2.71 3.201-4.357 7.376-4.357 11.936s1.647 8.735 4.379 11.963l-0.022-0.027c1.696 2.24 28.8 30.688 40.128 41.12 32.629 31.666 67.811 61.182 105.034 88.047l2.774 1.905c114.368 81.952 235.936 131.2 359.744 131.2 60.083-0.38 117.563-11.018 170.94-30.246l-3.58 1.126-69.504-69.504c-28.245 16.063-62.053 25.532-98.072 25.532-111.076 0-201.12-90.044-201.12-201.12 0-36.085 9.503-69.951 26.144-99.23l-0.52 0.994-98.88-98.88c-33.068 18.525-60.905 36.555-87.54 56.125l2.324-1.629zM515.328 368.736l67.808 67.744c-1.949-36.692-31.142-65.974-67.617-68.055l-0.191-0.009zM440.384 449.184c4.184 32.582 29.847 58.071 62.156 61.951l0.34 0.033-62.304-62.016z" transform="translate(0,960) scale(1,-1)" />',
			'eye-open': '<path d="M344.64 216.608l69.248 69.504c28.293-16.093 62.156-25.585 98.236-25.6h0.004c111.002 0.091 200.956 90.079 200.992 201.085v0.003c0 0.040 0 0.087 0 0.134 0 35.986-9.359 69.787-25.776 99.1l0.528-1.026 98.752 98.72c33.011-18.276 60.822-36.155 87.407-55.612l-2.287 1.596c40.026-28.811 75.222-58.209 108.192-89.906l-0.32 0.306c11.264-10.816 38.112-39.040 40-41.216 2.737-3.184 4.403-7.358 4.403-11.92s-1.666-8.736-4.424-11.944l0.020 0.024c-1.888-2.176-28.8-30.72-40-41.248-32.634-31.468-67.834-60.87-105.040-87.66l-2.832-1.94c-114.368-82.24-236-131.616-359.616-131.616-60.137 0.392-117.659 11.064-171.065 30.344l3.577-1.128zM152.384 319.008c-40.060 28.593-75.267 58.003-108.114 89.833l0.242-0.233c-11.36 10.528-38.4 39.072-40.128 41.248-2.737 3.184-4.403 7.358-4.403 11.92s1.666 8.736 4.424 11.944l-0.020-0.024c1.888 2.176 28.8 30.4 40.128 41.216 32.623 31.521 67.825 60.926 105.061 87.679l2.811 1.921c114.368 82.048 235.872 131.392 359.744 131.392 60.147-0.442 117.662-11.121 171.078-30.378l-3.59 1.13-69.632-69.216c-28.048 15.906-61.607 25.281-97.355 25.281-0.187 0-0.374 0-0.562-0.001h0.029c-0.038 0-0.083 0-0.128 0-111.076 0-201.12-90.044-201.12-201.12v0c0-0.049 0-0.107 0-0.165 0-35.953 9.496-69.688 26.116-98.834l-0.516 0.983-99.008-98.944c-33.049 18.548-60.832 36.535-87.438 56.033l2.382-1.665zM439.872 458.752c0.073 39.543 32.081 71.585 71.604 71.712h0.012c39.605-0.018 71.708-32.11 71.744-71.708v-0.004c-0.036-39.596-32.143-71.68-71.744-71.68v0c-39.531 0.109-71.543 32.144-71.616 71.673v0.007z" transform="translate(0,960) scale(1,-1)" />',
			'facebook': '<path d="M732.64 388.352l28.224 183.936h-176.48v119.328c0 50.304 24.64 99.36 103.68 99.36h80.224v156.608c-42.331 7.203-91.55 11.691-141.681 12.408l-0.719 0.008c-145.344 0-240.32-88.096-240.32-247.552v-140.192h-161.568v-183.936h161.568v-444.576c29.885-4.92 64.326-7.731 99.424-7.731s69.538 2.811 103.11 8.221l-3.686-0.49v444.608z" transform="translate(0,960) scale(1,-1)" />',
			'filter': '<path d="M1024 713.024c0-6.61-5.358-11.968-11.968-11.968v0h-1000.064c-6.61 0-11.968 5.358-11.968 11.968v0 43.008c0 6.61 5.358 11.968 11.968 11.968v0h999.968c6.61 0 11.968-5.358 11.968-11.968v0-43.008zM904.352 564.672c0 6.61-5.358 11.968-11.968 11.968h-760.832c-6.61 0-11.968-5.358-11.968-11.968v0-43.072c0-6.61 5.358-11.968 11.968-11.968v0h760.8c6.61 0 11.968 5.358 11.968 11.968v0zM784.736 373.248c0 6.61-5.358 11.968-11.968 11.968v0h-521.6c-6.61 0-11.968-5.358-11.968-11.968v0-43.072c0-6.61 5.358-11.968 11.968-11.968h521.6c6.61 0 11.968 5.358 11.968 11.968v0zM665.12 181.888c0 6.61-5.358 11.968-11.968 11.968v0h-282.336c-6.61 0-11.968-5.358-11.968-11.968v0-43.072c0-6.61 5.358-11.968 11.968-11.968v0h282.304c6.61 0 11.968 5.358 11.968 11.968v0z" transform="translate(0,960) scale(1,-1)" />',
			'flag-empty': '<path d="M115.616-64c-3.783 0.134-7.292 1.186-10.349 2.938l0.109-0.058c-5.851 4.099-9.629 10.81-9.629 18.403 0 1.185 0.092 2.348 0.269 3.483l-0.016-0.126v907.008c0 56.128 31.008 92.384 79.008 92.384h650.368c0.32 0.004 0.698 0.006 1.077 0.006 52.326 0 95.16-40.645 98.65-92.086l0.017-0.304v-907.008c-1.699-9.741-8.010-17.712-16.555-21.685l-0.181-0.075c-4.24-1.664-9.149-2.628-14.284-2.628-0.21 0-0.419 0.002-0.627 0.005h0.032c-0.179-0.005-0.39-0.008-0.602-0.008-4.883 0-9.404 1.549-13.099 4.183l0.069-0.047-376.512 264.128-376.128-264.128c-3.153-2.583-7.179-4.209-11.578-4.383l-0.038-0.001zM144.416 764.992v-757.632l350.144 248.128c2.136 1.991 5.012 3.213 8.173 3.213 0.198 0 0.395-0.005 0.591-0.014l-0.028 0.001c0.12 0.001 0.261 0.002 0.403 0.002 6.345 0 12.321-1.575 17.56-4.357l-0.203 0.098 355.008-247.136v535.744h0.384v279.744h-0.384v44.8c-3.454 24.697-24.438 43.497-49.813 43.497-0.33 0-0.659-0.003-0.988-0.010l0.049 0.001h-650.368c-27.36 0-30.496-24.864-30.496-43.488v-54.016h0.384v-48.736z" transform="translate(0,960) scale(1,-1)" />',
			'flag-full': '<path d="M175.264 960c-49.824 0-79.264-38.88-79.264-92.384v-906.88c-0.174-1.043-0.274-2.246-0.274-3.471 0-7.652 3.887-14.397 9.795-18.367l0.079-0.050c2.811-1.792 6.237-2.857 9.912-2.857 4.573 0 8.762 1.649 12.004 4.384l-0.028-0.023 376 264.128 376.384-264.128c3.756-2.586 8.404-4.131 13.412-4.131 0.122 0 0.244 0.001 0.366 0.003h-0.018c0.151-0.002 0.328-0.003 0.506-0.003 5.122 0 10.018 0.964 14.517 2.721l-0.272-0.093c8.814 3.997 15.169 12.058 16.714 21.724l0.022 0.164v906.88c-3.375 51.719-46.151 92.39-98.427 92.39-0.396 0-0.791-0.002-1.185-0.007l0.060 0.001z" transform="translate(0,960) scale(1,-1)" />',
			'gift': '<path d="M1024.064 732.224h-306.976c65.184 38.4 90.304 88.928 88.448 132.896v0c-2.576 52.923-46.111 94.858-99.441 94.858-1.84 0-3.668-0.050-5.483-0.148l0.253 0.011c-88.704 0-153.248-99.872-188.8-173.152-35.52 73.28-100.096 173.152-188.8 173.152-1.583 0.090-3.434 0.141-5.298 0.141-53.309 0-96.831-41.901-99.429-94.564l-0.009-0.233c-1.92-43.968 23.2-94.56 88.448-132.96h-306.912v-227.552h56.832v-568.8h910.208v568.864h56.96zM700.864 902.976c1.42 0.165 3.065 0.259 4.731 0.259 22.957 0 41.747-17.841 43.262-40.415l0.007-0.132c1.536-34.528-39.168-100.992-196.352-124.992 29.792 67.2 86.72 165.28 148.48 165.28zM275.264 862.688c1.521 22.706 20.311 40.547 43.269 40.547 1.667 0 3.312-0.094 4.93-0.277l-0.198 0.018c61.76 0 118.688-98.112 148.448-165.28-157.216 24.032-197.856 90.528-196.448 124.992zM56.896 675.424h426.816l0.224-113.76h-427.008zM113.792-7.264v512h370.304l1.152-512zM910.208-7.264h-368l-1.152 512h369.184zM967.104 561.632h-426.24l-0.224 113.76h426.496z" transform="translate(0,960) scale(1,-1)" />',
			'globe': '<path d="M512 960c-280.841-2.529-507.532-230.782-507.532-511.981 0-275.977 218.349-500.955 491.716-511.606l0.968-0.030c4.832-0.48 9.856-0.384 14.816-0.384 1.16-0.036 2.524-0.056 3.894-0.056 3.844 0 7.651 0.16 11.415 0.473l-0.493-0.033c274.341 10.674 492.696 235.655 492.696 511.636 0 281.181-226.661 509.422-507.238 511.978l-0.242 0.002zM487.040 906.528v-183.808h-144c8.121 23.728 16.168 43.068 25.244 61.817l-1.436-3.289c34.24 70.4 76.8 113.28 120.192 125.28zM536.992 906.528c43.424-12 85.952-54.976 120.192-125.28 7.641-15.46 15.687-34.801 22.63-54.66l1.178-3.868h-144zM378.144 890.144c-21.547-25.212-40.299-53.83-55.164-84.674l-1.028-2.366c-10.937-21.953-21.779-48.554-30.758-75.999l-1.242-4.385h-149.472c58.626 78.591 140.037 137.273 234.389 166.549l3.275 0.875zM645.856 890.144c97.625-30.155 179.036-88.836 236.795-166.207l0.869-1.217h-149.472c-10.221 31.829-21.063 58.43-33.619 84.039l1.619-3.655c-15.894 33.21-34.645 61.828-56.647 87.586l0.455-0.546zM108.48 672.768h167.424c-14.946-59.543-24.2-128.247-25.586-198.88l-0.014-0.928h-199.584c3.942 73.933 24.818 142.207 58.786 202.080l-1.186-2.272zM327.808 672.768h159.232v-199.808h-186.56c1.522 71.647 11.399 140.288 28.697 205.918l-1.369-6.11zM536.992 672.768h159.232c15.929-59.52 25.806-128.162 27.312-198.864l0.016-0.944h-186.592zM748.192 672.768h167.328c32.782-57.601 53.658-125.875 57.551-198.659l0.049-1.149h-199.264c-1.4 71.561-10.654 140.265-26.935 206.201l1.335-6.393zM50.816 423.168h199.424c1.438-71.578 10.689-140.28 26.938-206.228l-1.338 6.42h-167.744c-32.641 57.63-53.432 125.898-57.327 198.653l-0.049 1.155zM300.416 423.168h186.56v-199.808h-159.552c-15.763 59.552-25.495 128.215-26.898 198.92l-0.014 0.888zM536.928 423.168h186.56c-1.417-71.593-11.149-140.256-28.268-205.935l1.356 6.127h-159.584zM773.728 423.168h199.424c-3.944-73.91-24.735-142.178-58.569-202.106l1.193 2.298h-167.68c14.911 59.528 24.162 128.23 25.585 198.853l0.015 0.955zM139.968 173.568h149.472c10.265-31.89 21.236-58.615 33.972-84.31l-1.588 3.542c15.831-33.044 34.451-61.522 56.277-87.189l-0.469 0.565c-97.626 30.153-179.037 88.834-236.795 166.207l-0.869 1.217zM342.496 173.568h144.544v-184.128c-43.424 11.904-85.952 54.624-120.192 124.8-7.83 15.67-16.004 35.144-23.033 55.157l-1.159 3.787zM536.832 173.568h144.384c-8.19-23.801-16.364-43.275-25.603-62.132l1.411 3.188c-34.24-70.4-76.8-112.992-120.192-124.8zM734.304 173.568h149.472c-58.522-78.658-139.833-137.428-234.101-166.832l-3.275-0.88c21.357 25.102 39.977 53.58 54.774 84.248l1.034 2.376c11.148 22.152 22.119 48.877 31.166 76.474l1.218 4.294z" transform="translate(0,960) scale(1,-1)" />',
			'heart-empty': '<path d="M757.12 896c-74.097-0.076-140.949-31.036-188.385-80.7l-0.095-0.1-56.928-58.944-56.064 58.464c-47.447 50.019-114.393 81.141-188.608 81.141s-141.161-31.121-188.5-81.025l-0.108-0.115c-48.523-51.189-78.362-120.51-78.362-196.8s29.839-145.611 78.483-196.929l-0.121 0.129q207.104-214.4 414.144-428.8c4.967-5.273 11.996-8.557 19.792-8.557s14.825 3.284 19.779 8.543l0.013 0.014 413.536 429.376c48.495 51.201 78.314 120.518 78.314 196.8s-29.819 145.599-78.437 196.931l0.123-0.131c-47.561 49.794-114.464 80.762-188.601 80.8h-0.007zM757.12 835.648c58.613-0.194 111.452-24.755 148.946-64.078l0.078-0.082c38.284-39.564 61.878-93.547 61.878-153.040s-23.594-113.476-61.936-153.1l-393.542-408.676q-197.248 204.32-394.56 408.256c-38.291 39.561-61.891 93.545-61.891 153.040s23.6 113.479 61.948 153.1l-0.058-0.060c37.488 39.524 90.384 64.115 149.024 64.115s111.536-24.591 148.938-64.023l0.086-0.091 76.064-78.88c4.967-5.273 11.996-8.557 19.792-8.557s14.825 3.284 19.779 8.543l0.013 0.014 76.512 79.36c37.542 39.406 90.341 63.984 148.884 64.224h0.044z" transform="translate(0,960) scale(1,-1)" />',
			'heart-full': '<path d="M757.12 896c-74.097-0.076-140.949-31.036-188.385-80.7l-0.095-0.1-56.928-58.944-56.064 58.464c-47.447 50.019-114.393 81.141-188.608 81.141s-141.161-31.121-188.5-81.025l-0.108-0.115c-48.523-51.189-78.362-120.51-78.362-196.8s29.839-145.611 78.483-196.929l-0.121 0.129q207.104-214.4 414.144-428.8c4.967-5.273 11.996-8.557 19.792-8.557s14.825 3.284 19.779 8.543l0.013 0.014 413.536 429.376c48.495 51.201 78.314 120.518 78.314 196.8s-29.819 145.599-78.437 196.931l0.123-0.131c-47.561 49.794-114.464 80.762-188.601 80.8h-0.007z" transform="translate(0,960) scale(1,-1)" />',
			'heart-half': '<path d="M502.752-13.632c-3.936 1.366-7.285 3.561-9.974 6.389l-0.010 0.011c-33.76 34.88-67.616 70.112-101.376 105.12q-32.64 33.952-65.504 67.872c-1.984 2.112-3.872 4-5.76 5.888l-1.504 1.504q-120 124.32-240 248.384c-48.779 51.077-78.799 120.433-78.799 196.8s30.020 145.723 78.904 196.91l-0.104-0.11c1.76 1.76 3.36 3.36 4.992 4.736 0.256 0.256 0.256 0.512 0.512 0.512 3.2 3.2 6.4 6.4 9.6 9.12 0 0.256 0.384 0.384 0.64 0.64 1.662 1.263 3.133 2.531 4.523 3.883l-0.011-0.011c0.256 0.256 0.512 0.256 0.512 0.512 1.76 1.12 3.2 2.624 4.736 3.744 0.512 0.512 0.992 0.736 1.504 1.248 1.405 0.919 2.627 1.867 3.769 2.902l-0.025-0.022c0.794 0.502 1.485 1.040 2.119 1.638l-0.007-0.006c0.992 0.736 2.016 1.376 3.2 2.112 0.949 0.826 1.993 1.606 3.095 2.306l0.105 0.062 2.112 1.504c1.504 0.864 2.88 1.888 4.256 2.752 0.279 0.297 0.607 0.543 0.972 0.727l0.020 0.009c1.632 1.248 3.36 2.112 4.992 3.36 0.256 0 0.256 0 0.512 0.256 38.896 24.463 86.193 38.977 136.881 38.977 74.152 0 141.049-31.061 188.39-80.881l0.105-0.111 56-58.496 12.992 13.76 43.36 45.248c47.723 49.505 114.615 80.25 188.688 80.25s140.965-30.745 188.611-80.17l0.077-0.080c48.416-51.171 78.184-120.421 78.184-196.624s-29.768-145.454-78.309-196.758l0.125 0.134-413.248-429.504c-3.356-3.28-7.462-5.807-12.037-7.298l-0.219-0.062c-2.329-0.76-5.021-1.254-7.809-1.374l-0.063-0.002c-3.541 0.022-6.884 0.846-9.863 2.3l0.135-0.060zM525.152 70.24l380.8 395.36c38.397 39.479 62.074 93.446 62.074 152.944s-23.677 113.465-62.123 152.995l0.049-0.051c-37.443 39.442-90.256 63.98-148.8 63.98s-111.358-24.538-148.716-63.891l-0.084-0.089-76.512-79.616c-1.879-2.041-4.118-3.717-6.621-4.934l-0.131-0.058z" transform="translate(0,960) scale(1,-1)" />',
			'history': '<path d="M512 960c-282.77 0-512-229.23-512-512s229.23-512 512-512c282.77 0 512 229.23 512 512v0c-0.273 282.659-229.34 511.727-511.973 512h-0.027zM512 893.216c245.886 0 445.216-199.33 445.216-445.216s-199.33-445.216-445.216-445.216c-245.886 0-445.216 199.33-445.216 445.216v0c0 0.124 0 0.27 0 0.416 0 245.656 199.144 444.8 444.8 444.8 0.146 0 0.293 0 0.439 0h-0.023zM512 815.296c-18.426-0.018-33.358-14.95-33.376-33.374v-333.922c0.018-18.426 14.95-33.358 33.374-33.376h311.65c18.442 0 33.392 14.95 33.392 33.392s-14.95 33.392-33.392 33.392v0h-278.4v300.512c-0.018 18.381-14.877 33.285-33.239 33.376h-0.009z" transform="translate(0,960) scale(1,-1)" />',
			'home': '<path d="M902.496 474.848l3.2-413.76c0.001-0.067 0.001-0.146 0.001-0.225 0-14.934-12.106-27.040-27.040-27.040-0.079 0-0.158 0-0.237 0.001h-732.788c-0.143-0.003-0.312-0.004-0.481-0.004-14.934 0-27.040 12.106-27.040 27.040 0 0.080 0 0.16 0.001 0.241v-0.012 412.16c0.53 10.204 6.125 18.994 14.3 23.957l0.132 0.075 364.064 243.744c4.241 3.017 9.525 4.823 15.232 4.823s10.991-1.806 15.314-4.878l-0.082 0.055 362.56-243.712c7.492-4.823 12.467-12.997 12.799-22.352l0.001-0.048zM851.296 88.352l-3.2 372.064-336.864 226.144-338.368-227.744v-370.464h216.512v282.24c0.464 14.867 12.397 26.8 27.221 27.263l0.043 0.001h189.216c0.057 0 0.125 0.001 0.193 0.001 14.951 0 27.072-12.121 27.072-27.072 0-0.068 0-0.135-0.001-0.203v0.010-282.24h218.144zM443.936 88.352h134.72v255.008h-134.72zM41.312 487.68c-4.085-2.709-9.102-4.323-14.495-4.323-9.37 0-17.603 4.87-22.305 12.217l-0.063 0.106c-2.827 4.231-4.512 9.435-4.512 15.032 0 8.897 4.256 16.799 10.843 21.782l0.069 0.050 482.784 327.2c4.075 2.634 9.055 4.2 14.4 4.2s10.325-1.566 14.505-4.264l-0.105 0.064 489.184-327.168c7.506-4.697 12.425-12.92 12.425-22.291 0-5.433-1.653-10.48-4.484-14.665l0.059 0.092c-5.111-7.53-13.632-12.412-23.294-12.412-5.608 0-10.832 1.645-15.216 4.479l0.11-0.067-473.152 315.904-466.752-315.936z" transform="translate(0,960) scale(1,-1)" />',
			'info': '<path d="M0 447.616c0 282.77 229.23 512 512 512s512-229.23 512-512c0-282.68-229.084-511.854-511.729-512h-0.015c-282.682 0.345-511.765 229.338-512.256 511.953v0.047zM51.36 447.616c0.11-254.41 206.375-460.608 460.8-460.608 254.493 0 460.8 206.307 460.8 460.8s-206.307 460.8-460.8 460.8v0c-254.399-0.401-460.509-206.578-460.8-460.964v-0.028zM470.24 249.984v210.112c-0.020 0.486-0.032 1.057-0.032 1.631 0 23.099 18.725 41.824 41.824 41.824s41.824-18.725 41.824-41.824c0-0.045 0-0.089 0-0.134v0.007-211.616c0-0.038 0-0.083 0-0.128 0-23.007-18.606-41.669-41.592-41.76h-0.009c-22.92 0.508-41.366 18.965-41.855 41.842l-0.001 0.046zM470.24 588.48c0.645 22.596 19.116 40.667 41.808 40.667s41.163-18.072 41.807-40.608l0.001-0.059c0.010-0.345 0.016-0.75 0.016-1.157 0-23.099-18.725-41.824-41.824-41.824s-41.824 18.725-41.824 41.824c0 0.407 0.006 0.812 0.017 1.216l-0.001-0.059z" transform="translate(0,960) scale(1,-1)" />',
			'instagram': '<path d="M300.8-60.928c-44.813 0.851-87.354 9.51-126.666 24.668l2.538-0.86c-69.006 27.216-122.608 80.818-149.205 148.049l-0.619 1.775c-14.325 36.775-22.987 79.32-23.803 123.783l-0.005 0.345c-2.496 54.624-3.2 72.064-3.2 211.2s0.576 156.64 3.2 211.2c0.808 44.828 9.472 87.397 24.666 126.717l-0.858-2.525c27.034 69.137 80.702 122.825 148.055 149.276l1.769 0.612c36.773 14.269 79.31 22.926 123.755 23.802l0.373 0.006c54.624 2.496 72.064 3.2 211.2 3.2s156.32-0.576 210.944-3.2c44.839-0.882 87.398-9.539 126.744-24.671l-2.552 0.863c35.528-13.667 65.843-33.699 90.932-58.932l0.012-0.012c25.357-25.020 45.393-55.362 58.304-89.223l0.576-1.721c14.305-36.794 22.965-79.358 23.803-123.836l0.005-0.356c2.496-54.56 3.2-72.064 3.2-211.2s-0.64-156.448-3.2-211.2c-0.855-44.813-9.514-87.354-24.669-126.667l0.861 2.539c-13.475-35.498-33.513-65.76-58.844-90.653l-0.036-0.035c-25.034-25.408-55.368-45.52-89.216-58.551l-1.728-0.585c-36.794-14.299-79.357-22.959-123.834-23.803l-0.358-0.005c-54.624-2.496-72.064-3.2-210.944-3.2s-156.576 0.704-211.2 3.2zM305.184 864.768c-34.312-0.428-66.994-6.857-97.224-18.282l1.96 0.65c-44.675-17.7-79.392-52.396-96.715-95.904l-0.405-1.152c-10.748-28.215-17.155-60.833-17.566-94.895l-0.002-0.177c-2.56-54.176-2.944-70.4-2.944-207.136s0.384-152.672 2.944-206.688c0.388-34.301 6.797-66.989 18.216-97.218l-0.648 1.954c8.669-23.039 21.756-42.648 38.352-58.642l0.048-0.046c16.009-16.692 35.629-29.788 57.616-38.047l1.072-0.353c28.27-10.807 60.957-17.239 95.096-17.63l0.168-0.002c54.016-2.496 70.176-2.944 206.944-2.944s152.64 0.448 206.816 2.944c34.243 0.41 66.862 6.841 97.016 18.279l-1.944-0.647c44.611 17.801 79.29 52.46 96.711 95.901l0.409 1.155c10.767 28.269 17.196 60.95 17.63 95.077l0.002 0.187c2.496 53.984 3.2 70.176 3.2 206.688s-0.576 152.928-3.2 207.136c-0.461 34.251-6.887 66.863-18.283 97.035l0.651-1.963c-17.728 44.66-52.445 79.356-95.967 96.652l-1.153 0.404c-28.21 10.759-60.824 17.187-94.881 17.63l-0.191 0.002c-54.176 2.496-70.176 3.2-206.816 3.2s-152.896-0.672-206.848-3.2zM248.864 448.128c0 0.009 0 0.021 0 0.032 0 145.238 117.738 262.976 262.976 262.976s262.976-117.738 262.976-262.976c0-145.226-117.72-262.958-262.942-262.976h-0.002c-145.211 0.055-262.917 117.738-263.008 262.935v0.009zM341.312 448.128c0-0.029 0-0.062 0-0.096 0-94.251 76.405-170.656 170.656-170.656s170.656 76.405 170.656 170.656c0 94.251-76.405 170.656-170.656 170.656-0.034 0-0.067 0-0.101 0h0.005c-94.154-0.109-170.451-76.406-170.56-170.549v-0.011zM723.872 721.248c0 0.010 0 0.021 0 0.032 0 33.915 27.493 61.408 61.408 61.408s61.408-27.493 61.408-61.408c0-33.915-27.493-61.408-61.408-61.408-0.011 0-0.023 0-0.034 0h0.002c-33.831 0.163-61.213 27.545-61.376 61.36v0.016z" transform="translate(0,960) scale(1,-1)" />',
			'linkedin': '<path d="M804.384-50.816v353.376c0 88.672-32 149.312-111.072 149.312-51.792-0.298-95.796-33.317-112.408-79.418l-0.264-0.838c-4.744-13.949-7.482-30.016-7.482-46.723 0-2.385 0.056-4.757 0.166-7.115l-0.012 0.334v-368.928h-219.36s2.816 598.4 0 660.384h219.36v-93.504c38.453 65.726 108.697 109.175 189.088 109.175 3.14 0 6.264-0.066 9.372-0.198l-0.444 0.015c144.384 0 252.8-94.176 252.8-297.312v-378.56zM13.024-50.816v660.384h219.616v-660.384zM121.344 699.744c-68.888 0.445-124.56 56.392-124.56 125.342 0 69.226 56.118 125.344 125.344 125.344s125.344-56.118 125.344-125.344c0-68.95-55.672-124.897-124.518-125.341h-0.042z" transform="translate(0,960) scale(1,-1)" />',
			'list': '<path d="M188.256 105.44c-17.673 0-32 14.327-32 32v0 22.816c0 17.673 14.327 32 32 32v0h804.032c17.673 0 32-14.327 32-32v0-22.816c0-17.673-14.327-32-32-32v0zM32.128 105.44c-17.673 0-32 14.327-32 32v0 22.816c0 17.673 14.327 32 32 32v0h18.208c17.673 0 32-14.327 32-32v0-22.816c0-17.673-14.327-32-32-32v0zM188.256 409.44c-17.673 0-32 14.327-32 32v0 22.816c0 17.673 14.327 32 32 32v0h804.032c17.673 0 32-14.327 32-32v0-22.816c0-17.673-14.327-32-32-32v0zM32.128 409.44c-17.673 0-32 14.327-32 32v0 22.816c0 17.673 14.327 32 32 32v0h18.208c17.673 0 32-14.327 32-32v0-22.816c0-17.673-14.327-32-32-32v0zM188.256 713.216c-17.673 0-32 14.327-32 32v0 22.784c0 17.673 14.327 32 32 32v0h804.032c17.673 0 32-14.327 32-32v0-22.816c0-17.673-14.327-32-32-32v0zM32.128 713.216c-17.673 0-32 14.327-32 32v0 22.784c0 17.673 14.327 32 32 32v0h18.208c17.673 0 32-14.327 32-32v0-22.816c0-17.673-14.327-32-32-32v0z" transform="translate(0,960) scale(1,-1)" />',
			'location': '<path d="M497.568 960c-186.353-0.2-337.368-151.215-337.568-337.549v-0.019c0-73.024 44.096-167.296 72.768-220.448l244.448-453.952c4.055-7.203 11.653-11.989 20.368-11.989s16.313 4.786 20.308 11.872l0.060 0.117 244.448 453.984c28.8 53.152 72.768 147.424 72.768 220.448-0.219 186.351-151.245 337.354-337.583 337.536h-0.017zM497.568 913.44c0.105 0 0.228 0 0.352 0 160.525 0 290.656-130.131 290.656-290.656 0-0.124 0-0.248 0-0.372v0.020c0-52.064-40.384-148.928-66.944-198.4l-224-416-224 416c-26.56 49.344-66.944 146.208-66.944 198.4 0 0.105 0 0.228 0 0.352 0 160.525 130.131 290.656 290.656 290.656 0.124 0 0.248 0 0.372 0h-0.020zM497.568 797.024c-96.424 0-174.592-78.168-174.592-174.592s78.168-174.592 174.592-174.592c96.424 0 174.592 78.168 174.592 174.592v0c-0.2 96.344-78.248 174.392-174.573 174.592h-0.019zM497.568 750.464c70.692 0 128-57.308 128-128s-57.308-128-128-128c-70.692 0-128 57.308-128 128v0c0 0.095 0 0.208 0 0.32 0 70.533 57.179 127.712 127.712 127.712 0.101 0 0.203 0 0.304 0h-0.016z" transform="translate(0,960) scale(1,-1)" />',
			'menu': '<path d="M31.936 44.8c-17.673 0-32 14.327-32 32v0 38.4c0 17.673 14.327 32 32 32v0h960c17.673 0 32-14.327 32-32v0-38.4c0-17.673-14.327-32-32-32v0zM31.936 403.2c-17.673 0-32 14.327-32 32v0 38.4c0 17.673 14.327 32 32 32v0h960c17.673 0 32-14.327 32-32v0-38.4c0-17.673-14.327-32-32-32v0zM31.936 761.376c-17.673 0-32 14.327-32 32v0 38.4c0 17.673 14.327 32 32 32v0h960c17.673 0 32-14.327 32-32v0-38.4c0-17.673-14.327-32-32-32v0z" transform="translate(0,960) scale(1,-1)" />',
			'minus-circle': '<path d="M-0.128 447.616c0 282.77 229.23 512 512 512s512-229.23 512-512c0-282.77-229.23-512-512-512v0c-282.659 0.273-511.727 229.34-512 511.973v0.027zM50.752 447.616c0-254.599 206.393-460.992 460.992-460.992s460.992 206.393 460.992 460.992c0 254.599-206.393 460.992-460.992 460.992v0c-254.478-0.237-460.7-206.504-460.864-460.977v-0.015zM529.888 419.232h-260.512v56.992h474.016v-56.992z" transform="translate(0,960) scale(1,-1)" />',
			'phone': '<path d="M90.176-15.872c7.456-6.688 14.656-13.184 21.152-19.488 22.981-18.144 52.366-29.103 84.31-29.103 3.957 0 7.875 0.168 11.747 0.498l-0.505-0.035c126.592 0 339.2 83.2 529.184 269.472 105.807 102.886 189.643 227.769 244.19 367.327l2.434 7.073c41.216 116.768 40.544 211.712-1.728 253.92-8.512 8.544-17.824 19.2-27.744 30.528-37.216 42.592-83.68 95.68-143.008 95.68-45.607-3.897-84.768-28.458-108.467-64.17l-0.333-0.534c-116.8-145.056-100.928-182.4-21.536-260.544 4.416-4.352 9.056-8.896 13.824-13.664 19.808-19.776-29.344-127.456-137.792-235.744-78.656-78.56-172.032-137.824-217.152-137.824-10.464 0-13.824 3.2-14.912 4.416-4.96 4.896-9.792 9.856-14.464 14.688-28.8 29.44-58.336 59.904-103.136 59.904-40.352 0-85.952-25.6-143.424-80.384-36.064-28.748-59.801-71.637-62.761-120.141l-0.023-0.467c0.864-60.8 50.4-105.408 90.176-141.376zM95.008 212.512c47.648 45.44 84 67.52 111.264 67.52 23.936 0 42.080-17.408 69.76-45.792q7.36-7.648 15.168-15.36c11.705-11.093 27.555-17.914 44.998-17.914 0.966 0 1.927 0.021 2.883 0.062l-0.136-0.005c67.968 0 174.528 76.064 250.080 151.456 46.736 46.076 87.522 97.993 121.224 154.617l1.944 3.527c37.632 67.2 42.528 115.456 14.592 143.36-4.864 4.864-9.6 9.6-14.112 13.952-63.616 62.528-75.040 73.792 25.152 198.4 15.872 25.135 41.78 42.7 71.958 47.102l0.554 0.066c38.4 0 75.264-42.4 107.872-79.808 10.432-11.936 20.256-23.232 29.952-32.896 22.4-22.4 29.248-96.416-9.28-205.568-54.481-139.717-134.53-258.694-235.273-356.465l-0.247-0.239c-180.512-176.8-379.392-256-496.512-256-3.437-0.464-7.41-0.728-11.445-0.728-19.364 0-37.304 6.095-52.008 16.471l0.284-0.19c-6.88 6.624-14.432 13.44-22.4 20.544-34.816 31.392-74.272 66.976-74.816 107.52 3.912 35.324 21.894 65.819 48.13 86.186l0.286 0.214z" transform="translate(0,960) scale(1,-1)" />',
			'pinterest': '<path d="M506.048-63.936h-8c-1.696 0-3.36 0-5.056 0.192h-2.24l-3.808 0.192c-1.184 0-2.352 0.070-3.5 0.205l0.14-0.013h-2.048c-43.886 2.673-84.931 10.393-123.982 22.62l3.662-0.988c-0.205 0.161-0.454 0.274-0.727 0.319l-0.009 0.001c25.247 38.602 46.79 83.009 62.39 130.124l1.162 4.052c6.4 23.936 32 121.824 32 121.824 24.974-35.824 65.977-58.971 112.385-58.971 1.755 0 3.502 0.033 5.241 0.099l-0.251-0.008c154.432 0 265.6 141.952 265.6 318.56 0 169.184-138.048 295.68-315.744 295.68-220.8 0-338.176-148.256-338.176-309.824 0-75.2 39.808-168.64 103.808-198.4 9.6-4.736 14.944-2.688 17.248 6.816 1.568 7.072 10.368 41.888 14.176 57.984 0.354 1.24 0.558 2.664 0.558 4.136 0 4.043-1.536 7.727-4.057 10.5l0.011-0.013c-23.812 32.362-38.109 73.007-38.112 116.991v0.001c-0.001 0.196-0.001 0.427-0.001 0.659 0 122.386 99.214 221.6 221.6 221.6 3.399 0 6.781-0.077 10.142-0.228l-0.477 0.017c3.543 0.222 7.683 0.348 11.854 0.348 111.606 0 202.080-90.474 202.080-202.080 0-2.339-0.040-4.669-0.119-6.989l0.009 0.337c0-138.432-69.888-234.368-160.992-234.368-1.113-0.060-2.416-0.093-3.727-0.093-41.072 0-74.368 33.296-74.368 74.368 0 6.501 0.834 12.808 2.402 18.819l-0.115-0.517c14.432 60.8 42.496 126.496 42.496 170.432 0.305 2.356 0.48 5.081 0.48 7.847 0 35.576-28.84 64.416-64.416 64.416-0.326 0-0.652-0.002-0.977-0.007l0.049 0.001c-51.424 0-92.576-53.248-92.576-124.448-0.008-0.661-0.013-1.443-0.013-2.225 0-26.696 5.622-52.079 15.746-75.030l-0.469 1.191s-50.752-214.56-60.064-254.368c-4.155-23.85-6.53-51.315-6.53-79.334 0-23.94 1.734-47.475 5.083-70.486l-0.313 2.62c-35.302 14.007-65.566 29.877-93.887 48.466l1.951-1.202c-0.448 0.256-0.864 0.576-1.312 0.864-0.928 0.576-1.888 1.184-2.688 1.76l-2.176 1.44-2.176 1.504-4.384 3.008h-0.192c-1.568 1.056-3.2 2.176-4.672 3.2l-0.576 0.448c-1.568 1.056-3.2 2.176-4.576 3.2 0 0 0 0 0 0-107.701 78.989-182.768 197.002-204.417 332.827l-0.383 2.917c0 0.192 0 0.32 0 0.384-0.256 1.984-0.576 3.936-0.864 5.952 0.015 0.058 0.023 0.124 0.023 0.192s-0.009 0.134-0.025 0.198l0.001-0.006c-0.576 4.128-1.056 8.256-1.568 12.384 0 0.32 0 0.512 0 0.8-0.192 1.824-0.384 3.552-0.576 5.44-0.017 0.139-0.026 0.301-0.026 0.464s0.010 0.325 0.028 0.483l-0.002-0.019c-0.256 1.952-0.448 3.936-0.576 5.824 0 0 0 0.192 0 0.256 0 2.048-0.256 4.064-0.512 6.112 0.015 0.168 0.023 0.363 0.023 0.56s-0.008 0.392-0.025 0.585l0.002-0.025c0 1.632-0.192 3.2-0.32 4.864 0 0.576 0 1.12 0 1.76 0 1.568-0.192 3.2-0.256 4.736 0.016 0.168 0.025 0.363 0.025 0.56s-0.009 0.392-0.026 0.585l0.002-0.025c0 1.984-0.192 4-0.256 6.112-0.017 0.149-0.026 0.321-0.026 0.496s0.009 0.347 0.028 0.517l-0.002-0.021c0 1.696 0 3.2 0 4.992 0 0.64 0 1.184 0 1.76 0 1.504 0 2.944 0 4.384v1.888c0 1.984 0 3.872 0 5.984 0 6.56 0.192 13.184 0.384 19.744 10.953 274.109 235.819 492.174 511.616 492.174 282.741 0 511.954-229.184 512-511.914v-0.004c0-2.24 0-4.448 0-6.688-3.737-279.906-231.516-505.376-511.957-505.376-0.015 0-0.030 0-0.045 0h0.002c-3.040 0.832-5.024 0.832-7.040 0.896z" transform="translate(0,960) scale(1,-1)" />',
			'play': '<path d="M0 448c0 282.77 229.23 512 512 512s512-229.23 512-512c0-282.77-229.23-512-512-512v0c-282.55 0.545-511.454 229.449-512 511.947v0.053zM46.624 448c0-0.010 0-0.021 0-0.032 0-257.038 208.37-465.408 465.408-465.408s465.408 208.37 465.408 465.408c0 257.038-208.37 465.408-465.408 465.408-0.011 0-0.023 0-0.034 0h0.002c-256.888-0.328-465.048-208.488-465.376-465.344v-0.032zM395.744 305.248v284.8c-0.003 0.133-0.004 0.289-0.004 0.446 0 6.381 2.527 12.171 6.635 16.425l-0.007-0.007c4.333 4.37 10.339 7.075 16.976 7.075 3.827 0 7.443-0.899 10.65-2.498l-0.139 0.063 286.112-143.36c7.955-3.445 13.456-11.155 13.632-20.17v-0.022c0-0.029 0-0.063 0-0.097 0-9.212-5.482-17.143-13.361-20.709l-0.143-0.058-286.112-143.36c-3.129-1.395-6.777-2.217-10.615-2.24h-0.009c-0.106-0.002-0.231-0.003-0.356-0.003-12.848 0-23.264 10.416-23.264 23.264 0 0.158 0.002 0.317 0.005 0.474v-0.024zM435.68 330.848l232.576 117.152-232.576 116.256z" transform="translate(0,960) scale(1,-1)" />',
			'print': '<path d="M273.472-38.368c-0.010 0-0.021 0-0.032 0-57.773 0-104.608 46.835-104.608 104.608 0 0.023 0 0.045 0 0.068v-0.004 162.752h-64.256c-57.784 0.018-104.622 46.856-104.64 104.638v222.050c0 0.029 0 0.062 0 0.096 0 57.804 46.841 104.668 104.637 104.704h64.26v162.624c0.036 57.809 46.844 104.673 104.628 104.8h469.132c10.148-0.43 19.224-4.689 25.888-11.36l75.264-75.328c7.086-6.792 11.49-16.335 11.49-26.906 0-0.126-0.001-0.252-0.002-0.377v0.019-153.6h64c57.878-0.036 104.791-46.927 104.864-104.793v-222.055c-0.146-57.811-47.035-104.622-104.862-104.64h-64.002v-162.752c-0.236-57.826-47.141-104.618-104.987-104.672h-0.005zM201.856 404.064v-337.76c0-0.010 0-0.021 0-0.032 0-39.535 32.049-71.584 71.584-71.584 0.011 0 0.022 0 0.034 0h476.798c0.048 0 0.104 0 0.16 0 39.572 0 71.657 32.052 71.712 71.611v337.765c-0.089 2.978-2.516 5.359-5.502 5.376h-609.25c-0.001 0-0.002 0-0.002 0-3.001 0-5.445-2.388-5.533-5.368v-0.008zM816.608 442.464c0.067 0 0.145 0.001 0.224 0.001 21.208 0 38.4-17.192 38.4-38.4 0 0 0 0 0-0.001v0-141.952h64c0.048 0 0.104 0 0.16 0 39.549 0 71.621 32.016 71.712 71.543v222.313c-0.145 39.442-32.153 71.36-71.616 71.36-0.090 0-0.18 0-0.27 0h-814.482c-0.019 0-0.042 0-0.064 0-39.45 0-71.442-31.926-71.552-71.349v-222.315c0.055-39.518 32.093-71.534 71.614-71.552h64.258v141.952c0 21.208 17.192 38.4 38.4 38.4v0zM201.856 823.264v-162.624h620.256v123.264h-71.872c-0.419-0.015-0.911-0.023-1.405-0.023-12.398 0-23.553 5.326-31.301 13.814l-0.030 0.033c-5.328 6.369-8.563 14.646-8.563 23.68 0 2.743 0.298 5.416 0.864 7.989l-0.045-0.245 12 65.632h-448.256c-0.010 0-0.021 0-0.032 0-39.541 0-71.598-32.045-71.616-71.582v-0.002zM742.112 823.264c-0.051-0.323-0.081-0.696-0.081-1.075 0-1.034 0.218-2.018 0.611-2.907l-0.018 0.046c1.884-1.442 4.274-2.31 6.867-2.31 0.444 0 0.883 0.026 1.314 0.075l-0.053-0.005h70.752l-68.192 68.192zM296.736 75.008c-9.455 0-17.12 7.665-17.12 17.12s7.665 17.12 17.12 17.12h453.504c9.455 0 17.12-7.665 17.12-17.12s-7.665-17.12-17.12-17.12c0 0 0 0 0 0v0zM296.736 181.312c-9.384 0-16.992 7.608-16.992 16.992s7.608 16.992 16.992 16.992h453.504c9.393 0 17.008-7.615 17.008-17.008s-7.615-17.008-17.008-17.008v0zM296.736 291.264c-9.455 0-17.12 7.665-17.12 17.12s7.665 17.12 17.12 17.12h453.504c9.455 0 17.12-7.665 17.12-17.12s-7.665-17.12-17.12-17.12c0 0 0 0 0 0v0zM98.848 504.192c-9.698 9.549-15.707 22.82-15.707 37.495 0 29.055 23.553 52.608 52.608 52.608s52.608-23.553 52.608-52.608c0-21.758-13.209-40.431-32.045-48.437l-0.344-0.13c-5.97-2.645-12.932-4.187-20.254-4.192h-0.002c-0.014 0-0.030 0-0.046 0-14.369 0-27.382 5.807-36.82 15.202l0.002-0.002zM122.976 554.368c-3.28-3.34-5.305-7.923-5.305-12.978 0-2.459 0.479-4.807 1.349-6.954l-0.044 0.124c2.911-6.665 9.403-11.259 16.979-11.36h0.013c0.059-0.001 0.128-0.001 0.198-0.001 9.897 0 17.92 8.023 17.92 17.92 0 0.158-0.002 0.315-0.006 0.472v-0.023c0 0.038 0 0.083 0 0.128 0 7.457-4.546 13.851-11.018 16.564l-0.118 0.044c-2.148 0.9-4.643 1.429-7.26 1.44h-0.004c-4.987-0.041-9.481-2.116-12.7-5.435l-0.004-0.005z" transform="translate(0,960) scale(1,-1)" />',
			'protected': '<path d="M526.176 909.632c110.995-83.53 238.472-154.113 375.267-205.692l10.557-3.492c-1.792-218.912-43.488-382.176-127.36-498.816-68.8-95.712-157.632-152.352-243.552-207.168l-14.688-9.408-15.712 10.048c-85.536 54.4-173.984 110.88-242.464 206.432-83.552 116.384-125.12 279.168-127.136 499.040 147.082 54.917 274.327 125.465 388.962 211.852l-3.874-2.796zM526.176 959.968c-1.14-0.012-2.25-0.093-3.338-0.239l0.138 0.015c-4.176-0.653-7.891-2.248-11.046-4.561l0.070 0.049c-115.014-88.55-247.69-162.17-390.661-214.405l-10.299-3.291c-8.842-3.132-15.061-11.421-15.061-21.164 0-0.345 0.008-0.688 0.023-1.029l-0.002 0.048c0-263.456 54.4-426.752 135.456-540.064s186.528-174.048 282.016-235.584c3.617-2.361 8.043-3.768 12.798-3.776h0.002c4.756 0.025 9.178 1.43 12.894 3.833l-0.094-0.057c95.424 61.504 200.8 122.624 282.016 235.584s135.712 276.608 135.712 540.064c0.002 0.102 0.003 0.222 0.003 0.342 0 10.002-6.347 18.522-15.234 21.751l-0.161 0.051c-153.256 55.676-285.914 129.281-404.501 220.306l3.541-2.61c-3.903 2.944-8.83 4.721-14.172 4.736h-0.004zM651.072 490.336h-10.72v73.6c0 63.862-51.77 115.632-115.632 115.632s-115.632-51.77-115.632-115.632v0-73.6h-10.496c-0.038 0-0.083 0-0.128 0-11.443 0-20.727-9.24-20.8-20.666v-189.831c0.090-11.49 9.425-20.769 20.927-20.769 0.068 0 0.135 0 0.203 0.001h252.31c11.65 0.036 21.084 9.47 21.12 21.116v189.476c-0.18 11.455-9.508 20.672-20.99 20.672-0.046 0-0.092 0-0.137 0h0.007zM545.824 372.384v-28.8c0-11.647-9.441-21.088-21.088-21.088h-0.352c-11.437 0.090-20.674 9.382-20.674 20.831 0 0.090 0.001 0.18 0.002 0.27v-0.014 28.8c-6.396 5.732-10.402 14.020-10.402 23.242 0 0.109 0.001 0.218 0.002 0.326v-0.017h-0.192c0 17.426 14.126 31.552 31.552 31.552s31.552-14.126 31.552-31.552v0c0.001-0.092 0.002-0.201 0.002-0.31 0-9.223-4.006-17.51-10.372-23.216l-0.029-0.026zM619.648 490.336h-189.408v73.6c0 52.295 42.393 94.688 94.688 94.688s94.688-42.393 94.688-94.688v0z" transform="translate(0,960) scale(1,-1)" />',
			'question': '<path d="M0.128 448.128c0 282.77 229.23 512 512 512s512-229.23 512-512c0-282.59-228.938-511.708-511.46-512h-0.028c-282.858 0.036-512.184 229.182-512.512 511.968v0.032zM51.616 448.128c0.182-254.355 206.42-460.48 460.8-460.48 254.493 0 460.8 206.307 460.8 460.8 0 254.425-206.198 460.69-460.597 460.8h-0.011c-254.596-0.182-460.938-206.524-461.12-461.103v-0.017zM482.624 247.744v72.384h67.744v-72.384zM482.624 361.12v38.88c-0.080 1.092-0.126 2.366-0.126 3.65 0 10.21 2.88 19.747 7.873 27.843l-0.132-0.229c10.3 12.1 21.862 22.645 34.615 31.61l0.585 0.39c22.934 14.449 38.578 38.668 41.095 66.669l0.025 0.339c0.065 0.997 0.102 2.161 0.102 3.334 0 30.239-24.513 54.752-54.752 54.752-1.173 0-2.337-0.037-3.491-0.11l0.158 0.008c-39.872 0-63.616-27.744-70.4-82.88l-63.36 11.616c2.134 38.424 19.297 72.465 45.656 96.642l0.104 0.094c24.419 21.87 56.847 35.24 92.398 35.24 1.176 0 2.349-0.015 3.519-0.044l-0.173 0.003c1.347 0.050 2.929 0.078 4.517 0.078 33.405 0 63.879-12.545 86.969-33.181l-0.126 0.111c22.188-20.501 36.035-49.748 36.035-82.23 0-16.58-3.608-32.316-10.081-46.469l0.286 0.698c-5.519-13.311-13.165-24.683-22.633-34.249l0.009 0.009c-8.736-7.488-26.624-21.888-53.984-41.6-6.176-4.198-11.248-9.546-15.009-15.774l-0.127-0.226c-2.103-8.865-3.308-19.044-3.308-29.505 0-1.89 0.039-3.771 0.117-5.643l-0.009 0.268z" transform="translate(0,960) scale(1,-1)" />',
			'remove': '<path d="M323.552-64c-0.124 0-0.27-0.001-0.417-0.001-66.769 0-120.896 54.127-120.896 120.896 0 0.124 0 0.248 0.001 0.372v-0.019 599.744h-25.6c-26.779 0.145-48.44 21.851-48.512 48.633v75.143c0 26.792 21.72 48.512 48.512 48.512v0h167.552v70.4c0.163 33.399 27.231 60.422 60.631 60.512h198.057c0.086 0 0.187 0.001 0.288 0.001 33.296 0 60.288-26.992 60.288-60.288 0-0.079 0-0.158 0-0.237v0.012-70.4h167.936c26.659-0.036 48.256-21.656 48.256-48.32 0-0.068 0-0.135 0-0.202v0.010-75.136c0.001-0.098 0.001-0.214 0.001-0.331 0-13.283-5.367-25.313-14.051-34.039l0.002 0.002c-8.776-8.713-20.833-14.132-34.155-14.24h-26.133v-599.744c0.001-0.143 0.001-0.311 0.001-0.48 0-66.698-54.070-120.768-120.768-120.768-0.057 0-0.113 0-0.17 0h0.009zM250.816 57.248c0-0.019 0-0.042 0-0.064 0-40.136 32.536-72.672 72.672-72.672 0.023 0 0.045 0 0.068 0h360.124c40.098 0.073 72.576 32.596 72.576 72.704 0 0.011 0 0.023 0 0.034v-0.002l0.64 599.744h-506.048zM176.512 705.632h654.752v75.136h-654.752zM392.64 899.52v-70.4h222.432v70.4c0 0.029 0 0.063 0 0.097 0 3.299-1.36 6.28-3.55 8.413l-0.003 0.002c-2.26 2.196-5.333 3.566-8.726 3.616h-198.058c-6.659-0.107-12.025-5.495-12.096-12.153v-0.007zM620 91.52c-4.366 4.284-7.072 10.246-7.072 16.84 0 0.054 0 0.107 0.001 0.161v-0.008 411.136c0 13.379 10.845 24.224 24.224 24.224s24.224-10.845 24.224-24.224v0-411.136c-0.080-6.628-2.764-12.614-7.075-16.995l0.003 0.003c-4.386-4.397-10.451-7.118-17.152-7.118s-12.766 2.721-17.152 7.118v0.001zM486.688 91.52c-4.368 4.323-7.072 10.319-7.072 16.946 0 0.016 0 0.032 0 0.048v-0.002 411.136c0 13.326 10.802 24.128 24.128 24.128s24.128-10.802 24.128-24.128v0-411.136c0.001-0.067 0.001-0.146 0.001-0.225 0-13.202-10.702-23.904-23.904-23.904-0.079 0-0.158 0-0.237 0.001h0.012c-0.043 0-0.094 0-0.145 0-6.623 0-12.61 2.719-16.908 7.101l-0.004 0.004zM353.44 91.52c-4.404 4.294-7.136 10.286-7.136 16.915 0 0.027 0 0.054 0 0.081v-0.004 411.136c0 13.343 10.817 24.16 24.16 24.16s24.16-10.817 24.16-24.16v0-411.136c0.001-0.067 0.001-0.146 0.001-0.225 0-13.202-10.702-23.904-23.904-23.904-0.079 0-0.158 0-0.237 0.001h0.012c-0.059-0.001-0.128-0.001-0.198-0.001-6.606 0-12.576 2.72-16.853 7.1l-0.005 0.005z" transform="translate(0,960) scale(1,-1)" />',
			'search': '<path d="M1013.888-54.144c-6.178-6.064-14.652-9.806-24-9.806s-17.822 3.743-24.005 9.811l-291.867 291.867c-71.49-61.17-165.052-98.397-267.308-98.397-227.7 0-412.288 184.588-412.288 412.288s184.588 412.288 412.288 412.288c227.7 0 412.288-184.588 412.288-412.288 0-101.486-36.668-194.407-97.477-266.238l0.498 0.603 291.744-291.616c6.242-6.086 10.113-14.578 10.113-23.974 0-0.099 0-0.198-0.001-0.297v0.015c0-0.046 0-0.101 0-0.155 0-9.412-3.816-17.933-9.984-24.101v0zM409.888 208.992c0.057 0 0.125 0 0.192 0 188.643 0 341.568 152.925 341.568 341.568s-152.925 341.568-341.568 341.568c-188.62 0-341.532-152.889-341.568-341.501v-0.003c0.018-188.555 152.831-341.413 341.368-341.504h0.008z" transform="translate(0,960) scale(1,-1)" />',
			'secure': '<path d="M238.816-63.872c-61.203 0.055-110.798 49.673-110.816 110.878v405.986c0 0.066 0 0.145 0 0.224 0 61.184 49.6 110.784 110.784 110.784 0.011 0 0.023 0 0.034 0h3.742v131.616c-0.010 0.861-0.016 1.878-0.016 2.896 0 144.778 117.366 262.144 262.144 262.144s262.144-117.366 262.144-262.144c0-1.018-0.006-2.036-0.017-3.051l0.001 0.155v-131.616h3.488c0.010 0 0.021 0 0.032 0 61.149 0 110.72-49.571 110.72-110.72 0-0.101 0-0.202 0-0.304v0.016-406.016c0-61.192-49.57-110.807-110.745-110.88h-0.007zM177.248 452.992v-406.016c0-0.010 0-0.021 0-0.032 0-33.95 27.522-61.472 61.472-61.472 0.034 0 0.068 0 0.101 0h531.483c0.097-0.001 0.212-0.001 0.327-0.001 16.898 0 32.178 6.93 43.152 18.104l0.009 0.009c11.153 11.076 18.070 26.406 18.112 43.352v405.992c-0.040 16.994-6.955 32.366-18.11 43.486l-0.002 0.002c-11.061 11.185-26.409 18.112-43.374 18.112-0.040 0-0.080 0-0.12 0h-531.482c-0.019 0-0.042 0-0.064 0-33.968 0-61.504-27.536-61.504-61.504 0-0.056 0-0.113 0-0.169v0.009zM398.048 880c-64.057-37.538-106.412-106.005-106.496-184.372v-131.628h425.952v131.616c-0.062 117.585-95.398 212.883-212.992 212.883-39.185 0-75.898-10.581-107.438-29.043l1.006 0.544zM480 130.624v66.624c-31.755 10.669-54.224 40.163-54.224 74.904 0 43.547 35.301 78.848 78.848 78.848s78.848-35.301 78.848-78.848c0-34.742-22.469-64.235-53.668-74.742l-0.556-0.162v-66.624c-0.492-13.221-11.328-23.752-24.624-23.752s-24.132 10.531-24.623 23.708l-0.001 0.045zM504.576 303.008c-17.177-0.368-30.96-14.379-30.96-31.609 0-17.461 14.155-31.616 31.616-31.616s31.616 14.155 31.616 31.616c0 17.23-13.783 31.241-30.926 31.609l-0.034 0.001z" transform="translate(0,960) scale(1,-1)" />',
			'settings': '<path d="M545.376-64.192h-66.368c-21.488 0.003-40.354 11.229-51.054 28.136l-0.146 0.248c-4.8 7.552-34.208 56.864-49.184 86.048l-53.056 21.856c-32.384-10.24-90.688-24.8-95.68-26.016-4.095-0.987-8.797-1.553-13.631-1.553-16.717 0-31.853 6.768-42.818 17.714l-47.039 46.975c-10.95 10.95-17.722 26.078-17.722 42.787 0 4.845 0.569 9.557 1.645 14.072l-0.083-0.411c2.048 8.8 16 64.416 26.016 95.68l-21.824 52.896c-30.72 15.552-81.952 46.624-86.048 49.184v0c-17.137 10.849-28.356 29.695-28.384 51.164v66.596c0.003 21.488 11.229 40.354 28.136 51.054l0.248 0.146c7.552 4.8 56.864 34.208 86.048 49.184l21.824 52.864c-10.24 32.384-24.8 90.688-26.016 95.68v0c-0.991 4.103-1.559 8.813-1.559 13.657 0 16.72 6.77 31.859 17.719 42.824l47.007 47.007c10.95 10.95 26.078 17.722 42.787 17.722 4.845 0 9.557-0.569 14.072-1.645l-0.411 0.083c8.8-2.048 64.416-16 95.68-26.016l52.896 21.696c15.552 30.72 46.624 81.952 49.184 86.048v0c10.855 17.146 29.715 28.368 51.198 28.384h66.402c21.488-0.003 40.354-11.229 51.054-28.136l0.146-0.248c4.8-7.552 34.208-56.864 49.184-86.048l52.864-21.824c32.384 10.24 90.688 24.8 95.68 26.016v0c4.077 0.975 8.759 1.534 13.57 1.534 16.733 0 31.887-6.759 42.88-17.696l-0.003 0.003 47.008-46.88c10.939-10.949 17.704-26.069 17.704-42.769 0-4.817-0.563-9.502-1.626-13.994l0.082 0.411c-2.048-8.8-16-64.416-26.016-95.68l21.824-52.864c30.72-15.552 81.952-46.624 86.048-49.184v0c17.155-10.846 28.381-29.712 28.384-51.2v0-66.4c-0.003-21.488-11.229-40.354-28.136-51.054l-0.248-0.146c-7.552-4.8-56.864-34.208-86.048-49.184l-21.44-53.056c10.24-32.384 24.8-90.688 26.016-95.68 0.987-4.095 1.553-8.797 1.553-13.631 0-16.717-6.768-31.853-17.714-42.818l-47.007-47.007c-10.964-10.945-26.1-17.713-42.817-17.713-4.834 0-9.536 0.566-14.042 1.635l0.412-0.082c-8.8 2.048-64.416 16-95.68 26.016l-52.864-21.824c-15.552-30.72-46.624-81.952-49.184-86.048v0c-10.856-17.231-29.781-28.512-51.341-28.512-0.029 0-0.058 0-0.088 0h0.005zM327.072 132.896l92.8-38.624 4.608-10.24c9.6-20.48 43.424-78.080 51.2-89.824 0.714-1.122 1.951-1.856 3.359-1.856 0.011 0 0.023 0 0.034 0h66.526c0.005 0 0.012 0 0.018 0 1.403 0 2.635 0.734 3.332 1.84l0.010 0.016c6.048 9.6 40.992 68.032 51.2 89.824l4.608 10.24 93.248 38.624 10.24-3.808c21.216-7.808 85.824-24.384 99.488-27.648v0c0.302-0.098 0.65-0.154 1.010-0.154 1.010 0 1.917 0.442 2.539 1.142l0.003 0.004 47.008 47.008c0.729 0.659 1.185 1.607 1.185 2.663 0 0.339-0.047 0.667-0.135 0.978l0.006-0.025c-2.56 10.976-19.2 77.024-27.648 99.488l-3.808 10.24 38.4 92.992 10.24 4.608c20.48 9.6 78.080 43.424 89.824 51.2 1.121 0.692 1.857 1.913 1.857 3.306 0 0.030 0 0.060-0.001 0.090v-0.004 66.432c0 0.021 0.001 0.047 0.001 0.072 0 1.388-0.736 2.604-1.84 3.279l-0.017 0.010c-9.6 6.048-68.032 40.992-89.824 51.2l-10.24 4.608-38.624 93.248 3.808 10.24c7.808 21.216 24.384 85.824 27.648 99.488 0.052 0.24 0.082 0.515 0.082 0.797 0 1.075-0.435 2.049-1.138 2.755l-46.976 47.136c-0.659 0.729-1.607 1.185-2.663 1.185-0.339 0-0.667-0.047-0.978-0.135l0.025 0.006c-10.976-2.56-76.8-19.2-99.488-27.648l-10.24-3.808-93.408 38.4-4.608 10.24c-9.6 20.48-43.424 78.080-51.2 89.824-0.692 1.121-1.913 1.857-3.306 1.857-0.030 0-0.060 0-0.090-0.001h-65.916c-0.025 0.001-0.056 0.001-0.086 0.001-1.393 0-2.615-0.736-3.297-1.84l-0.010-0.017c-6.048-9.6-40.992-68.032-51.2-89.824l-4.608-10.24-93.28-38.72-10.24 3.808c-21.216 7.808-85.824 24.384-99.488 27.648v0c-0.289 0.085-0.621 0.133-0.964 0.133-1.053 0-1.999-0.458-2.649-1.186l-47.011-47.011c-0.725-0.669-1.177-1.623-1.177-2.684 0-0.331 0.044-0.653 0.127-0.958l-0.006 0.026c2.56-10.976 19.2-77.024 27.648-99.488l3.808-10.24-38.4-93.408-10.24-4.608c-20.48-9.6-78.080-43.424-89.824-51.2-1.122-0.714-1.856-1.951-1.856-3.359 0-0.011 0-0.023 0-0.034v0.002-66.4c0-0.005 0-0.012 0-0.018 0-1.403 0.734-2.635 1.84-3.332l0.016-0.010c9.6-6.048 68.032-40.992 89.824-51.2l10.24-4.608 38.624-93.248-3.808-10.24c-7.808-21.216-24.384-85.824-27.648-99.488v0c-0.068-0.267-0.106-0.574-0.106-0.89 0-1.039 0.42-1.98 1.098-2.663v0l47.008-47.008c0.659-0.729 1.607-1.185 2.663-1.185 0.339 0 0.667 0.047 0.978 0.135l-0.025-0.006c10.976 2.56 76.8 19.2 99.488 27.648zM512.192 208.736c-0.134 0-0.292 0-0.45 0-132.354 0-239.648 107.294-239.648 239.648s107.294 239.648 239.648 239.648c132.354 0 239.648-107.294 239.648-239.648 0-66.121-26.778-125.987-70.081-169.346l0.003 0.003c-43.252-43.384-103.034-70.267-169.095-70.4h-0.025zM512.192 630.688v0c-0.047 0-0.103 0-0.16 0-100.949 0-182.784-81.835-182.784-182.784s81.835-182.784 182.784-182.784c100.949 0 182.784 81.835 182.784 182.784 0 50.474-20.459 96.17-53.536 129.248v0c-33.032 33.055-78.668 53.509-129.083 53.536h-0.005z" transform="translate(0,960) scale(1,-1)" />',
			'sign-out': '<path d="M977.28 448.288c-0.001 1.903-0.199 3.76-0.575 5.551l0.031-0.175c-0.224 0.992-0.608 1.92-0.864 2.912s-0.448 1.696-0.768 2.496c-0.585 1.312-1.184 2.414-1.855 3.466l0.063-0.106c-0.32 0.544-0.544 1.152-0.864 1.632-1.165 1.696-2.396 3.181-3.747 4.547l-196.733 196.733c-5.383 6.23-13.294 10.148-22.121 10.148-16.118 0-29.184-13.066-29.184-29.184 0-8.859 3.947-16.796 10.178-22.148l0.039-0.033 147.008-147.008h-515.008c-16.118 0-29.184-13.066-29.184-29.184s13.066-29.184 29.184-29.184v0h515.2l-147.2-146.976c-5.273-5.281-8.533-12.572-8.533-20.624 0-16.121 13.069-29.189 29.189-29.189 8.068 0 15.372 3.274 20.656 8.565v0l196.768 196.768c0.149 0.179 0.296 0.377 0.433 0.583l0.015 0.025c1.134 1.168 2.185 2.432 3.134 3.773l0.066 0.099c0.438 0.698 0.907 1.548 1.333 2.421l0.075 0.171c0.416 0.768 0.896 1.6 1.28 2.432s0.672 2.144 0.992 3.2c0.215 0.571 0.435 1.298 0.613 2.041l0.027 0.135c0.366 1.703 0.587 3.668 0.608 5.68v0.016c-0.009 0.048-0.014 0.103-0.014 0.16s0.005 0.112 0.015 0.166l-0.001-0.006zM617.312 319.456c-0.010 0-0.021 0-0.032 0-16.1 0-29.152-13.052-29.152-29.152 0-0.011 0-0.023 0-0.034v0.002-266.848c-0.018-16.111-13.073-29.166-29.182-29.184h-439.266c-16.111 0.018-29.166 13.073-29.184 29.182v849.026c0.018 16.111 13.073 29.166 29.182 29.184h439.234c16.111-0.018 29.166-13.073 29.184-29.182v-259.202c0-16.118 13.066-29.184 29.184-29.184s29.184 13.066 29.184 29.184v0 259.2c-0.036 48.339-39.213 87.516-87.548 87.552h-439.236c-0.019 0-0.041 0-0.064 0-48.366 0-87.579-39.191-87.616-87.548v-848.9c0.036-48.361 39.249-87.552 87.616-87.552 0.022 0 0.045 0 0.067 0h439.261c48.339 0.036 87.516 39.213 87.552 87.548v266.852c-0.018 16.111-13.073 29.166-29.182 29.184h-0.002z" transform="translate(0,960) scale(1,-1)" />',
			'star-empty': '<path d="M241.76 304.384l-55.264-322.496c-0.277-1.371-0.435-2.947-0.435-4.56 0-8.029 3.927-15.141 9.965-19.52l0.070-0.048c4.038-2.921 9.090-4.673 14.551-4.673 4.188 0 8.135 1.030 11.602 2.85l-0.137-0.066 289.76 152.384 289.76-152.384c3.209-1.735 7.025-2.756 11.079-2.756 0.144 0 0.288 0.001 0.431 0.004h-0.022c0.135-0.003 0.295-0.004 0.455-0.004 13.502 0 24.448 10.946 24.448 24.448 0 1.54-0.142 3.046-0.415 4.507l0.023-0.151-55.488 322.496 234.24 228.512c4.69 4.483 7.605 10.789 7.605 17.775 0 2.717-0.441 5.331-1.255 7.774l0.050-0.174c-3.089 8.772-10.639 15.235-19.855 16.717l-0.145 0.019-323.744 47.136-144.992 293.504c-4.545 7.543-12.693 12.51-22 12.51s-17.455-4.967-21.936-12.395l-0.064-0.115-144.736-293.504-324-47.136c-9.361-1.501-16.911-7.964-19.946-16.559l-0.054-0.177c-0.758-2.265-1.196-4.872-1.196-7.582 0-6.99 2.911-13.301 7.587-17.786l0.009-0.008zM365.024 575.008c8.153 1.283 14.893 6.374 18.431 13.362l0.065 0.142 128.512 260.512 128.512-260.128c3.509-7.136 10.158-12.263 18.094-13.612l0.146-0.020 287.488-41.888-207.744-202.624c-4.69-4.493-7.605-10.808-7.605-17.803 0-1.443 0.124-2.857 0.362-4.232l-0.021 0.147 48.992-286.016-256.992 135.008c-3.134 1.743-6.875 2.769-10.855 2.769-0.313 0-0.624-0.006-0.934-0.019l0.044 0.001c-4.194-0.087-8.133-1.093-11.651-2.824l0.163 0.072-256.512-135.264 48.992 286.24c0.244 1.287 0.383 2.767 0.383 4.28 0 6.942-2.936 13.199-7.634 17.596l-0.013 0.012-207.744 202.624z" transform="translate(0,960) scale(1,-1)" />',
			'star-full': '<path d="M241.76 304.32l-55.392-322.56c-0.214-1.226-0.336-2.637-0.336-4.078 0-8.21 3.969-15.493 10.093-20.035l0.067-0.048c4.055-2.904 9.115-4.644 14.583-4.644 4.109 0 7.989 0.983 11.417 2.726l-0.143-0.066 289.824 152.448 289.792-152.384c3.225-1.717 7.052-2.725 11.114-2.725 0.165 0 0.33 0.002 0.494 0.005h-0.025c0.040 0 0.088 0 0.136 0 13.591 0 24.608 11.017 24.608 24.608 0 1.481-0.131 2.932-0.382 4.341l0.022-0.149-55.392 322.56 234.4 228.48c4.562 4.49 7.388 10.731 7.388 17.633 0 12.407-9.134 22.68-21.044 24.462l-0.136 0.017-323.776 47.040-145.024 293.472c-4.536 7.588-12.708 12.591-22.048 12.591s-17.512-5.002-21.983-12.474l-0.065-0.117-144.768-293.472-324-47.040c-9.411-1.37-17.006-7.907-19.886-16.594l-0.050-0.174c-0.772-2.295-1.217-4.937-1.217-7.684 0-6.905 2.815-13.153 7.359-17.658l0.002-0.002z" transform="translate(0,960) scale(1,-1)" />',
			'star-half': '<path d="M801.76-44.576l-284.32 149.248-283.936-149.248c-3.139-1.57-6.837-2.491-10.75-2.496h-0.002c-0.089-0.001-0.195-0.001-0.301-0.001-1.976 0-3.907 0.187-5.779 0.544l0.192-0.030c-1.65-0.347-3.546-0.546-5.489-0.546-5.673 0-10.95 1.697-15.351 4.611l0.103-0.064c-6.074 4.533-9.965 11.701-9.965 19.777 0 1.492 0.133 2.953 0.387 4.372l-0.022-0.149 55.328 322.88-234.304 228.64c-4.414 4.437-7.142 10.554-7.142 17.309 0 12.316 9.071 22.513 20.896 24.275l0.134 0.016 324.192 47.136 144.8 293.504c4.193 7.73 12.246 12.89 21.505 12.89 2.149 0 4.232-0.278 6.217-0.8l-0.17 0.038c0.576 0 0.992 0.256 1.568 0.256v-0.64c6.507-1.694 11.797-5.959 14.819-11.619l0.061-0.125 144.8-293.504 323.552-47.136c9.626-0.829 17.47-7.591 19.9-16.578l0.036-0.158c0.823-2.315 1.298-4.984 1.298-7.765 0-6.766-2.815-12.875-7.338-17.219l-0.008-0.008-234.304-228.64 55.328-322.88c0.247-1.299 0.389-2.793 0.389-4.321 0-13.361-10.831-24.192-24.192-24.192-0.069 0-0.138 0-0.208 0.001h0.011c-4.334 0.063-8.428 1.023-12.127 2.702l0.191-0.078zM523.36 157.92l256.736-135.488-48.64 286.368c-0.302 1.439-0.474 3.092-0.474 4.786 0 6.712 2.712 12.79 7.099 17.199l-0.001-0.001 208 202.496-287.424 41.984c-8.076 1.22-14.768 6.221-18.304 13.11l-0.064 0.138-121.184 244.864v-674.016c1.652-0.313 3.12-0.801 4.494-1.455l-0.11 0.047z" transform="translate(0,960) scale(1,-1)" />',
			'subtract': '<path d="M460.64 544h-460.64v-173.44h1024v173.44h-563.36z" transform="translate(0,960) scale(1,-1)" />',
			'tiktok': '<path d="M963.168 703.68c-0.155 0-0.339-0.001-0.524-0.001-58.628 0-112.688 19.554-156.016 52.496l0.636-0.463c-49.632 37.633-84.966 91.86-97.793 154.299l-0.287 1.669c-3.007 14.457-4.805 31.131-4.959 48.198l-0.001 0.122h-167.36v-456.864l-0.192-250.24c0-0.082 0-0.178 0-0.274 0-83.718-67.866-151.584-151.584-151.584s-151.584 67.866-151.584 151.584c0 83.718 67.866 151.584 151.584 151.584 17.089 0 33.518-2.828 48.843-8.041l-1.068 0.315v169.76c-14.49 2.261-31.202 3.552-48.216 3.552-0.003 0-0.006 0-0.008 0v0c-0.341 0.001-0.744 0.002-1.148 0.002-95.222 0-180.748-41.512-239.468-107.426l-0.28-0.32c-49.496-55.291-79.754-128.704-79.754-209.185 0-87.707 35.936-167.022 93.888-224.022l0.043-0.042c9.268-9.156 19.118-17.789 29.465-25.813l0.743-0.555c53.486-41.443 121.535-66.434 195.421-66.434 0.384 0 0.768 0.001 1.151 0.002h-0.060c0.002 0 0.005 0 0.008 0 17.014 0 33.726 1.291 50.044 3.781l-1.828-0.229c70.246 10.599 131.591 42.71 178.549 89.3l-0.021-0.020c57.794 56.675 93.688 135.499 93.92 222.708v0.044l-0.896 373.696c70.748-54.952 160.817-88.096 258.628-88.096 0.201 0 0.402 0 0.603 0h-0.031v166.496s-0.448 0-0.48 0z" transform="translate(0,960) scale(1,-1)" />',
			'triangle-down': '<path d="M2.784 818.88c-1.73-3.301-2.748-7.211-2.752-11.359v-0.001c0.008-5.16 1.623-9.941 4.372-13.87l-0.052 0.078 487.2-707.2c4.457-6.408 11.785-10.55 20.080-10.55s15.623 4.142 20.027 10.47l0.053 0.080 488 707.2c2.737 3.894 4.374 8.733 4.374 13.955 0 13.502-10.946 24.448-24.448 24.448-0.143 0-0.285-0.001-0.428-0.004h-974.827c-0.004 0-0.008 0-0.012 0-9.339 0-17.449-5.264-21.524-12.987l-0.064-0.133z" transform="translate(0,960) scale(1,-1)" />',
			'triangle-left': '<path d="M870.816 957.216c-3.301 1.73-7.211 2.748-11.359 2.752h-0.001c-5.16-0.008-9.941-1.623-13.87-4.372l0.078 0.052-707.2-487.2c-6.408-4.457-10.55-11.785-10.55-20.080s4.142-15.623 10.47-20.027l0.080-0.053 707.2-488c3.894-2.737 8.733-4.374 13.955-4.374 13.502 0 24.448 10.946 24.448 24.448 0 0.143-0.001 0.285-0.004 0.428v-0.021 974.848c0 0.004 0 0.008 0 0.012 0 9.339-5.264 17.449-12.987 21.524l-0.133 0.064z" transform="translate(0,960) scale(1,-1)" />',
			'triangle-right': '<path d="M141.12-61.216c3.301-1.73 7.211-2.748 11.359-2.752h0.001c5.16 0.008 9.941 1.623 13.87 4.372l-0.078-0.052 707.2 487.2c6.408 4.457 10.55 11.785 10.55 20.080s-4.142 15.623-10.47 20.027l-0.080 0.053-707.2 488c-3.894 2.737-8.733 4.374-13.955 4.374-13.502 0-24.448-10.946-24.448-24.448 0-0.143 0.001-0.285 0.004-0.428v0.021-974.848c0-0.004 0-0.008 0-0.012 0-9.339 5.264-17.449 12.987-21.524l0.133-0.064z" transform="translate(0,960) scale(1,-1)" />',
			'triangle-up': '<path d="M1021.216 89.184c1.73 3.301 2.748 7.211 2.752 11.359v0.001c-0.008 5.16-1.623 9.941-4.372 13.87l0.052-0.078-487.2 707.2c-4.457 6.408-11.785 10.55-20.080 10.55s-15.623-4.142-20.027-10.47l-0.053-0.080-488-707.2c-2.737-3.894-4.374-8.733-4.374-13.955 0-13.502 10.946-24.448 24.448-24.448 0.143 0 0.285 0.001 0.428 0.004h974.827c0.004 0 0.008 0 0.012 0 9.339 0 17.449 5.264 21.524 12.987l0.064 0.133z" transform="translate(0,960) scale(1,-1)" />',
			'truck': '<path d="M749.376 212.992h-344.992c-9.584-46.592-50.164-81.165-98.857-81.376h-0.023c-49.019 0.108-89.941 34.642-99.878 80.702l-0.122 0.674h-8.864c-36.379 0.109-65.834 29.598-65.888 65.979v105.253h-108.8c-6.113 0.081-11.622 2.598-15.615 6.623l-0.001 0.001c-3.902 3.953-6.333 9.366-6.4 15.347v0.013c0 0.029 0 0.062 0 0.096 0 12.088 9.8 21.888 21.888 21.888 0.045 0 0.090 0 0.135 0h255.993c11.793-0.464 21.177-10.136 21.177-22s-9.384-21.536-21.135-21.999l-0.042-0.001h-103.36v-105.248c0.018-12.152 9.864-21.998 22.014-22.016h9.89c11.119 44.772 50.961 77.431 98.432 77.431s87.313-32.659 98.285-76.734l0.147-0.697h264.64v412.992c0 0.038 0 0.083 0 0.128 0 12.018-9.742 21.76-21.76 21.76-0.045 0-0.090 0-0.135 0h-449.497c-12.101-0.018-21.911-9.795-21.984-21.881v-38.407h103.36c11.793-0.464 21.177-10.136 21.177-22s-9.384-21.536-21.135-21.999l-0.042-0.001h-256c-11.793 0.464-21.177 10.136-21.177 22s9.384 21.536 21.135 21.999l0.042 0.001h108.8v38.4c0.054 36.386 29.509 65.875 65.878 65.984h449.514c36.393-0.018 65.888-29.525 65.888-65.92 0-0.034 0-0.068 0-0.101v0.005-47.264h130.752c32.747-0.232 61.271-18.096 76.571-44.563l0.229-0.429 55.008-99.872c27.69-3.507 48.947-26.71 49.375-54.964l0.001-0.044v-155.136c0-0.038 0-0.084 0-0.129 0-30.168-24.456-54.624-54.624-54.624-0.135 0-0.27 0-0.405 0.001h-20.715c-9.672-46.753-50.51-81.396-99.44-81.396s-89.768 34.643-99.326 80.739l-0.114 0.657zM247.264 232.864c0-0.048 0-0.104 0-0.16 0-32.183 26.089-58.272 58.272-58.272s58.272 26.089 58.272 58.272c0 32.183-26.089 58.272-58.272 58.272-0.011 0-0.022 0-0.034 0h0.002c-32.106-0.036-58.131-26.017-58.24-58.102v-0.010zM807.264 274.976c-10.645-10.532-17.238-25.143-17.238-41.294 0-32.077 26.003-58.080 58.080-58.080 0.446 0 0.892 0.005 1.336 0.015l-0.066-0.001c0.019 0 0.042 0 0.064 0 31.582 0 57.184 25.602 57.184 57.184 0 0.022 0 0.045 0 0.067v-0.003c0.004 0.244 0.006 0.531 0.006 0.819 0 23.906-14.395 44.449-34.99 53.435l-0.376 0.146c-6.622 2.934-14.346 4.641-22.469 4.641-0.145 0-0.289-0.001-0.434-0.002h0.022c-0.083 0-0.182 0.001-0.281 0.001-15.985 0-30.463-6.454-40.97-16.899l0.003 0.003zM947.264 256.96h21.888c0.076-0.002 0.166-0.003 0.256-0.003 2.983 0 5.68 1.226 7.614 3.201l0.002 0.002c2.009 1.932 3.282 4.618 3.36 7.602v155.15c0.026 0.277 0.041 0.6 0.041 0.925 0 2.865-1.166 5.458-3.049 7.33v0c-1.945 1.731-4.523 2.789-7.348 2.789-0.32 0-0.636-0.014-0.949-0.040l0.041 0.003h-256.992v-176.864h38.4c11.341 44.89 51.251 77.627 98.851 77.888h0.029c47.397-0.266 87.048-33.109 97.715-77.262l0.141-0.69zM712.128 477.6h212.128l-42.88 78.112c-7.547 13.745-21.892 22.925-38.388 23.008h-130.764zM89.12 486.464c-11.758 0.463-21.114 10.107-21.114 21.936s9.356 21.473 21.072 21.935l0.042 0.001h256c0.25 0.010 0.543 0.016 0.838 0.016 12.124 0 21.952-9.828 21.952-21.952s-9.828-21.952-21.952-21.952c-0.295 0-0.588 0.006-0.88 0.017l0.042-0.001z" transform="translate(0,960) scale(1,-1)" />',
			'tumblr': '<path d="M803.648-64h-171.008c-153.984 0-268.8 79.232-268.8 268.8v303.552h-139.968v164.352c128.801 35.422 222.438 149.973 225.817 286.919l0.007 0.377h160v-260.64h186.592v-191.008h-186.56v-264.32c0-79.232 40-106.624 103.648-106.624h90.272z" transform="translate(0,960) scale(1,-1)" />',
			'twitter-x': '<path d="M596.32 526.4l372.992 433.6h-88.384l-323.872-376.48-258.688 376.48h-298.368l391.168-569.312-391.168-454.688h88.384l342.048 397.568 273.184-397.568h298.368l-405.696 590.4zM475.264 385.6l-355.008 507.872h135.744l624.96-893.952h-135.744l-269.984 386.144z" transform="translate(0,960) scale(1,-1)" />',
			'twitter': '<path d="M322.016 31.936c386.432 0 597.76 320 597.76 597.76 0 9.088 0 18.144-0.608 27.168 41.276 30.083 76.060 66.119 103.869 107.257l0.963 1.511c-35.14-16.007-75.904-27.647-118.653-32.856l-2.019-0.2c43.418 26.317 76.064 66.691 91.926 114.702l0.426 1.49c-38.401-23.192-83.094-40.887-130.704-50.55l-2.704-0.458c-38.449 40.805-92.849 66.212-153.184 66.212-116.148 0-210.304-94.156-210.304-210.304 0-16.855 1.983-33.247 5.728-48.955l-0.288 1.431c-174.997 9.077-328.916 92.232-432.148 218.456l-0.844 1.064c-17.677-30.217-28.114-66.532-28.114-105.285 0-72.622 36.653-136.682 92.469-174.692l0.733-0.471c-35.172 1.075-67.875 10.696-96.397 26.844l1.037-0.54v-2.656c0.276-101.231 71.869-185.66 167.17-205.71l1.374-0.242c-16.554-4.695-35.567-7.395-55.209-7.395-14.021 0-27.721 1.375-40.972 3.999l1.333-0.22c27.772-84.052 104.786-143.985 196.066-145.884l0.222-0.004c-70.974-56.174-161.787-90.112-260.526-90.112-0.141 0-0.283 0-0.424 0h0.022c-17.667 0.037-35.036 1.141-52.093 3.249l2.077-0.209c90.82-59.077 201.934-94.208 321.254-94.208 0.268 0 0.536 0 0.804 0.001h-0.042z" transform="translate(0,960) scale(1,-1)" />',
			'user': '<path d="M1021.312-64.032h-68.288c-18.254 229.921-209.33 409.585-442.368 409.585s-424.113-179.663-442.269-408.032l-0.099-1.552h-68.288c18.279 267.704 239.917 477.936 510.656 477.936s492.377-210.232 510.569-476.354l0.087-1.582zM271.744 721.088c0 0.051 0 0.112 0 0.173 0 132.071 107.065 239.136 239.136 239.136s239.136-107.065 239.136-239.136c0-132.071-107.065-239.136-239.136-239.136-66.048 0-125.842 26.776-169.119 70.066l-0.001 0.001c-43.229 43.227-69.978 102.934-70.016 168.888v0.008zM340.032 721.088v0c0-0.019 0-0.041 0-0.064 0-94.268 76.42-170.688 170.688-170.688s170.688 76.42 170.688 170.688c0 94.268-76.42 170.688-170.688 170.688v0c-94.246 0-170.651-76.383-170.688-170.62v-0.004z" transform="translate(0,960) scale(1,-1)" />',
			'vimeo': '<path d="M874.528 895.776c-141.984 5.152-237.92-76.256-288.512-242.944 22.234 10.489 48.275 16.686 75.746 16.864h0.062c52 0 75.008-29.728 68.864-88.832-12.495-59.567-36.44-112.086-69.571-157.473l0.803 1.153q-64.576-102.72-96.64-102.784c-64.928 0-103.968 310.784-117.216 395.648q-27.584 176.96-147.2 165.408c-72.992-6.944-200.608-138.624-300.864-227.872l48.16-62.944c23.060 19.413 49.537 35.841 78.203 48.144l2.053 0.784c79.84 0 118.4-271.648 180.48-473.6 41.6-111.488 91.488-167.264 151.584-167.264q144.896 0 353.696 274.528 201.92 262.848 208.8 414.080l0.544 0.416c5.728 135.040-43.552 204.16-149.024 206.752z" transform="translate(0,960) scale(1,-1)" />',
			'wallet': '<path d="M617.856 894.72l-315.648-104.064c-0.096 0.014-0.207 0.021-0.32 0.021s-0.224-0.008-0.333-0.023l0.013 0.001h-210.432c-0.773 0.023-1.682 0.037-2.594 0.037-24.532 0-46.807-9.659-63.232-25.381l0.033 0.032c-15.708-16.404-25.378-38.7-25.378-63.255 0-0.881 0.012-1.759 0.037-2.634l-0.003 0.129v-578.656c-0.021-0.731-0.033-1.592-0.033-2.455 0-24.55 9.67-46.842 25.408-63.274l-0.031 0.033c16.408-15.727 38.717-25.41 63.288-25.41 0.88 0 1.758 0.012 2.632 0.037l-0.129-0.003h802.24c0.786-0.045 1.705-0.071 2.631-0.071 27.111 0 49.088 21.977 49.088 49.088 0 0.925-0.026 1.845-0.076 2.757l0.006-0.127v158.784h27.328c0.787-0.045 1.709-0.071 2.636-0.071 27.111 0 49.088 21.977 49.088 49.088 0 0.959-0.028 1.912-0.082 2.858l0.006-0.131v157.728c0.045 0.786 0.071 1.705 0.071 2.631 0 27.111-21.977 49.088-49.088 49.088-0.925 0-1.845-0.026-2.757-0.076l0.127 0.006c-13.988 0-25.328-11.34-25.328-25.328s11.34-25.328 25.328-25.328v0c2.944 0 2.4-0.512 1.44 0.512s-0.512 1.44-0.512-1.44v-157.792c0-2.944-0.512-2.4 0.512-1.44s1.44 0.512-1.44 0.512h-210.432c-2.944 0-2.496 0.544-1.504-0.416s0.512-1.536 0.512 1.344v131.52c0 2.88 0.512 2.304-0.512 1.344s-1.408-0.416 1.504-0.416h157.792c13.914 0.161 25.151 11.398 25.312 25.297v157.807c0.045 0.786 0.071 1.705 0.071 2.631 0 27.111-21.977 49.088-49.088 49.088-0.925 0-1.845-0.026-2.757-0.076l0.127 0.006h-802.24c-0.761-0.051-1.649-0.080-2.544-0.080-22.356 0-40.48 18.124-40.48 40.48s18.124 40.48 40.48 40.48c0.895 0 1.783-0.029 2.664-0.086l-0.12 0.006h57.6l-7.392-2.432c-10.923-2.966-18.825-12.794-18.825-24.467 0-13.979 11.333-25.312 25.312-25.312 3.356 0 6.56 0.653 9.49 1.839l-0.17-0.061 476.8 157.12c10.18 3.456 17.374 12.928 17.374 24.080 0 14.014-11.36 25.374-25.374 25.374-2.862 0-5.613-0.474-8.179-1.347l0.179 0.053zM730.752 854.144l-382.784-116.384c-10.477-3.366-17.927-13.024-17.927-24.423 0-2.563 0.377-5.039 1.078-7.374l-0.047 0.181c3.362-10.408 12.934-17.817 24.248-17.888h0.008c2.554 0.007 5.021 0.369 7.358 1.039l-0.19-0.047h0.32l359.264 109.248 31.552-93.152c3.497-10.087 12.918-17.2 24-17.2 13.997 0 25.344 11.347 25.344 25.344 0 2.915-0.492 5.715-1.398 8.322l0.054-0.178-14.432 42.432-8.896 26.24-16 47.584c-3.627 10.016-13.057 17.043-24.127 17.043-2.578 0-5.067-0.381-7.414-1.090l0.181 0.047zM50.784 618.112c11.799-5.879 25.673-9.402 40.35-9.599l0.066-0.001h802.272c2.944 0 2.4-0.512 1.44 0.512s-0.512 1.44-0.512-1.44v-132.512h-132.448c-0.747 0.041-1.621 0.064-2.5 0.064-27.128 0-49.12-21.992-49.12-49.12 0-0.912 0.025-1.817 0.074-2.717l-0.005 0.125v-131.392c-0.044-0.776-0.069-1.684-0.069-2.598 0-27.128 21.992-49.12 49.12-49.12 0.925 0 1.843 0.026 2.756 0.076l-0.127-0.006h132.32v-158.88c0-2.944-0.512-2.4 0.512-1.44s1.44 0.512-1.44 0.512h-802.304c-1.136-0.125-2.454-0.196-3.789-0.196-20.306 0-36.768 16.462-36.768 36.768 0 1.365 0.074 2.713 0.219 4.040l-0.015-0.164zM853.984 396.192c-21.208 0-38.4-17.192-38.4-38.4s17.192-38.4 38.4-38.4c21.208 0 38.4 17.192 38.4 38.4v0c-0.18 21.118-17.251 38.189-38.351 38.368h-0.017z" transform="translate(0,960) scale(1,-1)" />',
			'warning': '<path d="M511.904 582.688c-0.009 0-0.021 0-0.032 0-21.703 0-39.296-17.593-39.296-39.296 0-0.011 0-0.023 0-0.034v0.002-157.312c0-21.729 17.615-39.344 39.344-39.344s39.344 17.615 39.344 39.344v0 157.312c-0.018 21.713-17.615 39.31-39.326 39.328h-0.002zM551.2 228.736c0.010-0.334 0.016-0.727 0.016-1.122 0-21.72-17.608-39.328-39.328-39.328s-39.328 17.608-39.328 39.328c0 0.394 0.006 0.788 0.017 1.179l-0.001-0.057c-0.010 0.334-0.016 0.727-0.016 1.122 0 21.72 17.608 39.328 39.328 39.328s39.328-17.608 39.328-39.328c0-0.394-0.006-0.788-0.017-1.179l0.001 0.057zM1005.728 210.048l-403.648 605.6c-19.672 29.321-52.692 48.361-90.16 48.361s-70.488-19.040-89.914-47.972l-0.246-0.389-403.488-605.536c-11.394-16.867-18.189-37.656-18.189-60.032 0-59.717 48.396-108.131 108.106-108.16h807.651c0.005 0 0.010 0 0.016 0 59.7 0 108.096 48.396 108.096 108.096 0 22.391-6.808 43.192-18.467 60.446l0.244-0.382zM960.192 129.824l-1.088-2.816c-8.479-15.614-24.749-26.039-43.455-26.048h-807.393c-27.085 0.058-49.019 22.027-49.019 49.12 0 10.135 3.070 19.554 8.33 27.376l-0.111-0.176 403.648 605.472c8.938 13.191 23.854 21.746 40.768 21.746s31.83-8.555 40.658-21.574l0.11-0.172 403.776-605.408c5.124-7.63 8.179-17.024 8.179-27.131 0-7.393-1.634-14.404-4.561-20.692l0.126 0.302z" transform="translate(0,960) scale(1,-1)" />',
			'youtube': '<path d="M512.032 83.296c-3.2 0-321.088 0.256-400 21.408-44.23 12.134-78.362 46.266-90.285 89.597l-0.211 0.899c-13.591 74.081-21.363 159.333-21.363 246.4s7.772 172.317 22.66 255.097l-1.297-8.697c12.151 44.237 46.271 78.379 89.595 90.348l0.901 0.212c79.072 21.12 396.8 21.344 400 21.344s320.992-0.224 400-21.344c44.218-12.193 78.333-46.33 90.284-89.659l0.212-0.901c13.611-74.083 21.394-159.332 21.394-246.4s-7.784-172.317-22.693-255.091l1.298 8.691c-12.134-44.23-46.266-78.362-89.597-90.285l-0.899-0.211c-79.008-21.184-396.8-21.408-400-21.408zM409.632 595.296v0-307.2l266.016 153.6-265.984 153.6z" transform="translate(0,960) scale(1,-1)" />',
			'zoom-in': '<path d="M9.888-54.112c-6.111 6.153-9.888 14.631-9.888 23.991 0 0.048 0 0.096 0 0.144v-0.007c-0.003 0.166-0.005 0.362-0.005 0.558 0 9.228 3.785 17.573 9.888 23.565l0.005 0.005 291.616 292.128c-60.394 71.033-97.127 163.815-97.127 265.177 0 226.746 183.814 410.56 410.56 410.56s410.56-183.814 410.56-410.56c0-226.746-183.814-410.56-410.56-410.56-101.362 0-194.145 36.732-265.763 97.612l0.585-0.485-291.616-292.128c-6.172-6.112-14.667-9.888-24.044-9.888-0.030 0-0.059 0-0.089 0h0.005c-0.080-0.001-0.174-0.001-0.268-0.001-9.319 0-17.755 3.779-23.859 9.889v0zM273.024 550.528c0-0.019 0-0.042 0-0.064 0-188.501 152.811-341.312 341.312-341.312s341.312 152.811 341.312 341.312c0 188.501-152.811 341.312-341.312 341.312-0.023 0-0.045 0-0.068 0h0.004c-188.415-0.255-341.080-152.953-341.28-341.357v-0.019zM585.024 357.888v153.248h-153.376v57.248h153.376v153.248h57.376v-153.248h152.992v-57.248h-152.992v-153.248z" transform="translate(0,960) scale(1,-1)" />',
			'zoom-out': '<path d="M9.888-54.112c-6.112 6.172-9.888 14.667-9.888 24.044 0 0.030 0 0.059 0 0.089v-0.005c-0.001 0.080-0.001 0.174-0.001 0.268 0 9.319 3.779 17.755 9.889 23.859v0l291.616 292c-60.394 71.033-97.127 163.815-97.127 265.177 0 226.746 183.814 410.56 410.56 410.56s410.56-183.814 410.56-410.56c0-226.746-183.814-410.56-410.56-410.56-101.362 0-194.145 36.732-265.763 97.612l0.585-0.485-291.616-292c-6.182-6.167-14.706-9.988-24.123-10.016h-0.005c-0.026 0-0.058 0-0.089 0-9.399 0-17.903 3.83-24.037 10.014l-0.002 0.002zM273.024 550.528c0-0.038 0-0.083 0-0.128 0-188.537 152.839-341.376 341.376-341.376s341.376 152.839 341.376 341.376c0 188.537-152.839 341.376-341.376 341.376-0.045 0-0.090 0-0.135 0h0.007c-188.37-0.309-340.989-152.939-341.28-341.284v-0.028zM642.4 511.168h-210.624v57.248h363.616v-57.248z" transform="translate(0,960) scale(1,-1)" />',
		};
	}

	styleResourceCodes = ['mmx-base', 'mmx-icons'];

	constructor() {
		super();
		this.makeComponent();
	}

	render() {
		const name = this.getName();
		const size = this.getPropValue('size');

		return /*html*/`
			<svg class="mmx-icon" part="icon" xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">
				${this.getIconSvg(name)}
			</svg>
		`;
	}

	styles() {
		return /*css*/`
			:host {
				line-height: 1;
				vertical-align: middle;
			}

			svg {
				fill: ${this.getFill()};
			}
		`;
	}

	getName() {
		return this.getPropValue('name') ?? this.textContent.trim();
	}

	getIconSvg(name = '') {
		return name in this.constructor.icons ? this.constructor.icons[name] : '';
	}

	getFill() {
		const color = this.getPropValue('color');
		const computedStyle = window.getComputedStyle(this);

		if (!color) {
			return computedStyle.getPropertyValue('color');
		}

		if (color.indexOf('--') === 0) {
			return `var(${color})`;
		}

		return color;
	}
};

if (!customElements.get('mmx-icon')){
	customElements.define('mmx-icon', MMX_Icon);
}

/* mmx-bundle-component: mmx-accordion */
window.MMX_Accordion ??= class MMX_Accordion extends MMX_Element {
	static get props() {
		return {
		};
	}

	styleResourceCodes = ['mmx-accordion'];
	renderUniquely = true;

	constructor() {
		super();
		this.makeComponent();
		this.bindRevealElement();
	}

	render() {
		return /*html*/`
			<div part="wrapper" class="mmx-accordion">
				<slot part="title" name="title"></slot>
				<slot part="details" name="details"></slot>
			</div>
		`;
	}

	#details() {
		return this.querySelectorAll('details[slot="details"]');
	}

	afterRender(){
		this.#bindEvents();
	}

	#bindEvents() {
		this.addEventListener('toggle', (e) => {
			this.#onToggle(e);
		}, {capture: true});
	}

	#onToggle(e) {
		if (e.target.getAttribute('name')?.length) {
			this.#normalizeNamedToggleEvent(e);
		}
	}

	#normalizeNamedToggleEvent(e) {
		if (!e.target.open) {
			return;
		}

		this.#details().forEach(detail => {
			if (detail === e.target) {
				return;
			}

			detail.open = false;
		});
	}

	revealElement(element) {
		const details = MMX.closestElement('details', element);

		if (!details) {
			return;
		}

		details.open = true;
	}
};

if (!customElements.get('mmx-accordion')) {
	customElements.define('mmx-accordion', MMX_Accordion);
}

/* mmx-bundle-component: mmx-button */
/**
 * MMX / BUTTON
 */

window.MMX_Button ??= class MMX_Button extends MMX_Element {

	static get props() {
		return {
			style: {
				options: ['primary', 'secondary', 'display-link', 'primary-link', 'secondary-link', 'dark-primary', 'dark-secondary', 'dark-display-link', 'dark-primary-link', 'dark-secondary-link', 'pill', 'close'],
				default: 'primary'
			},
			size: {
				options: ['xs', 's', 'm', 'l'],
				default: 'm'
			},
			theme: {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'theme-class': {
				allowAny: true,
				default: ''
			},
			width: {
				options: ['auto', 'full'],
				default: 'auto'
			},
			type: {
				options: ['submit', 'reset', 'button', 'link'],
				default: '' // Default can be either `button` or `link` and is determined in getType()
			},
			shape: {
				options: ['normal', 'round'],
				default: 'normal'
			}
		};
	}

	styleResourceCodes = ['mmx-base', 'mmx-button', 'mm-theme-styles'];
	hideOnEmpty = true;

	constructor() {
		super();
		this.makeComponent();
	}

	render() {
		const tag = this.getTag();
		const theme = this.getPropValue('theme');

		if (theme) {
			return this.#renderTheme({tag});
		}

		return /*html*/`
			<${tag} class="mmx-button ${this.getStyleClass()} mmx-button__size--${this.getPropValue('size')} mmx-button__width--${this.getPropValue('width')} mmx-button__shape--${this.getPropValue('shape')} ${this.darkClass()}" ${this.inheritAttrs()} part="button" data-mmx-button>
				<slot></slot>
			</${tag}>
		`;
	}

	#renderTheme({tag} = {}) {
		const theme_class = this.getPropValue('theme-class');

		return /*html*/`
			${this.#renderThemeStylesheet()}
			<${tag} class="mmx-theme-button mmx-theme-button__width--${this.getPropValue('width')} ${MMX.encodeEntities(theme_class)}" ${this.inheritAttrs()} data-mmx-button>
				<slot></slot>
			</${tag}>
		`;
	}

	#renderThemeStylesheet() {
		const theme_stylesheet = this.querySelector(':scope > template[data-theme-stylesheet]');
		let variable_override_css = '';
		let variable_override_styles = new Array();

		if (getComputedStyle(this).getPropertyValue('--mmx-theme-button__height')?.length)			variable_override_styles.push('height: var(--mmx-theme-button__height, auto) !important;');
		if (getComputedStyle(this).getPropertyValue('--mmx-theme-button__line-height')?.length)		variable_override_styles.push('line-height: var(--mmx-theme-button__line-height, auto) !important;');
		if (getComputedStyle(this).getPropertyValue('--mmx-theme-button__padding-bottom')?.length)	variable_override_styles.push('padding-bottom: var(--mmx-theme-button__padding-bottom, auto) !important;');
		if (getComputedStyle(this).getPropertyValue('--mmx-theme-button__padding-top')?.length)		variable_override_styles.push('padding-top: var(--mmx-theme-button__padding-top, auto) !important;');

		if (variable_override_styles.length) {
			variable_override_css = /*html*/`
				.mmx-theme-button {
					${variable_override_styles.join('\n')}
				}
			`;
		}

		if (!theme_stylesheet && !variable_override_css.length) {
			return '';
		}

		return /*html*/`
			<style type="text/css">
				${theme_stylesheet?.content?.textContent ?? ''}
				${variable_override_css}
			</style>
		`;
	}

	afterRender() {
		var type, button, listener;

		if (!(button = this.getButton())) {
			return;
		}

		for (type in this.#listeners) {
			if (!this.#listeners.hasOwnProperty(type)) {
				continue;
			}

			for (listener of this.#listeners[type]) {
				button.addEventListener(type, listener.listener, listener.options);
			}
		}

		switch (this.getType()) {
			case 'submit'	: button.addEventListener('click', MMX_Button.eventSubmitClick, false);	break;
			case 'reset'	: button.addEventListener('click', MMX_Button.eventResetClick, false);	break;
		}
	}

	static eventSubmitClick(e) {
		const form = MMX.closestElement('form', this);

		if (form) {
			form.addEventListener('submit', MMX_Button.eventSubmitClickForm, false);
			if (form.reportValidity()) {
				form.dispatchEvent(new Event('submit', { cancelable: true }));
			}
		}
	}

	static eventSubmitClickForm(e) {
		if (!e.defaultPrevented) {
			this.submit();
		}

		this.removeEventListener('submit', MMX_Button.eventSubmitClickForm, false);
	}

	static eventResetClick(e) {
		const form = MMX.closestElement('form', this);

		if (form) {
			form.addEventListener('reset', MMX_Button.eventResetClickForm, false);
			form.dispatchEvent(new Event('reset'));
		}
	}

	static eventResetClickForm(e) {
		if (!e.defaultPrevented) {
			this.reset();
		}

		this.removeEventListener('reset', MMX_Button.eventResetClickForm, false);
	}

	getStyleClass() {
		const style = this.getPropValue('style');
		let result = `mmx-button__${style}`;

		if ( style.indexOf('close') > -1 ) {
			result += ' mmx-button__close';
		} else if ( style.indexOf('pill') > -1 ) {
			result += ' mmx-button__pill';
		} else if ( style.indexOf('link') > -1 ) {
			result += ' mmx-button__link';
		} else {
			result += ' mmx-button__button';
		}

		return result;
	}

	getButton() {
		return this.shadowRoot.querySelector('[data-mmx-button]');
	}

	getTag() {
		return this.hasAttribute('href') ? 'a' : 'button';
	}

	getType() {
		switch (this.getPropValue('type')) {
			case 'submit'	: return 'submit';
			case 'reset'	: return 'reset';
			case 'button'	: return 'button';
			case 'link'		: return 'link';
			default: {
				if (this.hasAttribute('href')) {
					return 'link';
				}

				return 'button';
			}
		}
	}

	darkClass() {
		return this.isDark() ? 'mmx-theme--dark' : '';
	}

	isDark() {
		return this.hasAttribute('data-dark') || this.getPropValue('style').indexOf('dark') === 0;
	}

	//
	// Attributes
	//

	static get observedAttributes() {
		return ['disabled', ...this.propsToAttributeNames];
	}

	attributeChanged(name, oldValue, newValue) {
		var button;

		if (name === 'disabled') {
			if (button = this.getButton()) {
				if (MMX.getBooleanAttribute(this, 'disabled')) {
					this.classList.add('disabled');
					button.disabled = true;
				}
				else {
					this.classList.remove('disabled');
					button.disabled = false;
				}
			}
		}
	}

	get disabled()			{ return MMX.getBooleanAttribute(this, 'disabled'); }
	set disabled(disabled)	{ MMX.setBooleanAttribute(this, 'disabled', disabled); }

	//
	// Listeners
	//

	#listeners = new Object();

	addButtonEventListener(type, listener, options) {
		var button;

		if (!Array.isArray(this.#listeners[type])) {
			this.#listeners[type] = new Array();
		}

		if (this.#listeners[type].find(search_listener => search_listener.listener === listener && JSON.stringify(search_listener.options) === JSON.stringify(options))) {
			return;
		}

		this.#listeners[type].push({listener: listener, options: options});

		if (button = this.getButton()) {
			button.addEventListener(type, listener, options);
		}
	}

	removeButtonEventListener(type, listener, options) {
		var index, button;

		if (!Array.isArray(this.#listeners[type])) {
			return;
		}

		if ((index = this.#listeners[type].findIndex(search_listener => search_listener.listener === listener && JSON.stringify(search_listener.options) === JSON.stringify(options))) === -1) {
			return;
		}

		this.#listeners[type].splice(index, 1);

		if (button = this.getButton()) {
			button.removeEventListener(type, listener, options);
		}
	}
};

if (!customElements.get('mmx-button')){
	customElements.define('mmx-button', MMX_Button);
}

/* mmx-bundle-component: mmx-dialog */
/**
 * MMX / DIALOG
 */

window.MMX_Dialog ??= class MMX_Dialog extends MMX_Element {
	static get props() {
		return {
			'max-width': {
				allowAny: true,
				default: 'var(--mmx-site-wrapper-width)'
			}
		};
	}

	styleResourceCodes = ['mmx-base', 'mmx-dialog'];
	renderUniquely = true;

	constructor() {
		super();
		this.makeComponent();
	}

	// Render
	render() {
		return /*html*/`
			<button part="trigger" type="button" title="Open Modal">
				<slot name="trigger"></slot>
			</button>
			<dialog part="dialog">
				<mmx-button
					part="dialog-close"
					data-style="close"
					data-size="xs"
					title="Close Dialog"
				>
					<mmx-icon part="dialog-close-icon">cross</mmx-icon>
				</mmx-button>
				<div part="dialog-header">
					<slot name="header"></slot>
				</div>
				<div part="dialog-content">
					<slot name="content"></slot>
				</div>
			</dialog>
		`;
	}

	styles() {
		const maxWidth = this.getPropValue('max-width');

		if (MMX.valueIsEmpty(maxWidth)) {
			return '';
		}

		return /*css*/`
			:host {
				--mmx-dialog__max-width: ${maxWidth};
			}
		`;
	}

	afterRender() {
		this.#bindEvents();
	}

	// Elements
	#trigger() {
		return this.shadowRoot.querySelector('[part~="trigger"]');
	}

	#dialog() {
		return this.shadowRoot.querySelector('[part~="dialog"]');
	}

	#dialogClose() {
		return this.shadowRoot.querySelector('[part~="dialog-close"]');
	}

	// Events
	#bindEvents() {
		this.#trigger().addEventListener('click', (e) => {
			this.#onTriggerClick(e);
		});

		this.#dialogClose().addEventListener('click', (e) => {
			this.#onDialogCloseClick(e);
		});

		this.#dialog().addEventListener('close', (e) => {
			this.#onDialogClose(e);
		});
	}

	#onTriggerClick() {
		this.showModal();
	}

	#onDialogCloseClick() {
		this.close();
	}

	#onDialogClose() {
		this.dispatchEvent(new Event('close'));
	}

	// Public Methods
	get open() {
		return this.#dialog().open;
	}

	show() {
		return this.#dialog().show();
	}

	showModal() {
		return this.#dialog().showModal();
	}

	close() {
		return this.#dialog().close();
	}
};

if (!customElements.get('mmx-dialog')){
	customElements.define('mmx-dialog', MMX_Dialog);
}

/* mmx-bundle-component: mmx-forms */
window.MMX_FormValidator ??= class MMX_FormValidator {
	// Properties
	#forms;
	#formSelector = '[data-mmx-form-validator]';
	#fieldSelector = '.mmx-form-field';
	#invalidClass = 'mmx-form-field--error';
	#validClass = 'mmx-form-field--success';
	#fieldDescriptionClass = 'mmx-form-field-description';
	#fieldErrorMessageClass = 'mmx-form-field-error-message';
	#validityStates = ['valueMissing', 'badInput', 'typeMismatch', 'tooShort', 'tooLong', 'rangeUnderflow', 'rangeOverflow', 'stepMismatch', 'patternMismatch', 'customError', 'valid'];
	#root = document;

	// Instance Methods
	static autoInit() {
		document.addEventListener('DOMContentLoaded', () => {
			new MMX_FormValidator();
		});
	}

	constructor(options = {}) {
		this.#formSelector = typeof options?.formSelector === 'string' ? options.formSelector : this.#formSelector;
		this.#fieldSelector = typeof options?.fieldSelector === 'string' ? options.fieldSelector : this.#fieldSelector;
		this.#invalidClass = typeof options?.invalidClass === 'string' ? options.invalidClass : this.#invalidClass;
		this.#validClass = typeof options?.validClass === 'string' ? options.validClass : this.#validClass;
		this.#fieldDescriptionClass = typeof options?.fieldDescriptionClass === 'string' ? options.fieldDescriptionClass : this.#fieldDescriptionClass;
		this.#validityStates = Array.isArray(options?.validityStates) ? options.validityStates : this.#validityStates;
		this.#root = options?.root ?? this.#root;

		this.#init();
	}

	#init() {
		this.#forms = this.#root.querySelectorAll(this.#formSelector);

		this.#forms?.forEach(form => {
			this.#bindEvents(form);
			this.#displayInitialErrors(form);
		});
	}

	// Events
	#bindEvents(form) {
		form.addEventListener('input', (e) => {
			this.#onInput(e);
		}, {capture: true});

		form.addEventListener('change', (e) => {
			this.#onChange(e);
		}, {capture: true});

		form.addEventListener('blur', (e) => {
			this.#onBlur(e);
		}, {capture: true});

		form.addEventListener('submit', (e) => {
			this.#onSubmit(e);
		}, {capture: true});
	}

	#onInput(e) {
		this.#setElementValidIfValid(e.target);
	}

	#onChange(e) {
		this.#setElementValidIfValid(e.target);
	}

	#onBlur(e) {
		this.#validateElement(e.target);
	}

	#onSubmit(e) {
		const elementsAreValid = this.#validateElements(this.#getFormElements(e?.target), {reportValidity: true});
		if (!elementsAreValid) {
			e.preventDefault();
		}
	}

	// Validation
	#setElementValidIfValid(element) {
		if (!this.#isElementValid(element)) {
			return;
		}

		this.#setElementValid(element);
	}

	#getFormElements(form) {
		// form.elements includes form-associated custom elements
		return form.elements;
	}

	#displayInitialErrors(form) {
		Array.from(this.#getFormElements(form)).forEach(element => {
			const field = this.#findElementField(element);

			if (!field) {
				return;
			}

			if (field?.classList.contains(this.#invalidClass)) {
				this.#validateElement(element);
			}
		});
	}

	#validateElements(elements, options) {
		return Array.from(elements).every(element => {
			return this.#validateElement(element, options);
		});
	}

	#validateElement(element, options) {
		if (this.#isElementValid(element)) {
			this.#setElementValid(element);
			return true;
		} else {
			this.#setElementInvalid(element, options);
			return false;
		}
	}

	#isElementValid(element) {
		return element?.validity?.valid === true;
	}

	#setElementValid(element) {
		const field = this.#findElementField(element);

		if (!field) {
			return;
		}

		field.classList.remove(this.#invalidClass);
		field.classList.add(this.#validClass);

		this.#removeFieldErrorMessage(field);
	}

	#getFieldErrorMessage(field) {
		return field.querySelector(`.${this.#fieldErrorMessageClass}`);
	}

	#removeFieldErrorMessage(field) {
		this.#getFieldErrorMessage(field)?.remove?.();
	}

	#setElementInvalid(element, {reportValidity = false} = {}) {
		const field = this.#findElementField(element);

		if (!field) {
			return;
		}

		field.classList.remove(this.#validClass);
		field.classList.add(this.#invalidClass);

		this.#addFieldErrorMessage({field, element});

		if (reportValidity) {
			element.reportValidity();
		}
	}

	#addFieldErrorMessage({field, element}) {
		const validationMessage = this.#getElementValidationMessage(element);
		const fieldErrorMessage = this.#getFieldErrorMessage(field);

		if (!fieldErrorMessage) {
			this.#insertFieldErrorMessage(field, validationMessage);
		} else {
			fieldErrorMessage.innerHTML = validationMessage;
		}
	}

	#insertFieldErrorMessage(field, message) {
		const fieldErrorMessage = this.#createFieldErrorMessage(message);
		const fieldDescription = this.#getFieldDescription(field);

		if (fieldDescription) {
			fieldDescription.insertAdjacentElement('beforebegin', fieldErrorMessage);
		} else {
			field.append(fieldErrorMessage);
		}
	}

	#createFieldErrorMessage(message) {
		return MMX.createElement({
			type: 'div',
			attributes: {
				class: this.#fieldErrorMessageClass
			},
			content: message
		});
	}

	#getFieldDescription(field) {
		return field.querySelector(`.${this.#fieldDescriptionClass}`);
	}

	#getElementValidationMessage(element) {
		const currentState = this.#validityStates.find(state => {
			return element.validity?.[state];
		});

		return /*html*/`<mmx-icon data-name="error"></mmx-icon> ${element.dataset[currentState] ?? element.validationMessage}`;
	}

	#findElementField(element) {
		return element?.closest?.(this.#fieldSelector);
	}
};

MMX_FormValidator.autoInit();

window.MMX_FormInputAutoHeight ??= class MMX_FormInputAutoHeight {
	#inputs;
	#selector = '[data-mmx-form-input-auto-height]';

	static autoInit() {
		document.addEventListener('DOMContentLoaded', () => {
			new MMX_FormInputAutoHeight();
		});
	}

	constructor(options = {}) {
		this.#selector = typeof options?.selector === 'string' ? options.selector : this.#selector;

		this.#init();
	}

	#init() {
		this.#inputs = document.querySelectorAll(this.#selector);

		this.#inputs?.forEach(input => {
			this.#updateInput(input);
			this.#bindEvents(input);
		});
	}

	// Events
	#bindEvents(input) {
		input.addEventListener('input', (e) => {
			this.#onInput(e);
		});

		window.addEventListener('resize', () => {
			this.#debouncedOnResize();
		});
	}

	#onInput(e) {
		this.#updateInput(e.target);
	}

	#debouncedOnResize = MMX.debounce(() => {
		this.#updateInputs();
	}, 100);

	// Input Sizing
	#updateInputs() {
		this.#inputs.forEach(input => {
			this.#updateInput(input);
		});
	}

	#updateInput(input) {
		input.style.height = null;
		const inputStyle = getComputedStyle(input);
		input.style.height = (input.scrollHeight + parseFloat(inputStyle.borderTopWidth) + parseFloat(inputStyle.borderBottomWidth))  + 'px';
	}
};

MMX_FormInputAutoHeight.autoInit();

window.MMX_FormInputRange ??= class MMX_FormInputRange extends MMX_Element {
	static formAssociated = true;

	static get props () {
		return {
			name: {
				allowAny: true,
				default: ''
			},
			min: {
				allowAny: true,
				isNumeric: true,
				default: 0
			},
			max: {
				allowAny: true,
				isNumeric: true,
				default: 0
			},
			step: {
				allowAny: true,
				isNumeric: true,
				default: 1
			},
			high: {
				allowAny: true,
				isNumeric: true,
				default: 0
			},
			low: {
				allowAny: true,
				isNumeric: true,
				default: 0
			},
			label: {
				allowAny: true,
				default: 'to'
			},
			formatter: {
				allowAny: true
			},
			'format-rounding': {
				isBoolean: true,
				default: true
			}
		};
	}

	constructor() {
		super();
		this.makeComponent();
		this.#setFormValue();
		this.#bindComponentEvents();
	}

	styleResourceCodes = ['mmx-base', 'mmx-forms'];
	renderUniquely = true;

	render() {
		const min = this.min;
		const max = this.max;
		const step = this.getPropValue('step');
		const low = this.getPropValue('low') || min;
		const high = this.getPropValue('high') || max;

		return /*html*/`
			<div
				class="mmx-form-input-range"
				part="wrapper"
			>
				<div part="slider" class="mmx-form-input-range__slider">
					<div part="track" class="mmx-form-input-range__track">
						<div part="slider-background" class="mmx-form-input-range__slider-background"></div>
						<div part="slider-selection" class="mmx-form-input-range__slider-selection"></div>
						<button id="slider-low" title="Low" part="slider-button slider-low" type="button" class="mmx-form-input-range__slider-button mmx-form-input-range__slider-low"></button>
						<button id="slider-high" title="High" part="slider-button slider-high" type="button" class="mmx-form-input-range__slider-button mmx-form-input-range__slider-high"></button>
					</div>
				</div>
				<div part="controls" class="mmx-form-input-range__controls">
					<input
						type="number"
						id="input-low"
						part="input input-low"
						class="mmx-form-input-range__input mmx-form-input-range__input-low mmx-form-input"
						step="${MMX.encodeEntities(step)}"
						min="${MMX.encodeEntities(min)}"
						max="${MMX.encodeEntities(max)}"
						value="${MMX.encodeEntities(low)}"
					/>
					<label
						for="input-low"
						part="input-label input-label-low"
						class="mmx-form-input-range__input-label mmx-form-input-range__input-label-low"
					>
						${MMX.encodeEntities(this.#formatValue(low))}
					</label>
					<div
						part="input input-label"
						class="mmx-form-input-range__label"
					>
						${MMX.encodeEntities(this.getPropValue('label'))}
					</div>
					<input
						type="number"
						id="input-high"
						part="input input-high"
						class="mmx-form-input-range__input mmx-form-input-range__input-high mmx-form-input"
						step="${MMX.encodeEntities(step)}"
						min="${MMX.encodeEntities(min)}"
						max="${MMX.encodeEntities(max)}"
						value="${MMX.encodeEntities(high)}"
					/>
					<label
						for="input-high"
						part="input-label input-label-high"
						class="mmx-form-input-range__input-label mmx-form-input-range__input-label-high"
					>
						${MMX.encodeEntities(this.#formatValue(high))}
					</label>
				</div>
			</div>
		`;
	}

	afterRender() {
		this.#setFormValue();
		this.#updateSlider();
		this.#bindEvents();
	}

	// Events
	#bindComponentEvents() {
		window.addEventListener('mousemove', (e) => this.#onPointerMoveWindow(e));
		window.addEventListener('touchmove', (e) => this.#onPointerMoveWindow(e));
		window.addEventListener('pointerup', () => this.#onPointerUpWindow());
	}

	#bindEvents() {
		this.addEventListener('input', (e) => {
			this.#onInput(e);
		});

		this.#inputLow().addEventListener('change', () => this.#onChangeInput());
		this.#inputHigh().addEventListener('change', () => this.#onChangeInput());

		this.#sliderLow().addEventListener('pointerdown', (e) => this.#onPointerDownSliderButton(e));
		this.#sliderHigh().addEventListener('pointerdown', (e) => this.#onPointerDownSliderButton(e));
	}

	// Events: Slider
	#activeSlider;

	#onPointerUpWindow() {
		this.#activeSlider = undefined;
	}

	#onPointerMoveWindow(e) {
		const isClicking = e instanceof MouseEvent ? e.buttons === 1 : true;

		if (isClicking && this.#activeSlider instanceof HTMLElement) {
			this.#onPointerMoveSliderButton(e);
		}
	}

	#onPointerDownSliderButton(e) {
		this.#activeSlider = e.target;
	}

	#onPointerMoveSliderButton(e) {
		const sliderRect = this.#slider().getBoundingClientRect();
		const pointerX = e.touches?.[0]?.clientX ?? e.clientX;

		const state = this.#getStateOfRange({
			min: sliderRect.left,
			max: sliderRect.left + sliderRect.width,
			low: pointerX,
			high: pointerX
		});

		const button = this.#activeSlider;

		// Determine Value: #updateSlider positions the button from the clamped value
		const value = parseInt(((state.relativeLow / state.range) * (this.max - this.min) + this.min));

		if (button.id === 'slider-low') {
			this.low = value;
		}
		else if (button.id === 'slider-high') {
			this.high = value;
		}
	}

	#onInput() {
		this.#setFormValue();
		this.#updateSlider();
	}

	#onChangeInput() {
		const low = this.low;
		const high = this.high;

		if (low > high) {
			this.low = high;
			this.high = low;
		}
	}

	// Public Values
	#setFormValue() {
		this.#setValidity();
		const formData = new FormData();
		formData.append(this.name, this.value);
		this.setFormValue(formData);
	}

	#setValidity() {
		if (this.#inputLow()?.validity?.valid === false) {
			this.setValidity(this.#inputLow().validity, this.#inputLow().validationMessage);
			return;
		}

		if (this.#inputHigh()?.validity?.valid === false) {
			this.setValidity(this.#inputHigh().validity, this.#inputHigh().validationMessage);
			return;
		}

		this.setValidity({}, '');
	}

	get name() {
		return this.getPropValue('name');
	}

	get value() {
		const low = this.low > this.high ? this.high : this.low;
		const high = this.high < this.low ? this.low : this.high;

		return `${low}-${high}`;
	}

	get low() {
		const value = this.#inputLow()?.valueAsNumber;
		return isNaN(value) ? this.min : value;
	}

	set low(value) {
		this.#setInputValue(this.#inputLow(), Math.min(value, this.high));
	}

	get high() {
		const value = this.#inputHigh()?.valueAsNumber;
		return isNaN(value) ? this.max : value;
	}

	set high(value) {
		this.#setInputValue(this.#inputHigh(), Math.max(value, this.low));
	}

	get max() {
		return Math.max(this.getPropValue('min'), this.getPropValue('max'));
	}

	get min() {
		return Math.min(this.getPropValue('min'), this.getPropValue('max'));
	}

	#setInputValue(input, value) {
		input.value = value;

		if (input.validity.rangeOverflow || input.validity.stepMismatch) {
			input.stepDown();
		}
		else if (input.validity.rangeUnderflow) {
			input.stepUp();
		}

		const inputEvent = new Event('input', {
			bubbles: true,
			composed: true
		});

		input.dispatchEvent(inputEvent);

		return input.value;
	}

	// Inputs
	#inputLow() {
		return this.shadowRoot.querySelector('[part~="input-low"]');
	}

	#inputHigh() {
		return this.shadowRoot.querySelector('[part~="input-high"]');
	}

	// Input Label
	#inputLabelLow() {
		return this.shadowRoot.querySelector('[part~="input-label-low"]');
	}

	#inputLabelHigh() {
		return this.shadowRoot.querySelector('[part~="input-label-high"]');
	}

	// Slider
	#slider() {
		return this.shadowRoot.querySelector('[part~="slider"]');
	}

	#sliderLow() {
		return this.shadowRoot.querySelector('[part~="slider-low"]');
	}

	#sliderHigh() {
		return this.shadowRoot.querySelector('[part~="slider-high"]');
	}

	#sliderSelection() {
		return this.shadowRoot.querySelector('[part~="slider-selection"]');
	}

	#createPercent(numerator, denominator) {
		return `${(numerator / denominator) * 100}%`;
	}

	#getStateOfRange ({low = 0, high = 0, min = 0, max = 0} = {}) {
		let actualLow = low > high ? high : low;
		let actualHigh = high < low ? low : high;

		if (actualLow < min) {
			actualLow = min;
		}

		if (actualHigh > max) {
			actualHigh = max;
		}

		const range = max - min;
		const relativeLow = actualLow - min;
		const relativeHigh =  actualHigh - min;

		return {
			low: actualLow,
			high: actualHigh,
			min,
			max,
			range,
			relativeLow,
			relativeHigh,
		};
	}

	#updateSlider() {
		const state = this.#getStateOfRange(this);

		// Slider Buttons
		this.#sliderLow().style.left = this.#createPercent(state.relativeLow, state.range);
		this.#sliderHigh().style.left = this.#createPercent(state.relativeHigh, state.range);

		// Selection
		this.#sliderSelection().style.left = this.#createPercent(state.relativeLow, state.range);
		this.#sliderSelection().style.right = this.#createPercent(state.range - state.relativeHigh, state.range);

		// Label Text
		this.#inputLabelLow().innerHTML = this.#formatValue(this.low);
		this.#inputLabelHigh().innerHTML = this.#formatValue(this.high);
	}

	#formatValue(value = '') {
		return window[this.getPropValue('formatter')]?.(value, this.getPropValue('format-rounding')) ?? value;
	}
};

if (!customElements.get('mmx-form-input-range')) {
	customElements.define('mmx-form-input-range', MMX_FormInputRange);
}

window.MMX_FormInputQuantity ??= class MMX_FormInputQuantity extends MMX_Element {
	static formAssociated = true;

	static get props () {
		return {
			name: {
				allowAny: true,
				default: ''
			},
			value: {
				allowAny: true,
				isNumeric: true,
				default: 1
			},
			min: {
				allowAny: true,
				isNumeric: true,
				default: 1
			},
			max: {
				allowAny: true,
				isNumeric: true
			},
			step: {
				allowAny: true,
				isNumeric: true,
				default: 1
			},
			size: {
				options: ['xs', 's', 'm', 'l'],
				default: 'm'
			}
		};
	}

	constructor() {
		super();
		this.makeComponent();
		this.#setFormValue();
	}

	styleResourceCodes = ['mmx-base', 'mmx-forms'];
	renderUniquely = true;

	render() {
		const min = this.getPropValue('min');
		const max = this.getPropValue('max');
		const step = this.getPropValue('step');
		const value = this.getPropValue('value');
		const disabled = this.disabled ? 'disabled' : '';
		const required = this.required ? 'required' : '';

		return /*html*/`
			<div
				class="mmx-form-input-quantity mmx-form-input-quantity__size--${this.getPropValue('size')}"
				part="wrapper"
			>
				<button
					type="button"
					id="decrease"
					part="button decrease"
					class="mmx-form-input-quantity__control mmx-form-input-quantity__button"
					title="Decrease Quantity"
					${disabled}
				>
					<mmx-icon data-name="subtract"></mmx-icon>
				</button>
				<input
					type="number"
					id="quantity"
					part="input quantity"
					class="mmx-form-input-quantity__control mmx-form-input-quantity__input"
					aria-label="Quantity Amount"
					step="${MMX.encodeEntities(step)}"
					min="${MMX.encodeEntities(min)}"
					max="${MMX.encodeEntities(max)}"
					value="${MMX.encodeEntities(value)}"
					${disabled}
					${required}
				/>
				<button
					type="button"
					id="increase"
					part="button increase"
					class="mmx-form-input-quantity__control mmx-form-input-quantity__button"
					title="Increase Quantity"
					${disabled}
				>
					<mmx-icon data-name="add"></mmx-icon>
				</button>
			</div>
		`;
	}

	afterRender() {
		this.#handleChanges();
		this.#bindEvents();
	}

	#handleChanges() {
		this.#setFormValue();
		this.#updateButtons();
	}

	// Elements
	#inputQuantity() {
		return this.shadowRoot.querySelector('[part~="quantity"]');
	}

	#increaseButton() {
		return this.shadowRoot.querySelector('[part~="increase"]');
	}

	#decreaseButton() {
		return this.shadowRoot.querySelector('[part~="decrease"]');
	}

	// Events
	#bindEvents() {
		this.addEventListener('input', (e) => {
			this.#onInput(e);
		});

		this.#increaseButton().addEventListener('click', () => {
			this.#increaseQuantity();
		});

		this.#decreaseButton().addEventListener('click', () => {
			this.#decreaseQuantity();
		});
	}

	#onInput() {
		this.#handleChanges();
	}

	// Public Values
	#setFormValue() {
		this.#setValidity();
		const formData = new FormData();
		formData.append(this.name, this.value);
		this.setFormValue(formData);
	}

	#setValidity() {
		if (this.#inputQuantity()?.validity?.valid === false) {
			this.setValidity(this.#inputQuantity().validity, this.#inputQuantity().validationMessage);
			return;
		}

		this.setValidity({}, '');
	}

	get name() {
		return this.getPropValue('name');
	}

	get disabled() {
		return this.hasAttribute('disabled');
	}

	set disabled(disabled) {
		disabled = Boolean(disabled);

		if (disabled) {
			this.setAttribute('disabled', '');
		}
		else {
			this.removeAttribute('disabled');
		}

		this.#updateButtons();
		this.#inputQuantity().disabled = disabled;
	}

	get required() {
		return this.hasAttribute('required');
	}

	get max() {
		return this.getPropValue('max');
	}

	get min() {
		return this.getPropValue('min');
	}

	get value() {
		return this.#inputQuantity()?.value ?? '';
	}

	get valueAsNumber() {
		return this.#inputQuantity()?.valueAsNumber;
	}

	set value(value) {
		const inputQuantity = this.#inputQuantity();

		inputQuantity.value = value;

		if (isNaN(inputQuantity.valueAsNumber) || inputQuantity.validity.quantityOverflow || inputQuantity.validity.stepMismatch) {
			inputQuantity.stepDown();
		}
		else if (inputQuantity.validity.quantityUnderflow) {
			inputQuantity.stepUp();
		}

		this.#dispatchInputEvent();
	}

	// Methods
	#dispatchInputEvent() {
		const inputEvent = new Event('input', {
			bubbles: true,
			composed: true
		});

		this.#inputQuantity().dispatchEvent(inputEvent);
	}

	#increaseQuantity() {
		this.#inputQuantity().stepUp();
		this.#dispatchInputEvent();
	}

	#decreaseQuantity() {
		this.#inputQuantity().stepDown();
		this.#dispatchInputEvent();
	}

	#updateButtons() {
		this.#decreaseButton().disabled = this.disabled || Number(this.value) === Number(this.min);
		this.#increaseButton().disabled = this.disabled || Number(this.value) === Number(this.max);
	}
};

if (!customElements.get('mmx-form-input-quantity')) {
	customElements.define('mmx-form-input-quantity', MMX_FormInputQuantity);
}

window.MMX_Combobox ??= class MMX_Combobox extends MMX_Element {
	#value = '';
	#dispatchedValue = '';
	#option = {};
	#options = [];
	static formAssociated = true;

	static get props () {
		return {
			name: {
				allowAny: true,
				default: ''
			},
			label: {
				allowAny: true,
				default: 'Please select an option'
			},
			value: {
				allowAny: true,
				default: ''
			},
			size: {
				options: ['xs', 's', 'm', 'l'],
				default: 'm'
			},
			minimal: {
				isBoolean: true,
				default: false
			},
			options: {
				isObject: true,
				isJson: true,
				options: [
					'script',
					'innerHTML'
				],
				default: null
			}
		};
	}

	constructor() {
		super();
		this.makeComponent();
		this.#bindEvents();
		this.#setOptions();
		this.#setValue(this.getPropValue('value'));
		this.#dispatchedValue = this.#value;
	}

	styleResourceCodes = ['mmx-base', 'mmx-forms'];
	renderUniquely = true;

	// Render Methods
	render() {
		const value = this.#value;
		const label = this.getPropValue('label');
		const disabled = this.disabled ? 'disabled' : '';
		const minimal = this.getPropValue('minimal') === true ? 'minimal' : 'regular';

		return /*html*/`
			<div
				id="wrapper"
				part="wrapper"
				class="mmx-combobox"
			>
				<div
					id="select"
					part="select"
					class="mmx-combobox__select mmx-form-select mmx-form-input--${minimal}"
					${disabled}
				>
					<button
						id="select-button"
						part="select-button input"
						class="mmx-combobox__select-button mmx-form-select__dropdown"
						popovertarget="popover"
						type="button"
						${disabled}
					>
						${MMX.encodeEntities(this.#getSelectButtonLabel())}
					</button>
				</div>
				<div
					id="popover"
					part="popover"
					class="mmx-combobox__popover"
					popover
				>
					<input
						id="search"
						part="search input"
						role="combobox"
						class="mmx-combobox__search mmx-form-input"
						type="search"
						aria-controls="listbox"
						aria-haspopup="listbox"
						aria-autocomplete="list"
						aria-expanded="true"
						aria-label="${MMX.encodeEntities(label)}"
						value="${MMX.encodeEntities(value)}"
						autocomplete="off"
						autofocus
					/>
					<button
						id="hide-popover"
						part="hide-popover input"
						class="mmx-combobox__hide-popover mmx-form-select__picker-icon"
						type="button"
						popovertarget="popover"
						popovertargetaction="hide"
						title="Close options"
						tabindex="-1"
					>
					</button>
					<ul
						id="listbox"
						part="listbox"
						role="listbox"
						class="mmx-combobox__listbox"
						tabindex="-1"
					>
						${this.#renderListBoxOptions()}
					</ul>
				</div>
			</div>
		`;
	}

	#getSelectButtonLabel() {
		return this.#value.length ? this.#value : this.getPropValue('label');
	}

	#renderListBoxOptions() {
		return this.#renderListBoxOptionLabel() + this.#options.map(option => {
			return this.#renderListBoxOption(option);
		}).join('');
	}

	#renderListBoxOptionLabel() {
		if (this.#search()?.value?.length) {
			return '';
		}

		return /*html*/`
			<li
				part="option"
				role="option"
				class="mmx-combobox__option mmx-combobox__option--label"
				aria-selected="false"
				disabled
			>
				${MMX.encodeEntities(this.getPropValue('label'))}
			</li>
		`;
	}

	#renderListBoxOption(option = {}) {
		const match = this.#determineOptionMatch(option);
		const ariaSelected = match?.CEQ === true ? true : false;
		const searchIsActiveElement = this.shadowRoot.activeElement === this.#search();
		const hidden = searchIsActiveElement && match?.CIN === false ? 'hidden' : '';

		return /*html*/`
			<li
				id="option-${MMX.encodeEntities(option.index)}"
				data-option-index="${MMX.encodeEntities(option.index)}"
				part="option"
				role="option"
				class="mmx-combobox__option"
				aria-selected="${ariaSelected}"
				${hidden}
			>
				${MMX.encodeEntities(option.prompt)}
			</li>
		`;
	}

	afterRender() {
		this.#setFormValue();
		this.#bindRenderEvents();
		this.#updatePopoverLocation();
	}

	#updateListBox() {
		if (!this.#listBox()) {
			return;
		}

		this.#listBox().innerHTML = this.#renderListBoxOptions();
		this.#bindListBoxOptionEvents();
		this.#scrollOptionIntoView();
	}

	// Attributes
	static get observedAttributes() {
		return ['disabled', 'required', ...this.propsToAttributeNames];
	}

	// Elements
	#select() {
		return this.shadowRoot.getElementById('select');
	}

	#selectButton() {
		return this.shadowRoot.getElementById('select-button');
	}

	#popover() {
		return this.shadowRoot.getElementById('popover');
	}

	#search() {
		return this.shadowRoot.getElementById('search');
	}

	#listBox() {
		return this.shadowRoot.getElementById('listbox');
	}

	#listBoxOptions() {
		return this.shadowRoot.querySelectorAll('[part~="option"]');
	}

	#selectedListBoxOption() {
		return this.shadowRoot.querySelector('[part~="option"][aria-selected="true"]');
	}

	#availableListBoxOptions() {
		return this.shadowRoot.querySelectorAll('[part~="option"]:not([hidden], [disabled])');
	}

	// Events
	#bindEvents() {
		this.addEventListener('focus', e => {
			this.#onFocus(e);
		});

		this.addEventListener('blur', e => {
			this.#onBlur(e);
		});

		this.addEventListener('keydown', e => {
			this.#onKeyDown(e);
		});
	}

	#bindRenderEvents() {
		this.#search().addEventListener('keyup', e => {
			this.#onSearchKeyUp(e);
		});

		this.#search().addEventListener('input', e => {
			this.#onSearchInput(e);
		});

		this.#bindListBoxOptionEvents();
		this.#bindAnchorPositionPolyfill();
	}

	#bindListBoxOptionEvents() {
		this.#listBoxOptions()?.forEach(option => {
			option.addEventListener('click', e => {
				this.#onOptionClick({option, e});
			});
		});
	}

	#onSearchKeyUp(e) {
		if (e.key === 'Enter') {
			this.#onSearchKeyUpEnter();
		}
	}

	#onSearchKeyUpEnter() {
		const option = this.#selectedListBoxOption();

		if (!(option instanceof HTMLElement)) {
			return;
		}

		this.#setValueFromListBoxOption(option);
	}

	#onSearchInput(e) {
		if (e.key === 'Enter') {
			return;
		}

		this.#updateListBox();
		this.#setValue(this.#search().value);
	}

	#onFocus(e) {
		this.showPopover();
	}

	#onBlur(e) {
		this.hidePopover();

		if (this.#search().value !== this.#dispatchedValue) {
			this.#dispatchEvents();
		}
	}

	#onOptionClick({option, e}) {
		this.#setValueFromListBoxOption(option);
	}

	#onKeyDown(e) {
		const activeElement = e.target.shadowRoot.activeElement;
		const isOption = activeElement.part.contains('option');
		const isSearch = activeElement.id === 'search';
		const isSelectButton = activeElement.id === 'select-button';

		switch(e.key) {
			case 'ArrowDown':
				if (isOption || isSearch) {
					this.#onSearchKeyDownArrowDown(e);
				}
				else if (isSelectButton) {
					this.#onSelectButtonKeyDown(e);
				}
				break;
			case 'ArrowUp':
				if (isOption || isSearch) {
					this.#onSearchKeyDownArrowUp(e);
				}
				else if (isSelectButton) {
					this.#onSelectButtonKeyDown(e);
				}
				break;
			case 'Escape':
				if (isSearch) {
					this.#onSearchKeyDownEscape(e);
				}
				break;
		}
	}

	#onSelectButtonKeyDown(e) {
		this.showPopover();
		this.#search().focus();
	}

	#onSearchKeyDownArrowDown(e) {
		e.preventDefault();
		this.#selectNextListBoxOption();
	}

	#onSearchKeyDownArrowUp(e) {
		e.preventDefault();
		this.#selectPreviousListBoxOption();
	}

	#onSearchKeyDownEscape(e) {
		this.#setValue('');
		this.#selectButton().focus();
	}

	// UI Interaction Methods
	#selectNextListBoxOption() {
		this.#moveSelectedListBoxOption(1);
	}

	#selectPreviousListBoxOption() {
		this.#moveSelectedListBoxOption(-1);
	}

	#moveSelectedListBoxOption(amount = 1) {
		const selectedOptionIndex = Array.from(this.#availableListBoxOptions()).indexOf(this.#selectedListBoxOption());
		const availableListBoxOptionsLength = this.#availableListBoxOptions()?.length ?? 0;

		let newIndex = selectedOptionIndex + MMX.coerceNumber(amount, 1);

		if (newIndex > availableListBoxOptionsLength - 1) {
			newIndex = 0;
		} else if (newIndex < 0) {
			newIndex = availableListBoxOptionsLength - 1;
		}

		this.#selectListBoxOption(this.#availableListBoxOptions()?.[newIndex]);
	}

	#selectListBoxOption(option) {
		if (!(option instanceof HTMLElement)) {
			this.#setActiveDescendant(null);
			return;
		}

		const selectedOption = this.#selectedListBoxOption();

		if (selectedOption) {
			selectedOption.ariaSelected = false;
		}

		option.ariaSelected = true;
		this.#setActiveDescendant(option);
		this.#scrollOptionIntoView(option);
	}

	#scrollOptionIntoView(option = this.#availableListBoxOptions()?.[0]) {
		option?.scrollIntoView?.({block: 'nearest'});
	}

	#setActiveDescendant(option) {
		if (!(option instanceof HTMLElement)) {
			this.#search().removeAttribute('aria-activedescendant');
			return;
		}

		this.#search().setAttribute('aria-activedescendant', option.id);
	}

	#setValueFromListBoxOption(listBoxOption) {
		this.#selectListBoxOption(listBoxOption);
		const option = this.#getOptionFromListBoxOption(listBoxOption);
		this.#setValue(option?.prompt);
		this.hidePopover();
		this.#selectButton().focus();
		this.#dispatchEvents();
	}

	#getOptionFromListBoxOption(listBoxOption) {
		const optionIndex = this.#getListBoxOptionIndex(listBoxOption);
		return this.#options[optionIndex];
	}

	#getListBoxOptionIndex(option) {
		return MMX.coerceNumber(option?.dataset?.optionIndex, -1);
	}

	// Value Methods
	get value() {
		return this.#value;
	}

	set value(value) {
		this.#setValue(value);
	}

	#setValue(value) {
		this.#value = MMX.coerceString(value);
		this.#option = this.#findOptionByPrompt(this.#value);

		if (this.#search()) {
			this.#search().value = this.#value;
		}

		if (this.#selectButton()) {
			this.#selectButton().textContent = this.#getSelectButtonLabel();
		}

		this.#updateListBox();
		this.#setFormValue();
	}

	#dispatchEvents() {
		this.#dispatchedValue = this.#value;

		const eventOptions = {
			bubbles: true,
			composed: true
		};

		this.dispatchEvent(new Event('input', eventOptions));
		this.dispatchEvent(new Event('change', eventOptions));
	}

	// Option Methods
	get selectedOption() {
		return this.#option;
	}

	setOptions(options = []) {
		this.#setOptions(options);
		this.#setValue(this.#value);
		this.#updateListBox();
	}

	#setOptions(options = this.getPropValue('options')) {
		options = Array.isArray(options) ? options : [];
		let index = 0;

		this.#options = options.reduce((options, option) => {
			if (typeof option === 'string') {
				options.push({
					prompt: option,
					value: option,
					index: index++
				});
			}
			else if (typeof option === 'object' && option !== null) {
				const prompt = MMX.coerceString(option.prompt);
				const value = MMX.coerceString(option.value ?? prompt);

				options.push({
					prompt,
					value,
					index: index++
				});
			}

			return options;
		}, []);
	}

	#determineOptionMatch(option = {}) {
		if (!this.value) {
			return null;
		}

		const result = {
			value: {
				CIN: this.#determineValueCIN(option.value, this.value),
				CEQ: this.#determineValueCEQ(option.value, this.value)
			},
			prompt: {
				CIN: this.#determineValueCIN(option.prompt, this.value),
				CEQ: this.#determineValueCEQ(option.prompt, this.value)
			}
		};

		result.CIN = result.value.CIN || result.prompt.CIN;
		result.CEQ = result.value.CEQ || result.prompt.CEQ;

		return result;
	}

	#determineValueCIN(haystack = '', needle = '') {
		return haystack.toLowerCase().includes(needle.toLowerCase());
	}

	#determineValueCEQ(a = '', b = '') {
		return a.toLowerCase() === b.toLowerCase();
	}

	#findOptionByValue(value = '') {
		return this.#options.find(option => {
			return this.#determineValueCEQ(option.value, value);
		});
	}

	#findOptionByPrompt(prompt = '') {
		return this.#options.find(option => {
			return this.#determineValueCEQ(option.prompt, prompt);
		});
	}

	#setValueFromOption(option = {}) {
		const value = typeof option?.value === 'string' ? option.value : '';
		this.#setValue(value);
		this.#dispatchEvents();
	}

	// Form Methods
	#setFormValue() {
		this.#setValidity();
		const formData = new FormData();
		formData.append(this.name, this.value);
		this.setFormValue(formData);
	}

	#setValidity() {
		const hasValue = this.value.trim().length > 0;
		const hasOption = Boolean(this.#option);
		const isMissing = this.required && !hasValue;
		const isInvalidSelection = hasValue && !hasOption; // user typed something not in list
		const selectButton = this.#selectButton() ?? undefined;

		if (isMissing) {
			this.setValidity({ valueMissing: true }, 'Please select an option.', selectButton);
		}
		else if (isInvalidSelection) {
			this.setValidity({ customError: true }, 'Please select a valid option.', selectButton);
		}
		else {
			this.setValidity({});
		}
	}

	get name() {
		return this.getPropValue('name');
	}

	get disabled() {
		return this.hasAttribute('disabled');
	}

	set disabled(disabled) {
		disabled = Boolean(disabled);

		if (disabled) {
			this.setAttribute('disabled', '');
		}
		else {
			this.removeAttribute('disabled');
		}

		this.#select().disabled = disabled;
		this.#selectButton().disabled = disabled;
		this.#search().disabled = disabled;
	}

	get required() {
		return this.hasAttribute('required');
	}

	// Misc. Public Methods
	focus() {
		this.showPopover();
		this.#search().focus();
	}

	get selectedIndex() {
		return this.#options.findIndex(option => {
			return this.#determineValueCEQ(option.prompt, this.#value);
		});
	}

	set selectedIndex(index) {
		const option = this.#options[index];
		this.#setValueFromOption(option);
	}

	selectValue(value) {
		const option = this.#findOptionByValue(value);
		this.#setValueFromOption(option);
	}

	selectPrompt(prompt) {
		const option = this.#findOptionByPrompt(prompt);
		this.#setValueFromOption(option);
	}

	showPopover() {
		this.#selectButton().inert = true;
		this.#updatePopoverLocation();
		this.#popover()?.showPopover?.({
			source: this.#selectButton()
		});
		this.#scrollOptionIntoView(this.#selectedListBoxOption());
	}

	hidePopover() {
		this.#popover()?.hidePopover?.();
		this.#selectButton().inert = false;
	}

	// Anchor Positioning Polyfill
	#bindAnchorPositionPolyfill() {
		if (this.#supportsAnchorPositioning()) {
			return;
		}

		window.addEventListener('resize', () => {
			this.#updatePopoverLocation();
		});

		window.addEventListener('scroll', () => {
			this.#updatePopoverLocation();
		});
	}

	#supportsAnchorPositioning() {
		return [
			['anchor-name', '--mmx-combobox'],
			['justify-self', 'anchor-center'],
			['left', 'anchor(left)'],
			['position-anchor', '--mmx-combobox'],
			['top', 'anchor(top)'],
			['width', 'anchor-size(width)']
		].every(([property, value]) => {
			return CSS.supports(property, value);
		});
	}

	#updatePopoverLocation() {
		if (this.#supportsAnchorPositioning()) {
			return;
		}

		this.#positionElementToAnchor(this.#popover(), this);
	}

	#positionElementToAnchor(element, anchor, root = document.body) {
		if (!(element instanceof HTMLElement) || !(anchor instanceof HTMLElement)) {
			return;
		}

		const anchorRect = anchor.getBoundingClientRect();
		const rootRect = root.getBoundingClientRect();
		const overflowY = window.getComputedStyle(root)?.overflowY;
		const scrollFromTop = ((overflowY === 'scroll' || overflowY === 'auto') ? root.scrollTop : 0);

		element.style.position = 'absolute';
		element.style.top = ((anchorRect.top - rootRect.top) - scrollFromTop) + 'px';
		element.style.left = (anchorRect.left - rootRect.left) + 'px';
		element.style.width = (anchorRect.width) + 'px';
	}
};

if (!customElements.get('mmx-combobox')) {
	customElements.define('mmx-combobox', MMX_Combobox);
}

/* mmx-bundle-component: mmx-hero */
/**
 * MMX / HERO
 */
window.MMX_Hero ??= class MMX_Hero extends MMX_Element {

	static get props() {
		return {
			align: {
				options: [
					'left',
					'center',
					'right'
				],
				default: 'left'
			},
			'content-location': {
				options: [
					'top-left',
					'top-center',
					'top-right',
					'center-left',
					'center',
					'center-right',
					'bottom-left',
					'bottom-center',
					'bottom-right',
					'under',
					'above',
					'left',
					'right'
				],
				default: 'under'
			},
			'content-layout': {
				options: [
					'hero',
					'horizontal-banner',
					'vertical-banner',
					'text-area',
					'video'
				],
				default: 'hero'
			},
			size: {
				options: [
					// Preset Design System Sizes
					's',
					'm',
					'l',

					// Ratios
					'1/1',
					'4/3',
					'5/6',
					'16/9',

					// Dimensions i.e. [max-width]x[max-height]
					'600x500',
					'1600x900',
					'900x1600',

					// Height (max-height)
					'400px',
					'30rem',
					'50vh',

					// Size to Length of Content
					'content',

					// Auto Size To Slotted Image
					'auto'
				],
				default: 'auto',
				allowAny: true
			},
			padding: {
				options: [
					'auto',
					'none',
					's',
					'm',
					'l'
				],
				default: 'auto'
			},
			href: {
				default: null,
				allowAny: true
			},
			target: {
				default: null,
				allowAny: true
			},
			title: {
				default: null,
				allowAny: true
			},
			'aria-label': {
				default: null,
				allowAny: true
			},
			'overlay-bg': {
				options: [
					'linear-gradient',
					'radial-gradient',
					'color',
					'opacity',
					'none'
				],
				default: 'none',
				allowAny: true
			},
			'overlay-bg-opacity': {
				allowAny: true,
				default: null
			},
			'overlay-bg-angle': {
				options: [
					'0deg',
					'45deg',
					'90deg',
					'135deg',
					'180deg',
					'225deg',
					'270deg',
					'315deg'
				],
				default: '45deg',
				allowAny: true
			},
			'overlay-bg-color': {
				options: [
					'rgba(0, 0, 0, 0.5)',
					'rgba(255, 255, 255, 0.5)'
				],
				default: 'rgba(0, 0, 0, 0.5)',
				allowAny: true
			},
			'overlay-bg-to-color': {
				options: [
					'rgba(0, 0, 0, 0)',
					'rgba(255, 255, 255, 0)'
				],
				default: 'rgba(0, 0, 0, 0)',
				allowAny: true
			},
			'content-width': {
				options: [
					'auto',
					'default',
					'wide',
					'extra-wide',
					'20%',
					'30%',
					'40%',
					'50%',
					'60%',
					'70%',
					'80%'
				],
				default: 'auto',
				isPercentage: true,
				allowAny: true
			},
			'content-height': {
				options: [
					'auto',
					'50%',
					'75%',
					'100%'
				],
				default: 'auto',
				isPercentage: true,
				allowAny: true
			},
			'content-bg-color--mobile': {
				options: [
					'none',
					'white',
					'black'
				],
				default: 'none',
				allowAny: true
			},
			'content-bg-color--desktop': {
				options: [
					'none',
					'white',
					'black'
				],
				default: 'none',
				allowAny: true
			},
			'content-theme': {
				options: [
					'light',
					'dark',
					'dark--l',
					'invert'
				],
				default: 'light'
			},
			fit: {
				options: [
					'cover',
					'contain',
					'fill',
					'none',
					'scale-down'
				],
				default: 'cover'
			},
			heading: {
				allowAny: true,
				default: null
			},
			'heading-theme': {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'heading-theme-class': {
				allowAny: true,
				default: ''
			},
			'heading-style': {
				options: [
					'display-1',
					'display-2',
					'display-3',
					'title-1',
					'title-2',
					'title-3',
					'title-4',
					'subheading-l',
					'subheading-s'
				],
				default: 'title-2'
			},
			'heading-tag': {
				options: [
					'h1',
					'h2',
					'h3',
					'h4',
					'h5',
					'h6',
					'p'
				],
				default: 'p'
			},
			body: {
				allowAny: true,
				default: null
			},
			'body-theme': {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'body-theme-class': {
				allowAny: true,
				default: ''
			},
			'body-style': {
				options: [
					'paragraph-l',
					'paragraph-s',
					'paragraph-xs'
				],
				default: 'paragraph-s'
			},
			subheading: {
				allowAny: true,
				default: null
			},
			'subheading-theme': {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'subheading-theme-class': {
				allowAny: true,
				default: ''
			},
			'subheading-style': {
				options: [
					'subheading-l',
					'subheading-s'
				],
				default: 'subheading-s'
			},
			button: {
				allowAny: true,
				default: null
			},
			'button-style': {
				options: ['primary', 'secondary', 'display-link', 'primary-link', 'secondary-link', 'dark-primary', 'dark-secondary', 'dark-display-link', 'dark-primary-link', 'dark-secondary-link'],
				default: 'primary'
			},
			'button-size': {
				options: ['xs', 's', 'm', 'l'],
				default: 'm'
			},
			'button-theme': {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'button-theme-class': {
				allowAny: true,
				default: ''
			},
			'img-src': {
				allowAny: true,
				default: null
			},
			'img-alt': {
				allowAny: true,
				default: null
			},
			tag: {
				allowAny: true,
				default: 'a'
			}
		};
	}

	styleResourceCodes = ['mmx-base', 'mmx-text', 'mmx-button', 'mmx-hero'];
	renderUniquely = true;

	constructor() {
		super();
		this.makeComponent();
	}

	render() {
		const contentStyle = this.showHideContent() ? '' : 'none';
		const tag = this.getPropValue('tag');
		return /*html*/`
			<${tag}
				part="wrapper theme-${this.getPropValue('content-theme')}"
				${this.renderHref()}
				${this.renderTarget()}
				${this.renderTitle()}
				${this.renderAriaLabel()}
				class="
					mmx-hero
					mmx-hero--size-method--${this.getSizeMethod()}
					mmx-hero--size--${this.getPropValue('size')}
					mmx-hero--content-${this.contentLocationCategory()}
					mmx-hero--layout-${this.getPropValue('content-layout')}
					mmx-hero--padding-${this.getPropValue('padding')}
					${this.getContentBgClasses()}
					${this.getThemeClass()}
				"
			>
				<div part="image-container" class="mmx-hero__image-container">
					${this.renderImage()}
					<slot name="image"></slot>
				</div>
				<div part="content-bg" class="mmx-hero__content-bg mmx-hero__content-bg--${this.getPropValue('content-location')}">
					<div part="content-wrapper" class="mmx-hero__content-wrapper">
						<div part="content" class="mmx-hero__content" style="display: ${contentStyle};">
							<div part="rendered-content" class="mmx-hero__rendered-content">${this.renderContent()}</div>
							<slot name="content"></slot>
							<div class="mmx-hero__individual-content">${this.renderIndividualSlots()}</div>
						</div>
					</div>
				</div>
			</${tag}>
		`;
	}

	afterRender() {
		this.showHideContent();
		this.bindEvents();
	}

	styles() {
		return /*css*/`
			:host {
				--mmx-hero__max-width: ${this.getMaxWidth()};
				--mmx-hero__aspect-ratio: ${this.getAspectRatio()};
				--mmx-hero__content-bg-color--desktop: ${this.getPropValue('content-bg-color--desktop')};
				--mmx-hero__content-bg-color--mobile: ${this.getPropValue('content-bg-color--mobile')};
				--mmx-hero__content-height: ${this.getPropValue('content-height')};
				--mmx-hero__content-width: ${this.getContentWidth()};
				--mmx-hero__grid-template-columns: ${this.getGridTemplateColumns()};
				--mmx-hero__max-height: ${this.getMaxHeight()};
				--mmx-hero__object-fit: ${this.getPropValue('fit')};
				--mmx-hero__overlay-bg: ${this.getOverlayBg()};
				--mmx-hero__text-align: ${this.getPropValue('align')};
			}

			${this.renderResponsiveAspectRatioStyles()}
			${this.renderIframeObjectFitStyles()}
		`;
	}

	renderHref() {
		const href = this.getPropValue('href');
		return href ? `href="${MMX.encodeEntities(href)}"` : '';
	}

	renderTarget() {
		const target = this.getPropValue('target');
		return target ? `target="${MMX.encodeEntities(target)}"` : '';
	}

	renderTitle() {
		const title = this.getPropValue('title');
		return title ? `title="${MMX.encodeEntities(title)}"` : '';
	}

	renderAriaLabel() {
		const ariaLabel = this.getPropValue('aria-label');
		return ariaLabel ? `aria-label="${MMX.encodeEntities(ariaLabel)}"` : '';
	}

	slottedImage() {
		return this.querySelector(':scope > img[slot="image"], :scope > [slot="image"] > img');
	}

	shadowImage() {
		return this.shadowRoot.querySelector('img');
	}

	slottedContent() {
		return this.querySelectorAll(`:scope > [slot="content"],
									  :scope > [slot="subheading"],
									  :scope > [slot="heading"],
									  :scope > [slot="body"],
									  :scope > [slot="button"]
									`);
	}

	hasSlottedContent() {
		return this.slottedContent()?.length > 0;
	}

	renderedContent() {
		return this.shadowRoot.querySelector('.mmx-hero__rendered-content');
	}

	showHideContent() {
		const content = this.shadowRoot.querySelector('.mmx-hero__content');

		// Show Hide Content Based on Data Settings
		if (this.getAttribute('data-init') === 'script' && !MMX.isTruthy(this.data?.content?.settings?.enabled)) {
			if (content) {
				content.style.display = 'none';
			}
			return false;
		}

		// Show Hide Content Based on if Content Exists
		const hasContent = this.hasSlottedContent() || this.renderedContent()?.textContent?.trim()?.length;
		if (hasContent) {
			if (content) {
				content.style.display = '';
			}
			return true;
		}

		if (content) {
			content.style.display = 'none';
		}
		return false;
	}

	getSizeMethod() {
		const size = this.getPropValue('size');

		// Handle content size
		if (size === 'content') {
			return size;
		}

		// Handle preset sizes
		if (['s', 'm', 'l'].includes(size)) {
			return 'preset';
		}

		// Handle aspect-ratio sizes
		if (size.indexOf('/') > -1 ) {
			return 'ratio';
		}

		// Handle width & height dimensions
		const dimensions = this.getSizeDimensions();
		if (dimensions?.width > 0 && dimensions?.height > 0) {
			return 'dimensions';
		}

		// Handle height dimension (100px, 10vh, etc.)
		if (/^\d/.test(size)) {
			return 'height';
		}

		// Default return
		return 'auto';
	}

	contentLocationCategory() {
		const contentLocation = this.getPropValue('content-location');

		if (['under', 'above'].includes(contentLocation)) {
			return `is-${contentLocation}-image`;
		}

		if (['left', 'right'].includes(contentLocation)) {
			return 'is-next-to-image';
		}

		return 'is-over-image';
	}

	getThemeClass() {
		const contentTheme = this.getPropValue('content-theme');
		let themeClass = `mmx-hero--content-theme-${contentTheme}`;

		if (['dark', 'dark--l'].includes(contentTheme)) {
			themeClass += ' mmx-theme--' + contentTheme;
		}

		return themeClass;
	}

	getSizeDimensions() {
		const size = this.getPropValue('size');
		const dimensionPattern = /(\d+)x(\d+)/;

		if (!dimensionPattern.test(size)) {
			return null;
		}

		const [fullMatch, width, height] = size.match(dimensionPattern);

		return {
			height: Number(height),
			width: Number(width)
		};
	}

	getMaxWidth() {
		const dimensions = this.getSizeDimensions();
		return dimensions?.width > 0 ? dimensions.width + 'px' : 'auto';
	}

	getMaxHeight() {
		const sizeMethod = this.getSizeMethod();
		const size = this.getPropValue('size');

		if (sizeMethod === 'ratio') {
			return 'auto';
		}

		if (sizeMethod === 'dimensions') {
			const dimensions = this.getSizeDimensions();
			return dimensions?.height + 'px';
		}

		if (sizeMethod === 'height') {
			return size;
		}

		return 'auto';
	}

	getAspectRatio() {
		const sizeMethod = this.getSizeMethod();
		const size = this.getPropValue('size');

		if (sizeMethod === 'dimensions') {
			const dimensions = this.getSizeDimensions();
			return dimensions.width + '/' + dimensions.height;
		}
		else if (sizeMethod === 'ratio') {
			return size;
		}
		else if (sizeMethod === 'auto') {
			return this.getImageAspectRatio();
		}

		return 'auto';
	}

	getImageAspectRatio(image = this.data?.image?.img ?? this.slottedImageDimensions()) {
		const width = MMX.coerceNumber(image?.width);
		const height = MMX.coerceNumber(image?.height);

		if (width > 0 && height > 0) {
			return `${width} / ${height}`;
		}

		return 'auto';
	}

	slottedImageDimensions() {
		const img = this.slottedImage();

		if (!img) {
			return null;
		}

		return {
			width: img.getAttribute('width'),
			height: img.getAttribute('height')
		};
	}

	getOverlayBg() {
		const overlayBg = this.getPropValue('overlay-bg');
		if (overlayBg === 'none' ) {
			return 'none';
		}
		else if (overlayBg === 'opacity' ) {
			const opacity = this.getPropValue('overlay-bg-opacity') / 100 || 0;
			return `rgba(0, 0, 0, ${opacity})`;
		}
		else if (overlayBg === 'color' ) {
			return this.getPropValue('overlay-bg-color');
		}
		else if (overlayBg === 'linear-gradient' ) {
			return `linear-gradient(${this.getPropValue('overlay-bg-angle')}, ${this.getPropValue('overlay-bg-color')}, ${this.getPropValue('overlay-bg-to-color')})`;
		}
		else if (overlayBg === 'radial-gradient' ) {
			return `radial-gradient(${this.getPropValue('overlay-bg-color')}, ${this.getPropValue('overlay-bg-to-color')})`;
		}

		return overlayBg;
	}

	contentWidthToPx = {
		'extra-wide': '1200px',
		wide: '1000px',
		default: '800px'
	};

	sizeToRatioMap = {
		s: '1440 / 400',
		m: '1440 / 580',
		l: '1440 / 740'
	};

	renderResponsiveAspectRatioStyles() {
		if (this.getSizeMethod() !== 'auto') {
			return '';
		}

		return /*css*/`
			${this.renderResponsiveAspectRatioBreakpoint('tablet', '59.999em')}
			${this.renderResponsiveAspectRatioBreakpoint('mobile', '39.999em')}
		`;
	}

	renderResponsiveAspectRatioBreakpoint(device, maxWidth) {
		const image = MMX.getResponsiveImageData(device, this.data?.image?.img);

		if (!image) {
			return '';
		}

		const aspectRatio = this.getImageAspectRatio(image);

		if (aspectRatio === 'auto') {
			return '';
		}

		return /*css*/`
			@media (max-width: ${maxWidth}) {
				:host {
					--mmx-hero__aspect-ratio: ${aspectRatio};
				}
			}
		`;
	}

	renderIframeObjectFitStyles() {
		const sizeMethod = this.getSizeMethod();
		const size = this.getPropValue('size');

		if (sizeMethod === 'preset') {
			const aspectRatio = this.sizeToRatioMap[size];
			const [width, height] = aspectRatio.split(' / ');
			return this.getIframeObjectFitStylesSizeIsPreset(width, height);
		}

		if (sizeMethod === 'dimensions') {
			const dimensions = this.getSizeDimensions();
			return this.getIframeObjectFitStylesSizeIsDimensions(dimensions.width, dimensions.height);
		}

		return '';
	}

	getIframeObjectFitStylesSizeIsPreset(width, height) {
		return /*css*/`
			@media (min-aspect-ratio: ${width} / ${height}) {
				.mmx-hero {
					--mmx-hero__iframe-height: calc(100vw * (${height} / ${width}));
				}
			}

			@media (max-aspect-ratio: ${width} / ${height}) {
				.mmx-hero {
					--mmx-hero__iframe-width: calc(100vw / (${height} / ${width}));
				}
			}
		`;
	}

	getIframeObjectFitStylesSizeIsDimensions(width, height) {
		return /*css*/`
			.mmx-hero {
				--mmx-hero__iframe-width: ${width};
				--mmx-hero__iframe-height: ${height};
			}
		`;
	}

	getContentWidth() {
		const contentLocation = this.getPropValue('content-location');
		const contentWidth = this.getPropValue('content-width');

		if (['under', 'above'].includes(contentLocation) && contentWidth === 'auto') {
			return '100%';
		}

		if (['left', 'right'].includes(contentLocation) && contentWidth === 'auto') {
			return '35%';
		}

		if (contentWidth in this.contentWidthToPx) {
			return this.contentWidthToPx[contentWidth];
		}

		return contentWidth;
	}

	getGridTemplateColumns() {
		let columnsTemplate = ['auto', this.getContentWidth()];

		if (this.getPropValue('content-location') === 'left') {
			columnsTemplate.reverse();
		}

		return columnsTemplate.join(' ');
	}

	getContentBgClasses() {
		const hasContentBgColorOnDesktop = this.getPropValue('content-bg-color--desktop') !== 'none';
		const hasContentBgColorOnMobile = this.getPropValue('content-bg-color--mobile') !== 'none';

		let classes = [];
		classes.push(hasContentBgColorOnDesktop ? 'mmx-hero--desktop-has-bg' : 'mmx-hero--desktop-no-bg');
		classes.push(hasContentBgColorOnMobile ? 'mmx-hero--mobile-has-bg' : 'mmx-hero--mobile-no-bg');

		return classes.join(' ');
	}

	renderImage() {
		if (this.slottedImage()) {
			return '';
		}

		if (this.data?.image) {
			return this.renderImageAsPicture();
		}

		return this.renderImageFromAttributes();
	}

	renderImageAsPicture() {
		if (typeof this.data?.image?.img?.image === 'undefined') {
			return '';
		}

		const sizes = this.getImageSizesAttribute();
		const mobileImage = MMX.getResponsiveImageData('mobile', this.data?.image?.img);
		const tabletImage = MMX.getResponsiveImageData('tablet', this.data?.image?.img);
		const mainSrcset = this.data?.image?.img?.srcset;
		const mainWidth = this.data?.image?.img?.width;
		const mainHeight = this.data?.image?.img?.height;

		return /*html*/`
			<picture part="picture">
				${mobileImage ? /*html*/`<source class="source__mobile" media="(max-width: 39.999em)" srcset="${mobileImage.isSrcset ? MMX.encodeEntities(mobileImage.image) : MMX.encodeEntitiesURI(mobileImage.image)}" sizes="${sizes}" width="${MMX.encodeEntities(mobileImage.width)}" height="${MMX.encodeEntities(mobileImage.height)}">` : ''}
				${tabletImage ? /*html*/`<source class="source__tablet" media="(max-width: 59.999em)" srcset="${tabletImage.isSrcset ? MMX.encodeEntities(tabletImage.image) : MMX.encodeEntitiesURI(tabletImage.image)}" sizes="${sizes}" width="${MMX.encodeEntities(tabletImage.width)}" height="${MMX.encodeEntities(tabletImage.height)}">` : ''}
				<img
					src="${MMX.encodeEntitiesURI(this.data.image.img.image)}"
					${mainSrcset ? /*html*/`srcset="${MMX.encodeEntities(mainSrcset)}" sizes="${sizes}"` : ''}
					alt="${MMX.encodeEntities(this.data?.image?.img?.alt)}"
					${mainWidth ? /*html*/`width="${MMX.encodeEntities(mainWidth)}"` : ''}
					${mainHeight ? /*html*/`height="${MMX.encodeEntities(mainHeight)}"` : ''}
					${this.getLoadingAttributeString()}
				>
			</picture>
		`;
	}

	getImageSizesAttribute() {
		// sizes=auto puts the image under size containment and requires width/height dimensions to size it; without dimensions, omit auto and let the image size naturally
		if (this.getImageAspectRatio() === 'auto') {
			return '100vw';
		}

		const dimensions = this.getSizeDimensions();

		if (dimensions?.width > 0) {
			return `auto, min(100vw, ${dimensions.width}px)`;
		}

		return 'auto, 100vw';
	}

	renderImageFromAttributes() {
		const imageAttributes = {
			...this.buildImageAttributeObject(),
			part: 'image'
		};

		if (!imageAttributes?.src?.length) {
			return '';
		}

		return this.createElement({
			type: 'img',
			attributes: imageAttributes
		}).outerHTML;
	}

	buildImageAttributeObject() {
		const imageAttributePrefix = 'data-img-';
		const attributeNames = this.getAttributeNames();

		let image = {
			alt: '',
			...this.getLoadingAttributes()
		};

		if (!attributeNames.length) {
			return image;
		}

		attributeNames.forEach((attributeName) => {
			if (attributeName.indexOf(imageAttributePrefix) !== 0) {
				return;
			}

			const imageAttributeName = attributeName.replace(imageAttributePrefix, '');
			image[imageAttributeName] = this.getAttribute(attributeName);
		}, []);

		return image;
	}

	renderIndividualSlots() {
		const individualSlots = ['subheading', 'heading', 'body', 'button'];
		return individualSlots.map((slot) => {
			return this.querySelector(`[slot="${slot}"]`) ? /*html*/`<slot name="${slot}"></slot>` : '';
		}).join('');
	}

	renderContent() {
		if (this.hasSlottedContent()) {
			return '';
		}
		return (
			this.renderSubheading() +
			this.renderHeading() +
			this.renderBody() +
			this.renderButton()
		).trim();
	}

	renderSubheading() {
		const subheading = this.getPropValue('subheading');
		if (!subheading) {
			return '';
		}

		const theme_available = this.getPropValue('subheading-theme');

		return /*html*/`
			<mmx-text
				part="subheading"
				data-theme="${MMX.encodeEntities(theme_available)}"
				data-theme-class="${MMX.encodeEntities(this.getPropValue('subheading-theme-class'))}"
				data-style="${this.getPropValue('subheading-style')}"
			>
				${this.renderThemeStylesheetTemplate(theme_available)}
				${subheading}
			</mmx-text>`;
	}

	renderHeading() {
		const heading = this.getPropValue('heading');
		if (!heading) {
			return '';
		}

		const theme_available = this.getPropValue('heading-theme');

		return /*html*/`
			<mmx-text
				part="heading"
				data-theme="${MMX.encodeEntities(theme_available)}"
				data-theme-class="${MMX.encodeEntities(this.getPropValue('heading-theme-class'))}"
				data-style="${this.getPropValue('heading-style')}"
				data-tag="${this.getPropValue('heading-tag')}"
				data-chars-per-line="none"
			>
				${this.renderThemeStylesheetTemplate(theme_available)}
				${heading}
			</mmx-text>`;
	}

	renderBody() {
		const body = this.getPropValue('body');
		if (!body) {
			return '';
		}

		const theme_available = this.getPropValue('body-theme');

		return /*html*/`
			<mmx-text
				part="body"
				data-theme="${MMX.encodeEntities(theme_available)}"
				data-theme-class="${MMX.encodeEntities(this.getPropValue('body-theme-class'))}"
				data-style="${this.getPropValue('body-style')}"
				data-chars-per-line="55"
			>
				${this.renderThemeStylesheetTemplate(theme_available)}
				${body}
			</mmx-text>`;
	}

	renderButton() {
		const button = this.getPropValue('button');
		if (!button) {
			return '';
		}
		return /*html*/`
			<mmx-button
				part="button"
				exportparts="button: button__inner"
				data-style="${this.getPropValue('button-style')}"
				data-size="${this.getPropValue('button-size')}"
				data-theme="${this.getPropValue('button-theme')}"
				data-theme-class="${MMX.encodeEntities(this.getPropValue('button-theme-class'))}"
			>
				${this.renderThemeStylesheetTemplate(this.getPropValue('button-theme'))}
				${button}
			</mmx-button>
		`;
	}

	bindEvents() {
		this.bindLoad(this.slottedImage());
		this.bindLoad(this.shadowImage());
	}

	#event_image_load = (e) => {
		this.imageLoaded(e.currentTarget);
	};

	bindLoad(image) {
		if (!image) {
			return;
		}

		if (image.complete)	this.imageLoaded(image);
		else				image.addEventListener('load', this.#event_image_load);
	}

	imageLoaded(image) {
		const imgLoadEvent = new CustomEvent('img:load', {
			bubbles: true,
			cancelable: false,
			composed: true,
			detail: {
				element: image
			}
		});
		this.dispatchEvent(imgLoadEvent);
	}

	onDataChange() {
		this.setSpacing(this.data?.advanced?.spacing);
		MMX.setElementAttributes(this, {
			'data-href': this.data?.link?.url,
			'data-target': this.data?.link?.new_tab ? '_blank' : undefined,
			'data-size': this.data?.image?.size?.value,
			'data-content-width': this.data?.advanced?.desktop?.container_width?.value,
			'data-content-location': this.data?.content?.content_location?.value,
			'data-align': this.data?.content?.align?.value,
			'data-overlay-bg': 'opacity',
			'data-overlay-bg-opacity': this.data?.advanced?.desktop?.overlay_opacity?.value,
			'data-content-bg-color--mobile': this.data?.advanced?.mobile?.background_color?.settings?.enabled ? this.data?.advanced?.mobile?.background_color?.color?.value : undefined,
			'data-content-bg-color--desktop': this.data?.advanced?.desktop?.background_color?.settings?.enabled ? this.data?.advanced?.desktop?.background_color?.color?.value : undefined,
			'data-content-theme': this.data?.advanced?.content_theme?.value,
			'data-subheading': this.data?.content?.settings?.enabled ? this.data?.content?.subheading?.value : undefined,
			'data-subheading-theme': this.data?.content?.settings?.enabled ? this.data?.content?.subheading?.textsettings?.fields?.normal?.typography_theme?.theme_available : undefined,
			'data-subheading-theme-class': this.data?.content?.settings?.enabled ? this.data?.content?.subheading?.textsettings?.fields?.normal?.typography_theme?.classname : undefined,
			'data-subheading-style': this.data?.content?.settings?.enabled ? this.data?.content?.subheading?.textsettings?.fields?.normal?.subheading_style?.value : undefined,
			'data-heading': this.data?.content?.settings?.enabled ? this.data?.content?.heading?.value : undefined,
			'data-heading-theme': this.data?.content?.settings?.enabled ? this.data?.content?.heading?.textsettings?.fields?.normal?.typography_theme?.theme_available : undefined,
			'data-heading-theme-class': this.data?.content?.settings?.enabled ? this.data?.content?.heading?.textsettings?.fields?.normal?.typography_theme?.classname : undefined,
			'data-heading-style': this.data?.content?.settings?.enabled ? this.data?.content?.heading?.textsettings?.fields?.normal?.heading_style?.value : undefined,
			'data-heading-tag': this.data?.content?.settings?.enabled ? this.data?.content?.heading?.textsettings?.fields?.normal?.heading_tag?.value : undefined,
			'data-body': this.data?.content?.settings?.enabled ? this.data?.content?.body?.value : undefined,
			'data-body-theme': this.data?.content?.settings?.enabled ? this.data?.content?.body?.textsettings?.fields?.normal?.typography_theme?.theme_available : undefined,
			'data-body-theme-class': this.data?.content?.settings?.enabled ? this.data?.content?.body?.textsettings?.fields?.normal?.typography_theme?.classname : undefined,
			'data-body-style': this.data?.content?.settings?.enabled ? this.data?.content?.body?.textsettings?.fields?.normal?.body_style?.value : undefined,
			'data-button': this.data?.content?.settings?.enabled ? this.data?.content?.button?.value : undefined,
			'data-button-style': this.data?.content?.settings?.enabled ? this.data?.content?.button?.textsettings?.fields?.normal?.button_style?.value : undefined,
			'data-button-size': this.data?.content?.settings?.enabled ? this.data?.content?.button?.textsettings?.fields?.normal?.button_size?.value : undefined,
			'data-button-theme': this.data?.content?.settings?.enabled ? this.data?.content?.button?.textsettings?.fields?.normal?.button_theme?.theme_available : undefined,
			'data-button-theme-class': this.data?.content?.settings?.enabled ? this.data?.content?.button?.textsettings?.fields?.normal?.button_theme?.classname : undefined
		});
	}
};

if (!customElements.get('mmx-hero')) {
	customElements.define('mmx-hero', MMX_Hero);
}

/* mmx-bundle-component: mmx-hero-slider */
/**
 * MMX / HERO SLIDER
 */
window.MMX_HeroSlider ??= class MMX_HeroSlider extends MMX_Element {
	#current_slide;
	#resize_observer;
	#auto_image_height;
	#intersection_observer;
	#calculated_image_height;

	static get props() {
		return {
			size: {
				options: [
					'auto',
					's',
					'm',
					'l'
				],
				allowAny: true,
				default: 'auto'
			},
			delay: {
				isNumeric: true,
				allowAny: true,
				default: 5
			},
			autoplay: {
				isBoolean: true,
				default: true
			},
			'pause-on-hover': {
				isBoolean: true,
				default: true
			},
			slides: {
				allowAny: true,
				default: null
			},
			'per-page': {
				allowAny: true,
				default: '1,1,1'
			},
			'per-move': {
				isNumeric: true,
				allowAny: true,
				default: 'auto'
			},
			wrap: {
				isBoolean: true,
				default: true
			},
			peek: {
				isNumeric: true,
				allowAny: true,
				default: 75
			},
			gap: {
				isNumeric: true,
				allowAny: true,
				default: 16
			},
			'nav-position': {
				options: [
					'under',
					'over',
					'none'
				],
				default: 'over'
			},
			'arrow-style': {
				options: [
					'caret',
					'button',
					'none'
				],
				default: 'caret'
			},
			'nav-style': {
				options: [
					'normal',
					'minimal',
					'none'
				],
				default: 'normal'
			},
			'sync-heights': {
				allowAny: true,
				default: ''
			},
			'nav-button-size': {
				allowAny: true,
				isNumeric: true,
				default: 10
			},
			'max-width': {
				options: [
					'none',
					'auto'
				],
				default: 'none'
			}
		};
	}

	styleResourceCodes = ['mmx-base', 'mmx-button', 'mmx-hero', 'mmx-hero-slider'];

	constructor() {
		super();

		this.#current_slide			= 0;
		this.#resize_observer		= new ResizeObserver(entries => this.calculateImageHeight());
		this.#intersection_observer	= new IntersectionObserver(entries => {
			if (!entries[0].isIntersecting) {
				return;
			}

			this.slideElements().forEach(slide => {
				const img = slide?.slottedImage?.() ?? slide?.shadowImage?.();

				if (img) {
					img.setAttribute('loading', 'eager');
					img.setAttribute('fetchpriority', 'high');
				}
			});

			this.updateSizing();
			this.#intersection_observer.disconnect();
		});

		this.makeComponent();
		this.bindRevealElement();
	}

	connected() {
		window.addEventListener('resize', this.#event_window_resize);
		window.addEventListener('load', this.#event_window_load);
	}

	#event_window_resize = (e) => {
		this.updateSizing();
	};

	#event_window_load = (e) => {
		this.updateSizing();
	};

	updateSizing() {
		const slides = this.slideElements();

		slides.forEach(slide => {
			slide.classList.add('notransition');
		});

		this.setImageHeight();
		this.calculateImageHeight();
		this.syncHeights();
		this.updateArrows();
		this.updateSliderNavigation();
		this.moveToSlide(this.currentSlide());

		slides.forEach(slide => {
			slide.offsetHeight; // trigger reflow
			slide.classList.remove('notransition');
		});
	}

	render() {
		const arrowStyle = this.getPropValue('arrow-style');

		return /*html*/`
			<div part="wrapper" class="mmx-hero-slider mmx-hero-slider--arrow-style-${arrowStyle} mmx-hero-slider--per-page-${this.getCurrentPerPage()}">
				<div part="slides" class="mmx-hero-slider__slides">
					${this.renderSlides()}
					<slot name="hero_slide"></slot>
				</div>
				<button part="arrow-${arrowStyle} arrow-left" class="mmx-hero-slider__arrow-left" title="Move to previous slider page" aria-label="Move to previous slider page">${this.renderSliderArrowSVG()}</button>
				<button part="arrow-${arrowStyle} arrow-right" class="mmx-hero-slider__arrow-right" title="Move to next slider page" aria-label="Move to next slider page">${this.renderSliderArrowSVG()}</button>
				<div part="slider-navigation" class="mmx-hero-slider__slider-navigation mmx-hero-slider__slider-navigation--position-${this.getPropValue('nav-position')} mmx-hero-slider__slider-navigation--style-${this.getPropValue('nav-style')}"></div>
			</div>
		`;
	}

	renderSliderArrowSVG() {
		switch (this.getPropValue('arrow-style')) {
			case 'caret':	return this.renderSliderArrowSVGCaret();
			case 'button':	return this.renderSliderArrowSVGButton();
			default:		return '';
		}
	}

	renderSliderArrowSVGCaret() {
		return /*html*/`
			<svg part="arrow-svg arrow-svg--caret" xmlns="http://www.w3.org/2000/svg" width="20" height="32.641" viewBox="0 0 20 32.641">
				<path part="arrow-path arrow-path--inner" class="mmx-hero-slider__arrow-inner" d="M3.415,15.732l-.218.218.218.22L17.441,30.237l.01-.01,1.733-1.754-1.739-1.744L6.7,15.951,17.489,5.127l1.74-1.745L17.495,1.628l-.007-.007Z" transform="translate(0.771 0.391)" />
				<path part="arrow-path arrow-path--outer" class="mmx-hero-slider__arrow-outer" d="M16.268,0,14.517,1.759.265,16.075,0,16.342H0L14.472,30.882l1.751,1.759.01-.01,1.98-2L4.186,16.56l-.218-.218.218-.218L18.259,2.012l-1.983-2Z" transform="translate(0 0)" />
			</svg>
		`;
	}

	renderSliderArrowSVGButton() {
		return /*html*/`
			<svg part="arrow-svg arrow-svg--button" xmlns="http://www.w3.org/2000/svg" width="7.197" height="11.831" viewBox="0 0 7.197 11.831">
				<path part="arrow-path arrow-path--button" class="mmx-hero-slider__arrow-button" d="M1.31,0,0,1.3,5.916,7.2l5.916-5.9L10.521,0,5.916,4.606Z" transform="translate(7.197) rotate(90)" />
			</svg>
		`;
	}

	styles() {
		const perPageBreakpoints = this.getPerPageBreakpoints();
		const buttonSize = MMX.coerceNumber(this.getPropValue('nav-button-size'), 10);
		return /*css*/`
			:host {
				--mmx-hero-slider__per-page--mobile: ${perPageBreakpoints.mobile};
				--mmx-hero-slider__per-page--tablet: ${perPageBreakpoints.tablet};
				--mmx-hero-slider__per-page--desktop: ${perPageBreakpoints.desktop};
				--mmx-hero-slider__nav-button-size: ${buttonSize}px;
			}
		`;
	}

	afterRender() {
		this.#intersection_observer.observe(this);
		this.updateSizing();
		this.bindEvents();
	}

	bindEvents() {
		this.bindSlides();
		this.bindAutoPlay();
		this.bindSwipe();
	}

	// Swipe

	#event_swipe_start = (e) => {
		this.startSwipe(e);
	};

	#event_swipe_finish = (e) => {
		this.finishSwipe(e);
	};

	bindSlides() {
		const slides = this.slideElements();

		slides.forEach(slide => {
			if (!slide.__mmx_resize_bound) {
				slide.__mmx_resize_bound = true;
				this.#resize_observer.observe(slide);
			}
		});
	}

	bindSwipe() {
		this.startX = null;

		['mousedown', 'touchstart'].forEach(type => this.addEventListener(type, this.#event_swipe_start, { passive: true }));
		['mouseup', 'touchend'].forEach(type => this.addEventListener(type, this.#event_swipe_finish, { passive: true }));
	}

	startSwipe(e) {
		e.stopImmediatePropagation();
		this.startX = this.getEventPosition(e);
	}

	finishSwipe(e) {
		e.stopImmediatePropagation();

		const swipeThreshold = 20;

		if (this.startX === null) {
			return;
		}

		const finishX = this.getEventPosition(e);

		const swipeDistance = this.startX - finishX;
		this.startX = null;

		if (Math.abs(swipeDistance) < swipeThreshold) {
			return;
		}

		if (swipeDistance > 0) {
			this.#notify_slider_interaction(this.moveToNext());
		}
		else if (swipeDistance < 0) {
			this.#notify_slider_interaction(this.moveToPrev());
		}
	}

	getEventPosition(e, position = 'X') {
		const prop = `client${position}`;
		return e?.[prop] ?? e?.changedTouches?.[0]?.[prop];
	}

	// Navigation

	#event_navigation_move_prev_click = (e) => {
		this.#notify_slider_interaction(this.moveToPrev());
	};

	#event_navigation_move_next_click = (e) => {
		this.#notify_slider_interaction(this.moveToNext());
	};

	#event_navigation_move_position_click = (e) => {
		if (e?.currentTarget.hasOwnProperty('__mmx_item_position')) {
			this.#notify_slider_interaction(this.moveToPage(e.currentTarget.__mmx_item_position));
			return false;
		}
	};

	#notify_slider_interaction = (position) => {
		this.dispatchEvent(new CustomEvent('slider:interaction', {
			bubbles: true,
			composed: true,
			detail: {
				position
			}
		}));
	};

	bindNavigation() {
		var navigation_left, navigation_right;

		if (navigation_left = this.navigationLeftElement())		navigation_left.addEventListener('click', this.#event_navigation_move_prev_click);
		if (navigation_right = this.navigationRightElement())	navigation_right.addEventListener('click', this.#event_navigation_move_next_click);

		[...this.navigationSliderElements()].forEach((navigation_item, i) => {
			this.bindNavigationSlide(navigation_item, i);
		});
	}

	bindNavigationSlide(item, position) {
		item.__mmx_item_position = position;
		item.addEventListener('click', this.#event_navigation_move_position_click);
	}

	// Autoplay

	#interval_id;
	#autoplay_focus;
	#autoplay_running;
	#autoplay_mouseover;

	#event_mouseover_stop_autoplay = (e) => {
		this.#autoplay_mouseover = true;
		this.requestStopAutoplay();
	};

	#event_mouseout_start_autoplay = (e) => {
		this.#autoplay_mouseover = false;
		this.requestStartAutoplay();
	};

	#event_focusin_stop_autoplay = (e) => {
		this.#autoplay_focus = true;
		this.requestStopAutoplay();
	};

	#event_focusout_start_autoplay = (e) => {
		this.#autoplay_focus = false;
		this.requestStartAutoplay();
	};

	bindAutoPlay() {
		this.stopAutoplay();

		this.removeEventListener('mouseover',	this.#event_mouseover_stop_autoplay);
		this.removeEventListener('mouseout',	this.#event_mouseout_start_autoplay);
		this.removeEventListener('focusin',		this.#event_focusin_stop_autoplay);
		this.removeEventListener('focusout',	this.#event_focusout_start_autoplay);

		if (this.getPropValue('autoplay')) {
			this.startAutoplay();

			if (this.getPropValue('pause-on-hover')) {
				this.addEventListener('mouseover',	this.#event_mouseover_stop_autoplay);
				this.addEventListener('mouseout',	this.#event_mouseout_start_autoplay);
				this.addEventListener('focusin',	this.#event_focusin_stop_autoplay);
				this.addEventListener('focusout',	this.#event_focusout_start_autoplay);
			}
		}
	}

	requestStopAutoplay() {
		if (!this.getPropValue('autoplay') || this.#autoplay_focus || this.#autoplay_mouseover) {
			this.stopAutoplay();
		}
	}

	stopAutoplay() {
		if (!this.#autoplay_running) {
			return;
		}

		this.#autoplay_running = false;
		clearInterval(this.#interval_id);
	}

	requestStartAutoplay() {
		if (this.getPropValue('autoplay') && !this.#autoplay_focus && !this.#autoplay_mouseover) {
			this.startAutoplay();
		}
	}

	startAutoplay() {
		if (this.#autoplay_running) {
			return;
		}

		this.#autoplay_running	= true;
		this.#interval_id		= setInterval(() => {
			this.moveToNext();
		}, this.getDelayInMilliseconds());
	}

	getDelayInMilliseconds() {
		return this.getPropValue('delay') * 1000;
	}

	// Move to First/Last

	moveToFirstSlide() {
		return this.moveToSlide(0);
	}

	moveToLastSlide() {
		return this.moveToSlide(this.getSlideCount() - 1);
	}

	moveToFirstPage() {
		return this.moveToPage(0);
	}

	moveToLastPage() {
		return this.moveToPage(this.getPageCount() - 1);
	}

	// Move to Next/Prev

	moveToNextSlide() {
		return this.moveToSlide(this.currentSlide() + 1);
	}

	moveToPrevSlide() {
		return this.moveToSlide(this.currentSlide() - 1);
	}

	moveToNextPage() {
		return this.moveToPage(this.currentPage() + 1);
	}

	moveToPrevPage() {
		return this.moveToPage(this.currentPage() - 1);
	}

	moveToNext() {
		const slideCount = this.getSlideCount();
		const lastSlideIsVisible = this.currentSlide() + this.getCurrentPerPage() >= slideCount;

		// If wrapping and the last slide is visible, go to the first slide
		if (this.getPropValue('wrap') && lastSlideIsVisible) {
			return this.moveToFirstSlide();
		}

		// If the next position is out of range, go to the last slide
		const nextSlidePosition = this.currentSlide() + this.getPerMoveAmount();
		if (nextSlidePosition > slideCount) {
			this.moveToSlide(slideCount);
		}

		// Otherwise, go to normal next position
		return this.moveToSlide(nextSlidePosition);
	}

	moveToPrev() {
		const firstSlideIsVisible = this.currentSlide() === 0;

		// If wrapping and the first slide is visible, go to the first slide of the last page
		if (this.getPropValue('wrap') && firstSlideIsVisible) {
			return this.moveToSlide(this.getSlideCount() - this.getCurrentPerPage());
		}

		// If the prev position is out of range, go to the first slide
		const prevSlidePosition = this.currentSlide() - this.getPerMoveAmount();
		if (prevSlidePosition <= 0) {
			return this.moveToSlide(0);
		}

		// Otherwise, if the
		return this.moveToSlide(prevSlidePosition);
	}

	// Move to Position

	moveToPage(position) {
		position = isNaN(position) ? 0 : position;
		return this.moveToSlide(position * this.getCurrentPerPage());
	}

	moveToSlide(position) {
		this.#current_slide = isNaN(position) ? 0 : position;
		const state = this.getSliderState();

		this.#setMaxWidth(state);

		// Don't move if we don't have slides
		if (state.slideCount === 0) {
			return;
		}

		// No need to move if we can't see the slider or we will not see the slide (mainly for onload of uncached CSS)
		if (this.clientWidth === 0 || state.slideWidth === '0px')  {
			return;
		}

		if (this.getPropValue('wrap')) {
			// Wrap to first/last slide when provided an out of range location
			if (position < 0) {
				return this.moveToLastSlide();
			}
			else if (position >= state.slideCount) {
				return this.moveToFirstSlide();
			}
		} else {
			// Stay on first/last slide when provided an out of range location
			if (position < 0) {
				return this.moveToFirstSlide();
			}
			else if (position >= state.slideCount) {
				return this.moveToLastSlide();
			}
		}

		// Update each slide
		state.slides.forEach((slide, i) => {
			const isOnPage = this.slideIndexIsOnPage(i, state);
			MMX.setBooleanAttribute(slide, 'inert', !isOnPage);
			slide.style.width = state.slideWidth;
			slide.style.transform = state.slideTransform;
			slide.style.paddingLeft = state.slidePaddingLeft;
		});

		// Update the selected nav item
		[...this.navigationSliderElements()].forEach((navItem, i) => {
			if (i === this.currentPage())  {
				const isFocusingNavigation = this.shadowRoot.activeElement?.closest?.('.mmx-hero-slider__slider-navigation');
				if (isFocusingNavigation) {
					navItem.focus();
				}
				navItem.setAttribute('aria-current', 'true');
				return navItem.classList.add('selected');
			}

			navItem.removeAttribute('aria-current');
			return navItem.classList.remove('selected');
		});

		this.updateArrows();

		return position;
	}

	#setMaxWidth(state) {
		if (this.getPropValue('max-width') === 'auto') {
			const width = MMX.coerceNumber(this.getSize().split('x').at(0));
			this.style.maxWidth = width > 0 ? `${(state.perPage * width) + ((state.perPage - 1) * state.gap) + state.peek}px` : 'auto';
		}
	}

	moveToSlideElement(desiredSlide) {
		if (!desiredSlide) {
			return;
		}

		const slideIndex = this.slideElements().findIndex(slide => {
			return slide === desiredSlide;
		});

		if (slideIndex >= 0) {
			this.moveToSlide(slideIndex);
		}
	}

	getSliderState() {
		const state = {};

		state.position = this.#current_slide;

		state.slides = this.slideElements();
		state.slideCount = state.slides?.length ?? 0;
		state.perPage = this.getCurrentPerPage();

		state.maxPosition = state.slideCount - state.perPage;
		state.moveToPosition = Math.min(state.maxPosition, state.position);

		state.onFirstPage = state.position <= 0;
		state.onLastPage = state.position + state.perPage >= state.slideCount;
		state.hasMultiplePages = state.slideCount > state.perPage;

		state.gap = state.perPage > 1 ? this.getPropValue('gap') : 0;
		state.peek = state.hasMultiplePages && state.perPage > 1 ? this.getPropValue('peek') + state.gap : 0;

		state.totalGap = (state.perPage - 1) * state.gap;
		state.slideWidth = ((this.clientWidth - state.peek - ((state.perPage - 1) * state.gap)) / state.perPage) + state.gap;
		state.translateX = state.hasMultiplePages ? ((0 - state.moveToPosition) * state.slideWidth) - state.gap : -1 * state.gap;

		// Create peek on left side
		if (state.onLastPage && state.hasMultiplePages) {
			state.translateX += state.peek;
		}

		state.slideWidth = `${state.slideWidth}px`;
		state.slideTransform = 'translateX(' + state.translateX + 'px)';
		state.slidePaddingLeft = state.gap + 'px';

		return state;
	}

	slideIndexIsOnPage(i, state) {
		return i >= state.moveToPosition && i <= state.moveToPosition + state.perPage - 1;
	}

	currentSlide() {
		return this.#current_slide;
	}

	currentPage() {
		const currentPage = Math.floor((this.currentSlide()) / this.getCurrentPerPage());
		return currentPage;
	}

	getCurrentPerPage() {
		return this.getPerPageBreakpoints().current;
	}

	getPerMoveAmount() {
		const perMove = this.getPropValue('per-move');
		return perMove > 0 ? perMove : this.getCurrentPerPage();
	}

	getPerPageBreakpoints() {
		const perPages = this.getPropValue('per-page');

		let [mobile, tablet, desktop] = perPages.split(',').map(perPage => {
			return MMX.coerceNumber(perPage, 1);
		});

		mobile = MMX.coerceNumber(mobile, 1);
		tablet = MMX.coerceNumber(tablet, mobile);
		desktop = MMX.coerceNumber(desktop, mobile);

		let current = this.sliderElement() ? window.getComputedStyle(this.sliderElement()).getPropertyValue('--mmx-hero-slider__per-page') : mobile;

		return {
			current: MMX.coerceNumber(current, mobile),
			mobile,
			tablet,
			desktop
		};
	}

	sliderElement() {
		return this.shadowRoot.querySelector('.mmx-hero-slider');
	}

	slides() {
		return this.loadPropertyData('slides') || [];
	}

	slottedSlides() {
		return this.querySelectorAll(':scope > [slot="hero_slide"]');
	}

	shadowSlides() {
		return this.shadowRoot.querySelectorAll('mmx-hero');
	}

	navigationLeftElement() {
		return this.shadowRoot.querySelector('.mmx-hero-slider__arrow-left');
	}

	navigationRightElement() {
		return this.shadowRoot.querySelector('.mmx-hero-slider__arrow-right');
	}

	navigationSliderElement() {
		return this.shadowRoot.querySelector('.mmx-hero-slider__slider-navigation');
	}

	navigationSliderElements() {
		return this.shadowRoot.querySelectorAll('.mmx-hero-slider__slider-navigation > button');
	}

	slideElements() {
		return [...this.shadowSlides(), ...this.slottedSlides()];
	}

	renderSlides() {
		return this.slides().map((slide => {
			return this.createElement({
				type: 'mmx-hero',
				attributes: slide
			}).outerHTML;
		})).join('');
	}

	updateArrows() {
		const pageCount = this.getPageCount();
		const state = this.getSliderState();
		const leftArrow = this.navigationLeftElement();
		const rightArrow = this.navigationRightElement();

		// Show/Hide Arrows Depending on pageCount
		if (pageCount > 1) {
			leftArrow.style.display = '';
			rightArrow.style.display = '';
		}
		else {
			leftArrow.style.display = 'none';
			rightArrow.style.display = 'none';
		}

		if (this.getPropValue('wrap')) {
			return;
		}

		// Enabled/Disable Arrows Depending on if we're on the last/first page
		if (state.onFirstPage) {
			leftArrow.disabled = true;
		} else {
			leftArrow.disabled = false;
		}

		if (state.onLastPage) {
			rightArrow.disabled = true;
		} else {
			rightArrow.disabled = false;
		}
	}

	updateSliderNavigation() {
		const pageCount = this.getPageCount();
		const sliderNavigation = this.navigationSliderElement();

		if (!(pageCount > 1)) {
			return sliderNavigation.style.display = 'none';
		}

		sliderNavigation.style.display = '';

		sliderNavigation.innerHTML = Array.from(Array(pageCount)).map(((page, i) => {
			return this.createElement({
				type: 'button',
				attributes: {
					title: `Move slider to page #${i + 1}`,
					'aria-label': `Move slider to page #${i + 1}`,
					part: 'slider-navigation-button'
				}
			}).outerHTML;
		})).join('');

		this.bindNavigation();
	}

	getSlideCount() {
		const slottedSlideCount = this.slottedSlides().length;
		return this.slides().length + slottedSlideCount;
	}

	getPageCount() {
		return Math.ceil(this.getSlideCount() / this.getCurrentPerPage());
	}

	#event_slide_image_load = (e) => {
		this.checkLoadedImage(e.detail.element);
	};

	setImageHeight() {
		const slides = this.slideElements();

		if (this.getPropValue('size') !== 'auto') {
			return this.updateSlideHeight(this.getPropValue('size'));
		}

		this.#auto_image_height = 0;

		slides.forEach(slide => {
			const img = slide?.slottedImage?.() ?? slide?.shadowImage?.();

			if (img?.complete) {
				return this.checkLoadedImage(img);
			}

			slide.addEventListener('img:load', this.#event_slide_image_load);
		});
	}

	getSize() {
		const size = this.getPropValue('size');
		if (size === 'auto') {
			return this.#auto_image_height + 'px';
		} else {
			return size;
		}
	}

	calculateImageHeight() {
		const slides = this.slideElements();

		this.#calculated_image_height = 0;

		slides.forEach(slide => {
			var img, rect;

			if (((typeof slide.slottedImage === 'function') && (img = slide.slottedImage())) ||
				((typeof slide.shadowImage === 'function') && (img = slide.shadowImage()))) {
				rect = img.getBoundingClientRect();

				if (!(rect.height > 0)) {
					return;
				}

				if (this.#calculated_image_height === 0) {
					this.#calculated_image_height = rect.height;
				}
				else if (rect.height < this.#calculated_image_height) {
					this.#calculated_image_height = rect.height;
				}
			}
		});

		this.updateNavigationPositions();
	}

	checkLoadedImage(image) {
		const last_auto_image_height = this.#auto_image_height;

		this.calculateMinImageHeight(this.getResponsiveImageHeight(image));

		if (last_auto_image_height !== this.#auto_image_height) {
			this.updateSlideHeight(this.#auto_image_height + 'px');
		}

		this.#updateRenderStatus();
	}

	#updateRenderStatus() {
		if (this.imageLoadedCount === this.getSlideCount()) {
			this.classList.add('mmx-hero-slider--images-loaded');
		} else {
			this.classList.remove('mmx-hero-slider--images-loaded');
		}
	}

	get imageLoadedCount() {
		const loadedSlides = Array.from(this.slottedSlides()).filter(slide => {
			const img = slide?.slottedImage?.() ?? slide?.shadowImage?.();
			return img?.complete;
		});

		return loadedSlides.length;
	}

	updateSlideHeight(size) {
		this.slideElements().forEach(slide => {
			slide.setAttribute('data-size', size);
		});

		this.calculateImageHeight();
	}

	calculateMinImageHeight(height)
	{
		if (this.#auto_image_height === 0) {
			this.#auto_image_height = height;
		}
		else if (height < this.#auto_image_height) {
			this.#auto_image_height = height;
		}
	}

	updateNavigationPositions() {
		var navigation_left, navigation_right;

		if (navigation_left = this.navigationLeftElement()) {
			navigation_left.style.top = (this.#calculated_image_height / 2) + 'px';
		}

		if (navigation_right = this.navigationRightElement()) {
			navigation_right.style.top = (this.#calculated_image_height / 2) + 'px';
		}
	}

	syncHeights() {
		const selectors = this.getPropValue('sync-heights');

		if (typeof selectors !== 'string' || !selectors.length) {
			return;
		}

		const slides = this.slideElements();

		selectors.split(',').forEach(selector => {
			const elements = [];
			let maxHeight = 0;

			slides.forEach(slide => {
				[...slide.querySelectorAll(selector)].forEach(element => {
					element.style.height = '';

					if (element.clientHeight > maxHeight) {
						maxHeight = element.clientHeight;
					}

					elements.push(element);
				});
			});

			elements.forEach(element => {
				element.style.height = maxHeight > 0 ? maxHeight + 'px' : '';
			});
		});
	}

	revealElement(element) {
		const slide = MMX.closestElement('[slot="hero_slide"]', element);
		this.moveToSlideElement(slide);
	}
};

if (!customElements.get('mmx-hero-slider')) {
	customElements.define('mmx-hero-slider', MMX_HeroSlider);
}

/* mmx-bundle-component: mmx-featured-product */
/**
 * MMX / FEATURED PRODUCT
 */
window.MMX_FeaturedProduct ??= class MMX_FeaturedProduct extends MMX_Element {

	static get props() {
		return {
			'image-position': {
				options: [
					'left',
					'right'
				],
				default: 'left'
			},
			'image-type': {
				allowAny: true,
				default: 'main'
			},
			'image-fit': {
				allowAny: true,
				options: [
					'cover',
					'contain',
					'fill',
					'none',
					'scale-down'
				],
				default: 'contain'
			},
			'multiple-images': {
				allowAny: true,
				isBoolean: true,
				default: true
			},
			discount: {
				allowAny: true,
				isBoolean: true,
				default: true
			},
			'product-code': {
				allowAny: true,
				default: null
			},
			'product-name-theme': {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'product-name-theme-class': {
				allowAny: true,
				default: ''
			},
			'product-name-style': {
				options: [
					'display-1',
					'display-2',
					'display-3',
					'title-1',
					'title-2',
					'title-3',
					'title-4',
					'subheading-l',
					'subheading-s',
					'subheading-xs',
					'paragraph-l',
					'paragraph-s',
					'paragraph-xs'
				],
				allowAny: true,
				default: 'title-3'
			},
			'product-name-tag': {
				options: [
					'h1',
					'h2',
					'h3',
					'h4',
					'h5',
					'h6',
					'div',
					'span'
				],
				allowAny: true,
				default: 'div'
			},
			'product-name-font-family': {
				allowAny: true,
				default: null
			},
			'product-name-font-weight': {
				allowAny: true,
				default: null
			},
			'product-name-font-style': {
				allowAny: true,
				default: null
			},
			'product-name-font-size': {
				allowAny: true,
				isNumeric: true,
				default: null
			},
			'product-name-font-color': {
				allowAny: true,
				default: null
			},
			'show-product-sku': {
				isBoolean: true,
				default: false
			},
			'product-sku-style': {
				allowAny: true,
				default: 'paragraph-xs'
			},
			'show-product-code': {
				isBoolean: true,
				default: false
			},
			'product-code-style': {
				allowAny: true,
				default: 'paragraph-xs'
			},
			subheading: {
				allowAny: true,
				default: null
			},
			'subheading-theme': {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'subheading-theme-class': {
				allowAny: true,
				default: ''
			},
			'subheading-style': {
				options: [
					'display-1',
					'display-2',
					'display-3',
					'title-1',
					'title-2',
					'title-3',
					'title-4',
					'subheading-l',
					'subheading-s',
					'subheading-xs',
					'paragraph-l',
					'paragraph-s',
					'paragraph-xs'
				],
				allowAny: true,
				default: ''
			},
			'subheading-font-family': {
				allowAny: true,
				default: null
			},
			'subheading-font-weight': {
				allowAny: true,
				default: null
			},
			'subheading-font-style': {
				allowAny: true,
				default: null
			},
			'subheading-font-size': {
				allowAny: true,
				isNumeric: true,
				default: null
			},
			'subheading-font-color': {
				allowAny: true,
				default: null
			},
			'overwrite-description': {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			description: {
				allowAny: true,
				default: null
			},
			'description-theme': {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'description-theme-class': {
				allowAny: true,
				default: ''
			},
			'description-style': {
				options: [
					'display-1',
					'display-2',
					'display-3',
					'title-1',
					'title-2',
					'title-3',
					'title-4',
					'subheading-l',
					'subheading-s',
					'subheading-xs',
					'paragraph-l',
					'paragraph-s',
					'paragraph-xs'
				],
				allowAny: true,
				default: 'paragraph-s'
			},
			'description-font-family': {
				allowAny: true,
				default: null
			},
			'description-font-weight': {
				allowAny: true,
				default: null
			},
			'description-font-style': {
				allowAny: true,
				default: null
			},
			'description-font-size': {
				allowAny: true,
				isNumeric: true,
				default: null
			},
			'description-font-color': {
				allowAny: true,
				default: null
			},
			button: {
				allowAny: true,
				default: null
			},
			'button-style': {
				allowAny: true,
				default: 'primary'
			},
			'button-size': {
				allowAny: true,
				default: 's'
			},
			'button-theme': {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'button-theme-class': {
				allowAny: true,
				default: ''
			},
			'button-theme-width': {
				allowAny: true,
				default: 'full'
			},
			'desktop-image-size': {
				allowAny: true,
				default: '720x720'
			},
			'mobile-image-size': {
				allowAny: true,
				default: '335x335'
			},
			'fallback-product-image-default': {
				allowAny: true,
				default: null
			},
			'fallback-product-image-mobile': {
				allowAny: true,
				default: null
			},
			'bask-url': {
				allowAny: true,
				default: MMX.longMerchantUrl({Screen: 'BASK'})
			},
			'fragment-code': {
				allowAny: true,
				default: null
			},
			'nav-button-size': {
				allowAny: true,
				isNumeric: true,
				default: 10
			},
			'show-product-images': {
				isBoolean: true,
				default: true
			},
			'invalid-msg': {
				allowAny: true,
				default: ''
			},
			'invalid-msg-source': {
				allowAny: true
			},
			'missing-text-msg': {
				allowAny: true,
				default: ''
			},
			'missing-text-msg-source': {
				allowAny: true
			},
			'missing-radio-msg': {
				allowAny: true,
				default: ''
			},
			'missing-radio-msg-source': {
				allowAny: true
			},
			'select-one-text': {
				allowAny: true,
				default: ''
			},
			'show-attribute-prices': {
				isBoolean: true,
				default: true
			},
			'swatch-size': {
				allowAny: true,
				default: '40px'
			},
			'swatch-border-radius': {
				allowAny: true,
				default: '50%'
			},
			'swatch-border-width': {
				allowAny: true,
				default: '1px'
			},
			'swatch-border-color': {
				allowAny: true,
				default: 'var(--mmx-color-primary-text)'
			}
		};
	}

	styleResourceCodes = ['mmx-base', 'mmx-forms', 'mmx-button', 'mmx-hero', 'mmx-hero-slider', 'mmx-featured-product'];
	#buttonEnabled = true;
	#styleRules = [];
	renderUniquely = true;
	lifecycleReady = false;

	constructor() {
		super();
		this.makeComponent();
	}

	attributeChanged(name, oldValue, newValue) {
		if (name === 'data-product-code' && newValue !== oldValue) {
			this.loadProduct();
		}
	}

	loadProduct() {
		const product_code = this.getPropValue('product-code');

		if (MMX.valueIsEmpty(product_code)) {
			return;
		}

		if (String(product_code) === String(this?.product?.code)) {
			this.productLoaded(this.product);
			return;
		}

		MMX.Runtime_JSON_API_Call({
			params: {
				function: 'Runtime_ProductList_Load_Query',
				filter: [
					{
						name: 'search',
						value: [
							{
								field: 'code',
								operator: 'EQ',
								value: product_code
							}
						]
					},
					...this.getDefaultFilters()
				]
			}
		})
		.then(response => {
			this.productLoaded(response?.data?.data?.at(0));
		})
		.catch(response => {});
	}

	clearProduct() {
		this.clearProductData();
		this.removeAttribute('data-product-code');
	}

	clearProductData() {
		this.product = null;
		this.images = null;
		this.variant_id = null;
	}

	isProductLoaded() {
		return MMX.variableType(this.product) === 'object' && Array.isArray(this.images);
	}

	setProduct(product) {
		if (MMX.variableType(product) !== 'object') {
			this.clearProduct();
			return;
		}

		this.setProductData(product);
		this.setAttribute('data-product-code', product.code);
	}

	setProductData(product) {
		var image, index, image_type, product_image;

		if (MMX.variableType(product) !== 'object') {
			this.clearProduct();
			return;
		}

		this.product	= product;
		this.images		= new Array();
		this.variant_id = null;

		if (!this.product?.images?.length) {
			if (this.getPropValue('fallback-product-image-default')?.length || this.getPropValue('fallback-product-image-mobile')?.length) {
				this.images.push(this.fallbackProductImage());
			}
		}
		else {
			image_type = this.getPropValue('image-type');

			if (!MMX.valueIsEmpty(image_type) && (index = this.product.images.findIndex(image => image.code === image_type)) > 0) {
				this.product.images.splice(0, 0, this.product.images.splice(index, 1)[0]);
			}

			for (image of this.product.images) {
				product_image			= new Object();
				product_image.mobile	= image?.sizes?.[this.getPropValue('mobile-image-size')]?.url || product_image.default;
				product_image.default	= image?.sizes?.[this.getPropValue('desktop-image-size')]?.url || image?.sizes?.['original']?.url;

				this.images.push(product_image);

				if (!this.getPropValue('multiple-images')) {
					break;
				}
			}
		}
	}

	productLoaded(product) {
		this.setProductData(product);
		this.forceUpdate();
		this.dispatchEvent(new CustomEvent('product:load'));
	}

	getDefaultFilters() {
		var ondemandcolumns;

		if (!this.getPropValue('discount'))	ondemandcolumns = this.getDefaultFilterOnDemandColumnsCommon();
		else								ondemandcolumns = [...this.getDefaultFilterOnDemandColumnsCommon(), ...this.getDefaultFilterOnDemandColumnsDiscount()];

		return [
			{
				name: 'images',
				value: {
					sizes: ['original', this.getPropValue('desktop-image-size'), this.getPropValue('mobile-image-size')]
				}
			},
			{
				name: 'ondemandcolumns',
				value: ondemandcolumns
			},
			{
				name: 'fragments',
				value: [
					this.getPropValue('fragment-code')
				]
			},
			...this.#getCacheKeysFilters()
		];
	}

	#getProduct() {
		return this.data?.product?.product?.product ?? this.product;
	}

	#getCacheKeysFilters() {
		return MMX.cacheKeysFilters(this.#getProduct());
	}

	getDefaultFilterOnDemandColumnsCommon() {
		return [
			'descrip',
			'attributes',
			'subscriptionterms',
			'subscriptionsettings',
			'inventory'
		];
	}

	getDefaultFilterOnDemandColumnsDiscount() {
		return [
			'sale_price',
			'discounts'
		];
	}

	//
	// Render Functions
	//

	render() {
		if (!this.isProductLoaded())
		{
			return '';
		}

		return /*html*/`
			<div part="wrapper" class="mmx-featured-product mmx-featured-product__image-position-${MMX.encodeEntities(this.getPropValue('image-position'))}">
				${this.renderProductImages()}
				${this.renderProductContent()}
			</div>
		`;
	}

	afterRender() {
		if (!this.isProductLoaded())
		{
			return;
		}

		this.initializeAttributeMachine({
			success: 1,
			data: this.product.attributes
		});
		this.initializeSubscription();
	}

	initializeSubscription() {
		if (this.productHasSubscription) {
			if (this.#subscriptionTermID() > 0) {
				this.#subscription().dispatchEvent(new Event('change'));
			}
		}
	}

	#subscription() {
		return this.shadowRoot.querySelector('#l-subscription');
	}

	#subscriptionTermID() {
		return MMX.coerceNumber(Number(this.#subscription()?.value), 0);
	}

	renderProductImages() {
		if (this.getPropValue('show-product-images') ) {
			return this.getPropValue('multiple-images') ? this.renderProductImageSlider() : this.renderProductImageStandalone();
		} else {
			return '';
		}
	}

	renderProductImageStandalone() {
		const dimensions = this.getPropValue('desktop-image-size').split('x');
		const width = MMX.coerceNumber(dimensions.at(0));
		const height = MMX.coerceNumber(dimensions.at(1));
		const image = Array.isArray(this.images) && this.images.length ? this.images.at(0) : this.fallbackProductImage();

		return /*html*/`
			<style>
				.mmx-featured-product__image-slider--standalone img {
					width: 100%;
					height: auto;
					aspect-ratio: ${width} / ${height};
					object-fit: ${this.getPropValue('image-fit')};
					object-position: top;
				}
			</style>
			<div part="image-slider" class="mmx-featured-product__image-slider mmx-featured-product__image-slider--standalone">
				<a part="image-slide" href="${MMX.encodeEntities(this.product.url)}">
					${this.renderProductImagePictureTag(image, this.product.name)}
				</a>
			</div>
		`;
	}

	renderProductImageSlider() {
		return /*html*/`
			<mmx-hero-slider
				part="image-slider"
				class="mmx-featured-product__image-slider"
				data-autoplay="false"
				data-size="${MMX.encodeEntities(this.getPropValue('desktop-image-size'))}"
				data-nav-position="under"
				data-nav-style="minimal"
				data-nav-button-size="${MMX.encodeEntities(this.getPropValue('nav-button-size'))}"
			>
				${this.images?.map(image => this.renderProductImage(image)).join('') ?? ''}
			</mmx-hero-slider>
		`;
	}

	renderProductImage(image) {
		return /*html*/`
			<mmx-hero
				slot="hero_slide"
				part="image-slide"
				data-fit="${MMX.encodeEntities(this.getPropValue('image-fit'))}"
				data-href="${MMX.encodeEntities(this.product.url)}"
				aria-label="View ${MMX.encodeEntities(this.product.name)}"
			>
				${this.renderProductImagePictureTag(image)}
			</mmx-hero>
		`;
	}

	renderProductImagePictureTag(image, alt = '') {
		if (typeof image?.default !== 'string') {
			return '';
		}

		return /*html*/`
			<picture slot="image">
				${this.renderProductMobileImage(image)}
				<img src="${MMX.encodeEntitiesURI(image.default)}" alt="${MMX.encodeEntities(alt)}">
			</picture>
		`;
	}

	renderProductMobileImage(image) {
		if (!image?.mobile?.length || image.mobile === image.default) {
			return '';
		}

		return /*html*/`
			<source class="source__mobile" media="(max-width: 39.999em)" srcset="${MMX.encodeEntitiesURI(image.mobile)}">
		`;
	}

	renderProductContent() {
		const theme_available = this.getPropValue('product-name-theme');

		return /*html*/`
			<div part="product-content" class="mmx-featured-product__product-content">
				<form autocomplete="off" method="post" action="${MMX.encodeEntities(this.getBaskUrl())}">
					<input name="Action" type="hidden" value="ADPR" />
					<input name="Product_Code" type="hidden" value="${MMX.encodeEntities(this.getPropValue('product-code'))}" />
					<input name="Quantity" type="hidden" value="1" />
					${this.renderProductContentSubheading()}
					${this.renderProductCode()}
					${this.renderProductSku()}
					<mmx-text
						part="product-name"
						class="mmx-featured-product__product-name-text"
						data-theme="${theme_available}"
						data-theme-class="${MMX.encodeEntities(this.getPropValue('product-name-theme-class'))}"
						data-style="${MMX.encodeEntities(this.getPropValue('product-name-style'))}"
						data-tag="${MMX.encodeEntities(this.getPropValue('product-name-tag'))}"
					>
						${this.renderLegacyStylesTemplate(theme_available, this.renderFontStyles('product-name'))}
						${this.renderThemeStylesheetTemplate(theme_available)}
						${this.product.name}
					</mmx-text>
					<div part="pricing-discounts" class="mmx-featured-product__pricing-discounts">
						<div part="pricing" class="mmx-featured-product__pricing">
							<div part="current-price" id="price-value" class="mmx-featured-product__current-price">${this.product.formatted_price}</div>
							${this.renderProductContentOriginalPricing()}
						</div>
						${this.renderProductFragmentPart()}
						${this.renderProductContentDiscounts()}
					</div>
					${this.renderProductContentInventoryMessage()}
					${this.renderProductContentAttributes()}
					${this.renderProductContentDescription()}
					${this.renderProductContentAddToCartButton()}
				</form>
			</div>
		`;
	}

	renderProductContentSubheading() {
		const subheading = this.getPropValue('subheading');

		if (MMX.valueIsEmpty(subheading)) {
			return '';
		}

		const theme_available = this.getPropValue('subheading-theme');

		return /*html*/`
			<mmx-text
				part="subheading"
				class="mmx-featured-product__subheading"
				data-theme="${theme_available}"
				data-theme-class="${MMX.encodeEntities(this.getPropValue('subheading-theme-class'))}"
				data-style="${MMX.encodeEntities(this.getPropValue('subheading-style'))}"
			>
				${this.renderLegacyStylesTemplate(theme_available, this.renderFontStyles('subheading'))}
				${this.renderThemeStylesheetTemplate(theme_available)}
				${subheading}
			</mmx-text>
		`;
	}

	renderProductCode() {
		if (!this.getPropValue('show-product-code')) {
			return '';
		}

		return /*html*/`
			<mmx-text
				part="product-code"
				class="mmx-featured-product__product-code-text"
				data-style="${MMX.encodeEntities(this.getPropValue('product-code-style'))}"
			>
				Code: ${this.product.code}
			</mmx-text>
		`;
	}

	renderProductSku() {
		if (!this.getPropValue('show-product-sku') || MMX.valueIsEmpty(this.product?.sku)) {
			return '';
		}

		return /*html*/`
			<mmx-text
				part="product-sku"
				class="mmx-featured-product__product-sku-text"
				data-style="${MMX.encodeEntities(this.getPropValue('product-sku-style'))}"
			>
				SKU: ${this.product.sku}
			</mmx-text>
		`;
	}

	renderProductContentOriginalPricing() {
		if (!this.getPropValue('discount')) {
			return '';
		}

		return /*html*/`
			<s part="original-price" id="price-value-additional" class="mmx-featured-product__original-price">${this.product.base_price > this.product.price ? this.product.formatted_base_price : ''}</s>
		`;
	}

	renderProductFragmentPart() {
		const fragmentCode = this.getPropValue('fragment-code');
		const fragmentContent = this.renderProductFragment({product: this.product, fragmentCode});

		if (MMX.valueIsEmpty(fragmentContent)){
			return '';
		}

		return /*html*/`
			<div part="product-fragment product-fragment__${MMX.encodeEntities(fragmentCode)}">
				${fragmentContent}
			</div>`;
	}

	renderProductContentDiscounts() {
		if (!this.getPropValue('discount')) {
			return '';
		}

		return /*html*/`
			<div id="discount" part="discounts" class="mmx-featured-product__discounts">${this.product.discounts?.map(discount => this.renderProductContentDiscount(discount)).join('') || ''}</div>
		`;
	}

	renderProductContentDiscount(discount) {
		return /*html*/`
			<div part="discount">${discount.descrip}: ${discount.formatted_discount}</div>
		`;
	}

	renderProductContentInventoryMessage() {
		return /*html*/`
			<div part="inventory-message" id="inv-message" class="mmx-featured-product__product-inventory_message">${this.product.inv_active ? this.product.inv_short : ''}</div>
		`;
	}

	get productHasAttributes() {
		return this.product?.attributes?.length > 0;
	}

	get productHasSubscription() {
		return this.product?.subscriptionsettings?.enabled === true && this.product?.subscriptionterms?.length > 0;
	}

	get shouldRenderAttributes() {
		return this.productHasAttributes || this.productHasSubscription;
	}

	renderProductContentAttributes() {
		if (!this.shouldRenderAttributes) {
			return '';
		}

		let index = 1;

		return /*html*/`
			<div part="product-attributes" class="mmx-featured-product__product-attributes">
				${this.product.attributes.map(attribute => {
					const content = this.renderProductContentAttribute(attribute, index, null);

					index += attribute.type === 'template' ? attribute.attributes.length : 1;

					return content;
				}).join('')}
				${this.renderProductContentAttributeSubscription()}
			</div>
		`;
	}

	renderProductContentAttribute(attribute, index, template) {
		switch (attribute.type) {
			case 'text'				: return this.renderProductContentAttributeText(attribute, index, template);
			case 'memo'				: return this.renderProductContentAttributeMemo(attribute, index, template);
			case 'radio'			: return this.renderProductContentAttributeRadio(attribute, index, template);
			case 'select'			: return this.renderProductContentAttributeSelect(attribute, index, template);
			case 'swatch-select'	: return this.renderProductContentAttributeSwatchSelect(attribute, index, template);
			case 'checkbox'			: return this.renderProductContentAttributeCheckbox(attribute, index, template);
			case 'template'			: return this.renderProductContentAttributeTemplate(attribute, index, template);
		}
	}

	//
	// Attribute Style Rules
	//

	#getMatchingStyleRule(attribute) {
		return this.#styleRules.find(rule => this.#doesStyleRuleMatchAttribute(rule, attribute));
	}

	#doesStyleRuleMatchAttribute(rule, attribute) {
		if (!MMX.valueIsEmpty(rule?.attribute_codes?.value)) {
			const includedAttributeCodes = MMX.splitString(rule.attribute_codes.value);

			if (!includedAttributeCodes.includes(attribute.code)) {
				return false;
			}
		}

		if (!MMX.valueIsEmpty(rule?.attribute_types?.value)) {
			const includedAttributeTypes = MMX.splitString(rule.attribute_types.value);

			if (!includedAttributeTypes.includes(attribute.type)) {
				return false;
			}
		}

		return true;
	}

	#getDisplayStyle(attribute) {
		return this.#getMatchingStyleRule(attribute)?.display_style?.value || '';
	}

	#buildSwatchStyleVars(rule) {
		if (!rule) {
			return {};
		}

		return {
			'--mmx-featured-product__swatch-size': MMX.composeUnitValue(rule.size),
			'--mmx-featured-product__swatch-border-radius': MMX.objectToCssShorthand(rule.border_radius, {key: 'border_%corner%_radius'}) ?? '0',
			'--mmx-featured-product__swatch-border-width': MMX.objectToCssShorthand(rule.border_width, {key: 'border_%side%_width'}) ?? '0',
			'--mmx-featured-product__swatch-border-color': rule.border_color?.value
		};
	}

	#buildAttributeStyleAttr(attribute) {
		const styles = MMX.objectToInlineStyles(this.#buildSwatchStyleVars(this.#getMatchingStyleRule(attribute)));

		return styles.length ? ` style="${MMX.encodeEntities(styles)}"` : '';
	}

	renderProductContentAttributeCommon(attribute, index, template) {
		if (!template) {
			return `<input type="hidden" name="Product_Attributes[${MMX.encodeEntities(index)}]:code" value="${MMX.encodeEntities(attribute.code)}">`;
		}

		return `
			<input type="hidden" name="Product_Attributes[${MMX.encodeEntities(index)}]:code" value="${MMX.encodeEntities(template.code)}">
			<input type="hidden" name="Product_Attributes[${MMX.encodeEntities(index)}]:template_code" value="${MMX.encodeEntities(attribute.code)}">
		`;
	}

	renderProductContentAttributeText(attribute, index, template) {
		const attribute_id	= this.buildAttributeID(attribute);
		const required		= attribute.required ? 'required' : '';

		return /*html*/`
			${this.renderProductContentAttributeCommon(attribute, index, template)}
			<div part="product-attribute" class="mmx-featured-product__product-attribute">
				<label class="mmx-featured-product__product-attribute-label ${MMX.encodeEntities(required)}" for="${MMX.encodeEntities(attribute_id)}">${attribute.prompt}</label>
				<input id="${MMX.encodeEntities(attribute_id)}" class="mmx-featured-product__product-attribute-input mmx-form-input" data-attribute="${MMX.encodeEntities(attribute.code)}" data-option-price="${MMX.encodeEntities(attribute.price)}" data-regular-price="" type="text" name="Product_Attributes[${MMX.encodeEntities(index)}]:value" value="${MMX.encodeEntities(attribute.value ?? '')}" placeholder="" ${required} />
			</div>
		`;
	}

	renderProductContentAttributeMemo(attribute, index, template) {
		const attribute_id	= this.buildAttributeID(attribute);
		const required		= attribute.required ? 'required' : '';

		return /*html*/`
			${this.renderProductContentAttributeCommon(attribute, index, template)}
			<div part="product-attribute" class="mmx-featured-product__product-attribute">
				<label class="mmx-featured-product__product-attribute-label ${MMX.encodeEntities(required)}" for="${MMX.encodeEntities(attribute_id)}">${attribute.prompt}</label>
				<textarea id="${MMX.encodeEntities(attribute_id)}" class="mmx-featured-product__product-attribute-textarea mmx-form-textarea" data-attribute="${MMX.encodeEntities(attribute.code)}" data-option-price="${MMX.encodeEntities(attribute.price)}" data-regular-price="" name="Product_Attributes[${MMX.encodeEntities(index)}]:value" placeholder="" ${required}>${MMX.encodeEntities(attribute.value ?? '')}</textarea>
			</div>
		`;
	}

	renderProductContentAttributeRadio(attribute, index, template) {
		const required = attribute.required ? 'required' : '';
		const displayStyle = this.#getDisplayStyle(attribute);
		const displayModifierClass = displayStyle ? ` mmx-featured-product__product-attribute--${MMX.encodeEntities(displayStyle)}` : '';

		return /*html*/`
			${this.renderProductContentAttributeCommon(attribute, index, template)}
			<div part="product-attribute" class="mmx-featured-product__product-attribute${displayModifierClass}"${this.#buildAttributeStyleAttr(attribute)}>
				<span class="mmx-featured-product__product-attribute-label ${MMX.encodeEntities(required)}">${attribute.prompt}</span>
				<fieldset class="mmx-form-fieldset">
					${attribute.options.map(option => this.renderProductContentAttributeRadioOption(attribute, index, option)).join('')}
				</fieldset>
			</div>
		`;
	}

	shouldSelectAttributeOption(attribute, option) {
		if (typeof attribute.value === 'undefined' && attribute.default_id === option.id) {
			return true;
		} else if (attribute.value === option.code) {
			return true;
		}
		return false;
	}

	renderProductContentAttributeRadioOption(attribute, index, option) {
		const required		= attribute.required ? 'required' : '';
		const checked		= this.shouldSelectAttributeOption(attribute, option) ? 'checked' : '';
		const displayStyle	= this.#getDisplayStyle(attribute);
		const labelClass	= displayStyle ? ` mmx-featured-product__product-attribute-checkbox--${MMX.encodeEntities(displayStyle)}` : '';
		const optionClass	= displayStyle ? ` ${this.#buildAttributeOptionClass(displayStyle)}` : '';

		return /*html*/`
			<label class="mmx-featured-product__product-attribute-checkbox mmx-featured-product__product-attribute-checkbox__radio mmx-form-radio${labelClass}" title="${MMX.encodeEntities(option.prompt)}">
				<input class="mmx-featured-product__product-attribute-checkbox__input mmx-form-radio__input" data-attribute="${MMX.encodeEntities(attribute.code)}" data-option-price="${MMX.encodeEntities(option.price)}" data-regular-price="" type="radio" name="Product_Attributes[${MMX.encodeEntities(index)}]:value" value="${MMX.encodeEntities(option.code)}" ${checked} ${required}>
				<span class="mmx-featured-product__product-attribute-checkbox__caption mmx-form-radio__caption${optionClass}">${this.#renderAttributeOptionContent(option, displayStyle)}</span>
			</label>
		`;
	}

	#buildAttributeOptionClass(displayStyle) {
		return `mmx-featured-product__product-attribute-option mmx-featured-product__product-attribute-option--${MMX.encodeEntities(displayStyle)}`;
	}

	#renderAttributeOptionContent(option, displayStyle) {
		const text = `<span class="mmx-featured-product__product-attribute-option__text">${MMX.encodeEntities(option.prompt)} ${this.#renderProductAttributePrice(option)}</span>`;

		if (displayStyle === 'buttons' || !option.image?.length) {
			return text;
		}

		const image = `<img class="mmx-featured-product__product-attribute-option__image" src="${MMX.encodeEntitiesURI(option.image)}" alt="${MMX.encodeEntities(option.prompt)}" loading="lazy" />`;

		return displayStyle === 'card' ? `${image}${text}` : image;
	}

	renderProductContentAttributeSelect(attribute, index, template) {
		if (this.#getDisplayStyle(attribute)) {
			return this.renderProductContentAttributeSwatchSelect(attribute, index, template);
		}

		const attribute_id	= this.buildAttributeID(attribute);
		const required		= attribute.required ? 'required' : '';

		return /*html*/`
			${this.renderProductContentAttributeCommon(attribute, index, template)}
			<div part="product-attribute" class="mmx-featured-product__product-attribute"${this.#buildAttributeStyleAttr(attribute)}>
				<label class="mmx-featured-product__product-attribute-label ${MMX.encodeEntities(required)}" for="${MMX.encodeEntities(attribute_id)}">${attribute.prompt}</label>
				<div class="mmx-featured-product__product-attribute-select mmx-form-select">
					<select id="${MMX.encodeEntities(attribute_id)}" class="mmx-featured-product__product-attribute-select__dropdown mmx-form-select__dropdown" data-attribute="${MMX.encodeEntities(attribute.code)}" name="Product_Attributes[${MMX.encodeEntities(index)}]:value" ${required}>
						${this.#renderProductContentAttributeSelectOneOption()}
						${attribute.options.map(option => this.renderProductContentAttributeSelectOption(attribute, index, option)).join('')}
					</select>
				</div>
			</div>
		`;
	}

	#renderProductContentAttributeSelectOneOption() {
		const selectOneText = this.getPropValue('select-one-text');

		if (MMX.valueIsEmpty(selectOneText)) {
			return '';
		}

		return /*html*/`
			<option value="">${MMX.encodeEntities(selectOneText)}</option>
		`;
	}

	renderProductContentAttributeSelectOption(attribute, index, option) {
		const selected = this.shouldSelectAttributeOption(attribute, option) ? 'selected' : '';

		return /*html*/`
			<option value="${MMX.encodeEntities(option.code)}" data-option-price="${MMX.encodeEntities(option.price)}" data-regular-price="" ${selected}>
				${MMX.encodeEntities(option.prompt)} ${this.#renderProductAttributePrice(option)}
			</option>
		`;
	}

	renderProductContentAttributeSwatchSelect(attribute, index, template) {
		const attribute_id	= this.buildAttributeID(attribute);
		const required		= attribute.required ? 'required' : '';

		return /*html*/`
			${this.renderProductContentAttributeCommon(attribute, index, template)}
			<div part="product-attribute" class="mmx-featured-product__product-attribute"${this.#buildAttributeStyleAttr(attribute)}>
				<label class="mmx-featured-product__product-attribute-label ${MMX.encodeEntities(required)}" for="${MMX.encodeEntities(attribute_id)}">${attribute.prompt}:&nbsp;<span data-hook="attribute-swatch-name--${MMX.encodeEntities(attribute.id)}"></span></label>
				<div class="mmx-featured-product__product-attribute-select mmx-featured-product__product-attribute-select__swatch">
					<select class="mmx-featured-product__product-attribute-select__dropdown" aria-labelledby="${MMX.encodeEntities(attribute_id)}" data-attribute="${MMX.encodeEntities(attribute.code)}" data-hook="attribute-swatch-select--${MMX.encodeEntities(attribute.id)}" name="Product_Attributes[${MMX.encodeEntities(index)}]:value">
						${this.#renderProductContentAttributeSelectOneOption()}
						${attribute.options.map(option => this.renderProductContentAttributeSwatchSelectOption(attribute, index, option)).join('')}
					</select>
				</div>
				<div id="swatches--${MMX.encodeEntities(attribute.id)}" class="mmx-featured-product__product-attribute-swatch__swatches" aria-labelledby="${MMX.encodeEntities(attribute_id)}" role="group"></div>
			</div>
		`;
	}

	renderProductContentAttributeSwatchSelectOption(attribute, index, option) {
		const selected = this.shouldSelectAttributeOption(attribute, option) ? 'selected' : '';

		return /*html*/`
			<option value="${MMX.encodeEntities(option.code)}" data-option-price="${MMX.encodeEntities(option.price)}" data-regular-price="" ${selected}>
				${MMX.encodeEntities(option.prompt)} ${this.#renderProductAttributePrice(option)}
			</option>
		`;
	}

	renderProductContentAttributeCheckbox(attribute, index, template) {
		var encoded_image_template;
		const required = attribute.required ? 'required' : '';
		const checked  = this.#attributeValueIsTruthy(attribute.value) ? 'checked' : '';

		if (attribute.image?.length)	encoded_image_template = `<img src="${MMX.encodeEntitiesURI(attribute.image)}" alt="${MMX.encodeEntities(attribute.prompt)}" loading="lazy" />`;
		else							encoded_image_template = `${attribute.prompt} ${this.#renderProductAttributePrice(attribute)}`;

		return /*html*/`
			${this.renderProductContentAttributeCommon(attribute, index, template)}
			<div part="product-attribute" class="mmx-featured-product__product-attribute"${this.#buildAttributeStyleAttr(attribute)}>
				<label class="mmx-featured-product__product-attribute-checkbox mmx-form-checkbox" title="${MMX.encodeEntities(attribute.prompt)}">
					<input class="mmx-featured-product__product-attribute-checkbox__input mmx-form-checkbox__input" data-attribute="${MMX.encodeEntities(attribute.code)}" data-option-price="${MMX.encodeEntities(attribute.price)}" data-regular-price="" type="checkbox" name="Product_Attributes[${MMX.encodeEntities(index)}]:value" ${required} ${checked}>
					<span class="mmx-featured-product__product-attribute-checkbox__caption mmx-form-checkbox__caption">${encoded_image_template}</span>
				</label>
			</div>
		`;
	}

	#attributeValueIsTruthy(value) {
		return !MMX.valueIsEmpty(value) && String(value) !== '0';
	}

	#renderProductAttributePrice(attributeOrOption) {
		if (this.getPropValue('show-attribute-prices')) {
			return attributeOrOption.price ? attributeOrOption.formatted_price : '';
		}

		return '';
	}

	renderProductContentAttributeTemplate(attribute, index) {
		return /*html*/`
			${attribute.attributes?.map((template_attribute, template_attribute_index) => this.renderProductContentAttribute(template_attribute, index + template_attribute_index, attribute)).join('')}
		`;
	}

	renderProductContentAttributeSubscription() {
		if (!this.productHasSubscription) {
			return '';
		}

		const required = this.product.subscriptionsettings.mandatory ? 'required' : '';

		if (this.product.subscriptionsettings.mandatory) {
			return /*html*/`
				<label class="mmx-featured-product__product-attribute-label ${MMX.encodeEntities(required)}" for="l-subscription" title="Subscribe">Select Subscription</label>
				<div class="mmx-featured-product__product-attribute-select mmx-form-select">
					<select id="l-subscription" class="mmx-featured-product__product-attribute-select__dropdown mmx-form-select__dropdown" name="Product_Subscription_Term_ID" ${required}>
						${this.product.subscriptionterms.map(term => this.renderProductContentAttributeSubscriptionOption(term)).join('')}
					</select>
				</div>
			`;
		}

		return /*html*/`
			<label class="mmx-featured-product__product-attribute-label ${MMX.encodeEntities(required)}" for="l-subscription" title="Subscribe">Select Subscription</label>
			<div class="mmx-featured-product__product-attribute-select mmx-form-select">
				<select id="l-subscription" class="mmx-featured-product__product-attribute-select__dropdown mmx-form-select__dropdown" name="Product_Subscription_Term_ID" ${required}>
					<option value="0">One Time Purchase</option>
					${this.product.subscriptionterms.map(term => this.renderProductContentAttributeSubscriptionOption(term)).join('')}
				</select>
			</div>
		`;
	}

	renderProductContentAttributeSubscriptionOption(term) {
		const selected = MMX.isTruthy(term.selected) ? 'selected' : '';
		return /*html*/`
			<option value="${MMX.encodeEntities(term.id)}" ${selected}>${MMX.encodeEntities(term.descrip)}</option>
		`;
	}

	renderProductContentDescription() {
		var description, max_chars;

		max_chars		= 0;
		description 	= this.product.descrip;

		if (this.getPropValue('overwrite-description')) {
			max_chars	= 600;
			description	= this.getPropValue('description') ?? '';
		}

		const theme_available = this.getPropValue('description-theme');

		return /*html*/`
			<mmx-text
				part="product-description"
				class="mmx-featured-product__product-description"
				data-max-chars="${MMX.encodeEntities(max_chars)}"
				data-trim-suffix="..."
				data-theme="${theme_available}"
				data-theme-class="${MMX.encodeEntities(this.getPropValue('description-theme-class'))}"
				data-style="${MMX.encodeEntities(this.getPropValue('description-style'))}"
			>
				${this.renderLegacyStylesTemplate(theme_available, this.renderFontStyles('description'))}
				${this.renderThemeStylesheetTemplate(theme_available)}
				${description}
			</mmx-text>
		`;
	}

	renderProductContentAddToCartButton() {
		const button = this.getPropValue('button');

		if (!button) {
			return '';
		}

		if (this.product.inv_active && this.product.inv_level === 'out') {
			return '';
		}

		const theme_available = this.getPropValue('button-theme');

		return /*html*/`
			<div part="product-add-to-cart" class="mmx-featured-product__product-add-to-cart">
				<mmx-button
					part="button"
					exportparts="button: button__inner"
					data-type="submit"
					data-style="${MMX.encodeEntities(this.getPropValue('button-style'))}"
					data-size="${MMX.encodeEntities(this.getPropValue('button-size'))}"
					data-theme="${MMX.encodeEntities(theme_available)}"
					data-theme-class="${MMX.encodeEntities(this.getPropValue('button-theme-class'))}"
					data-width="${!theme_available ? 'full' : MMX.encodeEntities(this.getPropValue('button-theme-width'))}"
				>
					${this.renderThemeStylesheetTemplate(theme_available)}
					${MMX.encodeEntities(button)}
				</mmx-button>
			</div>
		`;
	}

	renderFontStyles(prefix) {
		var encoded_name_styles = new Array();

		if (this.getPropValue(`${prefix}-font-family`) !== null)	encoded_name_styles.push(`font-family: ${MMX.encodeEntities(this.getPropValue(`${prefix}-font-family`))};`);
		if (this.getPropValue(`${prefix}-font-weight`) !== null)	encoded_name_styles.push(`font-weight: ${MMX.encodeEntities(this.getPropValue(`${prefix}-font-weight`))};`);
		if (this.getPropValue(`${prefix}-font-style`) !== null)		encoded_name_styles.push(`font-style: ${MMX.encodeEntities(this.getPropValue(`${prefix}-font-style`))};`);
		if (this.getPropValue(`${prefix}-font-size`) !== null)		encoded_name_styles.push(`font-size: ${MMX.encodeEntities(this.getPropValue(`${prefix}-font-size`))}px;`);
		if (this.getPropValue(`${prefix}-font-color`) !== null)		encoded_name_styles.push(`color: ${MMX.encodeEntities(this.getPropValue(`${prefix}-font-color`))};`);

		if (!encoded_name_styles.length) {
			return '';
		}

		return /*html*/`${encoded_name_styles.join('')}`;
	}

	getButton() {
		return this.shadowRoot.querySelector('.mmx-featured-product__product-add-to-cart > mmx-button');
	}

	buildAttributeID(attribute) {
		return `l-${attribute.code.toLowerCase()}`;
	}

	getBaskUrl() {
		return this.getPropValue('bask-url');
	}

	//
	// Form
	//

	get #form() {
		return this.shadowRoot.querySelector('.mmx-featured-product__product-content > form');
	}

	get formValidity() {
		const hasValidAttributes = this.checkFormValidity();

		return {
			valid: this.#canPurchase && hasValidAttributes,
			canPurchase: this.#canPurchase,
			hasValidAttributes
		};
	}

	get #canPurchase() {
		if (!this.product) {
			return false;
		}

		if (this.productHasAttributes) {
			return this.#buttonEnabled;
		}

		const outOfStock = this.product.inv_active && this.product.inv_level === 'out';
		return !outOfStock;
	}

	checkFormValidity() {
		return this.#form?.checkValidity() ?? false;
	}

	reportFormValidity() {
		return this.#form?.reportValidity() ?? false;
	}

	get formData () {
		return new FormData(this.#form || undefined);
	}

	get inventoryMessage() {
		return this.shadowRoot.getElementById('inv-message')?.textContent?.trim() ?? '';
	}

	get inventoryMessageHtml() {
		return this.shadowRoot.getElementById('inv-message')?.innerHTML?.trim() ?? '';
	}

	get quantity() {
		return MMX.coerceNumber(this.shadowRoot.querySelector('[name="Quantity"]').value, 1);
	}

	get selectedSubscriptionTerm() {
		const subscriptionTermID = this.#subscriptionTermID();
		return this.product?.subscriptionterms?.find?.(term => {
			return term.id === subscriptionTermID;
		});
	}

	getRuntimeBasketItemInsertParams() {
		return {
			Function: 'Runtime_BasketItem_Insert',
			Product_Code: this.product.code,
			Quantity: this.quantity,
			Attributes: this.#getRuntimeBasketItemInsertAttributes(),
			Subscription_Term_ID: this.#subscriptionTermID()
		};
	}

	#getRuntimeBasketItemInsertAttributes() {
		const attributes = this.#getFlatAttributes();

		return attributes.map((attribute, index) => {
			const value = this.formData?.get?.(`Product_Attributes[${index + 1}]:value`) ?? '';

			if (attribute.templateAttribute?.code) {
				return {
					code: attribute.templateAttribute.code,
					template_code: attribute.code,
					value
				};
			}

			return {
				code: attribute.code,
				value
			};
		});
	}

	#getFlatAttributes() {
		return this.product.attributes.reduce((flatAttributes, attribute) => {
			if (attribute.attemp_id > 0) {
				attribute.attributes.forEach(templateAttribute => {
					templateAttribute.templateAttribute = attribute;
					flatAttributes.push(templateAttribute);
				});
			} else {
				flatAttributes.push(attribute);
			}

			return flatAttributes;
		}, []);
	}

	//
	// Attribute Machine
	//

	initializeAttributeMachine(attributes, possible) {
		const self = this;
		var discount, product_data, attributemachine;

		if (!this.shouldRenderAttributes) {
			return;
		}

		discount = this.getPropValue('discount');

		product_data = {
			dependency_resolution:			'first',
			price_element_id:				'price-value',
			additional_price_element_id:	'price-value-additional',
			inventory_element_id:			'inv-message',
			attribute_swatch_id:			'swatches--%attribute_id%',
			discount_element_id:			'discount',
			inv_long:						false,
			price:							discount ? 'sale' : 'price',
			additionalprice:				discount ? 'base' : '',
			displaydiscounts:				discount,
			predictdiscounts:				discount,
			product_code:					this.getPropValue('product-code'),
			invalid_msg:					this.getPropValue('invalid-msg-source') === 'markdown' ? this.getPropValue('invalid-msg') : MMX.encodeEntities(this.getPropValue('invalid-msg')),
			missing_text_msg:				this.getPropValue('missing-text-msg-source') === 'markdown' ? this.getPropValue('missing-text-msg') : MMX.encodeEntities(this.getPropValue('missing-text-msg')),
			missing_radio_msg:				this.getPropValue('missing-radio-msg-source') === 'markdown' ? this.getPropValue('missing-radio-msg') : MMX.encodeEntities(this.getPropValue('missing-radio-msg')),

			getElementById:					(id) => this.shadowRoot.getElementById(id),
			getElementsByTagName:			(tagName) => this.shadowRoot.querySelector('.mmx-featured-product').getElementsByTagName(tagName)
		};

		attributemachine = new AttributeMachine(product_data);

		this.initializeAttributeMachine_OverwriteGenerateDiscount(attributemachine);
		this.initializeAttributeMachine_OverwriteInitializeSwatches(attributemachine);
		this.initializeAttributeMachine_OverwriteGenerateSwatch(attributemachine);
		this.initializeAttributeMachine_OverwriteSwatchClick(attributemachine);
		this.initializeAttributeMachine_OverwriteEnableDisablePurchaseButtons(attributemachine);
		this.initializeAttributeMachine_OverwriteOnPriceChanged(attributemachine);
		this.initializeAttributeMachine_OverwriteOnVariantChanged(attributemachine);

		attributemachine.Initialize(attributes, possible);
	}

	initializeAttributeMachine_OverwriteGenerateDiscount(attributemachine) {
		const self = this;

		attributemachine.Generate_Discount = function(discount) {
			var discount_div;

			discount_div			= document.createElement( 'div' );
			discount_div.innerHTML	= discount.descrip + ': ' + discount.formatted_discount;
			discount_div.part       = 'discount';

			return discount_div;
		};
	}

	initializeAttributeMachine_OverwriteInitializeSwatches(attributemachine) {
		const self = this;

		attributemachine.oninitializeswatches = function(attributes, possible) {
			this.Initialize_Swatches(self.#withStyledSelectsAsSwatchSelects(attributes), possible);
		};
	}

	#withStyledSelectsAsSwatchSelects(attributes) {
		return attributes.map(attribute => {
			if (attribute.type === 'template') {
				return {...attribute, attributes: attribute.attributes.map(templateAttribute => this.#asSwatchSelect(templateAttribute))};
			}

			return this.#asSwatchSelect(attribute);
		});
	}

	#asSwatchSelect(attribute) {
		if (attribute.type !== 'select' || !this.#getDisplayStyle(attribute)) {
			return attribute;
		}

		return {...attribute, type: 'swatch-select', source_attribute: attribute};
	}

	initializeAttributeMachine_OverwriteGenerateSwatch(attributemachine) {
		const self = this;

		attributemachine.Generate_Swatch = function(product_code, attribute, option) {
			var swatch, swatch_button, swatch_container;

			const sourceAttribute	= attribute.source_attribute ?? attribute;
			const displayStyle		= self.#getDisplayStyle(sourceAttribute) || 'swatches';

			swatch_container	= self.shadowRoot.getElementById(`swatches--${attribute.id}`);

			if (swatch_container) {
				const vars = self.#buildSwatchStyleVars(self.#getMatchingStyleRule(sourceAttribute));

				Object.entries(vars).forEach(([property, value]) => {
					if (MMX.valueIsEmpty(value)) {
						swatch_container.style.removeProperty(property);
					}
					else {
						swatch_container.style.setProperty(property, value);
					}
				});
			}

			swatch_button		= document.createElement('button');
			swatch_button.setAttribute('type', 'button');
			swatch_button.setAttribute('aria-label', option.prompt);
			swatch_button.className = self.#buildAttributeOptionClass(displayStyle);
			swatch_button.innerHTML = self.#renderAttributeOptionContent(option, displayStyle);

			swatch				= document.createElement('li');
			swatch.classList.add('o-list-inline__item');
			swatch.setAttribute('data-code', option.code);
			swatch.setAttribute('data-color', option.prompt);
			swatch.appendChild(swatch_button);

			setTimeout(function() {
				var swatch_select, swatch_list_element, swatch_name_element, selected_swatch_option;

				if (!swatch_container) {
					return;
				}

				if (!(swatch_select = self.shadowRoot.querySelector(`[data-hook="attribute-swatch-select--${attribute.id}"]`))) {
					return;
				}

				selected_swatch_option = swatch_select.options[swatch_select.selectedIndex];

				if (swatch_name_element = self.shadowRoot.querySelector(`[data-hook="attribute-swatch-name--${attribute.id}"]`)) {
					swatch_name_element.textContent = MMX.valueIsEmpty(selected_swatch_option.value) ? '' : selected_swatch_option.text;
				}

				if (swatch_list_element = swatch_container.querySelector('ul')) {
					swatch_list_element.removeAttribute('style');
					swatch_list_element.classList.add('o-list-inline');
					swatch_list_element.querySelectorAll('li').forEach(function(swatch_element) {
						var swatch_color, element_swatch_image;

						element_swatch_image	= swatch_element.querySelector('button');
						swatch_color			= swatch_element.getAttribute('data-code');

						if (element_swatch_image && swatch_color === selected_swatch_option.value) {
							element_swatch_image.classList.add('mmx-featured-product__product-attribute-swatch__swatches--active');
						}
					});
				}
			}, 0);

			return swatch;
		};
	}

	styles() {
		const swatchSize = this.getPropValue('swatch-size');
		const swatchBorderRadius = this.getPropValue('swatch-border-radius');
		const swatchBorderWidth = this.getPropValue('swatch-border-width');
		const swatchBorderColor = this.getPropValue('swatch-border-color');

		return /*css*/`
			:host {
				--mmx-featured-product__swatch-size: ${MMX.encodeEntities(swatchSize)};
				--mmx-featured-product__swatch-border-radius: ${MMX.encodeEntities(swatchBorderRadius)};
				--mmx-featured-product__swatch-border-width: ${MMX.encodeEntities(swatchBorderWidth)};
				--mmx-featured-product__swatch-border-color: ${MMX.encodeEntities(swatchBorderColor)};
			}
		`;
	}

	initializeAttributeMachine_OverwriteSwatchClick(attributemachine) {
		const self = this;

		attributemachine.Swatch_Click = function(input, attribute, option) {
			var i, swatch_name_element;

			if (swatch_name_element = self.shadowRoot.querySelector(`[data-hook="attribute-swatch-name--${attribute.id}"]`)) {
				swatch_name_element.innerHTML = option.prompt;
			}

			for (i = 0; i < input?.select?.options?.length; i++) {
				if (input.select.options[i].value === option.code) {
					input.select.selectedIndex = i;
				}
			}

			this.Attribute_Changed(input);

			input?.machine?.swatches?.childNodes?.[0]?.childNodes?.forEach(function(swatchElement) {
				var swatch_color, element_swatch_image;

				element_swatch_image	= swatchElement.querySelector('button');
				swatch_color			= swatchElement.getAttribute('data-code');

				if (element_swatch_image && swatch_color === input?.select?.options?.[input?.select?.selectedIndex]?.value) {
					element_swatch_image.focus();
				}
			});
		};
	}

	initializeAttributeMachine_OverwriteEnableDisablePurchaseButtons(attributemachine) {
		const self = this;
		var button;

		attributemachine.Disable_Purchase_Buttons = function() {
			self.#buttonEnabled = false;
			if (button = self.getButton()) {
				button.disabled = true;
			}

			self.debouncedDispatchContentUpdated();
		};

		attributemachine.Enable_Purchase_Buttons = function() {
			self.#buttonEnabled = true;
			if (button = self.getButton()) {
				button.disabled = false;
			}
		};
	}

	initializeAttributeMachine_OverwriteOnPriceChanged(attributemachine) {
		attributemachine.onPriceChanged = (productData) => {
			this.dispatchEvent(new CustomEvent('price_changed', {
				detail: {
					productData
				}
			}));
		};
	}

	initializeAttributeMachine_OverwriteOnVariantChanged(attributemachine) {
		attributemachine.onVariantChanged = (productData) => {
			this.imageManagerUpdateVariant(productData.variant_id);
			this.dispatchEvent(new CustomEvent('variant_changed', {
				detail: {
					productData
				}
			}));
		};
	}

	//
	// Image Manager
	//
	imageManagerUpdateVariant(variant_id) {
		if (this.variant_id === variant_id || !this.getPropValue('show-product-images')) {
			return;
		}

		MMX.Runtime_JSON_API_Call({
			params: {
				function:		'Runtime_ProductImageList_Load_Product_Variant',
				Product_Code:	this.getPropValue('product-code'),
				Variant_ID:		variant_id,
				Image_Sizes:	[this.getPropValue('desktop-image-size'), this.getPropValue('mobile-image-size')],
				Filter:         this.#getCacheKeysFilters()
			}
		})
		.then(response => {
			this.variant_id = variant_id;
			this.onInitializeImageManager(response.data);
		})
		.catch(response => {});
	}

	fallbackProductImage() {
		const image   = new Object();
		image.mobile  = this.getPropValue('fallback-product-image-mobile');
		image.default = this.getPropValue('fallback-product-image-default') || image.mobile;
		return image;
	}

	onInitializeImageManager(images) {
		var i, i_len, image, index, template, image_type, picture_dom, product_image, slides, slider;

		this.images = new Array();

		image_type = this.getPropValue('image-type');

		if (!images?.length) {
			this.images.push(this.fallbackProductImage());
		}
		else {
			if (!MMX.valueIsEmpty(image_type) && (index = images.findIndex(image => image.type_code === image_type)) !== -1) {
				images.splice(0, 0, images.splice(index, 1)[0]);
			}

			for (image of images) {
				if (image?.image_data?.length) {
					product_image			= new Object();
					product_image.mobile	= image?.image_data?.[1];
					product_image.default	= image?.image_data?.[0];

					this.images.push(product_image);

					if (!this.getPropValue('multiple-images')) {
						break;
					}
				}
			}
		}

		//
		// Avoid reflow of the slider/slide by replacing just the picture tag when a
		// slide already exists, inserting a new one if we have more new images, or removing if
		// we have leftover old images. This ensures the selection state remains consistent.
		//

		if (slider = this.shadowRoot.querySelector('[part="image-slider"]')) {
			slides = slider.querySelectorAll('[part="image-slide"]');

			for ([index, image] of this.images.entries()) {
				if (slides[index]) {
					slides[index].innerHTML = this.renderProductImagePictureTag(image);
				}
				else {
					template			= document.createElement('template');
					template.innerHTML	= this.renderProductImage(image);

					slider.appendChild(template.content.cloneNode(true));
				}
			}

			for (i = index + 1, i_len = slides.length; i < i_len; i++) {
				slides[ i ].remove();
			}

			return;
		}

		this.forceUpdate();
	}

	onDataChange() {
		this.setSpacing(this.data?.advanced?.spacing);

		if (this.data?.product?.product?._isPreloaded) {
			this.setProduct(this.data?.product?.product?.product);
		}

		this.#styleRules = Array.from(this.data?.advanced?.attribute_settings?.styles?.children ?? []);

		MMX.setElementAttributes(this, {
			'data-image-position': this.data?.layout?.image_position?.value,
			'data-image-type': this.data?.advanced?.product?.image_type?.value,
			'data-image-fit': this.data?.advanced?.product?.image_fit?.value,
			'data-multiple-images': MMX.isTruthy(this.data?.advanced?.product?.multiple_images?.value),
			'data-discount': MMX.isTruthy(this.data?.advanced?.product?.discount?.value),
			'data-show-product-sku': this.data?.advanced?.product?.sku?.value,
			'data-show-product-code': this.data?.advanced?.product?.code?.value,
			'data-product-name-theme': this.data?.text?.product_name?.typography_theme?.theme_available,
			'data-product-name-theme-class': this.data?.text?.product_name?.typography_theme?.classname,
			'data-product-name-style': this.data?.text?.product_name?.product_name_style?.value,
			'data-product-name-tag': this.data?.advanced?.product?.product_name_tag?.value,
			'data-product-name-font-family': this.data?.text?.product_name?.font?.font?.family,
			'data-product-name-font-weight': this.data?.text?.product_name?.font?.weight,
			'data-product-name-font-style': this.data?.text?.product_name?.font?.style,
			'data-product-name-font-size': this.data?.text?.product_name?.font_size?.value,
			'data-product-name-font-color': this.data?.text?.product_name?.font_color?.value,
			'data-subheading': this.data?.text?.subheading?.text?.value,
			'data-subheading-theme': this.data?.text?.subheading?.text?.textsettings?.fields?.normal?.typography_theme?.theme_available,
			'data-subheading-theme-class': this.data?.text?.subheading?.text?.textsettings?.fields?.normal?.typography_theme?.classname,
			'data-subheading-style': this.data?.text?.subheading?.text?.textsettings?.fields?.normal?.subheading_style?.value,
			'data-subheading-font-family': this.data?.text?.subheading?.text?.textsettings?.fields?.normal?.font?.font?.family,
			'data-subheading-font-weight': this.data?.text?.subheading?.text?.textsettings?.fields?.normal?.font?.weight,
			'data-subheading-font-style': this.data?.text?.subheading?.text?.textsettings?.fields?.normal?.font?.style,
			'data-subheading-font-size': this.data?.text?.subheading?.text?.textsettings?.fields?.normal?.font_size?.value,
			'data-subheading-font-color': this.data?.text?.subheading?.text?.textsettings?.fields?.normal?.font_color?.value,
			'data-overwrite-description': this.data?.text?.description?.overwritten_description?.settings?.enabled,
			'data-description': this.data?.text?.description?.overwritten_description?.settings?.enabled ? (this.data?.text?.description?.overwritten_description?.text?.value || '') : undefined,
			'data-description-theme': this.data?.text?.description?.typography_theme?.theme_available,
			'data-description-theme-class': this.data?.text?.description?.typography_theme?.classname,
			'data-description-style': this.data?.text?.description?.description_style?.value,
			'data-description-font-family': this.data?.text?.description?.font?.font?.family,
			'data-description-font-weight': this.data?.text?.description?.font?.weight,
			'data-description-font-style': this.data?.text?.description?.font?.style,
			'data-description-font-size': this.data?.text?.description?.font_size?.value,
			'data-description-font-color': this.data?.text?.description?.font_color?.value,
			'data-button': this.data?.advanced?.product?.button?.settings?.enabled ? this.data?.advanced?.product?.button?.button_text?.value : undefined,
			'data-button-style': this.data?.advanced?.product?.button?.settings?.enabled ? this.data?.advanced?.product?.button?.button_text?.textsettings?.fields?.normal?.button_style?.value : undefined,
			'data-button-size': this.data?.advanced?.product?.button?.settings?.enabled ? this.data?.advanced?.product?.button?.button_text?.textsettings?.fields?.normal?.button_size?.value : undefined,
			'data-button-theme': this.data?.advanced?.product?.button?.settings?.enabled ? this.data?.advanced?.product?.button?.button_text?.textsettings?.fields?.normal?.button_theme?.theme_available : undefined,
			'data-button-theme-class': this.data?.advanced?.product?.button?.settings?.enabled ? this.data?.advanced?.product?.button?.button_text?.textsettings?.fields?.normal?.button_theme?.classname : undefined,
			'data-button-theme-width': this.data?.advanced?.product?.button?.settings?.enabled ? this.data?.advanced?.product?.button?.button_text?.textsettings?.fields?.normal?.button_width?.value : undefined,
			'data-fallback-product-image-default': this.data?.fallback_product_image_default,
			'data-fallback-product-image-mobile': this.data?.fallback_product_image_mobile,
			'data-fragment-code': this.data?.advanced?.product?.fragment_code?.value,
			'data-nav-button-size': this.data?.advanced?.product?.nav_button_size?.value ?? '',
			'data-invalid-msg-source': this.data?.advanced?.attribute_messages?.invalid_msg?.source,
			'data-invalid-msg': this.data?.advanced?.attribute_messages?.invalid_msg?.value,
			'data-missing-text-msg-source': this.data?.advanced?.attribute_messages?.missing_text_msg?.source,
			'data-missing-text-msg': this.data?.advanced?.attribute_messages?.missing_text_msg?.value,
			'data-missing-radio-msg-source': this.data?.advanced?.attribute_messages?.missing_radio_msg?.source,
			'data-missing-radio-msg': this.data?.advanced?.attribute_messages?.missing_radio_msg?.value,
			'data-select-one-text': MMX.isTruthy(this.data?.advanced?.attribute_settings?.include_select_one?.value) ? MMX.coerceString(this.data?.advanced?.attribute_settings?.select_one_text?.value, {fallback: '<Select One>'}) : undefined,
			'data-show-attribute-prices': this.data?.advanced?.attribute_settings?.attribute_prices?.value === 'hide' ? false : true,
			'data-swatch-size': MMX.composeUnitValue(this.data?.advanced?.attribute_settings?.swatches?.size),
			'data-swatch-border-radius': MMX.objectToCssShorthand(this.data?.advanced?.attribute_settings?.swatches?.border_radius, {key: 'border_%corner%_radius'}),
			'data-swatch-border-width': `${MMX.objectToCssShorthand(this.data?.advanced?.attribute_settings?.swatches?.border_width, {key: 'border_%side%_width'})}`,
			'data-swatch-border-color': this.data?.advanced?.attribute_settings?.swatches?.border_color?.value,
			'data-product-code': this.data?.product?.product?.product_code // this should always be last so that loadProduct() is called once the previous attribute-values/props are set
		});
	}
};

if (!customElements.get('mmx-featured-product')) {
	customElements.define('mmx-featured-product', MMX_FeaturedProduct);
}

/* mmx-bundle-component: mmx-messages */
/**
 * MMX / MESSAGE
 */

window.MMX_Message ??= class MMX_Message extends MMX_Element {

	static get props() {
		return {
			align: {
				options: ['left', 'center', 'right'],
				default: 'center'
			},
			display: {
				options: ['inline', 'inline-block', 'block'],
				default: 'block'
			},
			size: {
				options: ['s', 'm', 'l'],
				default: 'm'
			},
			style: {
				options: ['info', 'warning', 'error', 'success'],
				default: ''
			},
			variant: {
				options: ['flag', 'minimal', 'pill'],
				default: ''
			},
			theme: {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'theme-class': {
				allowAny: true,
				default: ''
			},
			dom: {
				options: ['light', 'shadow'],
				default: 'shadow'
			},
			'auto-remove': {
				allowAny: true,
				isNumeric: true,
				default: 0
			},
			dismissible: {
				isBoolean: true,
				default: false
			}
		};
	}

	styleResourceCodes = ['mmx-base', 'mmx-text', 'mmx-messages', 'mm-theme-styles'];
	renderUniquely = true;

	constructor() {
		super();
		this.makeComponent();
	}

	styles() {
		if (!this.#shouldRenderTheme()) {
			return '';
		}

		// mm-theme-styles is un-layered and sets inline-flex, so restate the display after it
		return /*css*/`
			:host .mmx-message-theme {
				align-items: var(--mmx-theme-message__align-items, normal);
				display: var(--mmx-theme-message__display, ${this.getPropValue('display')});
				gap: var(--mmx-theme-message__gap, normal);
				justify-content: normal;
			}
		`;
	}

	render() {
		if (this.#shouldRenderTheme()) {
			return this.#renderTheme();
		}

		return this.#renderLegacy();
	}

	#shouldRenderTheme() {
		return MMX.isTruthy(this.getPropValue('theme'));
	}

	#renderLegacy() {
		return /*html*/`
			<div
				part="wrapper"
				class="
					mmx-message
					mmx-message--align-${this.getPropValue('align')}
					mmx-message--display-${this.getPropValue('display')}
					mmx-message--size-${this.getPropValue('size')}
					mmx-message--style-${this.getPropValue('style')}
					mmx-message--variant-${this.getPropValue('variant')}
				"
			>
				${this.renderContent()}
				${this.renderClose()}
			</div>
		`;
	}

	#renderTheme() {
		return /*html*/`
			${this.#renderThemeStylesheet()}
			<div
				class="
					mmx-message-theme
					mmx-message--align-${this.getPropValue('align')}
					mmx-message--display-${this.getPropValue('display')}
					${MMX.encodeEntities(this.getPropValue('theme-class'))}
				"
			>
				${this.renderContent()}
				${this.renderClose()}
			</div>
		`;
	}

	#renderThemeStylesheet() {
		const theme_stylesheet = this.querySelector(':scope > template[data-theme-stylesheet]');

		if (!theme_stylesheet) {
			return '';
		}

		return /*html*/`
			<style type="text/css">
				${theme_stylesheet.content.textContent}
			</style>
		`;
	}

	renderContent() {
		if (this.getPropValue('dom') === 'shadow') {
			return this.innerHTML;
		}

		return '<slot></slot>';
	}

	renderClose() {
		if (!MMX.isTruthy(this.getPropValue('dismissible'))) {
			return '';
		}

		return /*html*/`
			<button type="button" part="close" aria-label="Dismiss">
				<mmx-icon data-name="cross"></mmx-icon>
			</button>
		`;
	}

	afterRender() {
		this.#listenForClose();
		this.#initializeAutoRemove();
	}

	#listenForClose() {
		if (!MMX.isTruthy(this.getPropValue('dismissible'))) {
			return;
		}

		this.on('click', '[part~="close"]', () => {
			this.dispatchEvent(new CustomEvent('dismiss', { bubbles: true, composed: true }));
			this.#removeSelf();
		});
	}

	#removal = 0;

	#initializeAutoRemove() {
		const duration = MMX.coerceNumber(this.getPropValue('auto-remove'), 0);

		if (!(duration > 0)) {
			return;
		}

		clearTimeout(this.#removal);

		this.#removal = setTimeout(() => {
			this.#removeSelf();
		}, duration);
	}

	#removeSelf() {
		this.remove();
	}
};

if (!customElements.get('mmx-message')) {
	customElements.define('mmx-message', MMX_Message);
}

/* mmx-bundle-component: mmx-rating */
/**
 * MMX / Rating
 */

window.MMX_Rating ??= class MMX_Rating extends MMX_Element {

	static get props() {
		return {
			rating: {
				allowAny: true,
				isNumeric: true,
				default: 0
			},
			count: {
				allowAny: true,
				isNumeric: true,
				default: 0
			},
			'max-rating': {
				allowAny: true,
				default: 5,
				isNumeric: true
			},
			'icon-set': {
				options: [
					'star',
					'heart'
				],
				default: 'star'
			},
			'active-color': {
				allowAny: true
			},
			'inactive-color': {
				allowAny: true
			}
		};
	}

	styleResourceCodes = ['mmx-base', 'mmx-rating'];
	renderUniquely = true;

	constructor() {
		super();
		this.makeComponent();
	}

	render() {
		return /*html*/ `
			<span
				part="wrapper"
				class="mmx-rating"
				title="${MMX.encodeEntities(this.#getReviewRatingTitle())}"
			>
				${this.#renderIconsOverlay()}
				${this.#renderCount()}
			</span>
		`;
	}

	styles() {
		const activeColor = this.getPropValue('active-color');
		const inactiveColor = this.getPropValue('inactive-color');

		return /*css*/ `
			:host {
				${activeColor ? `--mmx-rating__active-color: ${MMX.encodeEntities(activeColor)};` : ''}
				${inactiveColor ? `--mmx-rating__inactive-color: ${MMX.encodeEntities(inactiveColor)};` : ''}
				--mmx-rating__active-percent: ${MMX.encodeEntities(this.#getActiveWidth())};
			}

			[part~="row-active"] {
				width: var(--mmx-rating__active-percent);
			}
		`;
	}

	#getReviewRatingTitle() {
		if (!this.#hasRating()) {
			return 'This product has not been rated';
		}

		const maxRating = this.getPropValue('max-rating');
		const ratingText = this.#getDisplayRatingText();
		const count = this.getPropValue('count');

		let title = `This product has a ${ratingText}/${maxRating} rating`;

		if (count > 0) {
			return `${title} with ${count} ${MMX.pluralize('review', count)}`;
		}

		return title;
	}

	#getDisplayRatingText() {
		const maxRating = this.getPropValue('max-rating');
		let rating = this.getPropValue('rating');

		if (rating > maxRating) {
			rating = maxRating;
		}

		return rating % 1 === 0 ? rating.toString() : rating.toFixed(1);
	}

	#hasRating() {
		return this.getPropValue('rating') > 0;
	}

	#renderCount() {
		const count = this.getPropValue('count');

		if (count <= 0) {
			return '';
		}

		return /*html*/ `<span part="count">(${MMX.encodeEntities(count)})</span>`;
	}

	#getActiveWidth() {
		const rating = this.getPropValue('rating');
		const maxRating = this.getPropValue('max-rating');

		if (rating <= 0 || maxRating <= 0) {
			return 0;
		}

		const percent = (rating / maxRating) * 100;

		return `${Math.max(0, Math.min(100, percent))}%`;
	}

	#renderIconsOverlay() {
		const icon = this.getPropValue('icon-set');
		const fullIcon = `${icon}-full`;
		const emptyIcon = `${icon}-empty`;

		return /*html*/ `
			<span part="track">
				<span part="row row-inactive">
					<mmx-icon part="icon icon-inactive">${emptyIcon}</mmx-icon>
					<mmx-icon part="icon icon-inactive">${emptyIcon}</mmx-icon>
					<mmx-icon part="icon icon-inactive">${emptyIcon}</mmx-icon>
					<mmx-icon part="icon icon-inactive">${emptyIcon}</mmx-icon>
					<mmx-icon part="icon icon-inactive">${emptyIcon}</mmx-icon>
				</span>

				<span part="row row-active">
					<mmx-icon part="icon icon-active">${fullIcon}</mmx-icon>
					<mmx-icon part="icon icon-active">${fullIcon}</mmx-icon>
					<mmx-icon part="icon icon-active">${fullIcon}</mmx-icon>
					<mmx-icon part="icon icon-active">${fullIcon}</mmx-icon>
					<mmx-icon part="icon icon-active">${fullIcon}</mmx-icon>
				</span>
			</span>
		`;
	}
};

if (!customElements.get('mmx-rating')) {
	customElements.define('mmx-rating', MMX_Rating);
}

/**
 * MMX / Rating Input
 */

window.MMX_RatingInput ??= class MMX_RatingInput extends MMX_Rating {

	static formAssociated = true;

	static get props() {
		return {
			...super.props,
			name: {
				allowAny: true,
				default: ''
			}
		};
	}

	#value = 0;

	constructor() {
		super();
		this.#value = MMX.coerceNumber(this.getPropValue('rating'));
		this.#bindComponentEvents();
		this.#setFormValue();
	}

	afterRender() {
		// Re-assert validity once the stars exist so the anchor is focusable
		this.#setValidity();
	}

	#bindComponentEvents() {
		this.on('change', '.mmx-rating__star-input', (e, input) => this.#onStarInputChange(input));
	}

	// Render
	render() {
		const maxRating = MMX.coerceNumber(this.getPropValue('max-rating'), 5);
		const icon = `${this.getPropValue('icon-set')}-full`;
		let stars = '';

		for (let rating = 1; rating <= maxRating; rating++) {
			stars += /*html*/`
				<label part="star" class="mmx-rating__star">
					<input
						part="star-input"
						class="mmx-rating__star-input"
						type="radio"
						name="rating"
						value="${rating}"
						aria-label="${rating} of ${maxRating} ${MMX.pluralize('star', maxRating)}"
						${this.#value === rating ? 'checked' : ''}
					/>
					<mmx-icon part="icon" class="mmx-rating__star-icon">${icon}</mmx-icon>
				</label>
			`;
		}

		return /*html*/`
			<span part="wrapper" class="mmx-rating mmx-rating--input" role="radiogroup" aria-label="Rating">
				${stars}
			</span>
		`;
	}

	// Public Values
	get value() {
		return this.#value;
	}

	set value(value) {
		this.#value = MMX.coerceNumber(value);
		this.#setFormValue();
		this.forceUpdate();
	}

	get name() {
		return this.getPropValue('name');
	}

	get required() {
		return this.hasAttribute('required');
	}

	formResetCallback() {
		this.value = 0;
	}

	#onStarInputChange(input) {
		this.#value = MMX.coerceNumber(input?.value);
		this.#setFormValue();
		this.#dispatchChangeEvent();
	}

	#dispatchChangeEvent() {
		this.dispatchEvent(new Event('change', {
			bubbles: true
		}));
	}

	#setFormValue() {
		this.#setValidity();

		if (this.#value <= 0) {
			this.setFormValue(null);
			return;
		}

		const formData = new FormData();
		formData.append(this.name, this.#value);
		this.setFormValue(formData);
	}

	#setValidity() {
		if (this.required && this.#value <= 0) {
			this.setValidity({valueMissing: true}, 'Please select a rating.', this.shadowRoot?.querySelector('.mmx-rating__star-input') ?? undefined);
			return;
		}

		this.setValidity({}, '');
	}
};

if (!customElements.get('mmx-rating-input')) {
	customElements.define('mmx-rating-input', MMX_RatingInput);
}

/**
 * MMX / Rating Form
 */

window.MMX_RatingForm ??= class MMX_RatingForm extends MMX_Element {

	static get props() {
		return {};
	}

	static #recaptchaLoader;

	styleResourceCodes = ['mmx-base', 'mmx-forms', 'mmx-rating', 'mm-theme-styles'];
	renderUniquely = true;

	#product = {};
	#moduleSettings = {};
	#flexSettings = {};
	#recaptchaWidgetId = null;

	constructor() {
		super();
		this.makeComponent();
		this.#bindComponentEvents();
	}

	afterRender() {
		new MMX_FormValidator({root: this.shadowRoot});
	}

	// Data
	onDataChange() {
		this.#product = this.data?.product ?? {};
		this.#moduleSettings = this.data?.moduleSettings ?? {};
		this.#flexSettings = this.data?.flexSettings ?? {};
	}

	#additionalFields() {
		return Array.isArray(this.#moduleSettings?.additional_fields) ? this.#moduleSettings.additional_fields : [];
	}

	#recaptchaEnabled() {
		return MMX.isTruthy(this.#moduleSettings?.recaptcha?.enabled) && !MMX.valueIsEmpty(this.#moduleSettings?.recaptcha?.public_key);
	}

	// Render
	render() {
		return /*html*/`
			<div part="wrapper" class="mmx-rating-form">
				${this.#renderCta()}
				${this.#renderDialog()}
			</div>
		`;
	}

	#renderCta() {
		const ctaButton = this.#flexSettings?.cta_settings?.cta_button;
		const theme_available = ctaButton?.textsettings?.fields?.normal?.button_theme?.theme_available || false;
		const text = MMX.coerceString(ctaButton?.value, {fallback: 'Write a Review'});
		const align = MMX.coerceString(this.#flexSettings?.cta_settings?.align?.value, {fallback: 'center'});
		const justify = {left: 'flex-start', center: 'center', right: 'flex-end'}[align] ?? 'center';

		return /*html*/`
			<div part="cta" class="mmx-rating-form__cta" style="justify-content: ${MMX.encodeEntities(justify)};">
				<mmx-button
					part="cta-button"
					data-theme="${theme_available}"
					data-theme-class="${MMX.encodeEntities(ctaButton?.textsettings?.fields?.normal?.button_theme?.classname ?? '')}"
					data-style="${theme_available ? '' : 'display-link'}"
					data-size="${theme_available ? '' : 'm'}"
				>
					${this.renderThemeStylesheetTemplate(theme_available)}
					${MMX.encodeEntities(text)}
				</mmx-button>
			</div>
		`;
	}

	#renderDialog() {
		return /*html*/`
			<mmx-dialog part="dialog" data-max-width="48rem">
				<div slot="header">
					${this.#renderDialogHeading()}
				</div>
				<div slot="content" part="form-area" class="mmx-rating-form__form-area${this.typographyThemeClass(this.#flexSettings?.form_text_typography)}">
					<div part="message" role="status" aria-live="polite"></div>
					${this.#renderForm()}
				</div>
			</mmx-dialog>
		`;
	}

	#renderDialogHeading() {
		const heading = {...(this.#flexSettings?.dialog_heading_settings?.heading ?? {})};
		heading.value = MMX.coerceString(heading.value, {fallback: 'Write a Review'});

		return this.renderTextProperty(heading, {
			prefix: 'heading_',
			className: 'dialog-heading',
			defaultStyle: 'title-4',
			defaultTag: 'p'
		});
	}

	#renderConfirmation() {
		const text = MMX.coerceString(this.#flexSettings?.messages?.success_message?.value, {fallback: "Thank you! Your review has been submitted and will be posted once it's approved."});

		return this.renderBadgeMessage({
			badgeTheme: this.#flexSettings?.messages?.success_message?.textsettings?.fields?.normal?.badge_theme,
			style: 'success',
			attributes: {
				part: 'confirmation'
			},
			content: /*html*/`
				<mmx-icon data-name="check"></mmx-icon>
				${MMX.encodeEntities(text)}
			`
		});
	}

	#renderForm() {
		return /*html*/`
			<form part="form" class="mmx-form-fields" data-mmx-form-validator novalidate>
				${this.#renderRatingField()}
				${this.#renderField({
					name: 'TGR_Name',
					label: 'Name',
					autocomplete: 'name',
					...this.#getFieldSettings('name')
				})}
				${this.#renderField({
					name: 'TGR_Email',
					label: 'Email',
					type: 'email',
					autocomplete: 'email',
					...this.#getFieldSettings('email')
				})}
				${this.#renderNotifyField()}
				${this.#renderField({
					name: 'TGR_Location',
					label: 'Location',
					...this.#getFieldSettings('loc')
				})}
				${this.#renderField({
					name: 'TGR_Title',
					label: 'Title',
					...this.#getFieldSettings('title')
				})}
				${this.#renderField({
					name: 'TGR_Summary',
					label: 'Summary',
					textarea: true,
					...this.#getFieldSettings('summry')
				})}
				${this.#renderAdditionalFields()}
				<slot name="review-form-fragment"></slot>
				${this.#renderRecaptchaField()}
				<div class="mmx-form-footer" part="footer">
					<!-- Native submit enables Enter-to-submit; the visible mmx-button is not form-associated -->
					<button type="submit" hidden></button>
					${this.#renderSubmitButton()}
				</div>
			</form>
		`;
	}

	#getFieldSettings(name = '') {
		const setting = this.#moduleSettings?.settings?.[`fld_${name}`] ?? 'O';

		return {
			hidden: setting === 'H',
			required: setting === 'R'
		};
	}

	#renderRatingField() {
		return /*html*/`
			<div class="mmx-form-field" part="field field--rating">
				<span class="mmx-form-label mmx-form-label--required">Your Rating</span>
				<mmx-rating-input
					part="rating"
					class="mmx-rating-form__rating"
					data-name="TGR_Rating"
					data-icon-set="${MMX.encodeEntities(MMX.coerceString(this.#flexSettings?.icon?.value, {fallback: 'star'}))}"
					data-active-color="${MMX.encodeEntities(this.#flexSettings?.active_color?.value ?? '')}"
					data-inactive-color="${MMX.encodeEntities(this.#flexSettings?.inactive_color?.value ?? '')}"
					required
				></mmx-rating-input>
			</div>
		`;
	}

	#renderField({name, label, type = 'text', required = false, hidden = false, autocomplete = '', textarea = false} = {}) {
		if (hidden) {
			return '';
		}

		const id = name;
		const attributes = `
			class="${textarea ? 'mmx-form-textarea' : 'mmx-form-input'} mmx-form-control"
			name="${MMX.encodeEntities(name)}"
			id="${MMX.encodeEntities(id)}"
			${MMX.valueIsEmpty(autocomplete) ? '' : `autocomplete="${MMX.encodeEntities(autocomplete)}"`}
			${required ? 'required' : ''}
		`;

		return /*html*/`
			<div class="mmx-form-field" part="field">
				<label class="mmx-form-label${required ? ' mmx-form-label--required' : ''}" for="${MMX.encodeEntities(id)}">
					${MMX.encodeEntities(label)}
				</label>
				${textarea ?
					/*html*/`<textarea ${attributes}></textarea>` :
					/*html*/`<input type="${MMX.encodeEntities(type)}" ${attributes} />`
				}
			</div>
		`;
	}

	#renderAdditionalFields() {
		return this.#additionalFields().reduce((content, field) => {
			if (MMX.valueIsEmpty(field?.code)) {
				return content;
			}

			return content + this.#renderField({
				name: `TGR_AdditionalFields:${field.code}`,
				label: field?.name ?? field.code
			});
		}, '');
	}

	#renderNotifyField() {
		if (!MMX.isTruthy(this.#flexSettings?.show_notify?.value) || this.#getFieldSettings('email').hidden) {
			return '';
		}

		return /*html*/`
			<div class="mmx-form-field" part="field field--notify">
				<label class="mmx-form-checkbox">
					<input class="mmx-form-checkbox__input" type="checkbox" name="TGR_Notify" value="1" />
					<span class="mmx-form-checkbox__caption">Notify me when my review is approved</span>
				</label>
			</div>
		`;
	}

	#renderRecaptchaField() {
		if (!this.#recaptchaEnabled()) {
			return '';
		}

		return /*html*/`
			<div class="mmx-form-field" part="field field--recaptcha" data-name="TGR_reCAPTCHA">
				<slot name="recaptcha"></slot>
			</div>
		`;
	}

	#renderSubmitButton() {
		const submitButton = this.#flexSettings?.submit_button;
		const theme_available = submitButton?.textsettings?.fields?.normal?.button_theme?.theme_available || false;
		const text = MMX.coerceString(submitButton?.value, {fallback: 'Submit'});

		return /*html*/`
			<mmx-button
				part="submit"
				data-type="button"
				data-theme="${theme_available}"
				data-theme-class="${MMX.encodeEntities(submitButton?.textsettings?.fields?.normal?.button_theme?.classname ?? '')}"
				data-width="${theme_available ? MMX.encodeEntities(submitButton?.textsettings?.fields?.normal?.button_width?.value ?? '') : ''}"
				data-style="${theme_available ? '' : 'primary'}"
				data-size="${theme_available ? '' : 'm'}"
			>
				${this.renderThemeStylesheetTemplate(theme_available)}
				${MMX.encodeEntities(text)}
			</mmx-button>
		`;
	}

	// Listeners
	#bindComponentEvents() {
		this.on('click', '[part~="cta-button"]', () => this.openDialog());
		this.on('click', '[part~="submit"]', (e) => this.#onSubmitClick(e));
		this.on('submit', '[part~="form"]', (e) => this.#onFormSubmit(e));
	}

	#dialog() {
		return this.shadowRoot.querySelector('[part~="dialog"]');
	}

	#form() {
		return this.shadowRoot.querySelector('[part~="form"]');
	}

	#submitButton() {
		return this.shadowRoot.querySelector('[part~="submit"]');
	}

	openDialog() {
		const dialog = this.#dialog();

		dialog?.showModal?.();
		dialog?.addEventListener?.('close', () => this.#setMessage(''), {once: true});
		this.#initRecaptcha();
	}

	// reCAPTCHA
	static #loadRecaptchaApi() {
		if (!MMX_RatingForm.#recaptchaLoader) {
			MMX_RatingForm.#recaptchaLoader = new Promise((resolve) => {
				window.mmxRatingFormRecaptchaLoaded = () => resolve(window.grecaptcha);

				const script = document.createElement('script');
				script.src = 'https://www.google.com/recaptcha/api.js?onload=mmxRatingFormRecaptchaLoaded&render=explicit';
				script.async = true;
				document.head.append(script);
			});
		}

		return MMX_RatingForm.#recaptchaLoader;
	}

	#initRecaptcha() {
		if (!this.#recaptchaEnabled() || this.#recaptchaWidgetId !== null) {
			return;
		}

		MMX_RatingForm.#loadRecaptchaApi().then((grecaptcha) => {
			if (this.#recaptchaWidgetId !== null) {
				return;
			}

			const container = this.#recaptchaContainer();

			// A container left behind by a replaced form instance still holds
			// its orphaned widget; clear it so a fresh widget can render
			if (container.hasChildNodes()) {
				container.replaceChildren();
			}

			this.#recaptchaWidgetId = grecaptcha.render(container, {
				sitekey: this.#moduleSettings.recaptcha.public_key
			});
		});
	}

	// reCAPTCHA's frames find each other through named window properties, which
	// only exist for iframes in the document tree, so the widget's container
	// must live in the OUTERMOST host's light DOM and reach the dialog through
	// a chain of forwarding slots (each enclosing component renders
	// <slot name="recaptcha" slot="recaptcha"> inside this element's tag).
	// Living outside every shadow root also means re-renders never destroy it.
	#recaptchaContainer() {
		let host = this;

		while (host.getRootNode() instanceof ShadowRoot) {
			host = host.getRootNode().host;
		}

		let container = host.querySelector(':scope > [slot="recaptcha"]');

		if (!container) {
			container = MMX.createElement({
				type: 'div',
				attributes: {
					slot: 'recaptcha',
					class: 'mmx-skip-mutation'
				}
			});
			host.append(container);
		}

		return container;
	}

	#recaptchaToken() {
		if (!this.#recaptchaEnabled()) {
			return '';
		}

		try {
			return window.grecaptcha?.getResponse?.(this.#recaptchaWidgetId) ?? '';
		} catch (e) {
			return '';
		}
	}

	// Form Submit / AJAX
	#onSubmitClick(e) {
		e?.preventDefault?.();

		if (this.#submitButton()?.disabled) {
			return;
		}

		this.#form()?.requestSubmit?.();
	}

	#onFormSubmit(e) {
		e.preventDefault();

		const form = e.target;
		const submitButton = this.#submitButton();

		if (!form.checkValidity()) {
			return;
		}

		this.#setMessage('');
		this.#clearFieldErrors(form);

		if (this.#recaptchaEnabled() && MMX.valueIsEmpty(this.#recaptchaToken())) {
			this.#setMessage('Please complete the reCAPTCHA.', 'error');
			return;
		}

		if (submitButton) {
			submitButton.disabled = true;
		}

		this.#addReview(form)
			.then(() => this.#formSubmitted())
			.catch((response) => this.#formSubmitError({response, form, submitButton}));
	}

	#addReview(form) {
		return MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Module',
				Module_Code: 'tgreviews',
				Module_Function: 'Runtime_Product_Review_Insert',
				TGR_Product_Code: this.#product?.code,
				TGR_Order_ID: MMX.coerceNumber(this.#moduleSettings?.order_id),
				...this.#reviewParams(form)
			}
		})
		.then((data) => {
			return data?.success ? Promise.resolve(data) : Promise.reject(data);
		});
	}

	#reviewParams(form) {
		const additionalFieldPrefix = 'TGR_AdditionalFields:';
		const params = {
			TGR_AdditionalFields: {}
		};
		const formData = new FormData(form);

		this.#fragmentForms().forEach((fragmentForm) => {
			new FormData(fragmentForm).forEach((value, name) => formData.append(name, value));
		});

		formData.forEach((value, name) => {
			if (name.startsWith(additionalFieldPrefix)) {
				params.TGR_AdditionalFields[name.slice(additionalFieldPrefix.length)] = value;
				return;
			}

			params[name] = value;
		});

		params.TGR_Rating = MMX.coerceNumber(params.TGR_Rating);
		params.TGR_Notify = MMX.isTruthy(params.TGR_Notify);

		if (this.#recaptchaEnabled()) {
			params.TGR_reCAPTCHA = this.#recaptchaToken();
		}

		return params;
	}

	#fragmentForms() {
		const slot = this.shadowRoot?.querySelector?.('slot[name="review-form-fragment"]');

		return (slot?.assignedElements?.({flatten: true}) ?? []).map((container) => {
			if (container instanceof HTMLFormElement) {
				return container;
			}

			let form = container.querySelector(':scope form');

			if (!form) {
				form = document.createElement('form');
				form.addEventListener('submit', (e) => e.preventDefault());
				form.append(...container.childNodes);
				container.append(form);
			}

			return form;
		});
	}

	#formSubmitted() {
		this.#showConfirmation();

		this.dispatchEvent(new CustomEvent('review:added', {
			bubbles: true,
			composed: true,
			detail: {
				product_code: this.#product?.code
			}
		}));
	}

	#showConfirmation() {
		const form = this.#form();

		if (!form) {
			return;
		}

		const confirmation = document.createElement('div');
		confirmation.innerHTML = this.#renderConfirmation();
		form.replaceWith(...confirmation.childNodes);
	}

	#formSubmitError({response, form, submitButton} = {}) {
		const fallback = MMX.coerceString(this.#flexSettings?.messages?.error_message?.value, {fallback: 'An error has occurred.'});
		const errorFieldLabels = this.#applyFieldErrors(form, response?.error_fields);

		if (errorFieldLabels.length) {
			this.#setMessage(`Please correct the following ${errorFieldLabels.length === 1 ? 'field' : 'fields'}: ${errorFieldLabels.join(', ')}`, 'error');
		} else {
			this.#setMessage(response?.error_message ?? fallback, 'error');
		}

		if (this.#recaptchaEnabled() && this.#recaptchaWidgetId !== null) {
			window.grecaptcha?.reset?.(this.#recaptchaWidgetId);
		}

		if (submitButton) {
			submitButton.disabled = false;
		}
	}

	#applyFieldErrors(form, errors) {
		const labels = [];

		if (!form || MMX.arrayIsEmpty(errors)) {
			return labels;
		}

		let firstInvalidElement;

		errors.forEach((error) => {
			if (MMX.valueIsEmpty(error?.error_field)) {
				return;
			}

			const element = form.querySelector(`[name="${CSS.escape(error.error_field)}"], [data-name="${CSS.escape(error.error_field)}"]`);
			const field = element?.closest?.('.mmx-form-field');

			labels.push(this.#fieldErrorLabel(field, error.error_field));

			if (!field) {
				return;
			}

			field.classList.add('mmx-form-field--error');

			const message = document.createElement('div');
			message.className = 'mmx-form-field-error-message';
			message.textContent = error?.error_message ?? '';
			field.append(message);

			firstInvalidElement ??= element;
		});

		firstInvalidElement?.focus?.();

		return labels;
	}

	#fieldErrorLabel(field, errorField) {
		const label = field?.querySelector?.('label, .mmx-form-label')?.textContent?.trim();

		return MMX.valueIsEmpty(label) ? errorField.replace(/^TGR_(AdditionalFields:)?/, '') : label;
	}

	#clearFieldErrors(form) {
		if (!form) {
			return;
		}

		form.querySelectorAll('.mmx-form-field--error').forEach((field) => field.classList.remove('mmx-form-field--error'));
		form.querySelectorAll('.mmx-form-field-error-message').forEach((message) => message.remove());
	}

	#setMessage(text = '', style = '') {
		const messageElement = this.shadowRoot.querySelector('[part~="message"]');

		if (!messageElement) {
			return;
		}

		if (MMX.valueIsEmpty(text)) {
			messageElement.innerHTML = '';
			return;
		}

		messageElement.innerHTML = this.renderBadgeMessage({
			badgeTheme: style === 'error' ? this.#flexSettings?.messages?.error_message?.textsettings?.fields?.normal?.badge_theme : undefined,
			style,
			content: MMX.encodeEntities(text)
		});
	}
};

if (!customElements.get('mmx-rating-form')) {
	customElements.define('mmx-rating-form', MMX_RatingForm);
}

/**
 * MMX / Rating Reviews
 */

window.MMX_RatingReviews ??= class MMX_RatingReviews extends MMX_Element {

	static get props() {
		return {};
	}

	styleResourceCodes = ['mmx-base', 'mmx-forms', 'mmx-rating', 'mm-theme-styles'];
	renderUniquely = true;
	lifecycleReady = false;

	#product = {};
	#moduleSettings = {};
	#flexSettings = {};
	#observer = null;

	#loaded = false;
	#appendReviews = false;
	#errorMessage = '';
	#reviews = [];
	#breakdown = [];
	#average = {};
	#reviewCount = 0;
	#totalCount = 0;
	#offset = 0;
	#sort = '';
	#ratingFilter = 0;

	constructor() {
		super();
		this.makeComponent();
		this.#bindComponentEvents();
	}

	// Data
	onDataChange() {
		this.#product = this.data?.product ?? {};
		this.#moduleSettings = this.data?.moduleSettings ?? {};
		this.#flexSettings = this.data?.flexSettings ?? {};
		this.#sort = MMX.coerceString(this.#flexSettings?.default_sort?.value, {fallback: '-created'});
		this.#lazyLoad();
	}

	// Defer the first request until the component is near the viewport. A hidden
	// tab panel / closed accordion never intersects, so revealing it triggers the load.
	#lazyLoad() {
		this.#observer?.disconnect();

		this.#observer = new IntersectionObserver((entries) => {
			if (!entries.some(entry => entry.isIntersecting)) {
				return;
			}

			this.#observer.disconnect();
			this.#load();
		}, {rootMargin: '200px'});

		this.#observer.observe(this);
	}

	disconnected() {
		this.#observer?.disconnect();
	}

	#perPage() {
		const perPage = MMX.coerceNumber(this.#flexSettings?.per_page?.value);

		return perPage > 0 ? perPage : 5;
	}

	#showBreakdown() {
		return MMX.isTruthy(this.#flexSettings?.show_breakdown?.value);
	}

	#sortOptions() {
		const options = this.#moduleSettings?.sort_options;

		if (Array.isArray(options) && options.length) {
			return options;
		}

		return [
			{value: '-id', label: 'Default'},
			{value: '-created', label: 'Most Recent'},
			{value: 'created', label: 'Least Recent'},
			{value: '-rating', label: 'Highest Rating'},
			{value: 'rating', label: 'Lowest Rating'}
		];
	}

	#additionalFields() {
		return Array.isArray(this.#moduleSettings?.additional_fields) ? this.#moduleSettings.additional_fields : [];
	}

	// Public API
	reload() {
		this.#observer?.disconnect();
		this.#load();
	}

	loadMore() {
		if (!this.#hasMoreReviews()) {
			return;
		}

		this.#offset = this.#reviews.length;
		this.#appendReviews = true;
		this.#load();
	}

	// Load
	#load() {
		if (MMX.valueIsEmpty(this.#product?.code)) {
			return;
		}

		MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Module',
				Module_Code: 'tgreviews',
				Module_Function: 'Runtime_Load_Product_Reviews',
				TGR_Product_Code: this.#product?.code,
				TGR_Count: this.#perPage(),
				TGR_Offset: this.#offset,
				TGR_Sort: this.#sort,
				TGR_Show_Rating: this.#ratingFilter > 0 ? this.#ratingFilter : undefined,
				filter: MMX.cacheKeysFilters(this.#product)
			}
		})
		.then((response) => this.#reviewsLoaded(response))
		.catch((response) => this.#reviewsFailedToLoad(response));
	}

	#reviewsLoaded(response) {
		const data = response?.data ?? {};

		this.#breakdown = Array.isArray(data?.breakdown) ? data.breakdown : [];
		this.#average = data?.average ?? {};
		this.#reviewCount = MMX.coerceNumber(this.#average?.count);
		this.#totalCount = MMX.coerceNumber(data?.total_count);
		this.#offset = MMX.coerceNumber(data?.start_offset);

		const reviews = Array.isArray(data?.data) ? data.data : [];

		this.#reviews = this.#appendReviews ? [...this.#reviews, ...reviews] : reviews;
		this.#appendReviews = false;
		this.#errorMessage = '';
		this.#loaded = true;
		this.forceUpdate();
	}

	#reviewsFailedToLoad(response = {}) {
		this.#appendReviews = false;

		if (response?.error_code === 'EOF') {
			this.#reviewsLoaded({data: {}});
			return;
		}

		this.#errorMessage = MMX.coerceString(response?.error_message, {fallback: 'There was a problem loading the reviews.'});
		this.#loaded = true;
		this.forceUpdate();
	}

	// Load More
	#hasMoreReviews() {
		return this.#reviews.length < this.#totalCount;
	}

	// Render
	render() {
		return /*html*/`
			<div
				part="wrapper"
				class="mmx-rating-reviews${this.typographyThemeClass(this.#flexSettings?.review_text_typography)}"
				style="${MMX.valueIsEmpty(this.#flexSettings?.active_color?.value) ? '' : `--mmx-rating__active-color: ${MMX.encodeEntities(this.#flexSettings.active_color.value)};`}${MMX.valueIsEmpty(this.#flexSettings?.inactive_color?.value) ? '' : ` --mmx-rating__inactive-color: ${MMX.encodeEntities(this.#flexSettings.inactive_color.value)};`}"
			>
				${this.#renderHeading()}
				${this.#renderContent()}
			</div>
		`;
	}

	#renderHeading() {
		const heading = this.#flexSettings?.heading;

		if (MMX.valueIsEmpty(heading?.value)) {
			return '';
		}

		return /*html*/`
			<div part="heading" class="mmx-rating-reviews__heading">
				${this.renderTextProperty(heading, {
					prefix: 'heading_',
					className: 'heading',
					defaultStyle: 'title-4',
					defaultTag: 'p'
				})}
			</div>
		`;
	}

	#renderContent() {
		if (!this.#loaded) {
			return /*html*/'<div part="loading" class="mmx-rating-reviews__loading">Loading reviews&hellip;</div>';
		}

		if (this.#errorMessage) {
			return /*html*/`
				<div part="error" class="mmx-rating-reviews__error">
					${this.renderBadgeMessage({
						badgeTheme: this.#flexSettings?.message_badges?.error_badge,
						style: 'warning',
						content: MMX.encodeEntities(this.#errorMessage)
					})}
				</div>
			`;
		}

		if (this.#reviewCount <= 0) {
			return /*html*/`
				<div part="empty" class="mmx-rating-reviews__empty">
					${this.renderBadgeMessage({
						badgeTheme: this.#flexSettings?.message_badges?.empty_badge,
						style: 'info',
						content: 'There are no reviews for this product yet.'
					})}
				</div>
			`;
		}

		return /*html*/`
			${this.#renderBreakdown()}
			${this.#renderToolbar()}
			${this.#renderReviews()}
			${this.#renderLoadMore()}
		`;
	}

	// Render: Breakdown
	#renderBreakdown() {
		if (!this.#showBreakdown() || this.#reviewCount <= 0) {
			return '';
		}

		return /*html*/`
			<div part="breakdown" class="mmx-rating-reviews__breakdown">
				${this.#renderBreakdownSummary()}
				${this.#renderBreakdownRows()}
			</div>
		`;
	}

	#renderBreakdownRows() {
		if (MMX.arrayIsEmpty(this.#breakdown)) {
			return '';
		}

		const rows = [...this.#breakdown].sort((a, b) => b.rating - a.rating);

		return /*html*/`
			<div part="breakdown-rows" class="mmx-rating-reviews__breakdown-rows">
				${rows.map((row) => this.#renderBreakdownRow(row)).join('')}
			</div>
		`;
	}

	#averageRating() {
		return Math.round(MMX.coerceNumber(this.#average?.rating) * 10) / 10;
	}

	#renderBreakdownSummary() {
		const average = this.#averageRating();

		return /*html*/`
			<div part="breakdown-summary" class="mmx-rating-reviews__breakdown-summary">
				<span part="breakdown-summary-score" class="mmx-rating-reviews__breakdown-summary-score">${MMX.encodeEntities(average)}</span>
				<mmx-rating part="breakdown-summary-rating" data-rating="${MMX.encodeEntities(average)}" ${this.#ratingAttributes()}></mmx-rating>
				${this.#renderBreakdownSummaryCount()}
			</div>
		`;
	}

	#renderBreakdownSummaryCount() {
		const text = `${MMX.encodeEntities(this.#reviewCount)} ${MMX.pluralize('review', this.#reviewCount)}`;

		if (this.#ratingFilter <= 0) {
			return /*html*/`<span part="breakdown-summary-count" class="mmx-rating-reviews__breakdown-summary-count">${text}</span>`;
		}

		return this.#renderLinkButton({
			part: 'clear-filter breakdown-summary-count breakdown-summary-count-button',
			title: 'Show all reviews',
			content: text
		});
	}

	#renderBreakdownRow(row = {}) {
		const rating = MMX.coerceNumber(row?.rating);
		const count = MMX.coerceNumber(row?.count);
		const percent = this.#reviewCount > 0 ? Math.max(0, Math.min(100, Math.round((count / this.#reviewCount) * 100))) : 0;
		const active = this.#ratingFilter === rating;

		return /*html*/`
			<button
				type="button"
				part="breakdown-row"
				class="mmx-rating-reviews__breakdown-row"
				data-rating="${MMX.encodeEntities(rating)}"
				aria-pressed="${active}"
				title="Show only ${MMX.encodeEntities(rating)}-${MMX.pluralize('star', rating)} reviews"
			>
				<span part="breakdown-label" class="mmx-rating-reviews__breakdown-label">
					${MMX.encodeEntities(rating)}
					<mmx-icon part="breakdown-icon">${MMX.encodeEntities(MMX.coerceString(this.#flexSettings?.icon?.value, {fallback: 'star'}))}-full</mmx-icon>
				</span>
				<span part="breakdown-bar" class="mmx-rating-reviews__breakdown-bar">
					<span part="breakdown-bar-fill" class="mmx-rating-reviews__breakdown-bar-fill" style="width: ${MMX.encodeEntities(percent)}%;"></span>
				</span>
				<span part="breakdown-count" class="mmx-rating-reviews__breakdown-count">${MMX.encodeEntities(count)}</span>
			</button>
		`;
	}

	// Render: Toolbar
	#renderToolbar() {
		return /*html*/`
			<div part="toolbar" class="mmx-rating-reviews__toolbar">
				<span part="count" class="mmx-rating-reviews__count" role="status">
					${MMX.encodeEntities(this.#countText())}
					${this.#renderClearFilter()}
				</span>
				${this.#renderSortSelect()}
			</div>
		`;
	}

	#countText() {
		if (this.#totalCount <= 0) {
			return this.#ratingFilter > 0 ? `No ${this.#ratingFilter}-star reviews` : 'No reviews';
		}

		return `Showing ${this.#reviews.length} of ${this.#totalCount} ${MMX.pluralize('review', this.#totalCount)}`;
	}

	#renderClearFilter() {
		if (this.#ratingFilter <= 0) {
			return '';
		}

		return this.#renderLinkButton({
			part: 'clear-filter',
			content: `Clear ${MMX.encodeEntities(this.#ratingFilter)}-star filter`
		});
	}

	#renderSortSelect() {
		return /*html*/`
			<div class="mmx-form-select" part="sort-select">
				<select class="mmx-form-select__dropdown" part="sort-select-dropdown" aria-label="Sort Reviews">
					${this.#sortOptions().map((option) => /*html*/`
						<option value="${MMX.encodeEntities(option?.value)}" ${option?.value === this.#sort ? 'selected' : ''}>${MMX.encodeEntities(option?.label)}</option>
					`).join('')}
				</select>
			</div>
		`;
	}

	// Render: Reviews
	#renderReviews() {
		if (MMX.arrayIsEmpty(this.#reviews)) {
			return /*html*/'<div part="empty" class="mmx-rating-reviews__empty">No reviews matched.</div>';
		}

		return /*html*/`
			<div part="reviews" class="mmx-rating-reviews__reviews">
				${this.#reviews.map((review) => this.#renderReview(review)).join('')}
			</div>
		`;
	}

	#ratingAttributes() {
		const icon = MMX.coerceString(this.#flexSettings?.icon?.value, {fallback: 'star'});

		return `
			data-icon-set="${MMX.encodeEntities(icon)}"
			data-active-color="${MMX.encodeEntities(this.#flexSettings?.active_color?.value ?? '')}"
			data-inactive-color="${MMX.encodeEntities(this.#flexSettings?.inactive_color?.value ?? '')}"
		`;
	}

	#renderLinkButton({part = '', title = '', content = ''} = {}) {
		const buttonTheme = this.#flexSettings?.link_button_theme;
		const theme_available = buttonTheme?.theme_available ?? false;

		return /*html*/`
			<mmx-button
				part="${part}"
				data-type="button"
				${MMX.valueIsEmpty(title) ? '' : `title="${MMX.encodeEntities(title)}"`}
				data-theme="${theme_available}"
				data-theme-class="${MMX.encodeEntities(buttonTheme?.classname ?? '')}"
				data-style="${theme_available ? '' : 'secondary-link'}"
				data-size="${theme_available ? '' : 's'}"
			>
				${this.renderThemeStylesheetTemplate(theme_available)}
				${content}
			</mmx-button>
		`;
	}

	#renderReview(review = {}) {
		return /*html*/`
			<article part="review" class="mmx-rating-reviews__review">
				<div part="review-header" class="mmx-rating-reviews__review-header">
					<mmx-rating data-rating="${MMX.encodeEntities(review?.rating)}" ${this.#ratingAttributes()}></mmx-rating>
					${MMX.valueIsEmpty(review?.title) ? '' : /*html*/`<span part="review-title" class="mmx-rating-reviews__review-title${this.typographyThemeClass(this.#flexSettings?.review_title_typography)}">${MMX.encodeEntities(review.title)}</span>`}
				</div>
				<div part="review-meta" class="mmx-rating-reviews__review-meta">
					${this.#renderReviewMeta(review)}
				</div>
				${MMX.valueIsEmpty(review?.summary) ? '' : /*html*/`<p part="review-summary" class="mmx-rating-reviews__review-summary">${MMX.encodeEntities(review.summary)}</p>`}
				${this.#renderReviewAdditionalFields(review)}
				${this.#renderReviewReply(review)}
			</article>
		`;
	}

	#renderReviewMeta(review = {}) {
		const meta = [review?.name, review?.location, this.#reviewDate(review)]
			.filter((value) => !MMX.valueIsEmpty(value))
			.map((value) => /*html*/`<span class="mmx-rating-reviews__review-meta-item">${MMX.encodeEntities(value)}</span>`)
			.join('');

		return meta + this.#renderVerifiedBadge(review);
	}

	#reviewDate(review = {}) {
		const created = MMX.coerceNumber(review?.created);

		if (created <= 0) {
			return '';
		}

		return new Date(created * 1000).toLocaleDateString(undefined, {year: 'numeric', month: 'long', day: 'numeric'});
	}

	#renderVerifiedBadge(review = {}) {
		if (!MMX.isTruthy(review?.verified)) {
			return '';
		}

		return this.renderBadgeMessage({
			badgeTheme: this.#flexSettings?.verified_badge,
			style: 'success',
			attributes: {
				part: 'review-verified',
				class: 'mmx-rating-reviews__review-verified',
				'data-display': 'inline-block'
			},
			content: /*html*/`
				<mmx-icon part="review-verified-icon">check</mmx-icon>
				Verified Buyer
			`
		});
	}

	#renderReviewAdditionalFields(review = {}) {
		const labels = new Map(this.#additionalFields().map((field) => [field?.code, field?.name]));
		const content = Object.entries(review?.AdditionalFields ?? {})
			.filter(([, value]) => !MMX.valueIsEmpty(value))
			.map(([code, value]) => /*html*/`
				<div part="review-additional-field" class="mmx-rating-reviews__review-additional-field">
					<span part="review-additional-field-label" class="mmx-rating-reviews__review-additional-field-label">${MMX.encodeEntities(labels.get(code) ?? code)}:</span>
					${MMX.encodeEntities(value)}
				</div>
			`)
			.join('');

		if (MMX.valueIsEmpty(content)) {
			return '';
		}

		return /*html*/`<div part="review-additional-fields" class="mmx-rating-reviews__review-additional-fields">${content}</div>`;
	}

	#renderReviewReply(review = {}) {
		if (MMX.valueIsEmpty(review?.store_rply)) {
			return '';
		}

		return /*html*/`
			<div part="review-reply" class="mmx-rating-reviews__review-reply">
				<span part="review-reply-label" class="mmx-rating-reviews__review-reply-label">Store Response</span>
				${MMX.encodeEntities(review.store_rply)}
			</div>
		`;
	}

	// Render: Load More
	#renderLoadMore() {
		if (!this.#hasMoreReviews()) {
			return '';
		}

		const loadMoreButton = this.#flexSettings?.load_more_button;
		const theme_available = loadMoreButton?.textsettings?.fields?.normal?.button_theme?.theme_available || false;
		const text = MMX.coerceString(loadMoreButton?.value, {fallback: 'Load More Reviews'});

		return /*html*/`
			<div part="load-more" class="mmx-rating-reviews__load-more">
				<mmx-button
					part="load-more-button"
					data-type="button"
					data-theme="${theme_available}"
					data-theme-class="${MMX.encodeEntities(loadMoreButton?.textsettings?.fields?.normal?.button_theme?.classname ?? '')}"
					data-style="${theme_available ? '' : 'secondary'}"
					data-size="${theme_available ? '' : 'm'}"
				>
					${this.renderThemeStylesheetTemplate(theme_available)}
					${MMX.encodeEntities(text)}
				</mmx-button>
			</div>
		`;
	}

	// Listeners
	#bindComponentEvents() {
		this.on('change', '[part~="sort-select-dropdown"]', (e, select) => this.#onSortChange(select));
		this.on('click', '[part~="breakdown-row"]', (e, row) => this.#onBreakdownRowClick(row));
		this.on('click', '[part~="clear-filter"]', () => this.#onClearFilterClick());
		this.on('click', '[part~="load-more-button"]', () => this.loadMore());
	}

	#onSortChange(select) {
		this.#sort = select?.value ?? '';
		this.#offset = 0;
		this.#load();
	}

	#onBreakdownRowClick(row) {
		const rating = MMX.coerceNumber(row?.dataset?.rating);

		this.#ratingFilter = this.#ratingFilter === rating ? 0 : rating;
		this.#offset = 0;
		this.#load();
	}

	#onClearFilterClick() {
		this.#ratingFilter = 0;
		this.#offset = 0;
		this.#load();
	}
};

if (!customElements.get('mmx-rating-reviews')) {
	customElements.define('mmx-rating-reviews', MMX_RatingReviews);
}

/* mmx-bundle-component: mmx-wishlist */
window.MMX_AtwlButton ??= class MMX_AtwlButton extends MMX_Element {
	static get props() {
		return {
			'product-code': {
				allowAny: true,
				default: null
			},
			'icon-set': {
				options: [
					'heart',
					'flag',
					'star'
				],
				default: 'heart'
			},
			color: {
				allowAny: true,
				default: 'currentColor'
			},
			added: {
				isBoolean: true,
				default: false
			}
		};
	}

	styleResourceCodes = ['mmx-base', 'mmx-wishlist'];
	renderUniquely = true;

	constructor() {
		super();
		this.makeComponent();
	}

	// Render
	render() {
		if (this.#slottedTrigger()) {
			return /*html*/`
				<slot name="trigger"></slot>
			`;
		}

		return /*html*/`
			<button
				class="mmx-atwl-button"
				part="trigger"
				type="button"
				title="Add to Wishlist"
				style="--mmx-wishlist__icon-color: ${MMX.encodeEntities(this.getPropValue('color'))};"
			>
				<mmx-icon class="mmx-atwl-button__icon" data-name="${MMX.encodeEntities(this.#getIconName())}"></mmx-icon>
			</button>
		`;
	}

	#getIconName() {
		const iconSet = this.getPropValue('icon-set');
		const modifier = this.getPropValue('added') ? 'full' : 'empty';
		return `${iconSet}-${modifier}`;
	}

	afterRender() {
		this.#trigger().addEventListener('click', this.#onTriggerClick.bind(this));
	}

	// Trigger
	#trigger() {
		return this.#slottedTrigger() ?? this.#shadowTrigger();
	}

	#slottedTrigger() {
		return this.querySelector('[slot="trigger"]');
	}

	#shadowTrigger() {
		return this.shadowRoot.querySelector('[part~="trigger"]');
	}

	#onTriggerClick(e) {
		e.preventDefault();
		this.#createDialog();
	}

	// Dialog
	#createDialog() {
		MMX_AtwlDialog.create({
			productCode: this.getPropValue('product-code'),
			button: this,
			settings: this.#getAddToWishlistSettings()
		});
	}

	#getAddToWishlistSettings() {
		const provider = MMX.closestElement('[data-add-to-wishlist-settings-provider]', this);
		return provider?.getAddToWishlistSettings?.() ?? null;
	}

	// Public Methods
	setAdded(added = true) {
		this.setAttribute('data-added', MMX.isTruthy(added) ? true : false);
	}
};

if (!customElements.get('mmx-atwl-button')) {
	customElements.define('mmx-atwl-button', MMX_AtwlButton);
}

window.MMX_AtwlDialog ??= class MMX_AtwlDialog extends MMX_Element {
	#productCode = null;
	#settings = null;
	#button = null;
	#buttonThemes = null;
	#wishlistId = null;

	static get props() {
		return {};
	}

	styleResourceCodes = ['mmx-base', 'mmx-forms', 'mmx-wishlist'];
	renderUniquely = true;

	constructor() {
		super();
		this.makeComponent();
	}

	render() {
		return /*html*/`
			<mmx-dialog class="mmx-atwl-dialog"></mmx-dialog>
		`;
	}

	afterRender() {
		this.#bindEvents();
	}

	#bindEvents() {
		this.#dialog().addEventListener('close', this.#onDialogClose.bind(this));
	}

	static create({productCode, button, settings} = {}) {
		MMX.createElement({
			type: 'mmx-atwl-dialog',
			parent: document.body,
			data: {
				productCode,
				button,
				settings
			}
		});
	}

	// Data
	onDataChange() {
		this.#productCode = this.data?.productCode ?? null;
		this.#settings = this.data?.settings ?? null;
		this.#button = this.data?.button ?? null;
		this.#buttonThemes = {
			primary: {
				available: this.#settings?.dialog?.primary_button_theme?.theme_available ?? false,
				classname: this.#settings?.dialog?.primary_button_theme?.classname ?? 'primary'
			},
			secondary: {
				available: this.#settings?.dialog?.secondary_button_theme?.theme_available ?? false,
				classname: this.#settings?.dialog?.secondary_button_theme?.classname ?? 'secondary'
			},
			tertiary: {
				available: this.#settings?.dialog?.tertiary_button_theme?.theme_available ?? false,
				classname: this.#settings?.dialog?.tertiary_button_theme?.classname ?? 'display-link'
			}
		};

		this.#loadWishlists();
	};

	// Dialog
	#dialog() {
		return this.shadowRoot.querySelector('.mmx-atwl-dialog');
	}

	#renderDialog({content = '', heading = ''} = {}) {
		this.#dialog().innerHTML = /*html*/`
			<div slot="header">
				${this.#renderDialogHeading(heading)}
			</div>
			<div slot="content">
				${content}
			</div>
		`;
	}

	#renderDialogHeading(text = '') {
		return /*html*/`
			<mmx-text
				data-theme="${MMX.encodeEntities(this.#settings?.dialog?.heading_typography_theme?.theme_available)}"
				data-theme-class="${MMX.encodeEntities(this.#settings?.dialog?.heading_typography_theme?.classname)}"
				data-style="title-4"
			>
				${MMX.encodeEntities(text)}
			</mmx-text>
		`;
	}

	#showDialog({heading = '', content = ''} = {}) {
		this.#renderDialog({
			heading,
			content
		});
		this.#dialog().showModal();
	}

	#showDialogError({heading = 'Error', content = ''} = {}) {
		this.#showDialog({
			heading,
			content: this.#renderMessage({
				style: 'error',
				content: MMX.encodeEntities(content)
			})
		});
	}

	// Only error messages have a badge; other styles render legacy
	#renderMessage({style = 'info', content = '', badgeTheme, attributes = {}} = {}) {
		return this.renderBadgeMessage({
			badgeTheme: badgeTheme ?? (style === 'error' ? this.#settings?.dialog?.error_badge_theme : {}),
			style,
			content,
			attributes
		});
	}

	#onDialogClose() {
		this.remove();
	}

	// Wishlists
	#loadWishlists() {
		MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Runtime_WishListList_Load_Query'
			}
		})
			.then(response => {
				this.#handleWishlistsLoaded(response?.data?.data);
			})
			.catch(response => {
				if (response?.error_code === 'wishlist_customer_login') {
					this.#handleWishlistsLoadedWithoutCustomer();
				}
				else {
					this.#handleWishlistsLoadedError(response);
				}
			});
	}

	#handleWishlistsLoaded(wishlists = []) {
		this.#showWishlistsDialog(wishlists);
	}

	#handleWishlistsLoadedWithoutCustomer() {
		this.#showLoginDialog();
	}

	#handleWishlistsLoadedError(response) {
		this.#showDialogError({
			heading: 'Error loading wishlists',
			content: response?.error_message ?? 'There was a problem loading your wishlists.'
		});
	}

	#showWishlistsDialog(wishlists = []) {
		if (MMX.arrayIsEmpty(wishlists)) {
			this.#showEmptyWishlistsDialog();
		}
		else {
			this.#showFullWishlistsDialog(wishlists);
		}
	}

	// Wishlists
	#showFullWishlistsDialog(wishlists = []) {
		this.#showDialog({
			heading: MMX.coerceString(this.#settings?.select_wishlist?.heading?.value, {fallback: 'Select a Wishlist'}),
			content: this.#renderWishlists(wishlists)
		});

		this.#bindWishlistsEvents();
	}

	#renderWishlists(wishlists = []) {
		if (MMX.arrayIsEmpty(wishlists)) {
			return '';
		}

		return /*html*/`
			<div class="mmx-atwl-dialog__wishlists" part="wishlist-list">
				${wishlists.map(wishlist => {
					return this.#renderWishlist(wishlist);
				}).join('')}
			</div>
			${this.#renderShowAddWishlistButton({
				text: MMX.coerceString(this.#settings?.select_wishlist?.button?.value, {fallback: 'Add Wishlist'}),
				theme: 'secondary'
			})}
		`;
	}

	#renderWishlist(wishlist = {}) {
		return /*html*/`
			<button class="mmx-atwl-dialog__wishlist" type="button" data-wishlist-id="${MMX.encodeEntities(wishlist.id)}">
				<mmx-text
					data-theme="${MMX.encodeEntities(this.#settings?.dialog?.wishlist_typography_theme?.theme_available)}"
					data-theme-class="${MMX.encodeEntities(this.#settings?.dialog?.wishlist_typography_theme?.classname)}"
					data-style="subheading-xs"
				>
					${MMX.encodeEntities(wishlist.title)}
					<span class="mmx-atwl-dialog__wishlist-visibility">${wishlist.shared ? 'Public' : 'Private'}</span>
				</mmx-text>
			</button>
		`;
	}

	#bindWishlistsEvents() {
		this.#wishlistItems()?.forEach?.(wishlistItem => {
			wishlistItem.addEventListener('click', this.#onWishlistClick.bind(this, wishlistItem.dataset.wishlistId));
		});
		this.#bindShowAddWishlistButtonEvent();
	}

	#wishlistItems() {
		return this.shadowRoot.querySelectorAll('.mmx-atwl-dialog__wishlist');
	}

	#onWishlistClick(wishlistId, e) {
		e.preventDefault();
		this.#addItemToWishlist(wishlistId);
	}

	// Empty Wishlists
	#showEmptyWishlistsDialog() {
		this.#showDialog({
			heading: MMX.coerceString(this.#settings?.empty_wishlists?.heading?.value, {fallback: 'Start Your Wishlist'}),
			content: this.#renderEmptyWishlists()
		});

		this.#bindShowAddWishlistButtonEvent();
	}

	#renderEmptyWishlists() {
		const message = MMX.coerceString(this.#settings?.empty_wishlists?.message?.value, {fallback: "You don't have any wishlists yet."});
		const buttonText = MMX.coerceString(this.#settings?.empty_wishlists?.button?.value, {fallback: 'Add Wishlist'});

		return /*html*/`
			${this.#renderMessage({
				badgeTheme: this.#settings?.empty_wishlists?.message?.textsettings?.fields?.normal?.badge_theme,
				style: 'info',
				content: MMX.encodeEntities(message),
				attributes: {class: 'mmx-atwl-dialog__empty-message'}
			})}
			${this.#renderShowAddWishlistButton({
				text: buttonText,
				theme: 'primary'
			})}
		`;
	}

	// Show Add Wishlists
	#renderShowAddWishlistButton({text = '', theme = 'primary'} = {}) {
		return /*html*/`
			<mmx-button
				id="show-add-wishlist"
				class="mmx-atwl-dialog__submit-button"
				data-width="full"
				data-theme="${MMX.encodeEntities(this.#buttonThemes[theme].available)}"
				data-theme-class="${MMX.encodeEntities(this.#buttonThemes[theme].classname)}"
			>
				${MMX.encodeEntities(text)}
			</mmx-button>
		`;
	}

	#bindShowAddWishlistButtonEvent() {
		this.#showAddWishlistButton()?.addEventListener?.('click', this.#onShowAddWishlistButtonClick.bind(this));
	}

	#showAddWishlistButton() {
		return this.shadowRoot.querySelector('#show-add-wishlist');
	}

	#onShowAddWishlistButtonClick(e) {
		e.preventDefault();
		this.#showAddWishlistDialog();
	}

	// Wishlist Item Insert
	#addItemToWishlist(wishlistId) {
		this.#wishlistId = wishlistId;
		this.#insertWishlistItem();
	}

	#insertWishlistItem({WishList_ID = this.#wishlistId, Product_Code = this.#productCode, Quantity = 1, Attributes = []} = {}) {
		return MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Runtime_WishListItemList_Insert',
				WishList_ID,
				Products: [
					{
						Product_Code,
						Quantity,
						Attributes
					}
				]
			}
		})
			.then((response) => {
				if (Array.isArray(response.data.skipped_products)) {
					this.#handleWishlistItemInsertErrorSkippedProducts(response.data.skipped_products);
				}
				else {
					this.#handleWishlistItemInserted();
				}
			})
			.catch(response => {
				if (response?.error_code === 'wishlist_customer_login') {
					this.#handleWishlistItemInsertLoginError();
				}
				else {
					this.#handleWishlistItemInsertError(response);
				}
			});
	}

	#handleWishlistItemInserted() {
		this.#dialog().close();
		this.#button?.setAdded?.(true);
	}

	#handleWishlistItemInsertLoginError() {
		this.#showLoginDialog();
	}

	#handleWishlistItemInsertErrorSkippedProducts(skippedProducts = []) {
		if (skippedProducts.length === 1 && skippedProducts[0].error_code === 'product_attributes') {
			this.#showAttributeSelectionDialog();
		}
		else {
			this.#handleWishlistItemInsertError({
				error_message: skippedProducts.map(product => product.error_message).join('. ')
			});
		}
	}

	#handleWishlistItemInsertError(response) {
		this.#showDialogError({
			heading: 'Error adding item to wishlist',
			content: response?.error_message ?? 'There was a problem adding the item to your wishlist.'
		});
	}

	// Customer Login
	#showLoginDialog() {
		this.#showDialog({
			heading: MMX.coerceString(this.#settings?.login?.heading.value, {fallback: 'Sign In to Save to Wishlist'}),
			content: this.#renderLogin()
		});

		this.#bindLoginFormEvents();
	}

	#renderLogin() {
		if (this.#settings?.login?.method?.value === 'link') {
			return this.#renderLoginLink();
		} else {
			return this.#renderLoginForm();
		}
	}

	#renderLoginLink() {
		const loginRegisterLinkUrl = MMX.coerceString(this.#settings?.login?.login_register_url?.url, {fallback: MMX.longMerchantUrl({Screen: 'LOGN'})});
		const loginRegisterLinkText = MMX.coerceString(this.#settings?.login?.login_register_text?.value, {fallback: 'Log in or Register'});

		return /*html*/`
			<mmx-button
				class="mmx-atwl-dialog__submit-button"
				href="${MMX.encodeEntities(loginRegisterLinkUrl)}"
				data-width="full"
				data-theme="${MMX.encodeEntities(this.#buttonThemes.primary.available)}"
				data-theme-class="${MMX.encodeEntities(this.#buttonThemes.primary.classname)}"
			>
				${MMX.encodeEntities(loginRegisterLinkText)}
			</mmx-button>
		`;
	}

	#renderLoginForm() {
		const loginButton = MMX.coerceString(this.#settings?.login?.button?.value, {fallback: 'Log In'});
		const forgotPasswordUrl = MMX.coerceString(this.#settings?.login?.forgot_password_url?.url, {fallback: MMX.longMerchantUrl({Screen: 'FPWD'})});
		const forgotPasswordText = MMX.coerceString(this.#settings?.login?.forgot_password_text?.value, {fallback: 'Forgot Password?'});
		const registerUrl = MMX.coerceString(this.#settings?.login?.register_url?.url, {fallback: MMX.longMerchantUrl({Screen: 'LOGN'})});
		const registerText = MMX.coerceString(this.#settings?.login?.register_text?.value, {fallback: 'Register'});

		return /*html*/`
			<form class="mmx-form" id="login-form">
				<div id="login-form-message"></div>
				<div class="mmx-form-fields">
					<div class="mmx-form-field">
						<label class="mmx-form-label" for="Customer_LoginEmail">
							Email Address
						</label>
						<input type="text" inputmode="email" name="Customer_LoginEmail" id="Customer_LoginEmail" class="mmx-form-input" required autocomplete="email"/>
					</div>
					<div class="mmx-form-field">
						<label class="mmx-form-label" for="Customer_Password">
							Password
						</label>
						<input type="password" name="Customer_Password" id="Customer_Password" class="mmx-form-input" required autocomplete="current-password"/>
						<small class="mmx-form-field-description">
							<mmx-button data-style="secondary-link" href="${MMX.encodeEntities(forgotPasswordUrl)}">
								${MMX.encodeEntities(forgotPasswordText)}
							</mmx-button>
						</small>
					</div>
				</div>
				<div class="mmx-form-footer">
					<mmx-button
						id="login-form-submit"
						data-type="submit"
						data-width="full"
						data-theme="${MMX.encodeEntities(this.#buttonThemes.primary.available)}"
						data-theme-class="${MMX.encodeEntities(this.#buttonThemes.primary.classname)}"
					>
						${MMX.encodeEntities(loginButton)}
					</mmx-button>
					<mmx-button
						class="mmx-atwl-dialog__submit-button"
						href="${MMX.encodeEntities(registerUrl)}"
						data-width="full"
						data-theme="${MMX.encodeEntities(this.#buttonThemes.tertiary.available)}"
						data-theme-class="${MMX.encodeEntities(this.#buttonThemes.tertiary.classname)}"
						data-style="display-link"
					>
						${MMX.encodeEntities(registerText)}
					</mmx-button>
				</div>
			</form>
		`;
	}

	#bindLoginFormEvents() {
		this.#loginForm()?.addEventListener?.('submit', this.#onLoginFormSubmit.bind(this));
	}

	#loginForm() {
		return this.shadowRoot.querySelector('#login-form');
	}

	#loginFormMessage() {
		return this.shadowRoot.querySelector('#login-form-message');
	}

	#loginFormSubmit() {
		return this.shadowRoot.querySelector('#login-form-submit');
	}

	#onLoginFormSubmit(e) {
		e.preventDefault();

		this.#setLoginFormMessage();
		this.#setLoadingButton({
			button: this.#loginFormSubmit()
		});

		const formData = new FormData(this.#loginForm());

		this.#customerLogin({
			loginEmail: formData.get('Customer_LoginEmail'),
			password: formData.get('Customer_Password')
		})

			.finally(() => {
				this.#restoreLoadingButton(this.#loginFormSubmit());
			});
	}

	#customerLogin({loginEmail = '', password = ''} = {}) {
		return MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Runtime_Customer_Login',
				Customer_LoginEmail: loginEmail,
				Customer_Password: password
			}
		})
			.then(() => {
				this.#handleCustomerLoginSuccess();
			})
			.catch(response => {
				if (response?.error_code === 'customer_invalid_login') {
					this.#handleCustomerLoginInvalid(response?.error_message);
				}
				else {
					this.#handleCustomerLoginError(response);
				}
			});
	}

	#handleCustomerLoginSuccess() {
		this.#loadWishlists();
	}

	#handleCustomerLoginInvalid(errorMessage = '') {
		this.#setLoginFormMessage({
			style: 'error',
			message: errorMessage || 'Invalid email or password.'
		});
	}

	#setLoginFormMessage({message = '', style = 'info'} = {}) {
		if (MMX.valueIsEmpty(message)) {
			this.#loginFormMessage().innerHTML = '';
			return;
		}

		this.#loginFormMessage().innerHTML = this.#renderMessage({
			style,
			content: MMX.encodeEntities(message)
		});
	}

	#handleCustomerLoginError(response) {
		this.#showDialogError({
			heading: 'Error logging in',
			content: response?.error_message ?? 'There was a problem logging you in.'
		});
	}

	// Add Wishlist
	#showAddWishlistDialog() {
		this.#showDialog({
			heading: MMX.coerceString(this.#settings?.add_wishlist?.heading?.value, {fallback: 'Create A Wishlist'}),
			content: this.#renderAddWishlistForm()
		});

		this.#bindAddWishlistEvents();
	}

	#renderAddWishlistForm() {
		const buttonText = MMX.coerceString(this.#settings?.add_wishlist?.button?.value, {fallback: 'Create Wishlist'});

		return /*html*/`
			<form class="mmx-form" id="add-wishlist-form">
				<div id="add-wishlist-form-message"></div>
				<div class="mmx-form-fields">
					<div class="mmx-form-field">
						<label class="mmx-form-label" for="WishList_Title">
							Title
						</label>
						<input type="text" name="WishList_Title" id="WishList_Title" class="mmx-form-input" required />
					</div>
					<div class="mmx-form-field">
						<label class="mmx-form-label" for="WishList_Notes">
							Notes
						</label>
						<textarea name="WishList_Notes" id="WishList_Notes" class="mmx-form-textarea"></textarea>
					</div>
					<div class="mmx-form-field">
						<label class="mmx-form-checkbox">
							<input type="checkbox" name="WishList_Shared" class="mmx-form-checkbox__input" value="yes">
							<span class="mmx-form-caption mmx-form-checkbox__caption">Make This Wishlist Public</span>
						</label>
					</div>
				</div>
				<div class="mmx-form-footer">
					<mmx-button
						id="add-wishlist-submit"
						data-type="submit"
						data-width="full"
						data-theme="${MMX.encodeEntities(this.#buttonThemes.primary.available)}"
						data-theme-class="${MMX.encodeEntities(this.#buttonThemes.primary.classname)}"
					>
						${MMX.encodeEntities(buttonText)}
					</mmx-button>
				</div>
			</form>
		`;
	}

	#bindAddWishlistEvents() {
		this.#addWishlistForm().addEventListener('submit', this.#onAddWishlistFormSubmit.bind(this));
	}

	#addWishlistForm() {
		return this.shadowRoot.querySelector('#add-wishlist-form');
	}

	#addWishlistSubmit() {
		return this.shadowRoot.querySelector('#add-wishlist-submit');
	}

	#addWishlistFormMessage() {
		return this.shadowRoot.querySelector('#add-wishlist-form-message');
	}

	#setAddWishlistFormMessage({message = '', style = 'info'} = {}) {
		if (MMX.valueIsEmpty(message)) {
			this.#addWishlistFormMessage().innerHTML = '';
			return;
		}

		this.#addWishlistFormMessage().innerHTML = this.#renderMessage({
			style,
			content: MMX.encodeEntities(message)
		});
	}

	#onAddWishlistFormSubmit(e) {
		e.preventDefault();

		this.#setAddWishlistFormMessage();
		this.#setLoadingButton({
			button: this.#addWishlistSubmit()
		});

		const formData = new FormData(this.#addWishlistForm());

		this.#wishlistInsert({
			title: formData.get('WishList_Title'),
			notes: formData.get('WishList_Notes'),
			shared: formData.get('WishList_Shared')
		})
			.finally(() => {
				this.#restoreLoadingButton(this.#addWishlistSubmit());
			});
	}

	#wishlistInsert({title = '', notes = '', shared = false} = {}) {
		return MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Runtime_WishList_Insert',
				WishList_Title: title,
				WishList_Notes: notes,
				WishList_Shared: MMX.isTruthy(shared) ? true : false
			}
		})
			.then((response) => {
				this.#handleWishlistInsertSuccess(response?.data);
			})
			.catch(response => {
				if (response?.error_code === 'wishlist_customer_login') {
					this.#handleWishlistInsertLoginError();
				}
				else {
					this.#handleWishlistInsertError(response);
				}
			});
	}

	#handleWishlistInsertSuccess(wishlist = {}) {
		this.#addItemToWishlist(wishlist.id);
	}

	#handleWishlistInsertLoginError() {
		this.#showLoginDialog();
	}

	#handleWishlistInsertError(response) {
		this.#setAddWishlistFormMessage({
			style: 'error',
			message: response?.error_message ?? 'Error adding wishlist.'
		});
	}

	// Attribute Selection
	#showAttributeSelectionDialog() {
		this.#showDialog({
			heading: MMX.coerceString(this.#settings?.select_product_options?.heading?.value, {fallback: 'Select Product Options'}),
			content: this.#renderFeaturedProduct()
		});

		this.#bindAttributeSelectionEvents();
	}

	#renderFeaturedProduct() {
		const buttonText = MMX.coerceString(this.#settings?.select_product_options?.button?.value, {fallback: 'Add To Wishlist'});

		return /*html*/`
			<mmx-featured-product
				id="featured-product"
				class="mmx-atwl-dialog__featured-product"
				data-init="script"
			>
				<script type="application/json">
					${MMX.scriptSafeJSONStringify(this.#getFeaturedProductConfig())}
				</script>
			</mmx-featured-product>
			<mmx-button
				id="featured-product-submit"
				data-width="full"
				data-theme="${MMX.encodeEntities(this.#buttonThemes.primary.available)}"
				data-theme-class="${MMX.encodeEntities(this.#buttonThemes.primary.classname)}"
			>
				${MMX.encodeEntities(buttonText)}
			</mmx-button>
		`;
	}

	#getFeaturedProductConfig() {
		return {
			advanced: {
				product: {
					button: {
						settings: { enabled: false }
					},
					code: { value: false },
					sku: { value: false },
					discount: { value: false },
					multiple_images: { value: false },
					product_name_tag: { value: 'div' }
				},
			},
			product: {
				product: {
					product_code: this.#productCode
				}
			},
			text: {
				product_name: {
					product_name_style: { value: 'product-name' }
				}
			}
		};
	}

	#featuredProduct() {
		return this.shadowRoot.querySelector('#featured-product');
	}

	#featuredProductSubmit() {
		return this.shadowRoot.querySelector('#featured-product-submit');
	}

	#bindAttributeSelectionEvents() {
		this.#featuredProductSubmit().addEventListener('click', this.#onFeaturedProductSubmit.bind(this));
	}

	#onFeaturedProductSubmit(e) {
		e.preventDefault();

		if (this.#featuredProduct().reportFormValidity()) {
			this.#insertWishlistItemFromFeaturedProduct();
		}
	}

	#insertWishlistItemFromFeaturedProduct() {
		this.#insertWishlistItem({
			Attributes: this.#formDataToAttributes(this.#featuredProduct().formData)
		});
	}

	#formDataToAttributes(formData) {
		if (!formData || !(formData instanceof FormData)) {
			return [];
		}

		const attributes = [];
		let attribute = {};
		let index = 0;

		while (attribute !== null) {
			index += 1;

			attribute = {
				code: formData.get(`Product_Attributes[${index}]:code`) ?? undefined,
				template_code: formData.get(`Product_Attributes[${index}]:template_code`) ?? undefined,
				value: formData.get(`Product_Attributes[${index}]:value`) ?? undefined
			};

			if (MMX.valueIsEmpty(attribute.code)) {
				attribute = null;
				break;
			}

			attributes.push(attribute);
		}

		return attributes;
	}

	// Buttons
	#setLoadingButton({button, text = 'Processing...'} = {}) {
		if (!button) {
			return;
		}

		button.disabled = true;
		button.dataset.originalText = button.textContent;
		button.textContent = text;
	}

	#restoreLoadingButton(button) {
		button.disabled = false;
		button.textContent = button.dataset.originalText;
	}
};

if (!customElements.get('mmx-atwl-dialog')) {
	customElements.define('mmx-atwl-dialog', MMX_AtwlDialog);
}

/* mmx-bundle-component: mmx-card */
/**
 * MMX / CARD
 */
window.MMX_Card ??= class MMX_Card extends MMX_Element {

	static get props() {
		return {
			href: {
				allowAny: true
			},
			target: {
				allowAny: true
			}
		};
	}

	styleResourceCodes = ['mmx-base', 'mmx-card'];
	renderUniquely = true;

	constructor() {
		super();
		this.makeComponent();
	}

	render() {
		return /*html*/`
			<a
				part="wrapper"
				class="mmx-card"
				${this.#renderHref()}
				${this.#renderTarget()}
				${this.inheritAttrs()}
			>
				<div part="flags" class="mmx-card__flags">
					<slot name="flag" part="flag" class="mmx-card__flag"></slot>
					<slot name="flag--top-right" part="flag--top-right" class="mmx-card__flag"></slot>
				</div>
				<slot name="header" part="header" class="mmx-card__header"></slot>
				<slot name="main" part="main" class="mmx-card__main"></slot>
				<slot name="footer" part="footer" class="mmx-card__footer"></slot>
			</a>
		`;
	}

	#renderHref() {
		const href = this.getPropValue('href');
		return typeof href === 'string' ? `href="${MMX.encodeEntities(href)}"` : '';
	}

	#renderTarget() {
		const target = this.getPropValue('target');
		return typeof target === 'string' ? `target="${MMX.encodeEntities(target)}"` : '';
	}

	getCustomFieldValueFromRecord(customField = '', record = {}) {
		return MMX.getCustomFieldValueFromRecord(customField, record);
	}
};

if (!customElements.get('mmx-card')) {
	customElements.define('mmx-card', MMX_Card);
}

/**
 * MMX / PRODUCT CARD
 */
window.MMX_ProductCard ??= class MMX_ProductCard extends MMX_Card {

	static get props() {
		return MMX.assign(MMX_ProductCard.productCardProps, MMX_Card.props);
	}

	static productCardProps = {
		'fallback-image': {
			allowAny: true,
			default: 'graphics/en-US/cssui/blank.gif'
		},
		'adpr-url': {
			allowAny: true,
			default:  MMX.longMerchantUrl({Screen: 'BASK'})
		},
		'atwl-url': {
			allowAny: true,
			default:  MMX.longMerchantUrl({Screen: 'WISH'})
		},
		'show-image': {
			isBoolean: true,
			default: true
		},
		'image-type': {
			allowAny: true,
			default: 'main'
		},
		'image-dimensions': {
			allowAny: true,
			default: '350x350'
		},
		'image-fit': {
			allowAny: true,
			options: [
				'cover',
				'contain',
				'fill',
				'none',
				'scale-down'
			],
			default: 'contain'
		}
	};

	styleResourceCodes = ['mmx-base', 'mmx-text', 'mmx-card'];
	renderUniquely = true;

	#product;
	#card;
	#details = [
		{
			type: { value: 'name' }
		},
		{
			type: { value: 'price' },
			price: {
				displayed: {
					value: 'sale'
				},
				additional: {
					value: 'base'
				}
			}
		},
	];

	constructor() {
		super();
	}

	static create({product, card, details, ...options} = {}) {
		return MMX.createElement({
			type: 'mmx-product-card',
			data: {
				product,
				card,
				details
			},
			...options
		});
	}

	#swatchAttribute = {};

	// Legacy message style per stock level, used when an inventory flag's theme badge is unavailable
	#inventoryFlagStyles = {
		in: 'success',
		low: 'warning',
		out: 'error'
	};

	onDataChange() {
		this.#product = this.data?.product ?? this.#product;
		this.#card = this.data?.card ?? this.#card;
		this.#details = this.data?.details ?? this.#card?.details?.children ?? this.#details;
		this.#swatchAttribute = this.#getSwatchAttribute();
	}

	render() {
		if (!this.#product) {
			return '';
		}

		return /*html*/`
			<mmx-card
				part="wrapper"
				exportparts="wrapper:card-wrapper, flags:card-flags, flag:card-flag, flag--top-right:card-flag--top-right, header:card-header, main:card-main, footer:card-footer"
				data-href="${MMX.encodeEntities(this.getPropValue('href') ?? this.#product?.url)}"
				data-target="${MMX.encodeEntities(this.getPropValue('target'))}"
			>
				${this.#renderImage()}
				${this.#details?.map?.(detail => this.#renderProductDetail(detail)).join('')}
				${this.#renderAddToWishlist()}
				${this.#renderFlags()}
			</mmx-card>
		`;
	}

	afterRender() {
		this.#bindEvents();
	}

	#bindEvents() {
		this.#listenForSwatchButtonInteractions();
		this.#listenForHover();
	}

	#listenForHover() {
		if (!this.#isHoverEnabled()) {
			return;
		}

		const imageContainer = '[part~="image-container"]';

		this.on('mouseover, touchstart', imageContainer, () => {
			this.#setHovered(true);
		});

		this.on('mouseout, touchend, touchcancel', imageContainer, () => {
			this.#setHovered(false);
		});

		this.#maintainHoverImageOnDrag();
	}

	#isHoverEnabled() {
		const mainImage = this.#getProductResizedImage();

		return !!this.#getHoverImage(mainImage)?.url;
	}

	#setHovered(isHovered) {
		this.classList.toggle('mmx-product-card__is-hovered', isHovered);

		if (isHovered) {
			this.#loadHoverImage();
		}
	}

	#maintainHoverImageOnDrag() {
		this.style.touchAction = 'none';

		const card = this.shadowRoot?.querySelector?.('mmx-card');

		if (card) {
			card.style.touchAction = 'none';
		}
	}

	#renderProductDetail(detail) {
		const type = detail?.type?.value;

		if (type === 'price') {
			return this.#renderPrice(detail);
		}

		if (type === 'rating') {
			return this.#renderRating(detail);
		}

		if (['button__view-product', 'button__add-to-cart', 'button__add-to-wishlist'].includes(type)) {
			return this.#renderButton(detail);
		}

		if (type === 'customfield') {
			return this.#renderCustomField(detail);
		}

		if (type === 'fragment') {
			return this.#renderFragmentDetail(detail);
		}

		if (type === 'discounts') {
			return this.#renderDiscounts(detail);
		}

		if (type === 'inv_available') {
			return this.#renderInventoryAvailable(detail);
		}

		if (type === 'weight') {
			return this.#renderWeight(detail);
		}

		return this.#renderCoreDetail(detail);
	}

	// Render: Core Detail
	#renderCoreDetail(detail = {}) {
		const type = detail?.type?.value;

		return this.#renderTextDetail({
			value: this.#product?.[type],
			detail
		});
	}

	// Render: Text Detail
	#renderTextDetail({value, detail} = {}) {
		const prefix = detail?.prefix?.value;
		const suffix = detail?.suffix?.value;

		if (MMX.valueIsEmpty(value)) {
			return this.#renderEmptyDetail();
		}

		const theme_available = detail?.text_styles?.typography_theme?.theme_available ?? false;

		return /*html*/`
			<mmx-text
				slot="main"
				part="detail ${MMX.encodeEntities(detail?.type?.value)}"
				data-theme="${MMX.encodeEntities(theme_available)}"
				data-theme-class="${MMX.encodeEntities(detail?.text_styles?.typography_theme?.classname ?? '')}"
				data-style="${MMX.encodeEntities(detail?.text_styles?.style?.value)}"
				data-align="${MMX.encodeEntities(detail?.text_styles?.text_align?.value)}"
			>
				${this.renderLegacyStylesTemplate(theme_available, this.getStylesFromGroup(detail?.text_styles))}
				${this.renderThemeStylesheetTemplate(theme_available)}
				${this.#renderProductDetailSpan('prefix', prefix)}
				${MMX.encodeEntities(value)}
				${this.#renderProductDetailSpan('suffix', suffix)}
			</mmx-text>
		`;
	}

	#renderProductDetailSpan(type, value) {
		if (MMX.valueIsEmpty(value)) {
			return '';
		}

		return /*html*/`
			<span part="detail-${MMX.encodeEntities(type)}">
				${MMX.encodeEntities(value)}
			</span>
		`;
	}

	// Render: Empty Detail (keeps index-based preview_property_selectors working)
	#renderEmptyDetail() {
		return /*html*/`
			<div slot="main" part="detail empty" class="mmx-product-card__detail--empty"></div>
		`;
	}

	// Render: Rating
	#renderRating(detail = {}) {
		const rating = this.getCustomFieldValueFromRecord(detail?.rating_settings?.rating_custom_field?.value, this.#product);
		const count  = this.getCustomFieldValueFromRecord(detail?.rating_settings?.count_custom_field?.value, this.#product);
		const iconSet = detail?.rating_settings?.icon?.value;
		const maxRating = detail?.rating_settings?.max_rating?.value;
		const activeColor = detail?.rating_settings?.active_color?.value;
		const inactiveColor = detail?.rating_settings?.inactive_color?.value;
		const textAlign = detail?.rating_settings?.align?.value;

		return /*html*/`
			<div
				slot="main"
				part="detail reviews-rating"
				class="mmx-product-card__reviews-rating"
				style="${textAlign ? `text-align: ${MMX.encodeEntities(textAlign)};` : ''}"
			>
				<mmx-rating
					data-rating="${MMX.encodeEntities(rating)}"
					data-count="${MMX.encodeEntities(count)}"
					data-max-rating="${MMX.encodeEntities(maxRating)}"
					data-icon-set="${MMX.encodeEntities(iconSet)}"
					data-active-color="${MMX.encodeEntities(activeColor)}"
					data-inactive-color="${MMX.encodeEntities(inactiveColor)}"
				></mmx-rating>
			</div>
		`;
	}

	#hasNameDetail() {
		return Boolean(this.#details?.some?.(detail => detail?.type?.value === 'name'));
	}

	#mainImageAlt() {
		return this.#hasNameDetail() ? '' : (this.#product?.name ?? '');
	}

	// Render: Image
	#renderImage() {
		if (!this.getPropValue('show-image')) {
			return '';
		}

		const mainImage = this.#getProductResizedImage();

  		if (typeof mainImage?.url !== 'string') {
			return '';
		}

		const hoverImage = this.#getHoverImage(mainImage);

		return /*html*/`
			<div
				slot="main"
				part="image-container"
				class="mmx-product-card__image-container ${this.#getHoverTransitionClass()}"
				style="${this.#getImageContainerStyle()}"
			>
				<img
					slot="main"
					part="image main-image"
					src="${MMX.encodeEntitiesURI(mainImage.url)}"
					alt="${MMX.encodeEntities(this.#mainImageAlt())}"
					width="${MMX.encodeEntities(mainImage.width)}"
					height="${MMX.encodeEntities(mainImage.height)}"
				>
				${hoverImage?.url ? /*html*/`
					<img
						part="image hover-image"
						data-src="${MMX.encodeEntitiesURI(hoverImage.url)}"
						alt=""
						width="${MMX.encodeEntities(hoverImage.width)}"
						height="${MMX.encodeEntities(hoverImage.height)}"
					>
				` : ''}
			</div>
			${this.#renderAttributeSwatches()}
		`;
	}

	#getHoverImage(mainImage) {
		const hoverType = this.#card?.image?.hover_image?.type?.value;

		if (MMX.valueIsEmpty(hoverType)) {
			return undefined;
		}

		const imageType = this.#product?.imagetypes?.[hoverType];
		const dimensions = this.getPropValue('image-dimensions');

		const hasImage = imageType?.sizes?.[dimensions]?.url || imageType?.sizes?.original?.url;

		if (!hasImage) {
			return undefined;
		}

		const hoverImage = this.#getProductResizedImage(hoverType);

		if (hoverImage?.url && hoverImage.url === mainImage?.url) {
			return undefined;
		}

		return hoverImage;
	}

	#getHoverTransitionClass() {
		const transition = (this.#card?.image?.hover_image?.transition?.value ?? 'swap').toLowerCase();

		return transition === 'fade' ? 'mmx-product-card__hover--fade' : '';
	}

	#getImageContainerStyle() {
		const fit = this.getPropValue('image-fit');
		const dimensions = this.getPropValue('image-dimensions');
		const [width, height] = dimensions?.split?.('x') ?? [1, 1];

		return `
			--mmx-card__object-fit: ${MMX.encodeEntities(fit)};
			--mmx-card__aspect-ratio: ${MMX.encodeEntities(`${width} / ${height}`)};
		`.trim();
	}

	#loadHoverImage() {
		const hoverImg = this.#hoverImage();

		if (!hoverImg) {
			return;
		}

		if (hoverImg.getAttribute('src')) {
			return;
		}

		const dataSrc = hoverImg.getAttribute('data-src');

		if (!dataSrc) {
			return;
		}

		hoverImg.setAttribute('src', dataSrc);
		hoverImg.removeAttribute('data-src');
	}

	#getProductResizedImage(type = this.getPropValue('image-type')) {
		const dimensions = this.getPropValue('image-dimensions');

		const image = this.#product?.imagetypes?.[type];
		return image?.sizes?.[dimensions] ?? image?.sizes?.original ?? {
			url: this.getPropValue('fallback-image'),
			height: '',
			width: ''
		};
	}

	// Attribute Swatches
	#renderAttributeSwatches() {
		if (!this.#swatchAttribute) {
			return '';
		}

		return /*html*/`
			<div
				slot="main"
				part="attribute-swatches"
				class="mmx-product-card__attribute-swatches"
				data-avoid-navigation="true"
			>
				${this.#swatchAttribute?.options?.map(this.#renderAttributeSwatch.bind(this)).join('')}
				${this.#renderMoreSwatches()}
			</div>
			${this.#renderAttributeSwatchStyles()}
		`;
	}

	#renderAttributeSwatchStyles() {
		const swatchSize = MMX.composeUnitValue(this.#card?.image?.swatches?.size) ?? '20px';
		const swatchBorderRadius = MMX.objectToCssShorthand(this.#card?.image?.swatches?.border_radius, {key: 'border_%corner%_radius'}) ?? '50%';
		const swatchBorderWidth = MMX.objectToCssShorthand(this.#card?.image?.swatches?.border_width, {key: 'border_%side%_width'}) ?? '1px';
		const swatchBorderColor = this.#card?.image?.swatches?.border_color?.value ?? 'var(--mmx-color-primary-text)';

		return /*html*/`
			<style>
				.mmx-product-card__attribute-swatches {
					--mmx-product-card__swatch-size: ${MMX.encodeEntities(swatchSize)};
					--mmx-product-card__swatch-border-radius: ${MMX.encodeEntities(swatchBorderRadius)};
					--mmx-product-card__swatch-border-width: ${MMX.encodeEntities(swatchBorderWidth)};
					--mmx-product-card__swatch-border-color: ${MMX.encodeEntities(swatchBorderColor)};
				}
			</style>
		`;
	}

	#getSwatchAttribute() {
		if (MMX.isFalsy(this.#card?.image?.swatches?.settings?.enabled) || MMX.arrayIsEmpty(this.#product?.attributes)) {
			return undefined;
		}

		const swatchAttribute = this.#getFlatAttributes().find(attribute => this.#isSwatchAttribute(attribute));

		return this.#reduceToAvailableOptions(swatchAttribute);
	}

	#reduceToAvailableOptions(attribute) {
		if (!attribute) {
			return undefined;
		}

		const availableOptionIds = this.#getPreloadedAvailableOptionIds(attribute);

		if (!availableOptionIds) {
			return attribute;
		}

		return {
			...attribute,
			options: attribute.options.filter(option => availableOptionIds.includes(option.id))
		};
	}

	#getPreloadedAvailableOptionIds(attribute) {
		const preloadedAttribute = this.#product?.productvariant_possible?.data?.attributes
			?.find(preloaded => attribute.templateAttributeId
				? preloaded.attmpat_id === attribute.templateAttributeId
				: preloaded.id === attribute.id);

		return preloadedAttribute?.options;
	}

	#getFlatAttributes() {
		const flatAttributes = [];

		for (const attribute of this.#product.attributes) {
			if (attribute.type === 'template') {
				for (const templateAttribute of attribute.attributes) {
					flatAttributes.push({
						...templateAttribute,
						id: attribute.id,
						templateAttributeId: templateAttribute.id
					});
				}
			}
			else {
				flatAttributes.push({
					...attribute
				});
			}
		}

		return flatAttributes;
	}

	#isSwatchAttribute(attribute = {}) {
		if (MMX.isFalsy(attribute?.inventory)) {
			return false;
		}

		if (!MMX.valueIsEmpty(this.#card.image?.swatches?.attribute_codes?.value)) {
			const includedAttributeCodes = MMX.splitString(this.#card.image.swatches.attribute_codes.value);
			if (!includedAttributeCodes.includes(attribute.code)) {
				return false;
			}
		}

		if (!MMX.valueIsEmpty(this.#card.image?.swatches?.attribute_types?.value)) {
			const includedAttributeTypes = MMX.splitString(this.#card.image.swatches.attribute_types.value);
			if (!includedAttributeTypes.includes(attribute.type)) {
				return false;
			}
		}

		return attribute.options?.some?.(option => option.image);
	}

	#renderAttributeSwatch(option, index) {
		if (index >= this.#getMaxSwatchCount()) {
			return '';
		}

		return /*html*/`
			<button
				type="button"
				part="attribute-swatch-button"
				class="mmx-product-card__attribute-swatch-button"
				data-option-code="${MMX.encodeEntities(option.code)}"
				title="${MMX.encodeEntities(option.prompt)}"
				aria-label="Select ${MMX.encodeEntities(option.prompt)}"
			>
				<img
					part="attribute-swatch-image"
					class="mmx-product-card__attribute-swatch-image"
					src="${MMX.encodeEntitiesURI(option.image)}"
					alt=""
					loading="lazy"
				>
			</button>
		`;
	}

	#renderMoreSwatches() {
		const remainingCount = this.#swatchAttribute.options.length - this.#getMaxSwatchCount();

		if (remainingCount <= 0) {
			return '';
		}

		return /*html*/`
			<span part="attribute-swatch-more" class="mmx-product-card__attribute-swatch-more">+${remainingCount} more</span>
		`;
	}

	#getMaxSwatchCount() {
		return MMX.coerceNumber(this.#card?.image?.swatches?.max_swatches?.value, 3);
	}

	#listenForSwatchButtonInteractions() {
		const eventName = this.#getSwatchChangeEventName();

		this.on(eventName, '.mmx-product-card__attribute-swatch-button', (e, button) => {
			this.#onSwatchButtonInteraction(e, button);
		});
	}

	#getSwatchChangeEventName() {
		return this.#card?.image?.swatches?.change_swatches_on?.value?.toLowerCase?.() === 'hover'
			? 'pointerover, click'
			: 'click';
	}

	#onSwatchButtonInteraction(e, button) {
		if (e.type === 'click') {
			e.preventDefault();
			e.stopPropagation();
		}
		else if (e.type === 'pointerover') {
			const previousElement = e.relatedTarget;

			if (previousElement && button.contains(previousElement)) {
				return;
			}
		}

		this.#loadVariantFromSelectedSwatchButton(button);
	}

	#loadVariantFromSelectedSwatchButton(button) {
		const selections = this.#getSelections(button);

		MMX.Runtime_JSON_API_Call({
			cached: true,
			params: {
				Function: 'Runtime_AttributeList_Load_ProductVariant_Possible',
				Product_Code: this.#product.code,
				Selected_Attribute_IDs: selections.attributeIds,
				Selected_AttributeTemplateAttribute_IDs: selections.templateAttributeIds,
				Selected_Option_IDs: selections.optionIds,
				Selected_Attribute_Types: selections.attributeTypes
			}
		})
			.then(response => {
				this.#handleLoadedVariant(response);
			});
	}

	#getSelections(button) {
		const selections = {
			attributeTypes: [],
			attributeIds: [],
			templateAttributeIds: [],
			optionIds: []
		};

		this.#getFlatAttributes().forEach(attribute => {
			if (MMX.isFalsy(attribute?.inventory)) {
				return;
			}

			selections.attributeTypes.push(attribute.type);
			selections.attributeIds.push(attribute.id);

			if (attribute.templateAttributeId) {
				selections.templateAttributeIds.push(attribute.templateAttributeId);
			}

			if (attribute.options) {
				const isSwatchAttribute = attribute.disp_order === this.#swatchAttribute.disp_order;
				const option = isSwatchAttribute ? this.#getOptionFromSwatchButton(button) : this.#getOptionFromAttribute(attribute);

				selections.optionIds.push(option?.id);
			}
		});

		return selections;
	}

	#getOptionFromAttribute(attribute) {
		if (attribute.default_id > 0) {
			return attribute.options.find(option => option.id === attribute.default_id);
		} else {
			return attribute.options.at(0);
		}
	}

	#getOptionFromSwatchButton(button) {
		return this.#swatchAttribute?.options.find(option => option.code === button.dataset.optionCode);
	}

	#handleLoadedVariant(response) {
		this.#loadVariantImages(response?.data?.variant?.variant_id);
	}

	#loadVariantImages(Variant_ID) {
		MMX.Runtime_JSON_API_Call({
			cached: true,
			params: {
				Function: 'Runtime_ProductImageList_Load_Product_Variant',
				Product_Code: this.#product.code,
				Variant_ID,
				Image_Sizes: this.getPropValue('image-dimensions')
			}
		})
			.then(response => {
				this.#handleLoadedVariantImages(response);
			});
	}

	#handleLoadedVariantImages(response) {
		const mainImage = this.#findImageByType(response?.data, this.getPropValue('image-type'));
		this.#updateImageSrc(mainImage?.image_data?.[0]);

		const hoverType = this.#card?.image?.hover_image?.type?.value;
		const hoverImage = this.#findImageByType(response?.data, hoverType)?.image_data?.[0];

		if (hoverImage && this.#hoverImage()) {
			this.#hoverImage().src = hoverImage;
		}
	}

	#findImageByType(images = [], type = 'main') {
		return images?.find?.(image => image?.type_code === type);
	}

	#updateImageSrc(src) {
		this.#image().src = src ?? this.#getProductResizedImage().url;
	}

	#image() {
		return this.shadowRoot.querySelector('[part~="main-image"]');
	}

	#hoverImage() {
		return this.shadowRoot.querySelector('[part~="hover-image"]');
	}

	// Render: Add to Wishlist
	#renderAddToWishlist() {
		if (!MMX.isTruthy(this.#card?.add_to_wishlist?.settings?.enabled)) {
			return '';
		}

		if (this.#card?.add_to_wishlist?.login?.method?.value === 'none' && MMX.isTruthy(this.#card?.add_to_wishlist?.needs_login)) {
			return '';
		}

		const added = this.#product?.quantity_in_wishlists > 0 ? true : false;

		return /*html*/`
			<mmx-atwl-button
				slot="flag"
				part="wishlist-button"
				data-product-code="${MMX.encodeEntities(this.#product.code)}"
				data-icon-set="${MMX.encodeEntities(this.#card?.add_to_wishlist?.icon?.set?.value)}"
				data-color="${MMX.encodeEntities(this.#card?.add_to_wishlist?.icon?.color?.value)}"
				data-added="${added}"
			>
			</mmx-atwl-button>
		`;
	}

	// Render: Price
	#renderPrice(detail = {}) {
		// Price Display
		this.#product.price_display = this.#product.formatted_sale_price;
		if (detail.price?.displayed?.value === 'base') {
			this.#product.price_display = this.#product.formatted_base_price;
		}
		else if (detail.price?.displayed?.value === 'retail') {
			this.#product.price_display = this.#product.formatted_retail;
		}

		// Additional Price Display
		this.#product.additional_price_display = '';
		if (detail.price?.additional?.value === 'base') {
			this.#product.additional_price_display = this.#product.formatted_base_price;
		}
		else if (detail.price?.additional?.value === 'retail') {
			this.#product.additional_price_display = this.#product.formatted_retail;
		}

		const displayed_theme_available = detail?.price_text_styles?.displayed?.typography_theme?.theme_available ?? false;
		const additional_theme_available = detail?.price_text_styles?.additional?.typography_theme?.theme_available ?? false;

		return /*html*/`
		<div
			slot="main"
			part="detail prices"
			class="mmx-product-card__prices"
			style="text-align: ${detail?.price_text_styles?.text_align?.value ?? ''}"
		>
			<mmx-text
				part="price"
				class="mmx-product-card__price"
				data-theme="${MMX.encodeEntities(displayed_theme_available)}"
				data-theme-class="${MMX.encodeEntities(detail?.price_text_styles?.displayed?.typography_theme?.classname ?? '')}"
				data-style="${MMX.encodeEntities(detail?.price_text_styles?.displayed?.style?.value || 'product-price')}"
			>
				${this.renderLegacyStylesTemplate(displayed_theme_available, this.getStylesFromGroup(detail?.price_text_styles?.displayed))}
				${this.renderThemeStylesheetTemplate(displayed_theme_available)}
				${this.#product.price_display}
			</mmx-text>
			${this.#product.additional_price_display.length && this.#product.additional_price_display !== this.#product.price_display ? /*html*/`
				<mmx-text
					part="additional-price"
					class="mmx-product-card__additional-price"
					data-theme="${MMX.encodeEntities(additional_theme_available)}"
					data-theme-class="${MMX.encodeEntities(detail?.price_text_styles?.additional?.typography_theme?.classname ?? '')}"
					data-style="${MMX.encodeEntities(detail?.price_text_styles?.additional?.style?.value || 'product-additional-price')}"
				>
					${this.renderLegacyStylesTemplate(additional_theme_available, this.getStylesFromGroup(detail?.price_text_styles?.additional))}
					${this.renderThemeStylesheetTemplate(additional_theme_available)}
					${this.#product.additional_price_display}
				</mmx-text>
			` : ''}
		</div>
		`;
	}

	// Render: Button
	#renderButton(detail = {}) {
		const type = detail?.type?.value ?? 'button__view-product';

		let link;
		let text = detail.button?.text?.value;

		if (type === 'button__add-to-cart') {
			link = this.#addActionToUrl({
				url: detail?.ADPR_url?.url ?? this.getPropValue('adpr-url'),
				action: 'ADPR',
				product: this.#product
			});
			text = MMX.valueIsEmpty(text) ? 'Add to Cart' : text;
		} else if (type === 'button__add-to-wishlist') {
			link = this.#addActionToUrl({
				url: detail?.ATWL_url?.url ?? this.getPropValue('atwl-url'),
				action: 'ATWL',
				product: this.#product
			});
			text = MMX.valueIsEmpty(text) ? 'Add to Wishlist' : text;
		} else {
			link = this.#product.url;
			text = MMX.valueIsEmpty(text) ? 'View Details' : text;
		}

		const theme_available = detail.button?.text?.textsettings?.fields?.normal?.button_theme?.theme_available ?? false;

		return /*html*/`
			<mmx-button
				slot="main"
				part="detail button button-${MMX.encodeEntities(type)}"
				exportparts="button: button-wrapper"
				href="${MMX.encodeEntities(link)}"
				data-style="${detail.button?.text?.textsettings?.fields?.normal?.button_style?.value || 'display-link'}"
				data-size="${detail.button?.text?.textsettings?.fields?.normal?.button_size?.value || 'm'}"
				data-theme="${theme_available}"
				data-theme-class="${MMX.encodeEntities(detail.button?.text?.textsettings?.fields?.normal?.button_theme?.classname ?? '')}"
				data-width="${!theme_available ? 'full' : MMX.encodeEntities(detail.button?.text?.textsettings?.fields?.normal?.button_width?.value ?? 'auto')}"
			>
				${this.renderThemeStylesheetTemplate(theme_available)}
				${MMX.encodeEntities(text)}
			</mmx-button>`;
	}

	#addActionToUrl({url, action = 'ADPR', quantity = 1}) {
		let actionUrl = new URL(url, document.baseURI);

		actionUrl.searchParams.append('Action', action);
		actionUrl.searchParams.append('Product_Code', this.#product.code);
		actionUrl.searchParams.append('Quantity', quantity);

		return actionUrl.toString();
	}

	// Render: Custom Field
	#renderCustomField(detail = {}) {
		return this.#renderTextDetail({
			value: this.getCustomFieldValueFromRecord(detail?.customfield?.value, this.#product),
			detail
		});
	}

	// Render: Fragment
	#renderFragmentDetail(detail = {}) {
		const fragmentCode = detail?.fragment?.value;
		const fragmentContent = this.renderProductFragment({
			product: this.#product,
			fragmentCode
		});

		if (MMX.valueIsEmpty(fragmentContent)) {
			return this.#renderEmptyDetail();
		}

		let classname = '';
		const theme_available = detail?.text_styles?.typography_theme?.theme_available ?? false;

		if (!theme_available) {
			classname = `class="type-${MMX.encodeEntities(detail?.text_styles?.style?.value)}"`;
		}

		return /*html*/`
			<mmx-text
				slot="main"
				part="detail fragment fragment__${MMX.encodeEntities(fragmentCode)}"
				${classname}
				data-hide-on-empty="false"
				data-spacing="none"
				data-theme="${MMX.encodeEntities(theme_available)}"
				data-theme-class="${MMX.encodeEntities(detail?.text_styles?.typography_theme?.classname ?? '')}"
				data-style="${MMX.encodeEntities(detail?.text_styles?.style?.value)}"
				data-align="${MMX.encodeEntities(detail?.text_styles?.text_align?.value)}"
			>
				${this.renderLegacyStylesTemplate(theme_available, this.getStylesFromGroup(detail?.text_styles))}
				${this.renderThemeStylesheetTemplate(theme_available)}
				${fragmentContent}
			</mmx-text>
		`;
	}

	// Render: Discounts
	#renderDiscounts(detail) {
		if (!Array.isArray(this.#product.discounts) || !this.#product.discounts.length) {
			return this.#renderEmptyDetail();
		}

		return /*html*/`
			<div
				slot="main"
				part="detail discounts"
			>
				${this.#product.discounts.map(discount => this.#renderDiscount({discount, detail})).join('')}
			</div>
		`;
	}

	#renderDiscount({discount = {}, detail = {}} = {}) {
		if (typeof discount?.descrip !== 'string') {
			return '';
		}

		let classname = '';
		const theme_available = detail?.text_styles?.typography_theme?.theme_available ?? false;

		if (!theme_available) {
			classname = `class="type-${MMX.encodeEntities(detail?.text_styles?.style?.value)}"`;
		}

		return /*html*/`
			<mmx-text
				part="discount"
				${classname}
				data-theme="${MMX.encodeEntities(theme_available)}"
				data-theme-class="${MMX.encodeEntities(detail?.text_styles?.typography_theme?.classname ?? '')}"
				data-style="${MMX.encodeEntities(detail?.text_styles?.style?.value)}"
				data-align="${MMX.encodeEntities(detail?.text_styles?.text_align?.value)}"
			>
				${this.renderLegacyStylesTemplate(theme_available, this.getStylesFromGroup(detail?.text_styles))}
				${this.renderThemeStylesheetTemplate(theme_available)}
				${discount.descrip}: ${discount.formatted_discount}
			</mmx-text>
		`;
	}

	// Render: Inventory Available
	#renderInventoryAvailable(detail = {}) {
		if (!this.#product?.inv_active) {
			return this.#renderEmptyDetail();
		}

		return this.#renderTextDetail({
			value: this.#product?.inv_available,
			detail
		});
	}

	// Render: Weight
	#renderWeight(detail = {}) {
		return this.#renderTextDetail({
			value: this.#product?.formatted_weight,
			detail
		});
	}

	// Render: Flags
	#renderFlags() {
		const flags = this.#card?.flags?.list?.children;

		if (!MMX.isTruthy(this.#card?.flags?.settings?.enabled) || !Array.isArray(flags)) {
			return '';
		}

		// List order is priority: only the first flags that apply to this product are shown
		const maxFlags = MMX.coerceNumber(this.#card?.flags?.max_flags?.value, 2);
		const rendered = [];

		for (const [index, flag] of flags.entries()) {
			if (rendered.length >= maxFlags) {
				break;
			}

			const html = this.#renderFlag(flag, index);

			if (html.trim().length) {
				rendered.push(html);
			}
		}

		return rendered.join('');
	}

	#renderFlag(flag = {}, index = 0) {
		switch (flag?.type?.value) {
			case 'customfield':
				return this.#renderCustomFieldFlag(flag, index);
			case 'inv_short':
				return this.#renderInventoryMessageFlag(flag, index);
			case 'new':
				return this.#renderNewFlag(flag, index);
			case 'sale':
				return this.#renderSaleFlag(flag, index);
			default:
				return '';
		}
	}

	#renderCustomFieldFlag(flag = {}, index = 0) {
		return this.#renderFlagMessage({
			flag,
			index,
			content: this.getCustomFieldValueFromRecord(flag?.customfield?.value, this.#product)
		});
	}

	#renderInventoryMessageFlag(flag = {}, index = 0) {
		const level = this.#product?.inv_level;
		const invLevelExists = MMX.isTruthy(this.#product?.inv_active) && Object.hasOwn(this.#inventoryFlagStyles, level);
		const invLevelFlagEnabled = MMX.isTruthy(flag?.[`inv_short_${level}`]?.value);

		if (!invLevelExists || !invLevelFlagEnabled) {
			return '';
		}

		return this.#renderFlagMessage({
			flag,
			index,
			content: this.#product?.inv_short,
			badge: flag?.[`badge_${level}`],
			fallbackStyle: this.#inventoryFlagStyles[level]
		});
	}

	#renderNewFlag(flag = {}, index = 0) {
		const dateCreated = MMX.coerceNumber(this.#product?.dt_created?.time_t, 0);

		if (dateCreated < this.#getNewFlagCutoff(flag)) {
			return '';
		}

		return this.#renderFlagMessage({
			flag,
			index,
			content: MMX.coerceString(flag?.name?.value, {fallback: 'New'})
		});
	}

	#getNewFlagCutoff(flag = {}) {
		if (flag?.new_threshold?.value === 'absolute') {
			return MMX.coerceNumber(flag?.new_date_threshold?.value, 0);
		}

		const days = MMX.coerceNumber(flag?.new_days_threshold?.value, 30);
		const nowInSeconds = Math.floor(Date.now() / 1000);
		const secondsInADay = 86400;

		return nowInSeconds - (days * secondsInADay);
	}

	#renderSaleFlag(flag = {}, index = 0) {
		const basePrice = MMX.coerceNumber(this.#product?.base_price, 0);
		const salePrice = MMX.coerceNumber(this.#product?.sale_price, basePrice);
		const discountPercent = basePrice > 0 ? Math.round(((basePrice - salePrice) / basePrice) * 100) : 0;
		const discountThreshold = MMX.coerceNumber(flag?.discount_percent_threshold?.value, 0);

		if (discountPercent <= discountThreshold) {
			return '';
		}

		const message = MMX.coerceString(flag?.discount_message?.value, {fallback: '{discount}% Off!'});

		return this.#renderFlagMessage({
			flag,
			index,
			content: message.replaceAll('{discount}', discountPercent)
		});
	}

	// A missing theme badge renders the legacy flag message so the flag keeps a visible style
	#renderFlagMessage({flag = {}, index = 0, content = '', badge = flag?.badge, fallbackStyle = ''} = {}) {
		if (MMX.valueIsEmpty(content)) {
			return '';
		}

		return this.renderBadgeMessage({
			badgeTheme: badge,
			style: fallbackStyle,
			content: MMX.encodeEntities(content),
			attributes: {
				id: `flag-${index + 1}`,
				slot: 'flag--top-right',
				part: `flag flag--top-right flag--${flag?.type?.value ?? ''}`,
				'data-variant': 'flag',
				'data-size': 's'
			}
		});
	}
};

if (!customElements.get('mmx-product-card')) {
	customElements.define('mmx-product-card', MMX_ProductCard);
}

/**
 * MMX / CATEGORY CARD
 */
window.MMX_CategoryCard ??= class MMX_CategoryCard extends MMX_Card {

	static get props() {
		return MMX.assign(MMX_CategoryCard.categoryCardProps, MMX_Card.props);
	}

	static categoryCardProps = {
		'fallback-image': {
			allowAny: true,
			default: 'graphics/en-US/cssui/blank.gif'
		},
		'image-type': {
			allowAny: true,
			options: [
				'cattree',
				'cattitle',
				'customfield'
			],
			default: 'cattree'
		},
		'image-fit': {
			allowAny: true,
			options: [
				'cover',
				'contain',
				'fill',
				'none',
				'scale-down'
			],
			default: 'contain'
		}
	};

	styleResourceCodes = ['mmx-base', 'mmx-text', 'mmx-card'];
	renderUniquely = true;

	#category;
	#details = [
		{
			type: { value: 'image' }
		},
		{
			type: { value: 'name' }
		}
	];
	#styles = {};

	constructor() {
		super();
	}

	static create({category, details, styles, ...options}) {
		return MMX.createElement({
			type: 'mmx-category-card',
			data: {
				category,
				details,
				styles
			},
			...options
		});
	}

	render() {
		if (!this.#category) {
			return '';
		}

		return /*html*/`
			<mmx-card
				part="wrapper"
				exportparts="wrapper:card-wrapper, flag:card-flag, header:card-header, main:card-main, footer:card-footer"
				data-href="${MMX.encodeEntities(this.getPropValue('href') ?? this.#category?.url)}"
				data-target="${MMX.encodeEntities(this.getPropValue('target'))}"
				style="${MMX.encodeEntities(this.#getStyles())}"
			>
				${this.#renderCategoryDetails()}
			</mmx-card>
		`;
	}

	onDataChange() {
		this.#category = this.data?.category ?? this.#category;
		this.#details = this.data?.details ?? this.#details;
		this.#styles = this.data?.styles ?? this.#styles;
	}

	// Details
	#renderCategoryDetails() {
		return this.#details?.map?.(detail => {
			return this.#renderCategoryDetail(detail);
		}).join('');
	}

	#renderCategoryDetail(detail = {}) {
		switch (detail?.type?.value) {
			case 'button__view-category':
				return this.#renderButton(detail);
			case 'customfield':
				return this.#renderCustomField(detail);
			case 'fragment':
				return this.#renderFragmentDetail(detail);
			case 'image':
				return this.#renderImage(detail);
			default:
				return this.#renderCoreDetail(detail);
		}
	}

	// Render: Button
	#renderButton(detail = {}) {
		const className = MMX.coerceString(detail.button?.text?.textsettings?.fields?.normal?.button_theme?.classname);
		const link = this.#category.url;
		const size = MMX.coerceString(detail.button?.text?.textsettings?.fields?.normal?.button_size?.value, {fallback: 'm'});
		const style = MMX.coerceString(detail.button?.text?.textsettings?.fields?.normal?.button_style?.value, {fallback: 'display-link'});
		const text = MMX.coerceString(detail.button?.text?.value, {fallback: 'Shop Now'});
		const theme_available = detail.button?.text?.textsettings?.fields?.normal?.button_theme?.theme_available ?? false;
		const width = MMX.coerceString(detail.button?.text?.textsettings?.fields?.normal?.button_width?.value, {fallback: 'auto'});

		return /*html*/`
			<mmx-button
				slot="main"
				part="detail button ${MMX.encodeEntities(detail?.type?.value)}"
				exportparts="button: button-wrapper"
				href="${MMX.encodeEntities(link)}"
				data-style="${MMX.encodeEntities(style)}"
				data-size="${MMX.encodeEntities(size)}"
				data-theme="${MMX.encodeEntities(theme_available)}"
				data-theme-class="${MMX.encodeEntities(className)}"
				data-width="${!theme_available ? 'full' : MMX.encodeEntities(width)}"
			>
				${this.renderThemeStylesheetTemplate(theme_available)}
				${MMX.encodeEntities(text)}
			</mmx-button>`;
	}

	// Render: Core Detail
	#renderCoreDetail(detail = {}) {
		const type = detail?.type?.value;
		const value = this.#category?.[type];

		return this.#renderTextDetail({value, detail});
	}

	// Render: Custom Field
	#renderCustomField(detail = {}) {
		return this.#renderTextDetail({
			value: this.getCustomFieldValueFromRecord(detail?.customfield?.value, this.#category),
			detail
		});
	}

	// Render: Empty Detail (keeps index-based preview_property_selectors working)
	#renderEmptyDetail() {
		return /*html*/`
			<div slot="main" part="detail empty"></div>
		`;
	}

	// Render: Fragment
	#renderFragmentDetail(detail = {}) {
		const fragmentCode = detail?.fragment?.value;
		const fragmentContent = this.renderProductFragment({
			product: this.#category,
			fragmentCode
		});

		if (MMX.valueIsEmpty(fragmentContent)) {
			return this.#renderEmptyDetail();
		}

		let classname = '';
		const theme_available = detail?.text_styles?.typography_theme?.theme_available ?? false;

		if (!theme_available) {
			classname = `class="type-${MMX.encodeEntities(detail?.text_styles?.style?.value)}"`;
		}

		return /*html*/`
			<mmx-text
				slot="main"
				part="detail fragment fragment__${MMX.encodeEntities(fragmentCode)}"
				${classname}
				data-hide-on-empty="false"
				data-theme="${MMX.encodeEntities(theme_available)}"
				data-theme-class="${MMX.encodeEntities(detail?.text_styles?.typography_theme?.classname ?? '')}"
				data-style="${MMX.encodeEntities(detail?.text_styles?.style?.value)}"
				data-align="${MMX.encodeEntities(detail?.text_styles?.text_align?.value)}"
			>
				${this.renderThemeStylesheetTemplate(theme_available)}
				${fragmentContent}
			</mmx-text>
		`;
	}

	#hasNameDetail() {
		return Boolean(this.#details?.some?.(detail => detail?.type?.value === 'name'));
	}

	#imageAlt() {
		return this.#hasNameDetail() ? '' : (this.#category?.name ?? '');
	}

	// Render: Image
	#renderImage(detail) {
		const imageType = detail?.image_settings?.type?.value ?? 'cattree';
		const imageFit = detail?.image_settings?.fit?.value ?? 'cover';
		const dimensions = detail?.image_settings?.dimensions?.value;
		const [width, height] = dimensions?.split?.('x') ?? [];
		const hasDimensions = MMX.coerceNumber(width) && MMX.coerceNumber(height);

		let image = '';

		if (imageType === 'cattree') {
			image = this.#category?.CustomField_Values?.['cmp-cssui-cattree'].category_tree_image;
		} else if (imageType === 'cattitle') {
			image = this.#category?.CustomField_Values?.['cmp-cssui-cattitle'].category_title_image;
		}

		if (MMX.valueIsEmpty(image)) {
			image = this.getPropValue('fallback-image');
		}

		const content = /*html*/`
			<img
				slot="main"
				part="detail ${MMX.encodeEntities(detail?.type?.value)}"
				src="${MMX.encodeEntitiesURI(image)}"
				alt="${MMX.encodeEntities(this.#imageAlt())}"
				${hasDimensions ? `width="${MMX.encodeEntities(width)}" height="${MMX.encodeEntities(height)}"` : ''}
				style="
					object-fit: ${MMX.encodeEntities(imageFit)};
					${hasDimensions ? `aspect-ratio: ${MMX.encodeEntities(width)} / ${MMX.encodeEntities(height)}; width: 100%; height: auto;` : ''}
				"
			>
		`;

		return content;
	}

	// Render: Text Detail
	#renderTextDetail({value, detail} = {}) {
		const prefix = detail?.prefix?.value;
		const suffix = detail?.suffix?.value;

		if (MMX.valueIsEmpty(value)) {
			return this.#renderEmptyDetail();
		}

		const theme_available = detail?.text_styles?.typography_theme?.theme_available ?? false;

		return /*html*/`
			<mmx-text
				slot="main"
				part="detail ${MMX.encodeEntities(detail?.type?.value)}"
				data-theme="${MMX.encodeEntities(theme_available)}"
				data-theme-class="${MMX.encodeEntities(detail?.text_styles?.typography_theme?.classname ?? '')}"
				data-style="${MMX.encodeEntities(detail?.text_styles?.style?.value)}"
				data-align="${MMX.encodeEntities(detail?.text_styles?.text_align?.value)}"
			>
				${this.renderThemeStylesheetTemplate(theme_available)}
				${this.#renderTextDetailSpan('prefix', prefix)}
				${value}
				${this.#renderTextDetailSpan('suffix', suffix)}
			</mmx-text>
		`;
	}

	#renderTextDetailSpan(type, value) {
		if (MMX.valueIsEmpty(value)) {
			return '';
		}

		return /*html*/`
			<span part="detail-${MMX.encodeEntities(type)}">
				${MMX.encodeEntities(value)}
			</span>
		`;
	}

	// Styles
	#getStyles() {
		return MMX.objectToInlineStyles(this.#getStylesObject());
	}

	#getStylesObject() {
		const borderWidth = MMX.objectToCssShorthand(this.#styles?.border_width, {key: 'border_%side%_width'});

		return {
			margin: MMX.objectToCssShorthand(this.#styles?.margin),
			padding: MMX.objectToCssShorthand(this.#styles?.padding),
			backgroundColor: MMX.coerceString(this.#styles?.background_color?.value),
			borderRadius: MMX.objectToCssShorthand(this.#styles?.border_radius, {key: 'border_%corner%_radius'}),
			borderColor: MMX.coerceString(this.#styles?.border_color?.value),
			boxShadow: MMX.boxShadowObjectToCssValue(this.#styles?.box_shadow),
			borderStyle: borderWidth ? 'solid' : undefined,
			borderWidth
		};
	}
};

if (!customElements.get('mmx-category-card')) {
	customElements.define('mmx-category-card', MMX_CategoryCard);
}

/* mmx-bundle-component: mmx-category-carousel */
/**
 * MMX / CATEGORY CAROUSEL
 */
window.MMX_CategoryCarousel ??= class MMX_CategoryCarousel extends MMX_Element {

	static get props() {
		let props = MMX.assign(MMX_CategoryCarousel.carouselProps, MMX_HeroSlider.props);
		props['gap'].default = 32;
		props['per-page'].default = '1,3,5';
		props['arrow-style'].default = 'button';
		props['nav-position'].default = 'none';
		props['wrap'].default = false;
		props['autoplay'].default = false;
		return props;
	}

	static carouselProps = {
		'fallback-image': {
			allowAny: true
		},
		'image-fit': {
			allowAny: true,
			options: [
				'cover',
				'contain',
				'fill',
				'none',
				'scale-down'
			],
			default: 'contain'
		}
	};

	styleResourceCodes = ['mmx-base', 'mmx-button', 'mmx-hero', 'mmx-hero-slider'];
	loadedCategories = {};
	categories = [];

	constructor() {
		super();
		this.makeComponent();
		this.bindRevealElement();
	}

	render() {
		return /*html*/`
			<div part="wrapper" class="mmx-category-carousel">
				<div part="title" class="mmx-category-carousel__title">
					<slot name="title"></slot>
				</div>
				${this.renderCategories()}
			</div>
		`;
	}

	styles() {
		return /*css*/`
			slot[name="title"]::slotted(*) {
				margin: 0 auto 3%;
			}
		`;
	}

	onDataChange() {
		MMX.setElementAttributes(this, {
			'data-per-page': this.data?.advanced?.slide_controls?.per_page?.value,
			'data-per-move': this.data?.advanced?.slide_controls?.per_move?.value,
			'data-peek': this.data?.advanced?.slide_controls?.peek?.value,
			'data-size': this.data?.category_group?.image_size?.value,
			'data-image-fit': this.data?.category_group?.image_fit?.value
		});

		this.displayCategories();
	}

	displayCategories() {
		if (this.data?.category_group?.source?.value === 'manual')		this.loadCategories();
		else if (this.data?.category_group?.source?.value === 'ids')	this.loadCategoriesByIds();
		else															this.loadChildCategories();
	}

	loadCategoriesByIds() {
		const categoryIds = this.data?.category_group?.categories?.ids ?? [];

		if (MMX.arrayIsEmpty(categoryIds)) {
			return;
		}

		this.categories = [];
		this.setLifecycleReady(false);

		const imageEnabled = this.data?.category_group?.category_image?.settings?.enabled;
		const filters = [
			{
				name: 'search',
				value: [
					{
						field: 'id',
						operator: 'IN',
						value: categoryIds
					}
				]
			}
		];

		if (imageEnabled) {
			filters.push({
				name: 'ondemandcolumns',
				value: [
					'CustomField_Values:cmp-cssui-cattitle:category_title_image',
					'CustomField_Values:cmp-cssui-cattree:category_tree_image'
				]
			});
		}

		MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Runtime_CategoryList_Load_Query',
				Filter: filters
			}
		})
		.then(response => this.#onCategoriesLoaded(response?.data?.data, categoryIds))
		.catch(response => {});
	}

	#getCategoriesToLoad() {
		const children = this?.data?.category_group?.categories?.children;

		if (!children?.length) {
			return [];
		}

		return children.reduce((categories, child) => {
			const category = child?.category?.category;
			const code = category?.code;

			if (!MMX.valueIsEmpty(code) && categories.findIndex(item => item.code === code) === -1 && MMX.isTruthy(child?.image?.category_image?.settings?.enabled)) {
				categories.push(category);
			}

			return categories;
		}, []);
	}

	getCategoryCodesToLoad() {
		const categories = this.#getCategoriesToLoad();

		if (!categories?.length) {
			return undefined;
		}

		return categories.map(category => category.code);
	}

	loadCategories() {
		const categoryCodes = this.getCategoryCodesToLoad();

		if (!categoryCodes?.length) {
			return;
		}

		this.setLifecycleReady(false);

		MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Runtime_CategoryList_Load_Query',
				Filter: [
					{
						name: 'search',
						value: [
							{
								field: 'code',
								operator: 'IN',
								value: categoryCodes
							}
						]
					},
					{
						name: 'ondemandcolumns',
						value: [
							'CustomField_Values:cmp-cssui-cattitle:category_title_image',
							'CustomField_Values:cmp-cssui-cattree:category_tree_image'
						]
					},
					...MMX.cacheKeysFilters(this.#getCategoriesToLoad())
				]
			}
		})
		.then(response => {
			if(!response?.data?.data?.length) {
				return;
			}

			response.data.data.forEach(category => {
				this.loadedCategories[category.id] = category;
			});

			this.forceUpdate();
		})
		.catch(response => {});
	}

	loadChildCategories() {
		if (MMX.valueIsEmpty(this?.data?.category_id)) {
			return;
		}

		var filters = [];

		if (this.data?.category_group?.category_image?.settings?.enabled) {
			filters = [
				{
					name: 'ondemandcolumns',
					value: [
						'CustomField_Values:cmp-cssui-cattitle:category_title_image',
						'CustomField_Values:cmp-cssui-cattree:category_tree_image'
					]
				}
			];
		}

		filters.push(...MMX.cacheKeysFilters(this.data?.category));

		this.categories = [];
		this.setLifecycleReady(false);

		MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Runtime_CategoryList_Load_Query',
				Parent_ID: this.data.category_id,
				Filter: filters
			}
		})
		.then(response => this.#onCategoriesLoaded(response?.data?.data))
		.catch(response => {});
	}

	#onCategoriesLoaded(categories = [], orderedIds = null) {
		if (!categories.length) {
			return;
		}

		categories.forEach(category => {
			this.loadedCategories[category.id] = category;
		});

		const ordered = orderedIds
			? orderedIds.map(id => this.loadedCategories[id]).filter(Boolean)
			: categories;

		ordered.forEach(category => {
			this.categories.push(this.#buildCategoryItem(category));
		});

		this.forceUpdate();
	}

	#buildCategoryItem(category) {
		return {
			category: {
				category: {
					link: category.url,
					...category,
				},
				category_code: category.code
			},
			image: {
				category_image: {
					image: {
						value: this.data?.category_group?.category_image?.image?.value
					},
					settings: {
						enabled: this.data?.category_group?.category_image?.settings?.enabled
					}
				}
			}
		};
	}

	renderCategories() {
		var children;

		if (this.data?.category_group?.source?.value === 'auto' || this.data?.category_group?.source?.value === 'ids')
		{
			children = this.categories;
		}
		else
		{
			children = MMX.copy(this?.data?.category_group?.categories?.children || []);
		}

		if (!children?.length) {
			return '';
		}

		return /*html*/`
			<mmx-hero-slider
				part="slider"
				data-per-page="${this.getPropValue('per-page')}"
				data-per-move="${this.getPropValue('per-move')}"
				data-peek="${this.getPropValue('peek')}"
				data-gap="${this.getPropValue('gap')}"
				data-size="${this.getPropValue('size')}"
				data-autoplay="${this.getPropValue('autoplay')}"
				data-delay="${this.getPropValue('delay')}"
				data-pause-on-hover="${this.getPropValue('pause-on-hover')}"
				data-arrow-style="${this.getPropValue('arrow-style')}"
				data-nav-position="${this.getPropValue('nav-position')}"
				data-nav-button-size="${this.getPropValue('nav-button-size')}"
				data-wrap="${this.getPropValue('wrap')}"
			>
				${children.map(child => this.renderCategory(child)).join('')}
			</mmx-hero-slider>
		`;
	}

	renderCategory(child) {
		// Skip unavailable/inactive categories
		if(!child?.category?.category?.id) {
			return '';
		}

		const theme_available = this.data?.text_styles?.category_name?.typography_theme?.theme_available;

		return /*html*/`
			<mmx-hero
				slot="hero_slide"
				part="hero_slide"
				data-fit="${MMX.encodeEntities(this.getPropValue('image-fit'))}"
				data-href="${MMX.encodeEntities(child.category.category.link)}"
			>
				${this.renderCategoryImage(child)}
				<mmx-text
					slot="heading"
					part="hero_slide__heading"
					data-theme="${MMX.encodeEntities(theme_available)}"
					data-theme-class="${MMX.encodeEntities(this.data?.text_styles?.category_name?.typography_theme?.classname ?? '')}"
					data-style="${this.data?.text_styles?.category_name?.style?.value ?? ''}"
					data-align="${this.data?.text_styles?.align?.value ?? ''}"
				>
					${this.renderLegacyStylesTemplate(theme_available, this.getStylesFromGroup(this.data?.text_styles?.category_name))}
					${this.renderThemeStylesheetTemplate(theme_available)}
					${child.category.category.name}
				</mmx-text>
			</mmx-hero>
		`;
	}

	renderCategoryImage(child) {
		let mobileSource = '';
		let tabletSource = '';
		let mainSrcset = '';

		child.image ??= {};
		child.image.url = this.getPropValue('fallback-image');

		const sizes = this.getSlideImageSizesAttribute();

		// Custom Images
		if (MMX.isTruthy(child?.image?.custom_image?.settings?.enabled) && child?.image?.custom_image?.image?.image?.length ) {
			child.image.url = child.image.custom_image.image.image;

			const mobileImage = MMX.getResponsiveImageData('mobile', child?.image?.custom_image?.image);

			if (mobileImage) {
				mobileSource = /*html*/`<source
					class="source__mobile"
					media="(max-width: 39.999em)"
					srcset="${mobileImage.isSrcset ? MMX.encodeEntities(mobileImage.image) : MMX.encodeEntitiesURI(mobileImage.image)}"
					sizes="${sizes}"
					width="${MMX.encodeEntities(mobileImage.width)}"
					height="${MMX.encodeEntities(mobileImage.height)}"
				>`;
			}

			const tabletImage = MMX.getResponsiveImageData('tablet', child?.image?.custom_image?.image);

			if (tabletImage) {
				tabletSource = /*html*/`<source
					class="source__tablet"
					media="(max-width: 59.999em)"
					srcset="${tabletImage.isSrcset ? MMX.encodeEntities(tabletImage.image) : MMX.encodeEntitiesURI(tabletImage.image)}"
					sizes="${sizes}"
					width="${MMX.encodeEntities(tabletImage.width)}"
					height="${MMX.encodeEntities(tabletImage.height)}"
				>`;
			}

			if (!MMX.valueIsEmpty(child?.image?.custom_image?.image?.srcset)) {
				mainSrcset = /*html*/`srcset="${MMX.encodeEntities(child.image.custom_image.image.srcset)}" sizes="${sizes}"`;
			}
		}
		else if (MMX.isTruthy(child?.image?.category_image?.settings?.enabled)) {
			const loadedCategory = this.loadedCategories[child.category.category.id];

			if (child?.image?.category_image?.image?.value === 'cattitle' && loadedCategory?.CustomField_Values?.['cmp-cssui-cattitle']?.category_title_image?.length) {
				child.image.url = loadedCategory.CustomField_Values['cmp-cssui-cattitle'].category_title_image;
			}
			else if (child?.image?.category_image?.image?.value === 'cattree' && loadedCategory?.CustomField_Values?.['cmp-cssui-cattree']?.category_tree_image?.length) {
				child.image.url = loadedCategory.CustomField_Values['cmp-cssui-cattree'].category_tree_image;
			}
		}

		if(!child.image.url?.length) {
			return '';
		}

		const mainWidth = child.image.custom_image?.image?.width;
		const mainHeight = child.image.custom_image?.image?.height;

		return /*html*/`
			<picture
				slot="image"
				part="hero_slide__image"
			>
				${mobileSource}
				${tabletSource}
				<img
					src="${MMX.encodeEntitiesURI(child.image.url)}"
					${mainSrcset}
					alt="${MMX.encodeEntities(child.image.custom_image?.image?.alt)}"
					${mainWidth ? /*html*/`width="${MMX.encodeEntities(mainWidth)}"` : ''}
					${mainHeight ? /*html*/`height="${MMX.encodeEntities(mainHeight)}"` : ''}
					${this.getLoadingAttributeString()}
				>
			</picture>
		`;
	}

	getSlideImageSizesAttribute() {
		const [mobile, tablet, desktop] = MMX.splitString(this.getPropValue('per-page'), { separator: ',', trim: true })
			.map(perPage => MMX.coerceNumber(perPage, 1) || 1);

		return `(max-width: 39.999em) calc(100vw / ${mobile}), (max-width: 59.999em) calc(100vw / ${tablet ?? mobile}), calc(100vw / ${desktop ?? tablet ?? mobile})`;
	}

	slider() {
		return this.shadowRoot.querySelector('[part~="slider"]');
	}

	revealElement(element) {
		this.slider()?.revealElement(element);
	}
};

if (!customElements.get('mmx-category-carousel')) {
	customElements.define('mmx-category-carousel', MMX_CategoryCarousel);
}

/* mmx-bundle-component: mmx-category-list */
/**
 * MMX / CATEGORY LIST
 */
window.MMX_CategoryList ??= class MMX_CategoryList extends MMX_Element {

	static get props() {
		return {
			'category-fallback-image': {
				allowAny: true
			}
		};
	}

	styleResourceCodes = ['mmx-base', 'mmx-category-list'];
	#categories = [];
	#card = {};
	#errorMessage = '';
	lifecycleReady = false;

	constructor() {
		super();
		this.makeComponent();
		this.bindRevealElement();
	}

	// Rendering
	render() {
		return /*html*/`
			<div part="wrapper">
				<div part="title">
					<slot name="title"></slot>
				</div>
				${this.#renderMain()}
			</div>
		`;
	}

	afterRender() {
		this.#replaceCategories();
	}

	onDataChange() {
		MMX.setElementAttributes(this, {
			'data-category-fallback-image': this.data?.fallback_category_image
		});

		this.#card = this.data.card;
		this.#loadCategories();
	}

	#renderMain() {
		if (this.#errorMessage) {
			return this.#renderMainError();
		}
		else {
			return this.#renderCategories();
		}
	}

	#renderMainError() {
		return /*html*/`
			<div part="error" class="mmx-category-list__error">
				${this.renderBadgeMessage({
					badgeTheme: this.data?.advanced?.message_badges?.error_badge,
					style: 'warning',
					content: `We're unable to display the categories: ${MMX.encodeEntities(this.#errorMessage ?? 'There was a problem loading the categories')}`
				})}
			</div>
		`;
	}

	// Styles
	styles() {
		return this.renderResponsiveSettingStyles();
	}

	renderResponsiveSettingStyles() {
		let breakpointStyles = this.#renderBreakpointRule(this.data?.list?.responsive_settings?.breakpoints?.default);

		MMX.getBreakpoints().map(breakpoint => {
			const settings = this.data?.list?.responsive_settings?.breakpoints?.[breakpoint?.code] ?? {};
			breakpointStyles += '\n\n' + this.#renderBreakpointMedia({breakpoint, settings});
		});

		return breakpointStyles;
	}

	#renderBreakpointMedia({breakpoint = {}, settings = {}} = {}) {
		if (MMX.variableType(breakpoint) !== 'object' || MMX.variableType(settings) !== 'object') {
			return '';
		}

		return /*css*/`
			@media ${MMX.buildMediaQuery({breakpoint})} {
				${this.#renderBreakpointRule(settings)}
			}
		`;
	}

	#renderBreakpointRule(settings = {}) {
		if (MMX.variableType(settings) !== 'object') {
			return '';
		}

		const columns = MMX.coerceNumber(settings?.columns?.value, 1);
		const gap = MMX.composeUnitValue(settings?.gap, {
			fallbackUnit: 'vw'
		}) ?? '1vw';

		return /*css*/`
			.mmx-category-list__categories {
				--mmx-category-list__columns: ${columns};
				--mmx-category-list__gap: ${gap};
			}
		`;
	}

	// Runtime_CategoryList_Load_Query
	#loadCategories() {
		this.#categories = [];
		this.#errorMessage = '';

		MMX.Runtime_JSON_API_Call({
			params: this.#getListLoadQueryParams()
		})
		.then(response => {
			this.#categoriesLoaded(response);
		})
		.catch(response => {
			this.#categoriesFailedToLoad(response);
		});
	}

	#categoriesLoaded(response) {
		this.#categories = response.data.data;
		this.forceUpdate();
		this.#renderJsonLd();
	}

	#categoriesFailedToLoad(response) {
		this.#errorMessage = response.error_message;
		this.forceUpdate();
	}

	#getListLoadQueryParams() {
		const Parent_Id = MMX.coerceNumber(this.data?.list?.parent_category?.specific?.category?.id, 0);

		return {
			Function: 'Runtime_CategoryList_Load_Query',
			Filter: this.#getFilters(),
			Parent_Id
		};
	}

	#getCacheKeysFilters() {
		return MMX.cacheKeysFilters(this.data?.list?.parent_category?.specific?.category);
	}

	#getFilters() {
		const details = this.#getCardDetails();
		const fragmentCodes = new Set();
		const filters = details.reduce((filters, detail) => {
			const type = detail?.type?.value;

			if (type === 'customfield' && !MMX.valueIsEmpty(detail?.customfield?.value)) {
				filters.push({
					name: 'ondemandcolumns',
					value: [`CustomField_Values:${detail.customfield.value}`]
				});
			}
			else if (type === 'fragment' && !MMX.valueIsEmpty(detail?.fragment?.value)) {
				fragmentCodes.add(detail.fragment.value);
			}
			else if (type === 'image') {
				const imageType = detail?.image_settings?.type?.value;

				if (imageType === 'cattitle') {
					filters.push({
						name: 'ondemandcolumns',
						value: ['CustomField_Values:cmp-cssui-cattitle:category_title_image']
					});
				}
				else if (imageType === 'cattree') {
					filters.push({
						name: 'ondemandcolumns',
						value: ['CustomField_Values:cmp-cssui-cattree:category_tree_image']
					});
				}
			}

			return filters;
		}, []);

		if (this.data?.advanced?.structured_data?.mode?.value === 'fragment') {
			const structuredDataFragment = this.data?.advanced?.structured_data?.fragment?.value;

			if (!MMX.valueIsEmpty(structuredDataFragment)) {
				fragmentCodes.add(structuredDataFragment);
			}
		}

		if (fragmentCodes.size) {
			filters.push({
				name: 'fragments',
				value: [...fragmentCodes]
			});
		}

		filters.push(...this.#getCacheKeysFilters());

		return filters;
	}

	// Categories
	#renderCategories() {
		if (MMX.arrayIsEmpty(this.#categories)) {
			return '';
		}

		return /*html*/`
			<div
				class="mmx-category-list__categories"
				part="categories"
			>
				<slot name="categories"></slot>
			</div>
		`;
	}

	#categoriesContainer() {
		return this.querySelector('[slot="categories"]');
	}

	#replaceCategories() {
		this.renderContentIntoLightDomSlot({slotName: 'categories', content: ''});
		this.#categoriesContainer()?.replaceChildren?.(this.#createCategories());
	}

	#createCategories() {
		if (!Array.isArray(this.#categories)) {
			return '';
		}

		const parent = new DocumentFragment();
		const details = this.#getCardDetails();
		const styles = this.#card?.styles ?? {};
		const attributes = {
			'data-fallback-image': this.getPropValue('category-fallback-image'),
			'data-image-fit': this.getPropValue('category-image-fit'),
			'data-image-type': this.getPropValue('category-image-type')
		};

		const content = /*html*/`
			${this.renderThemeStylesheetTemplate(true)}
		`;

		this.#categories.forEach(category => {
			attributes['data-category-code'] = category.code;
			MMX_CategoryCard.create({category, details, styles, parent, attributes, content});
		});

		return parent;
	}

	#getCardDetails() {
		const details = this.#card?.details?.children;
		return Array.isArray(details) ? details : [];
	}

	// Schema Data
	#renderJsonLd() {
		const data = this.#getJsonLdData();

		if (this.data?.advanced?.structured_data?.mode?.value === 'fragment' && MMX.valueIsEmpty(data)) {
			return;
		}

		MMX.upsertJsonLd({parent: this, data});
	}

	#getJsonLdData() {
		const mode = this.data?.advanced?.structured_data?.mode?.value;

		if (mode === 'none' || MMX.arrayIsEmpty(this.#categories)) {
			return null;
		}

		const listItems = this.#categories
			.map((category) => (mode === 'fragment' ? this.#getFragmentListItem(category) : this.#getAutoListItem(category)))
			.filter((listItem) => !MMX.valueIsEmpty(listItem));

		if (!listItems.length) {
			return null;
		}

		const itemListElements = listItems.map((listItem, index) => {
			return {
				'@type': 'ListItem',
				position: index + 1,
				...listItem
			};
		});

		return {
			'@context': 'https://schema.org',
			'@type': 'ItemList',
			itemListElement: itemListElements,
			numberOfItems: itemListElements.length
		};
	}

	#getAutoListItem(category = {}) {
		return {
			name: category.name,
			url: category.url
		};
	}

	#getFragmentListItem(category = {}) {
		try {
			const listItem = JSON.parse(category?.fragments?.[this.data?.advanced?.structured_data?.fragment?.value]);

			return listItem?.constructor === Object ? listItem : {};
		}
		catch {
			return {};
		}
	}
};

if (!customElements.get('mmx-category-list')) {
	customElements.define('mmx-category-list', MMX_CategoryList);
}

/* mmx-bundle-component: mmx-combination-facet */
window.MMX_CombinationFacet ??= class MMX_CombinationFacet extends MMX_Element {
	static get props() {
		return {
			'auto-submit': {
				default: true,
				isBoolean: true
			},
			'content-theme': {
				options: [
					'light',
					'dark',
					'invert'
				],
				default: 'light'
			},
			'controls-background-color': {
				allowAny: true,
				default: 'none'
			},
			'controls-border-radius': {
				allowAny: true,
				default: 8,
				isNumeric: true
			},
			'count-optional': {
				allowAny: true,
				default: 0,
				isNumeric: true
			},
			'destination-url': {
				allowAny: true
			},
			'destination-target': {
				allowAny: true,
				default: null
			},
			'facet-code': {
				allowAny: true,
				default: null
			},
			'input-size': {
				default: 'm',
				options: ['s', 'm', 'l']
			},
			'label-applied-theme': {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'label-applied-theme-class': {
				allowAny: true,
				default: ''
			},
			'label-applied-style': {
				allowAny: true,
				default: 'paragraph-s'
			},
			'label-applied-styles': {
				allowAny: true,
				default: ''
			},
			'label-applied-text': {
				allowAny: true,
				default: ''
			},
			'label-inactive-theme': {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'label-inactive-theme-class': {
				allowAny: true,
				default: ''
			},
			'label-inactive-style': {
				allowAny: true,
				default: 'paragraph-s'
			},
			'label-inactive-styles': {
				allowAny: true,
				default: ''
			},
			'label-inactive-text': {
				allowAny: true,
				default: ''
			},
			'reset-text': {
				allowAny: true
			},
			'reset-style': {
				allowAny: true,
				default: 'primary'
			},
			'reset-size': {
				allowAny: true,
				default: 'm'
			},
			'reset-theme': {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'reset-theme-class': {
				allowAny: true,
				default: ''
			},
			'submit-text': {
				allowAny: true
			},
			'submit-style': {
				allowAny: true,
				default: 'primary'
			},
			'submit-size': {
				allowAny: true,
				default: 'm'
			},
			'submit-theme': {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'submit-theme-class': {
				allowAny: true,
				default: ''
			},
			'text-align': {
				default: 'center',
				options: ['left', 'center', 'right']
			},
			'application-select-menu-background-color': {
				allowAny: true,
				default: ''
			},
			'application-label-unapplied': {
				allowAny: true,
				default: ''
			},
			'application-select-menu-title-text': {
				allowAny: true,
				default: ''
			},
			'application-add-text': {
				allowAny: true
			},
			'application-dialog-add-heading': {
				allowAny: true
			},
			'application-dialog-add-button-text': {
				allowAny: true
			},
			'application-dialog-add-button-style': {
				allowAny: true,
				default: 'primary'
			},
			'application-dialog-add-button-size': {
				allowAny: true,
				default: 'm'
			},
			'application-dialog-add-button-theme': {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'application-dialog-add-button-theme-class': {
				allowAny: true,
				default: ''
			},
			'application-dialog-add-button-theme-width': {
				allowAny: true,
				default: 'full'
			},
			'application-dialog-edit-heading': {
				allowAny: true
			},
			'application-dialog-edit-button-text': {
				allowAny: true
			},
			'application-dialog-edit-button-style': {
				allowAny: true,
				default: 'primary'
			},
			'application-dialog-edit-button-size': {
				allowAny: true,
				default: 'm'
			},
			'application-dialog-edit-button-theme': {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'application-dialog-edit-button-theme-class': {
				allowAny: true,
				default: ''
			},
			'application-dialog-edit-button-theme-width': {
				allowAny: true,
				default: 'full'
			},
			'application-delete-confirmation-text': {
				allowAny: true,
				default: ''
			},
			'application-width': {
				default: 'auto',
				isPercentage: true,
				allowAny: true
			}
		};
	}

	styleResourceCodes = ['mmx-base', 'mmx-forms', 'mmx-text', 'mmx-button', 'mmx-icons', 'mmx-combination-facet'];
	renderUniquely = true;

	#facet;
	#eventOnWindowResize;

	#applications = [];
	#appliedValues = [];
	#currentApplication = null;
	#applicationIsAdding = false;
	#applicationIsUpdating = false;
	#applicationSelectMenuVisible = false;

	constructor() {
		super();
		this.makeComponent();
		this.#eventOnWindowResize = (event) => { this.#repositionApplicationMenu(); };
	}

	render() {
		return /*html*/`
			<div
				part="wrapper"
				class="
					mmx-combination-facet
					mmx-combination-facet--size-${MMX.encodeEntities(this.getPropValue('input-size'))}
					${this.#renderThemeClass()}
				">
				<div part="title" class="mmx-combination-facet__title">
					<slot name="title"></slot>
				</div>
				<form
					part="form"
					class="
						mmx-combination-facet__form
						${this.#renderFormApplicationClass()}
						${this.#renderFormLoadingClass()}
					"
					method="post"
					action="${MMX.encodeEntities(this.#destinationUrl())}"
					${this.#renderDestinationTarget()}
				>
					${this.#renderControls()}
				</form>
			</div>
		`;
	}

	styles() {
		const controlsBackgroundColor = this.getPropValue('controls-background-color');
		const applicationMenuBackgroundColor = this.getPropValue('application-select-menu-background-color');

		return /*css*/`
			.mmx-combination-facet {
				--mmx-combination-facet--controls-background-color: ${controlsBackgroundColor};
				--mmx-combination-facet--controls-border-radius: ${this.getPropValue('controls-border-radius')}px;
				--mmx-combination-facet--controls-padding: ${controlsBackgroundColor === 'none' ? '0' : 'var(--mmx-combination-facet--size)'};
				--mmx-combination-facet--text-align: ${this.getPropValue('text-align')};
				--mmx-combination-facet--application-width: ${this.getPropValue('application-width')};
				--mmx-combination-facet--application-select-menu-background-color: ${applicationMenuBackgroundColor.length ? applicationMenuBackgroundColor : 'var(--mmx-color-black)'};
			}
		`;
	}

	afterRender() {
		this.#bindEvents();
	}

	#bindEvents() {
		this.#form()?.addEventListener('submit', (e) => {
			this.#onFormSubmit(e);
		});

		this.#applicationMenuOptions()?.forEach((option, index) => {
			this.#applicationMenuOptionInput(option)?.addEventListener('change', (e) => {
				this.#onApplicationChange(option, index);
			});
		});

		this.#applicationMenuOptionEditButtons()?.forEach(button => {
			button.addEventListener('click', (e) => {
				this.#onApplicationEditButtonClicked(e, button);
			});
		});

		this.#applicationMenuOptionDeleteButtons()?.forEach(button => {
			button.addEventListener('click', (e) => {
				this.#onApplicationDeleteButtonClicked(e, button);
			});
		});

		this.#applicationSelect()?.addEventListener('click', (e) => {
			this.#onApplicationSelectMenuShow(e);
		});

		this.#applicationSelectMenu()?.addEventListener('toggle', (e) => {
			this.#onApplicationSelectMenuToggle(e);
		});

		this.#applicationSelectMenuTitle()?.addEventListener('click', (e) => {
			this.#onApplicationSelectMenuHide(e);
		});

		this.#applicationMenuAddLink()?.addEventListener('click', (e) => {
			this.#onApplicationAddLinkClicked(e);
		});

		this.#applicationAddDialogSaveButton()?.addEventListener('click', (e) => {
			this.#onApplicationAddDialogSaveButtonClicked(e);
		});

		this.#applicationAddDialogCancelButton()?.addEventListener('click', (e) => {
			this.#onApplicationAddDialogCancelButtonClicked(e);
		});

		this.#applicationEditDialogSaveButton()?.addEventListener('click', (e) => {
			this.#onApplicationEditDialogSaveButtonClicked(e);
		});

		this.#applicationEditDialogCancelButton()?.addEventListener('click', (e) => {
			this.#onApplicationEditDialogCancelButtonClicked(e);
		});

		const facet_dropdown_controller = this.#facetDropdownController();

		if (facet_dropdown_controller) {
			facet_dropdown_controller.onFacetSelectionComplete = () => { this.submitForm(); };
			facet_dropdown_controller.addEventListener('contentUpdated', (e) => {
				this.debouncedDispatchContentUpdated();
			});

			if (this.#facet) {
				facet_dropdown_controller.setFacet(this.#facet, this.#appliedValues);
			}
		}
	}

	onDataChange() {
		MMX.setElementAttributes(this, {
			'data-auto-submit': MMX.isTruthy(this.data?.advanced?.auto_submit?.value),
			'data-content-theme': this.data?.advanced?.content_theme?.value,
			'data-controls-background-color': this.data?.controls?.background_color?.value,
			'data-controls-border-radius': this.data?.controls?.border_radius?.value,
			'data-count-optional': this.data?.advanced?.count_optional?.value,
			'data-destination-url': this.data?.controls?.submit_destination?.url,
			'data-destination-target': this.data?.controls?.submit_destination?.new_tab ? '_blank' : undefined,
			'data-facet-code': this.data?.controls?.facet_code?.value,
			'data-input-size': this.data?.controls?.input_size?.value,
			'data-label-applied-theme': this.data?.controls?.label_applied?.textsettings?.fields?.normal?.typography_theme?.theme_available,
			'data-label-applied-theme-class': this.data?.controls?.label_applied?.textsettings?.fields?.normal?.typography_theme?.classname,
			'data-label-applied-style': this.data?.controls?.label_applied?.textsettings?.fields?.normal?.label_applied_style?.value,
			'data-label-applied-styles': this.data?.controls?.label_applied?.textsettings?.styles?.normal,
			'data-label-applied-text': this?.data?.controls?.label_applied?.value,
			'data-label-inactive-theme': this.data?.controls?.label_inactive?.textsettings?.fields?.normal?.typography_theme?.theme_available,
			'data-label-inactive-theme-class': this.data?.controls?.label_inactive?.textsettings?.fields?.normal?.typography_theme?.classname,
			'data-label-inactive-style': this.data?.controls?.label_inactive?.textsettings?.fields?.normal?.label_inactive_style?.value,
			'data-label-inactive-styles': this.data?.controls?.label_inactive?.textsettings?.styles?.normal,
			'data-label-inactive-text': this?.data?.controls?.label_inactive?.value,
			'data-reset-text': this?.data?.controls?.reset_button?.value,
			'data-reset-style': this?.data?.controls?.reset_button?.textsettings?.fields?.normal?.button_style?.value,
			'data-reset-size': this?.data?.controls?.reset_button?.textsettings?.fields?.normal?.button_size?.value,
			'data-reset-theme': this?.data?.controls?.reset_button?.textsettings?.fields?.normal?.button_theme?.theme_available,
			'data-reset-theme-class': this?.data?.controls?.reset_button?.textsettings?.fields?.normal?.button_theme?.classname,
			'data-submit-text': this?.data?.controls?.submit_button?.value,
			'data-submit-style': this?.data?.controls?.submit_button?.textsettings?.fields?.normal?.button_style?.value,
			'data-submit-size': this?.data?.controls?.submit_button?.textsettings?.fields?.normal?.button_size?.value,
			'data-submit-theme': this?.data?.controls?.submit_button?.textsettings?.fields?.normal?.button_theme?.theme_available,
			'data-submit-theme-class': this?.data?.controls?.submit_button?.textsettings?.fields?.normal?.button_theme?.classname,
			'data-text-align': this.data?.content?.align?.value,
			'data-application-label-unapplied': this.data?.application?.label_unapplied?.value,
			'data-application-select-menu-title-text': this.data?.application?.menu_title_text?.value,
			'data-application-add-text': this.data?.application?.add_text?.value,
			'data-application-dialog-add-heading': this.data?.application?.dialog_add_heading?.value,
			'data-application-dialog-add-button-text': this?.data?.application?.dialog_add_button?.value,
			'data-application-dialog-add-button-style': this?.data?.application?.dialog_add_button?.textsettings?.fields?.normal?.button_style?.value,
			'data-application-dialog-add-button-size': this?.data?.application?.dialog_add_button?.textsettings?.fields?.normal?.button_size?.value,
			'data-application-dialog-add-button-theme': this?.data?.application?.dialog_add_button?.textsettings?.fields?.normal?.button_theme?.theme_available,
			'data-application-dialog-add-button-theme-class': this?.data?.application?.dialog_add_button?.textsettings?.fields?.normal?.button_theme?.classname,
			'data-application-dialog-add-button-theme-width': this?.data?.application?.dialog_add_button?.textsettings?.fields?.normal?.button_width?.value,
			'data-application-dialog-edit-heading': this.data?.application?.dialog_edit_heading?.value,
			'data-application-dialog-edit-button-text': this?.data?.application?.dialog_edit_button?.value,
			'data-application-dialog-edit-button-style': this?.data?.application?.dialog_edit_button?.textsettings?.fields?.normal?.button_style?.value,
			'data-application-dialog-edit-button-size': this?.data?.application?.dialog_edit_button?.textsettings?.fields?.normal?.button_size?.value,
			'data-application-dialog-edit-button-theme': this?.data?.application?.dialog_edit_button?.textsettings?.fields?.normal?.button_theme?.theme_available,
			'data-application-dialog-edit-button-theme-class': this?.data?.application?.dialog_edit_button?.textsettings?.fields?.normal?.button_theme?.classname,
			'data-application-dialog-edit-button-theme-width': this?.data?.application?.dialog_edit_button?.textsettings?.fields?.normal?.button_width?.value,
			'data-application-delete-confirmation-text': this.data?.application?.delete_confirmation_text?.value,
			'data-application-width': this.data?.application?.width?.value,
			'data-application-select-menu-background-color': this.data?.background?.background_color?.value
		});
	}

	attributeChanged(name, oldValue, newValue) {
		if (name === 'data-facet-code' && newValue !== oldValue) {
			this.#loadFacet();
		}
	}

	// Render

	#renderThemeClass() {
		const contentTheme = this.getPropValue('content-theme');
		let themeClass = `mmx-combination-facet__content-theme-${contentTheme}`;

		if (['dark', 'dark--l'].includes(contentTheme)) {
			themeClass += ' mmx-theme--' + contentTheme;
		}

		return themeClass;
	}

	#renderFormApplicationClass() {
		if (!this.#hasApplications()) {
			return '';
		}

		return 'mmx-combination-facet__form-application';
	}

	#renderFormLoadingClass() {
		if (this.#facetStatus() !== 'loading') {
			return '';
		}

		return 'mmx-combination-facet__form-loading';
	}

	#renderControls() {
		const facetStatus = this.#facetStatus();
		switch (facetStatus) {
			case 'missing-code':
				return this.#renderMessage({
					code: facetStatus,
					message: 'The combination facet code is required.'
				});
			case 'loading':
				return this.#renderLoadingForm();
			case 'not-found':
				return this.#renderMessage({
					code: facetStatus,
					message: `Combination facet "${MMX.encodeEntities(this.getPropValue('facet-code'))}" does not exist.`
				});
			case 'missing-fields':
				return this.#renderMessage({
					code: facetStatus,
					message: `Combination facet "${this.#facet?.name}" does not have any fields to select.`
				});
			case 'valid':
				return this.#renderDropdownForm();
			case 'load-failure':
			default:
				return this.#renderMessage({
					code: facetStatus,
					message: 'There was a problem loading the facet.'
				});
		}
	}

	#renderMessage({code = '', message = ''} = {}) {
		return /*html*/`
			<div
				part="message ${MMX.encodeEntities(code)}"
				class="mmx-combination-facet__message"
			>
				${message}
			</div>`;
	}

	#renderLoadingForm() {
		return /*html*/`
			${this.#renderLabelText()}
			<div part="loading" class="mmx-combination-facet__loading"></div>
			${this.#renderSubmitButton()}
		`;
	}

	#renderDropdownForm() {
		return /*html*/`
			${this.#renderDropdownContent()}
			${this.#renderSubmitButton()}
		`;
	}

	#renderDropdownContent() {
		if (this.#hasApplications()) {
			return this.#renderApplications();
		}

		return this.#renderDefaultSelection();
	}

	#renderDefaultSelection() {
		return /*html*/`
			${this.#renderLabelText()}
			${this.#renderDropdowns(true)}
		`;
	}

	#renderDropdowns(include_auto_submit) {
		const auto_submit = include_auto_submit ? `data-auto-submit="${MMX.encodeEntities(this.getPropValue('auto-submit'))}"` : '';

		return /*html*/`
			<mmx-combination-facet-fields
				part="mmx-combination-facet-fields"
				exportparts="dropdown, dropdown-select"
				class="mmx-combination-facet__fields"
				${auto_submit}
				data-count-optional="${MMX.encodeEntities(this.getPropValue('count-optional'))}"
			></mmx-combination-facet-fields>
		`;
	}

	#renderApplications() {
		return /*html*/`
			${this.#renderApplicationSelect()}
			${this.#renderApplicationSelectMenu()}
			${this.#renderApplicationAddDialog()}
			${this.#renderApplicationEditDialog()}
		`;
	}

	#renderApplicationSelect() {
		return /*html*/`
			<div
				part="application-select"
				class="mmx-combination-facet__application-select"
			>
				${this.#renderApplicationSelectTitle()}
				${this.#renderApplicationSelectArrow()}
			</div>
		`;
	}

	#renderApplicationSelectTitle() {
		return /*html*/`
			<div class="mmx-combination-facet__application-select-title">
				${this.#renderApplicationSelectLabel()}
				${this.#renderApplicationSelectText()}
			</div>
		`;
	}

	#renderApplicationSelectLabel() {
		return /*html*/`
			${this.renderTextProperty(this?.data?.application?.label_applied, {
				prefix: 'label_',
				className: 'mmx-combination-facet__dialog-application-select-label',
				defaultStyle: 'subheading-s'
			})}
		`;
	}

	#renderApplicationSelectText() {
		let text;

		if (this.#currentApplication)	text = !MMX.valueIsEmpty(this.#currentApplication?.name) ? this.#currentApplication.name : this.#currentApplication.fields.join(' ');
		else							text = this.getPropValue('application-label-unapplied');

		return /*html*/`
			<span
				part="application-select-text"
				class="mmx-combination-facet__application-select-text"
			>
				${MMX.encodeEntities(text)}
			</span>
		`;
	}

	#renderApplicationSelectArrow() {
		return /*html*/`
			<span class="mmx-combination-facet__application-select-toggle"><mmx-icon data-size="8px">chevron-down</mmx-icon></span>
		`;
	}

	#renderApplicationSelectMenu() {
		return /*html*/`
			<div
				part="application-select-menu"
				class="mmx-combination-facet__application-select-menu"
				popover
			>
				${this.#renderApplicationSelectMenuTitle()}
				${this.#renderApplicationSelectMenuOptions()}
				${this.#renderApplicationSelectMenuDivider()}
				${this.#renderApplicationSelectMenuAddLink()}
			</div>
		`;
	}

	#renderApplicationSelectMenuTitle() {
		return /*html*/`
			<a
				part="application-select-menu-title"
				class="mmx-combination-facet__application-select-menu-title"
			>
				<span class="mmx-combination-facet__application-select-menu-title-text">${MMX.encodeEntities(this.getPropValue('application-select-menu-title-text'))}</span>
				<span class="mmx-combination-facet__application-select-menu-title-toggle"><mmx-icon data-size="8px">chevron-up</mmx-icon></span>
			</a>
		`;
	}

	#renderApplicationSelectMenuOptions() {
		let options = '';

		return this.#applications.reduce((i, application) => {
			const checked = this.#currentApplication?.id === application.id ? 'checked' : '';
			const name = !MMX.valueIsEmpty(application?.name) ? application.name : application.fields.join(' ');

			options += /*html*/`
				<div
					data-application-id="${MMX.encodeEntities(application.id)}"
					part="application-select-menu-option ${checked ? 'application-select-menu-option-selected' : ''}"
					class="mmx-combination-facet__application-select-menu-option ${checked ? 'selected' : ''}"
				>
					<label class="mmx-form-radio mmx-combination-facet__application-select-menu-option-radio">
 						<input type="radio" class="mmx-form-radio-input mmx-combination-facet__application-select-menu-option-input" value="${MMX.encodeEntities(application.id)}" name="CombinationFacetCustomerApplication" ${checked} />
 						<span class="mmx-form-radio-caption mmx-combination-facet__application-select-menu-option-name">${MMX.encodeEntities(name)}</span>
 					</label>
 					<mmx-button
 						part="application-select-menu-option-edit"
 						class="mmx-combination-facet__application-select-menu-option-edit-button"
 						exportparts="button: submit__inner"
 						data-style="secondary-link"
 						data-size="m"
 					>
 						Edit
 					</mmx-button>
 					<mmx-button
 						part="application-select-menu-option-delete"
 						class="mmx-combination-facet__application-select-menu-option-delete-button"
 						exportparts="button: submit__inner"
 						data-style="secondary-link"
 						data-size="s"
 					>
 						<mmx-icon data-size="16px">remove</mmx-icon></span>
 					</mmx-button>
				</div>
			`;

			return options;
		}, options);
	}

	#renderApplicationSelectMenuDivider() {
		return /*html*/`
			<div class="mmx-combination-facet__application-select-menu-divider"></div>
		`;
	}

	#renderApplicationSelectMenuAddLink() {
		return /*html*/`
			<mmx-button
				part="application-select-menu-add-link"
				class="mmx-combination-facet__application-select-menu-add-link"
				exportparts="button: submit__inner"
				data-style="secondary-link"
				data-size="m"
			>
				<mmx-icon class="mmx-combination-facet__application-select-menu-add-link-icon" data-size="16px">add-circle</mmx-icon><span class="mmx-combination-facet__application-select-menu-add-link-text">${MMX.encodeEntities(this.getPropValue('application-add-text'))}</span>
			</mmx-button>
		`;
	}

	#renderApplicationAddDialog() {
		const disabled = this.#applicationIsAdding ? 'disabled' : '';
		const theme_available = this.getPropValue('application-dialog-add-button-theme');

		return /*html*/`
			<dialog class="mmx-combination-facet__application-add-dialog" part="application-add-dialog">
				<mmx-text
					part="application-dialog-add-heading"
					class="mmx-combination-facet__application-add-dialog-heading"
					data-style="title-3"
				>
					${MMX.encodeEntities(this.getPropValue('application-dialog-add-heading'))}
				</mmx-text>

				<button
					type="button"
					class="mmx-combination-facet__application-add-dialog-close"
					part="application-add-dialog-close"
					title="Close"
				>
					<mmx-icon data-size="28px" class="mmx-combination-facet__application-add-dialog-close-icon" part="application-add-dialog-close-icon">exit-circle</mmx-icon>
				</button>

				<input type="text" placeholder="Name (Optional)" class="mmx-combination-facet__application-add-dialog-name-input mmx-form-input mmx-form--size-l" value="" />

				${this.#renderDropdowns(false)}

				<mmx-button
					part="application-dialog-add-button"
					exportparts="button: button__inner"
					class="mmx-combination-facet__application-add-dialog-save"
					data-style="${MMX.encodeEntities(this.getPropValue('application-dialog-add-button-style'))}"
					data-size="${MMX.encodeEntities(this.getPropValue('application-dialog-add-button-size'))}"
					data-theme="${MMX.encodeEntities(theme_available)}"
					data-theme-class="${MMX.encodeEntities(this.getPropValue('application-dialog-add-button-theme-class'))}"
					data-width="${!theme_available ? 'full' : MMX.encodeEntities(this.getPropValue('application-dialog-add-button-theme-width'))}"
					${disabled}
				>
					${this.renderThemeStylesheetTemplate(theme_available)}
					${this.#applicationIsAdding ? 'Saving' : MMX.encodeEntities(this.getPropValue('application-dialog-add-button-text'))}
				</mmx-button>
			</dialog>
		`;
	}

	#renderApplicationEditDialog() {
		const disabled = this.#applicationIsAdding ? 'disabled' : '';
		const theme_available = this.getPropValue('application-dialog-edit-button-theme');

		return /*html*/`
			<dialog class="mmx-combination-facet__application-edit-dialog" part="application-edit-dialog">
				<mmx-text
					part="application-dialog-edit-heading"
					class="mmx-combination-facet__application-edit-dialog-heading"
					data-style="title-3"
				>
					${MMX.encodeEntities(this.getPropValue('application-dialog-edit-heading'))}
				</mmx-text>

				<button
					type="button"
					class="mmx-combination-facet__application-edit-dialog-close"
					part="application-edit-dialog-close"
					title="Close"
				>
					<mmx-icon data-size="28px" class="mmx-combination-facet__application-edit-dialog-close-icon" part="application-edit-dialog-close-icon">exit-circle</mmx-icon>
				</button>

				<input type="text" placeholder="Name (Optional)" class="mmx-combination-facet__application-edit-dialog-name-input mmx-form-input mmx-form--size-l" value="" />

				${this.#renderDropdowns(false)}

				<mmx-button
					part="application-dialog-edit-button"
					exportparts="button: button__inner"
					class="mmx-combination-facet__application-edit-dialog-save"
					data-style="${MMX.encodeEntities(this.getPropValue('application-dialog-edit-button-style'))}"
					data-size="${MMX.encodeEntities(this.getPropValue('application-dialog-edit-button-size'))}"
					data-theme="${MMX.encodeEntities(theme_available)}"
					data-theme-class="${MMX.encodeEntities(this.getPropValue('application-dialog-edit-button-theme-class'))}"
					data-width="${!theme_available ? 'full' : MMX.encodeEntities(this.getPropValue('application-dialog-edit-button-theme-width'))}"
					${disabled}
				>
					${this.renderThemeStylesheetTemplate(theme_available)}
					${this.#applicationIsUpdating ? 'Saving' : MMX.encodeEntities(this.getPropValue('application-dialog-edit-button-text'))}
				</mmx-button>
			</dialog>
		`;
	}

	#renderLabelText() {
		const labelType = this.#hasAppliedValues() ? 'applied' : 'inactive';
		const labelText = this.getPropValue(`label-${labelType}-text`);

		if (typeof labelText !== 'string' || !labelText?.length) {
			return '';
		}

		const theme_available = this.getPropValue(`label-${labelType}-theme`);

		return /*html*/`
			<mmx-text
				part="label label-${labelType}"
				class="mmx-combination-facet__label"
				data-theme="${MMX.encodeEntities(theme_available)}"
				data-theme-class="${MMX.encodeEntities(this.getPropValue(`label-${labelType}-theme-class`))}"
				data-style="${MMX.encodeEntities(this.getPropValue(`label-${labelType}-style`))}"
			>
				${this.renderLegacyStylesTemplate(theme_available, this.getPropValue(`label-${labelType}-styles`))}
				${this.renderThemeStylesheetTemplate(theme_available)}
				${MMX.encodeEntities(labelText)}
			</mmx-text>
		`;
	}

	#renderSubmitButton() {
		if (!this.#hasApplications() && this.#hasAppliedValues()) {
			return this.#renderResetButton();
		}

		const disabled = this.#facetStatus() === 'loading' ? 'disabled' : '';

		return /*html*/`
			<mmx-button
				part="submit submit-apply"
				class="mmx-combination-facet__submit"
				exportparts="button: submit__inner"
				data-type="submit"
				data-style="${MMX.encodeEntities(this.getPropValue('submit-style'))}"
				data-size="${MMX.encodeEntities(this.getPropValue('submit-size'))}"
				data-theme="${MMX.encodeEntities(this.getPropValue('submit-theme'))}"
				data-theme-class="${MMX.encodeEntities(this.getPropValue('submit-theme-class'))}"
				data-width="full"
				${disabled}
			>
				${this.renderThemeStylesheetTemplate(this.getPropValue('submit-theme'))}
				${MMX.encodeEntities(this.getPropValue('submit-text'))}
			</mmx-button>
		`;
	}

	#renderResetButton() {
		const disabled = this.#facetStatus() === 'loading' ? 'disabled' : '';

		return /*html*/`
			<mmx-button
				part="submit submit-reset"
				class="mmx-combination-facet__submit"
				exportparts="button: submit__inner"
				data-type="submit"
				data-style="${MMX.encodeEntities(this.getPropValue('reset-style'))}"
				data-size="${MMX.encodeEntities(this.getPropValue('reset-size'))}"
				data-theme="${MMX.encodeEntities(this.getPropValue('reset-theme'))}"
				data-theme-class="${MMX.encodeEntities(this.getPropValue('reset-theme-class'))}"
				data-width="full"
				${disabled}
			>
				${this.renderThemeStylesheetTemplate(this.getPropValue('reset-theme'))}
				${MMX.encodeEntities(this.getPropValue('reset-text'))}
			</mmx-button>
		`;
	}

	#renderDestinationTarget() {
		const target = this.getPropValue('destination-target');
		return target ? `target="${MMX.encodeEntities(target)}"` : '';
	}

	// Selectors

	#form() {
		return this.shadowRoot.querySelector('.mmx-combination-facet__form');
	}

	#facetDropdownController() {
		return this.shadowRoot.querySelector('.mmx-combination-facet__form > mmx-combination-facet-fields');
	}

	#applicationSelect() {
		return this.shadowRoot.querySelector('.mmx-combination-facet__application-select');
	}

	#applicationSelectText() {
		return this.shadowRoot.querySelector('.mmx-combination-facet__application-select-text');
	}

	#applicationSelectMenu() {
		return this.shadowRoot.querySelector('.mmx-combination-facet__application-select-menu');
	}

	#applicationSelectMenuTitle() {
		return this.shadowRoot.querySelector('.mmx-combination-facet__application-select-menu-title');
	}

	#applicationMenuOptions() {
		return this.shadowRoot.querySelectorAll('.mmx-combination-facet__application-select-menu-option');
	}

	#applicationSelectedMenuOption() {
		return this.shadowRoot.querySelector('.mmx-combination-facet__application-select-menu-option.selected');
	}

	#applicationMenuOptionInput(option) {
		return option.querySelector('.mmx-combination-facet__application-select-menu-option-input');
	}

	#applicationMenuOptionEditButtons() {
		return this.shadowRoot.querySelectorAll('.mmx-combination-facet__application-select-menu-option-edit-button');
	}

	#applicationMenuOptionDeleteButtons() {
		return this.shadowRoot.querySelectorAll('.mmx-combination-facet__application-select-menu-option-delete-button');
	}

	#applicationMenuAddLink() {
		return this.shadowRoot.querySelector('.mmx-combination-facet__application-select-menu-add-link');
	}

	#applicationAddDialog() {
		return this.shadowRoot.querySelector('.mmx-combination-facet__application-add-dialog');
	}

	#applicationAddDialogNameField() {
		return this.shadowRoot.querySelector('.mmx-combination-facet__application-add-dialog-name-input');
	}

	#applicationAddDialogFacetDropdownController() {
		return this.shadowRoot.querySelector('.mmx-combination-facet__application-add-dialog mmx-combination-facet-fields');
	}

	#applicationAddDialogSaveButton() {
		return this.shadowRoot.querySelector('.mmx-combination-facet__application-add-dialog-save');
	}

	#applicationAddDialogCancelButton() {
		return this.shadowRoot.querySelector('.mmx-combination-facet__application-add-dialog-close');
	}

	#applicationEditDialog() {
		return this.shadowRoot.querySelector('.mmx-combination-facet__application-edit-dialog');
	}

	#applicationEditDialogFacetDropdownController() {
		return this.shadowRoot.querySelector('.mmx-combination-facet__application-edit-dialog mmx-combination-facet-fields');
	}

	#applicationEditDialogNameField() {
		return this.shadowRoot.querySelector('.mmx-combination-facet__application-edit-dialog-name-input');
	}

	#applicationEditDialogSaveButton() {
		return this.shadowRoot.querySelector('.mmx-combination-facet__application-edit-dialog-save');
	}

	#applicationEditDialogCancelButton() {
		return this.shadowRoot.querySelector('.mmx-combination-facet__application-edit-dialog-close');
	}

	// Facet

	#facetStatus() {
		const facetVariableType = MMX.variableType(this.#facet);

		if (!this.#hasFacetCode()) {
			return 'missing-code';
		}

		if (facetVariableType === 'undefined') {
			return 'loading';
		}

		if (facetVariableType !== 'object') {
			return 'load-failure';
		}

		if (MMX.valueIsEmpty(this.#facet.code)) {
			return 'not-found';
		}

		if (this.#fieldCount() === 0) {
			return 'missing-fields';
		}

		return 'valid';
	}

	#hasFacetCode() {
		const facetCode = this.getPropValue('facet-code');
		return typeof facetCode === 'string' && facetCode.length > 0;
	}

	#loadFacet() {
		if (!this.#hasFacetCode()) {
			this.forceUpdate();
			return;
		}

		this.#setFacet(undefined, []);

		MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Module',
				Module_Code: 'combofacets',
				Module_Function: 'Runtime_CombinationFacetData_Load',
				CombinationFacet_Code: this.getPropValue('facet-code')
			}
		})
		.then(response => {
			if (!response.data.facet){
				throw new Error( 'Invalid response' );
			}

			this.#afterLoadFacet(response.data);
		})
		.catch((error) => {
			if (error?.error_message === 'Unable to load combination facet') {
				this.#setFacet({}, []);
				return;
			}

			this.#setFacet(null, []);
		})
		.finally(() => {
			this.forceUpdate();
		});
	}

	#afterLoadFacet(data) {
		this.#setFacet(data.facet, data.applied_values);
		this.#setApplications(data.customer_applications);

		if (!this.#hasApplications() && this.#hasAppliedValues()) {
			this.forceUpdate();
			return;
		}
	}

	// Fields

	#fieldCount() {
		return MMX.coerceNumber(this.#facet?.fields?.length, 0);
	}

	#setFacet(facet, appliedValues) {
		const facetVariableType = MMX.variableType(facet);

		if (facetVariableType === 'undefined')		this.#facet = undefined;
		else if (facetVariableType !== 'object' )	this.#facet = null;
		else										this.#facet = Array.isArray(facet.fields) ? structuredClone(facet) : {};

		this.#appliedValues	= Array.isArray(appliedValues) ? appliedValues : [];
		this.#facet?.fields?.map(field => { return this.#setField(field); });

		const facet_dropdown_controller = this.#facetDropdownController();

		if (facet_dropdown_controller) {
			facet_dropdown_controller.setFacet(this.#facet, this.#appliedValues);
		}
	}

	#setField(field = {}) {
		if (typeof field.code !== 'string') {
			return field;
		}

		field.selection = typeof field.selection === 'string' ? field.selection : '';
		field.values = Array.isArray(field.values) ? field.values : [];

		return field;
	}

	// Applications

	#setApplications(applications) {
		this.#applications = applications;
		this.#setApplication(null);

		if (this.#hasCustomerSession() && this.#hasAppliedValues()) {
			const currentApplied = this.#appliedValues.join(' ');

			for (const application of this.#applications) {
				if (currentApplied === application.fields.join(' ')) {
					this.#setApplication(application);
					break;
				}
			}
		}
	}

	#setApplication(application) {
		var text;
		const label = this.#applicationSelectText();
		this.#currentApplication = application;

		if (label) {
			if (application)	text = !MMX.valueIsEmpty(application?.name) ? application.name : application.fields.join(' ');
			else				text = this.getPropValue('application-label-unapplied');

			label.textContent = text;
		}
	}

	#getApplication(applicationId) {
		return this.#applications.find(application => application.id == applicationId);
	}

	#hasApplications() {
		return this.#applications?.length > 0 ?? false;
	}

	// Applied Values

	#hasAppliedValues() {
		return this.#appliedValues.length > 0;
	}

	#hasCustomerSession() {
		return Array.isArray(this.#applications);
	}

	// Form

	#formIsValid() {
		return this.#facetDropdownController()?.allRequiredDropdownsHaveValues?.();
	}

	#onFormSubmit(e) {
		e.preventDefault();

		if (!this.#hasApplications() && this.#hasAppliedValues()) {
			this.#clearCookie();
			return;
		}

		this.submitForm();
	}

	submitForm() {
		if (this.#hasApplications()) {
			return this.submitFormApplication();
		}

		this.#setCookie();
	}

	submitFormApplication() {
		const selected_option = this.#applicationSelectedMenuOption();

		if (selected_option) {
			const application = this.#getApplication(this.#applicationMenuOptionInput(selected_option)?.value);

			if (application) {
				this.#setApplicationCookie(application.id);
			}
		}
	}

	#getBaseDestinationUrl() {
		const destinationUrl = this.getPropValue('destination-url');

		if (MMX.valueIsEmpty(destinationUrl)) {
			return new URL(window.location.href);
		}

		try {
			return new URL(destinationUrl);
		}
		catch (e) {
			return new URL(destinationUrl, window.location.origin);
		}
	}

	#searchParamKeysToRemove = ['action', 'offset', 'alloffset', 'catlistingoffset', 'relatedoffset', 'searchoffset'];

	#destinationUrl() {
		const url = this.#getBaseDestinationUrl();

		url.searchParams.forEach((value, key) => {
			if (this.#searchParamKeysToRemove.includes(key.toLocaleLowerCase())) {
				url.searchParams.delete(key, value);
			}
		});

		return url;
	}

	// Application Event Handlers

	#onApplicationChange(option, index) {
		this.#applicationMenuOptions()?.forEach((loop_option, loop_index) => {
			if (loop_index === index) {
				loop_option.classList.add('selected');
				loop_option.part = 'application-select-menu-option application-select-menu-option-selected';
			}
			else {
				loop_option.classList.remove('selected');
				loop_option.part = 'application-select-menu-option';
			}
		});

		this.#hideApplicationMenu();

		const application = this.#getApplication(this.#applicationMenuOptionInput(option)?.value);

		if (application) {
			this.#setApplication(application);

			if (this.getPropValue('auto-submit')) {
				this.submitForm();
			}
		}
	}

	#onApplicationEditButtonClicked(event, button) {
		event.preventDefault();

		const application = this.#getApplication(button?.parentNode?.getAttribute('data-application-id'));

		if (application) {
			this.#showApplicationEditDialog(application);
		}
	}

	#onApplicationDeleteButtonClicked(event, button) {
		event.preventDefault();
		this.#hideApplicationMenu();

		const application = this.#getApplication(button?.parentNode?.getAttribute('data-application-id'));
		const delete_confirmation_text = this.getPropValue('application-delete-confirmation-text');

		if (!application) {
			return;
		}

		if (MMX.valueIsEmpty(delete_confirmation_text))	this.#deleteApplication(application.id);
		else if (confirm(delete_confirmation_text))		this.#deleteApplication(application.id);
	}

	#onApplicationSelectMenuShow(event) {
		event.preventDefault();
		this.#showApplicationMenu();
	}

	#onApplicationSelectMenuToggle(event) {
		if (event.newState === 'open')	this.#showApplicationMenuLowLevel();
		else							this.#hideApplicationMenuLowLevel();
	}

	#onApplicationSelectMenuHide(event) {
		event.preventDefault();
		this.#hideApplicationMenu();
	}

	#onApplicationAddLinkClicked(event) {
		event.preventDefault();
		this.#showApplicationAddDialog();
	}

	#onApplicationAddDialogSaveButtonClicked(event) {
		event.preventDefault();
		this.#addApplication();
	}

	#onApplicationAddDialogCancelButtonClicked(event) {
		event.preventDefault();
		this.#hideApplicationAddDialog();
	}

	#onApplicationEditDialogSaveButtonClicked(event) {
		event.preventDefault();

		const application = this.#getApplication(this.#applicationEditDialog()?.getAttribute('data-application-id'));

		if (application) {
			this.#updateApplication(application.id);
		}
	}

	#onApplicationEditDialogCancelButtonClicked(event) {
		event.preventDefault();
		this.#hideApplicationEditDialog();
	}

	// Application Element Toggles

	#showApplicationMenu() {
		this.#applicationSelectMenu().showPopover?.();
	}

	#showApplicationMenuLowLevel() {
		if (this.#applicationSelectMenuVisible) {
			return;
		}

		this.#applicationSelectMenuVisible = true;

		this.#repositionApplicationMenu();
		window?.addEventListener('resize', this.#eventOnWindowResize);
	}

	#hideApplicationMenu() {
		this.#applicationSelectMenu().hidePopover?.();
	}

	#hideApplicationMenuLowLevel() {
		if (!this.#applicationSelectMenuVisible) {
			return;
		}

		this.#applicationSelectMenuVisible = false;
		window?.removeEventListener('resize', this.#eventOnWindowResize);
	}

	#repositionApplicationMenu() {
		if (!this.#applicationSelectMenuVisible) {
			return;
		}

		const menu = this.#applicationSelectMenu();
		const dropdown = this.#applicationSelect();

		if (!menu || !dropdown) {
			return;
		}

		const rect_dropdown 		= dropdown.getBoundingClientRect();
		const rect_menu_parent		= document.body.getBoundingClientRect();

		const overflow_x			= computedStyleValue(document.body, 'overflow-x');
		const overflow_y			= computedStyleValue(document.body, 'overflow-y');
		const scroll_from_top		= ((overflow_y === 'scroll' || overflow_y === 'auto') ? document.body.scrollTop : 0);

		menu.style.top				= ((rect_dropdown.top - rect_menu_parent.top) - scroll_from_top) + 'px';
		menu.style.left				= (rect_dropdown.left - rect_menu_parent.left) + 'px';
		menu.style.width			= (rect_dropdown.width) + 'px';
	}

	#enableApplicationAddDialogButton() {
		const button = this.#applicationAddDialogSaveButton();

		if (button) {
			button.removeAttribute('disabled');
			button.textContent = this.getPropValue('application-dialog-add-button-text');
		}
	}

	#disableApplicationAddDialogButton() {
		const button = this.#applicationAddDialogSaveButton();

		if (button) {
			button.setAttribute('disabled', '');
			button.textContent = 'Saving';
		}
	}

	#enableApplicationEditDialogButton() {
		const button = this.#applicationEditDialogSaveButton();

		if (button) {
			button.removeAttribute('disabled');
			button.textContent = this.getPropValue('application-dialog-edit-button-text');
		}
	}

	#disableApplicationEditDialogButton() {
		const button = this.#applicationEditDialogSaveButton();

		if (button) {
			button.setAttribute('disabled', '');
			button.textContent = 'Saving';
		}
	}

	#showApplicationAddDialog() {
		const facet = structuredClone(this.#facet);
		const dialog = this.#applicationAddDialog();
		const input_name = this.#applicationAddDialogNameField();
		const facet_dropdown_controller = this.#applicationAddDialogFacetDropdownController();

		if (!facet || !dialog || !input_name || !facet_dropdown_controller) {
			return;
		}

		facet.fields?.forEach(field => {
			field.values	= [];
			field.selection	= '';
		});

		input_name.value = '';
		facet_dropdown_controller.setFacet(facet, []);
		dialog.showModal();
		input_name.focus();
	}

	#hideApplicationAddDialog() {
		this.#applicationAddDialog().close();
	}

	#showApplicationEditDialog(application) {
		const facet = structuredClone(this.#facet);
		const dialog = this.#applicationEditDialog();
		const input_name = this.#applicationEditDialogNameField();
		const facet_dropdown_controller = this.#applicationEditDialogFacetDropdownController();

		if (!facet || !application || !dialog || !input_name || !facet_dropdown_controller) {
			return;
		}

		facet.fields?.forEach(field => {
			field.values	= [];
			field.selection	= '';
		});

		facet_dropdown_controller.setFacet(facet, application.fields);
		facet_dropdown_controller.setEditable();

		input_name.value = application.name;
		dialog.setAttribute('data-application-id', application.id);
		dialog.showModal();
		input_name.focus();
	}

	#hideApplicationEditDialog() {
		this.#applicationEditDialog().close();
	}

	// Set Cookie
	#setCookie(data) {
		MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Module',
				Module_Code: 'combofacets',
				Module_Function: 'Runtime_CombinationFacetAppliedValueList_Set_Cookie',
				CombinationFacet_Code: this.getPropValue('facet-code'),
				CombinationFacetValues: this.#facetDropdownController()?.allDropdownValues?.()
			}
		})
		.then(() => {
			this.#afterSetCookie();
		})
		.catch(response => {});
	}

	#afterSetCookie() {
		this.#form().action = this.#destinationUrl();
		this.#form().submit();
	}

	// Clear Cookie
	#clearCookie() {
		MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Module',
				Module_Code: 'combofacets',
				Module_Function: 'Runtime_CombinationFacetAppliedValueList_Clear_Cookie',
				CombinationFacet_Code: this.getPropValue('facet-code')
			}
		})
		.then(() => {
			this.#afterClearCookie();
		})
		.catch(response => {});
	}

	#afterClearCookie() {
		window.location.reload();
	}

	// Application Management

	#setApplicationCookie(id) {
		MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Module',
				Module_Code: 'combofacets',
				Module_Function: 'Runtime_CombinationFacetCustomerApplication_Set_Cookie',
				Application_ID: id
			}
		})
		.then(response => {
			this.#afterSetCookie();
		})
		.catch(error => {
			this.#onError(error);
		});
	}

	#addApplication() {
		this.#applicationIsAdding = true;
		this.#disableApplicationAddDialogButton();

		MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Module',
				Module_Code: 'combofacets',
				Module_Function: 'Runtime_CombinationFacetCustomerApplication_Insert',
				CombinationFacet_Code: this.getPropValue('facet-code'),
				Application_Name: this.#applicationAddDialogNameField()?.value ?? '',
				CombinationFacetValues: this.#applicationAddDialogFacetDropdownController()?.allDropdownValues?.()
			}
		})
		.then(response => {
			this.#setApplicationCookie(response.data.id);
		})
		.catch(error => {
			this.#onError(error);
		})
		.finally(() => {
			this.#applicationIsAdding = false;
			this.#enableApplicationAddDialogButton();
		});
	}
	#updateApplication(applicationId) {
		this.#applicationIsUpdating = true;
		this.#disableApplicationEditDialogButton();

		MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Module',
				Module_Code: 'combofacets',
				Module_Function: 'Runtime_CombinationFacetCustomerApplication_Update',
				CombinationFacet_Code: this.getPropValue('facet-code'),
				Application_ID: applicationId,
				Application_Name: this.#applicationEditDialogNameField()?.value ?? '',
				CombinationFacetValues: this.#applicationEditDialogFacetDropdownController()?.allDropdownValues?.()
			}
		})
		.then(response => {
			this.#loadFacet();
		})
		.catch(error => {
			this.#onError(error);
		})
		.finally(() => {
			this.#applicationIsUpdating = false;
			this.#enableApplicationEditDialogButton();
		});
	}

	#deleteApplication(applicationId) {
		MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Module',
				Module_Code: 'combofacets',
				Module_Function: 'Runtime_CombinationFacetCustomerApplication_Delete',
				Application_ID: applicationId
			}
		})
		.then(response => {
			if (this.#currentApplication?.id == applicationId) {
				this.#clearCookie();
			} else {
				this.#loadFacet();
			}
		})
		.catch(error => {
			this.#onError(error);
		});
	}

	#onError(error) {
		if (!error?.validation_error) {
			alert(error?.error_message || 'An unknown error has occurred');
			return;
		}

		alert(error?.error_field_message);

		if (this.#applicationIsAdding) {
			if (error.error_field === 'Application_Name') {
				this.#applicationAddDialogNameField()?.focus?.();
			}
		}
		else if (this.#applicationIsUpdating) {
			if (error.error_field === 'Application_Name') {
				this.#applicationEditDialogNameField()?.focus?.();
			}
		}
	}
};

if (!customElements.get('mmx-combination-facet')) {
	customElements.define('mmx-combination-facet', MMX_CombinationFacet);
}

window.MMX_CombinationFacetFields ??= class MMX_CombinationFacetFields extends MMX_Element {
	static get props() {
		return {
			'auto-submit': {
				default: true,
				isBoolean: true
			},
			'count-optional': {
				allowAny: true,
				default: 0,
				isNumeric: true
			}
		};
	}

	renderUniquely = true;

	#facet = null;
	#appliedValues = [];

	// Parent class overrides

	render() {
		if (!this.#facet) {
			return '';
		}

		return /*html*/`
			${this.#renderDropdowns()}
		`;
	}

	afterRender() {
		this.#bindEvents();
	}

	#bindEvents() {
		this.#dropdowns()?.forEach((dropdown, index) => {
			dropdown.addEventListener('change', () => {
				this.#onDropdownChange({dropdown, index});
			});
		});
	}

	// Render

	#renderDropdowns() {
		return this.#facet?.fields?.map((field, index) => {
			return this.#renderDropdown(field, index);
		}).join('');
	}

	#renderDropdown(field, index = 0) {
		const required = index < this.#fieldCount() - this.#optionalDropdownCount() ? 'required' : '';
		const disabled = field.values.length > 0 ? '' : 'disabled';
		const label = field.appliedValue ?? field.name;

		return /*html*/`
			<mmx-combobox
				part="dropdown"
				class="mmx-combination-facet__dropdown"
				title="${MMX.encodeEntities(field.name)}"
				data-field-code="${MMX.encodeEntities(field.code)}"
				data-options="${MMX.encodeEntities(JSON.stringify(field.values))}"
				data-label="${MMX.encodeEntities(label)}"
				data-value="${MMX.encodeEntities(field.selection)}"
				${required}
				${disabled}
			>
			</mmx-combobox>
		`;
	}

	// Fields

	#fieldCount() {
		return MMX.coerceNumber(this.#facet?.fields?.length, 0);
	}

	#getFieldByIndex(index = 0) {
		return this.#facet?.fields?.at(index);
	}

	#loadFieldValues(fieldIndex) {
		fieldIndex = MMX.coerceNumber(fieldIndex, -1);
		this.#loadFieldValuesLowLevel(fieldIndex, this.#getDependentCombinationFacetValues(fieldIndex), true);
	}

	#loadFieldValuesLowLevel(fieldIndex, values, set_focus) {
		fieldIndex = MMX.coerceNumber(fieldIndex, -1);
		const hasNextField = fieldIndex < this.#fieldCount() - 1;

		if (!hasNextField) {
			return;
		}

		if (!this.#facet) {
			return;
		}

		MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Module',
				Module_Code: 'combofacets',
				Module_Function: 'Runtime_CombinationFacetValueList_Load_Field',
				CombinationFacet_Code: this.#facet.code,
				CombinationFacetValues: values
			}
		})
		.then(response => {
			this.#afterLoadFieldValues(response.data, fieldIndex, set_focus);
		})
		.catch(response => {});
	}

	#afterLoadFieldValues(values, fieldIndex, set_focus) {
		values = Array.isArray(values) ? values : [];

		const nextFieldIndex = fieldIndex + 1;
		const nextField = this.#getFieldByIndex(nextFieldIndex);
		nextField.values = values;

		this.forceUpdate();

		if (set_focus && nextFieldIndex > 0) {
			this.#dropdowns()?.[nextFieldIndex].focus();
		}
	}

	#hasAppliedValues() {
		return this.#appliedValues.length > 0;
	}

	// Dropdowns

	#dropdowns() {
		return this.querySelectorAll('.mmx-combination-facet__dropdown');
	}

	#optionalDropdownCount() {
		return MMX.coerceNumber(this.getPropValue('count-optional'), this.constructor.props['count-optional'].default);
	}

	#allDropdownsHaveValues() {
		return this.allDropdownValues().length === this.#fieldCount();
	}

	#getDropdownByFieldCode(fieldCode) {
		return Array.from(this.#dropdowns()).find(dropdown => dropdown.dataset.fieldCode === fieldCode);
	}

	#getDependentCombinationFacetValues(index = -1) {
		return Array.from(this.#dropdowns()).slice(0, index + 1).reduce(this.#reduceDependentCombinationFacetValue, []);
	}

	#reduceDependentCombinationFacetValue(values, dropdown) {
		values.push(dropdown.selectedOption?.value);
		return values;
	}

	#reduceDropdownValue(values, dropdown) {
		if (dropdown.selectedOption?.value) {
			values.push(dropdown.selectedOption.value);
		}
		return values;
	}

	#onDropdownChange({dropdown, index} = {}) {
		const field = this.#getFieldByIndex(index);
		field.selection = MMX.coerceString(dropdown?.selectedOption?.value);
		this.#clearDependentDropdowns(index);

		if (this.getPropValue('auto-submit') && this.#allDropdownsHaveValues()) {
			this.onFacetSelectionComplete();
			return;
		}

		if (Array.from(this.#dropdowns()).indexOf(dropdown) === -1) {
			this.forceUpdate();
		}

		if (field.selection) {
			this.#loadFieldValues(index);
		}
	}

	#clearDependentDropdowns(index = -1) {
		this.#facet?.fields?.slice(index + 1).forEach(field => {
			field.selection = '';
			field.values = [];

			const dropdown = this.#getDropdownByFieldCode(field.code);
			dropdown.value = '';
			dropdown.setOptions(field.values);
			dropdown.disabled = true;
		});
	}

	// Public Functions

	allRequiredDropdownsHaveValues() {
		return this.allDropdownValues().length >= this.#fieldCount() - this.#optionalDropdownCount();
	}

	allDropdownValues() {
		return Array.from(this.#dropdowns()).reduce(this.#reduceDropdownValue, []);
	}

	setFacet(facet, appliedValues) {
		this.#facet			= facet;
		this.#appliedValues	= Array.isArray(appliedValues) ? appliedValues : [];

		this.#facet?.fields?.map((field, index) => {
			field.appliedValue	= this.#appliedValues.at(index);
			field.selection		= field.appliedValue;

			if (!field.appliedValue && this.#hasAppliedValues()) {
				field.appliedValue = `Any ${field.name}`;
			}

			return field;
		});

		this.forceUpdate();

		if (!this.#hasAppliedValues()) {
			this.#loadFieldValues();
		}
	}

	setEditable() {
		if (this.#hasAppliedValues()) {
			for (const [index, field] of this.#facet.fields.entries()) {
				const appliedValue = this.#appliedValues.at(index);

				field.selection = appliedValue;

				if (MMX.valueIsEmpty(appliedValue))	field.appliedValue = `Any ${field.name}`;
				else								field.appliedValue = undefined;

				this.#loadFieldValuesLowLevel(index - 1, this.#appliedValues.slice(0, index), false);
			};
		}
	}

	// Callbacks

	onFacetSelectionComplete() { ; }
};

if (!customElements.get('mmx-combination-facet-fields')) {
	customElements.define('mmx-combination-facet-fields', MMX_CombinationFacetFields);
}

/* mmx-bundle-component: mmx-csv */
/**
 * MMX / CSV
 */

window.MMX_CSVParser ??= class MMX_CSVParser {
	#csv;
	#delimiter;
	#enclosure;
	#trim;
	#state;

	constructor(options) {
		this.#setOptions(options);
	}

	#setOptions({delimiter, enclosure, trim} = {}) {
		this.#delimiter = typeof delimiter === 'string' ? delimiter : ',';
		this.#enclosure = typeof enclosure === 'string' ? enclosure : '"';
		this.#trim = typeof trim === 'boolean' ? trim : false;
	}

	#getOptions() {
		return {
			delimiter: this.#delimiter,
			enclosure: this.#enclosure,
			trim: this.#trim
		};
	}

	get #csvBoundaries() {
		return new RegExp(`(?<escapedEnclosure>${this.#enclosure}${this.#enclosure})|(?<enclosure>${this.#enclosure})|(?<delimiter>${this.#delimiter})|(?<newline>\r\n|\n|\r)|(?<textdata>[^${this.#enclosure}${this.#delimiter}\r\n]+)`, 'g');
	}

	/**
	 * Parses a CSV string according to RFC 4180 and returns an array-of-arrays that contain the parsed CSV data.
	 * @param {String} csv A CSV string
	 * @returns {Array} Array of records that correspond to the rows of the CSV. Each record is an array containing strings for each column.
	 * @see https://www.rfc-editor.org/rfc/rfc4180
	 */
	parse(csv) {
		this.#csv = typeof csv === 'string' ? csv : '';
		this.#state = this.#newState();
		const csvMatches = Array.from(this.#csv.matchAll(this.#csvBoundaries));

		csvMatches.forEach(match => {
			this.#handleMatch(match);
		});

		this.#finishRecords();

		return this.#state.records;
	}

	/**
	 * Parses a string by CSV & TSV formats and returns the one with the most fields.
	 * @param {String} value A CSV or TSV string
	 * @returns {Array} Array of records as returned by {@link parse()}
	 */
	autoParse(value) {
		const initialOptions = this.#getOptions();

		this.#setOptions({...initialOptions, delimiter: ','});
		const csvRecords = this.parse(value);
		const csvFieldCount = this.#lastFieldCount();

		this.#setOptions({...initialOptions, delimiter: '\t'});
		const tsvRecords = this.parse(value);
		const tsvFieldCount = this.#lastFieldCount();

		this.#setOptions(initialOptions);

		return tsvFieldCount > csvFieldCount ? tsvRecords : csvRecords;
	}

	#lastFieldCount() {
		return this.#state?.fieldCount > 0 ? this.#state.fieldCount : 0;
	}

	#newState() {
		return {
			records: [],
			record: this.#newRecord(),
			field: this.#newField(),
			fieldCount: 0
		};
	}

	#newRecord() {
		return [];
	}

	#newField() {
		return {
			value: '',
			isEnclosed: false,
			isEnclosureEscaped: false
		};
	}

	#handleMatch(match) {
		const value = match.at(0);

		if (this.#state.field.isEnclosed && match.groups.escapedEnclosure) {
			this.#handleEscapedEnclosure();
		}
		else if (match.groups.enclosure) {
			this.#handleEnclosure(value);
		}
		else if (match.groups.delimiter) {
			this.#handleDelimiter(value);
		}
		else if (match.groups.newline) {
			this.#handleNewline(value);
		} else {
			this.#handleTextData(value);
		}
	}

	#handleEscapedEnclosure() {
		this.#appendField(this.#enclosure);
	}

	#handleEnclosure(enclosure) {
		if (!this.#state.field.value.length) {
			this.#state.field.isEnclosed = true;
		}
		else if (this.#state.field.isEnclosed) {
			this.#state.field.isEnclosed = false;
		}
		else if (this.#state.field.isEnclosureEscaped) {
			this.#appendField(enclosure);
			this.#state.field.isEnclosureEscaped = false;
		}
		else {
			this.#state.field.isEnclosureEscaped = true;
		}
	}

	#handleDelimiter(delimiter) {
		if (this.#state.field.isEnclosed) {
			this.#appendField(delimiter);
		} else {
			this.#finishField();
		}
	}

	#handleNewline(newline) {
		if (this.#state.field.isEnclosed) {
			this.#appendField(newline);
		} else {
			this.#finishRecords();
		}
	}

	#handleTextData(textdata) {
		this.#appendField(textdata);
	}

	#appendField(value) {
		this.#state.field.value += value;
	}

	#finishField() {
		const fieldValue = this.#trim ? this.#state.field.value.trim() : this.#state.field.value;
		this.#state.record.push(fieldValue);
		this.#state.field = this.#newField();
		this.#state.fieldCount++;
	}

	#finishRecord() {
		this.#state.records.push(this.#state.record);
		this.#state.record = this.#newRecord();
	}

	#finishRecords() {
		if (this.#state.field.value) {
			this.#finishField();
		}

		if (this.#state.record.length) {
			this.#finishRecord();
		}
	}
};

/* mmx-bundle-component: mmx-image-across */
/**
 * MMX / IMAGE ACROSS
 */
window.MMX_ImageAcross ??= class MMX_ImageAcross extends MMX_Element {
	#auto_image_ratio;
	#scroll_position;
	#resize_observer;
	#intersection_observer;

	static get props() {
		return {
			align: {
				options: [
					'left',
					'center',
					'right'
				],
				default: 'center'
			},
			size: {
				options: [
					'auto',
					's',
					'm',
					'l'
				],
				allowAny: true,
				default: 'auto'
			},
			images: {
				allowAny: true,
				default: null
			},
			columns: {
				options: [
					'auto',
					'1',
					'2',
					'3',
					'4',
					'5',
					'6',
					'7',
					'8'
				],
				allowAny: true,
				default: 'auto',
				max: 8
			},
			overflow: {
				options: [
					'scroll',
					'wrap'
				],
				default: 'scroll'
			}
		};
	}

	styleResourceCodes = ['mmx-base', 'mmx-button', 'mmx-hero', 'mmx-image-across'];

	constructor() {
		super();
		this.makeComponent();
		this.#auto_image_ratio		= '';
		this.#scroll_position		= 0;
		this.#resize_observer		= new ResizeObserver(entries => this.setScrollPosition());
		this.#intersection_observer	= new IntersectionObserver(entries => {this.calculateScrollPosition();}, { rootMargin: '100% 0%', threshold: 0 });
		this.#bindComponentEvents();
	}

	#bindComponentEvents() {
		const breakpoints = [
			window.matchMedia('(min-width: 60em)'),
			window.matchMedia('(min-width: 40em)')
		];

		breakpoints.forEach(breakpoint =>
			breakpoint.addEventListener('change', this.#onBreakpointChange)
		);
	}

	#onBreakpointChange = () => {
		this.setImageHeight();
	};

	render() {
		return /*html*/`
			<div part="wrapper" class="mmx-image-across">
				<div part="title" class="mmx-image-across__title">
					<slot name="title"></slot>
				</div>
				<div part="images" class="mmx-image-across__images mmx-image-across__images-columns--${this.maxColumns()} mmx-image-across__images-overflow--${this.getPropValue('overflow')}">
					${this.renderImages()}
					<slot name="image"></slot>
				</div>
			</div>
		`;
	}

	afterRender() {
		this.setImageHeight();
		this.#resize_observer.observe(this.shadowImagesContainer());
		this.slottedImages().forEach(image => {this.#intersection_observer.observe(image);});
	}

	styles() {
		return /*css*/`
			:host {
				--mmx-image-across__text-align: ${this.getPropValue('align')};
				--mmx-image-across__columns: ${this.maxColumns()};
				--mmx-image-across__image-count: ${this.getImageCount()};
			}
		`;
	}

	images() {
		return this.loadPropertyData('images') || [];
	}

	slottedImages() {
		return this.querySelectorAll(':scope > [slot="image"]');
	}

	shadowImages() {
		return this.shadowRoot.querySelectorAll('[part="image"]');
	}

	shadowImagesContainer() {
		return this.shadowRoot.querySelector('[part="images"]');
	}

	imageElements() {
		return [...this.shadowImages(), ...this.slottedImages()];
	}

	renderImages() {
		return this.images().map((image => {
			return this.createElement({
				type: 'mmx-hero',
				attributes: {
					part: 'image',
					...image
				}
			}).outerHTML;
		})).join('');
	}

	getImageCount() {
		const slottedImageCount = this.slottedImages().length;
		return this.images().length + slottedImageCount;
	}

	maxColumns() {
		const columns = this.getPropValue('columns');

		if (columns !== 'auto') {
			return isNaN(columns) ? columns : Number(columns);
		}

		const imageCount = this.getImageCount();
		if (imageCount < this.constructor.props.columns.max) {
			return imageCount;
		}

		return this.constructor.props.columns.max;
	}

	getSize() {
		const size = this.getPropValue('size');
		if (size === 'auto') {
			return this.#auto_image_ratio;
		} else {
			return size;
		}
	}

	setImageHeight() {
		if (this.getPropValue('size') !== 'auto') {
			this.updateImageHeight(this.getPropValue('size'));
			return;
		}

		this.#bindImageLoadEvents();
		this.#updateRenderStatus();

		const ratio = this.#flattestImageRatio();

		if (!ratio) {
			return;
		}

		this.#auto_image_ratio = ratio;
		this.updateImageHeight(ratio);
	}

	#bindImageLoadEvents() {
		this.imageElements().forEach(image => {
			image.addEventListener('img:load', this.#event_image_load);
		});
	}

	#event_image_load = () => {
		this.setImageHeight();
	};

	#flattestImageRatio() {
		const dimensions = this.imageElements().map(image => this.#naturalImageDimensions(image));

		if (!dimensions.length || dimensions.some(dimension => !dimension)) {
			return '';
		}

		const flattest = dimensions.reduce((min, dimension) => {
			return (dimension.height / dimension.width) < (min.height / min.width) ? dimension : min;
		});

		return `${flattest.width}/${flattest.height}`;
	}

	#naturalImageDimensions(image) {
		const img = image?.slottedImage?.() ?? image?.shadowImage?.();

		if (!img) {
			return null;
		}

		const source = this.#visiblePictureSource(img.closest('picture'));
		const width = this.#firstPositiveNumber(source?.getAttribute('width'), img.getAttribute('width'), img.naturalWidth);
		const height = this.#firstPositiveNumber(source?.getAttribute('height'), img.getAttribute('height'), img.naturalHeight);

		if (!(width > 0) || !(height > 0)) {
			return null;
		}

		return {width, height};
	}

	#firstPositiveNumber(...values) {
		for (const value of values) {
			const number = Number(value);

			if (number > 0) {
				return number;
			}
		}

		return 0;
	}

	#visiblePictureSource(picture) {
		if (!picture) {
			return null;
		}

		return [...picture.querySelectorAll('source[media]')].find(source => {
			return window.matchMedia(source.getAttribute('media')).matches;
		});
	}

	#updateRenderStatus() {
		if (this.imageLoadedCount === this.getImageCount()) {
			this.classList.add('mmx-image-across--images-loaded');
		} else {
			this.classList.remove('mmx-image-across--images-loaded');
		}
	}

	get imageLoadedCount() {
		const loadedImages = this.imageElements().filter(image => {
			const img = image?.slottedImage?.() ?? image?.shadowImage?.();
			return img?.complete;
		});

		return loadedImages.length;
	}

	updateImageHeight(size) {
		this.imageElements().forEach(image => {
			if (image.getAttribute('data-size') !== size) {
				image.setAttribute('data-size', size);
			}
		});
	}

	calculateScrollPosition()
	{
		const image_container	= this.shadowImagesContainer().scrollWidth;
		const image_position	= this.shadowImagesContainer().scrollLeft;
		const position_percent	= image_position / image_container;

		this.#scroll_position = position_percent;
	}

	setScrollPosition()
	{
		const image_container	= this.shadowImagesContainer().scrollWidth;
		const new_position 		= this.#scroll_position * image_container;

		this.shadowImagesContainer().scrollLeft	= new_position;
	}
};

if (!customElements.get('mmx-image-across')) {
	customElements.define('mmx-image-across', MMX_ImageAcross);
}

/* mmx-bundle-component: mmx-image-gallery */
/**
 * MMX / IMAGE GALLERY
 */
window.MMX_ImageGallery ??= class MMX_ImageGallery extends MMX_Element {

	static get props() {
		return {};
	}

	styleResourceCodes = ['mmx-base', 'mmx-image-gallery'];
	renderUniquely = true;

	constructor() {
		super();
		this.makeComponent();
		this.#bindComponentEvents();
	}

	// Data
	#images = [];
	#settings = {};
	#imageType;

	onDataChange() {
		this.#setImages(this.data?.images);
		this.#setSettings(this.data?.settings);
	}

	#setImages(images) {
		this.#images = Array.isArray(images) ? images : [];
	}

	get images() {
		return this.#images;
	}

	#setSettings(settings) {
		this.#settings = MMX.variableType(settings) === 'object' ? settings : {};
	}

	// Accessibility
	#label() {
		return this.data?.label ?? '';
	}

	#imageAlt(image) {
		return image?.alt?.length ? image.alt : this.#label();
	}

	#slideButtonLabel({image, index, location} = {}) {
		const imageAlt = this.#imageAlt(image).trim();

		if (location === 'thumbnail') {
			if (imageAlt.length) {
				return `View image ${index + 1} of ${this.#images.length} for ${imageAlt}`;
			}

			return `View image ${index + 1} of ${this.#images.length}`;
		}

		if (imageAlt.length) {
			return `View closeup of ${imageAlt}`;
		}

		return 'View closeup';
	}

	setImages(images) {
		const imageType = this.#imageType;

		this.#setImages(images);
		this.forceUpdate();
		this.#moveToImageType(imageType);
	}

	// Render
	render() {
		if (!this.#images?.length) {
			return '';
		}

		return /*html*/`
			<div part="wrapper" class="mmx-image-gallery">
				${this.#renderMain()}
				${this.#renderThumbnail()}
				${this.#renderCloseup()}
			</div>
		`;
	}

	// Component Events
	#bindComponentEvents() {
		this.addEventListener('keydown', (e) => {
			this.#onKeyDown(e);
		});

		this.addEventListener('slider:interaction', (e) => {
			this.#onSliderInteraction(e);
		});
	}

	#onKeyDown(e) {
		switch (e.key) {
			case 'ArrowLeft':
				this.moveToPrev();
				break;
			case 'ArrowRight':
				this.moveToNext();
				break;
			default:
				break;
		}
	}

	#onSliderInteraction(e) {
		const position = MMX.coerceNumber(e.detail.position, 0);
		this.moveToSlide(position);
	}

	// Render Events
	afterRender() {
		this.#bindEvents();
		this.#updateSliders();
	}

	#bindEvents() {
		if (this.#thumbnailEnabled()) {
			this.#slides('thumbnail').forEach((slide, index) => {
				this.#addEngagementListener(slide, () => {
					this.#onThumbnailSlideEngage(index);
				});
			});
		}

		if (this.#closeupEnabled()) {
			this.#slides('main').forEach((slide, index) => {
				this.#addEngagementListener(slide, () => {
					this.#onMainSlideEngage(index);
				});
			});

			this.#closeupCloseButton().addEventListener('click', () => {
				this.closeCloseup();
			});
		}
	}

	#addEngagementListener(element, callback) {
		element?.addEventListener?.('click', (e) => {
			callback?.(e);
		});
	}

	// Slider
	#sliders() {
		return this.shadowRoot.querySelectorAll('mmx-hero-slider');
	}

	#slider(part = 'main') {
		return this.shadowRoot.querySelector(`[part~="${part}"]`);
	}

	#slides(part = 'main') {
		return this.shadowRoot.querySelectorAll(`[part~="${part}"] > mmx-hero [part~="slide-button"]`);
	}

	#invokeOnSliders(method, ...args) {
		this.#sliders().forEach(slider => {
			slider?.[method]?.(...args);
		});

		this.#updateSliders();
	}

	moveToSlide(position) {
		this.#invokeOnSliders('moveToSlide', position);
	}

	moveToNext() {
		this.#invokeOnSliders('moveToNext');
	}

	moveToPrev() {
		this.#invokeOnSliders('moveToPrev');
	}

	#updateSliders() {
		this.#saveImageType();
		this.#updateCloseupCount();
		this.#updateThumbnailSelection();
	}

	#updateThumbnailSelection() {
		if (!this.#thumbnailEnabled()) {
			return;
		}

		const position = this.#slider()?.getSliderState?.()?.position ?? 0;

		this.#slides('thumbnail').forEach((slide, index) => {
			if (index === position) {
				slide.setAttribute('aria-current', 'true');
			} else {
				slide.removeAttribute('aria-current');
			}
		});
	}

	#renderImagesSlider({location = 'main', perPage = 1, maxWidth = 'none', arrowStyle = 'caret', navStyle = '', dimensions = '580x580'} = {}) {
		const settings = this.#settings?.[location];
		const allowFocus = location === 'thumbnail' || (location === 'main' && this.#closeupEnabled());

		arrowStyle = String(settings.arrow_style?.value ?? arrowStyle);
		dimensions = String(settings?.dimensions?.value ?? dimensions);
		navStyle = String(settings.nav_style?.value ?? navStyle);
		perPage = MMX.coerceNumber(settings.per_page?.value, perPage);

		const styles = MMX.objectToInlineStyles({margin: MMX.objectToCssShorthand(settings?.margin)});

		return /*html*/`
			<mmx-hero-slider
				data-autoplay="false"
				part="${MMX.encodeEntities(location)}"
				style="${MMX.encodeEntities(styles)}"
				data-per-page="${MMX.encodeEntities(perPage)}"
				data-arrow-style="${MMX.encodeEntities(arrowStyle)}"
				data-nav-style="${MMX.encodeEntities(navStyle)}"
				data-size="${MMX.encodeEntities(dimensions)}"
				data-max-width="${MMX.encodeEntities(maxWidth)}"
				data-peek="${MMX.encodeEntities(Math.floor(MMX.coerceNumber(dimensions.split('x').at(0)) / 3))}"
			>
				${this.#images.map((image, index) => {
					return this.#renderImagesSlide({image, index, location, dimensions, allowFocus});
				}).join('')}
			</mmx-hero-slider>
		`;
	}

	#renderImagesSlide({image = {}, index = 0, location = 'main', dimensions = '580x580', allowFocus = false} = {}) {
		const resizedImage = image.sizes?.[dimensions] ?? image.sizes?.original;
		const imageFit = this.#settings?.fit?.value ?? 'contain';

		const alt = allowFocus ? '' : this.#imageAlt(image);
		const img = typeof resizedImage?.url === 'string'
			? /*html*/`<img src="${MMX.encodeEntitiesURI(resizedImage.url)}" loading="lazy" alt="${MMX.encodeEntities(alt)}" />`
			: '';

		return /*html*/`
			<mmx-hero slot="hero_slide" data-fit="${MMX.encodeEntities(imageFit)}" data-tag="div">
				${!allowFocus ? /*html*/`<span slot="image">${img}</span>` : /*html*/`
					<button
						type="button"
						slot="image"
						part="slide-button ${MMX.encodeEntities(location)}-slide-button"
						aria-label="${MMX.encodeEntities(this.#slideButtonLabel({image, index, location}))}"
					>
						${img}
					</button>
				`}
			</mmx-hero>
		`;
	}

	// Main
	#renderMain() {
		return this.#renderImagesSlider({location: 'main'});
	}

	#onMainSlideEngage(index = 0) {
		this.openCloseup(index);
	}

	// Thumbnail
	#thumbnailEnabled(){
		return this.#images.length > 1 && this.#settings?.thumbnail?.settings?.enabled;
	}

	#renderThumbnail() {
		if (!this.#thumbnailEnabled()) {
			return '';
		}

		return this.#renderImagesSlider({location: 'thumbnail', perPage: 9, arrowStyle: 'none', navStyle: 'none', maxWidth: 'auto'});
	}

	#onThumbnailSlideEngage(index = 0) {
		this.moveToSlide(index);
	}

	// Closeup
	#closeupEnabled(){
		return this.#images.length > 0 && this.#settings?.closeup?.settings?.enabled;
	}

	#closeup() {
		return this.shadowRoot.querySelector('[part~="closeup"]');
	}

	#closeupDialog() {
		return this.shadowRoot.querySelector('[part~="closeup-dialog"]');
	}

	#closeupCloseButton() {
		return this.shadowRoot.querySelector('[part~="closeup-close-button"]');
	}

	#closeupCount() {
		return this.shadowRoot.querySelector('[part~="closeup-count"]');
	}

	#renderCloseup() {
		if (!this.#closeupEnabled()) {
			return '';
		}

		return /*html*/`
			<dialog part="closeup-dialog">
				${this.#renderCloseupHeader()}
				${this.#renderCloseupMain()}
				${this.#renderCloseupFooter()}
			</dialog>
		`;
	}

	#renderCloseupHeader() {
		return /*html*/`
			<div part="closeup-header">
				<mmx-button
					part="closeup-button closeup-close-button"
					data-style="secondary"
					data-shape="round"
					data-size="xs"
					title="Close Dialog"
					aria-label="Close Dialog"
				>
					<mmx-icon part="closeup-icon closeup-close-icon">cross</mmx-icon>
				</mmx-button>
			</div>
		`;
	}

	#renderCloseupMain() {
		return /*html*/`
			<div part="closeup-main">
				${this.#renderImagesSlider({location: 'closeup', arrowStyle: 'caret', peek: '100'})}
			</div>
		`;
	}

	#renderCloseupFooter() {
		return /*html*/`
			<div part="closeup-footer">
				<div part="closeup-count"></div>
			</div>
		`;
	}

	#updateCloseupCount() {
		if (!this.#closeupEnabled()) {
			return;
		}

		const state = this.#slider().getSliderState();
		this.#closeupCount().textContent = `Image ${state.position + 1} of ${state.slideCount}`;
	}

	openCloseup({focus = true} = {}) {
		if (!this.#closeupEnabled()) {
			return;
		}

		if (!focus) {
			this.#closeupDialog().inert = true;
		}

		this.#closeupDialog().showModal();

		if (!focus) {
			this.#closeupDialog().inert = false;
		}

		this.#closeup().updateSizing();
		this.#updateSliders();
	}

	closeCloseup() {
		if (!this.#closeupEnabled()) {
			return;
		}

		this.#closeupDialog().close();
	}

	#saveImageType() {
		if (!this.#closeupEnabled()) {
			return;
		}

		const state = this.#slider().getSliderState();
		const currentImage = this.#images.at(state.position);
		this.#imageType = currentImage?.code;
	}

	#moveToImageType(imageType) {
		imageType = MMX.valueIsEmpty(imageType) ? this.#settings?.main?.image_type?.value : imageType;
		const imageTypeIndex = this.#images.findIndex(image => image.code === imageType);

		if (imageTypeIndex > -1) {
			this.moveToSlide(imageTypeIndex);
		}
	}
};

if (!customElements.get('mmx-image-gallery')){
	customElements.define('mmx-image-gallery', MMX_ImageGallery);
}

/* mmx-bundle-component: mmx-image-and-text */
/**
 * MMX / IMAGE AND TEXT
 */
window.MMX_ImageAndText ??= class MMX_ImageAndText extends MMX_Hero {

	static get props() {
		return MMX_ImageAndText.reduceProps(MMX.copy(MMX_Hero.props));
	}

	static reduceProps(props) {
		props['content-location'].options = ['left', 'right'];
		props['content-location'].default = 'left';
		props['size'].options = ['auto', 's', 'm', 'l'];
		delete props['content-height'];
		return props;
	}

	constructor() {
		super();
	}

	onDataChange() {
		this.setSpacing(this.data?.advanced?.spacing);
		MMX.setElementAttributes(this, {
			'data-href': this.data?.link?.url,
			'data-target': this.data?.link?.new_tab ? '_blank' : undefined,
			'data-size': this.data?.image?.size?.value,
			'data-content-theme': this.data?.advanced?.content_theme?.value,
			'data-content-width': this.data?.layout?.content_width?.value,
			'data-content-location': this.data?.layout?.image_position?.value,
			'data-align': this.data?.content?.align?.value,
			'data-content-bg-color--mobile': this.data?.advanced?.text_background?.settings?.enabled ? this.data?.advanced?.text_background?.color?.value : undefined,
			'data-content-bg-color--desktop': this.data?.advanced?.text_background?.settings?.enabled ? this.data?.advanced?.text_background?.color?.value : undefined,
			'data-subheading': this.data?.content?.settings?.enabled ? this.data?.content?.subheading?.value : undefined,
			'data-subheading-theme': this.data?.content?.settings?.enabled ? this.data?.content?.subheading?.textsettings?.fields?.normal?.typography_theme?.theme_available : undefined,
			'data-subheading-theme-class': this.data?.content?.settings?.enabled ? this.data?.content?.subheading?.textsettings?.fields?.normal?.typography_theme?.classname : undefined,
			'data-subheading-style': this.data?.content?.settings?.enabled ? this.data?.content?.subheading?.textsettings?.fields?.normal?.subheading_style?.value : undefined,
			'data-heading': this.data?.content?.settings?.enabled ? this.data?.content?.heading?.value : undefined,
			'data-heading-theme': this.data?.content?.settings?.enabled ? this.data?.content?.heading?.textsettings?.fields?.normal?.typography_theme?.theme_available : undefined,
			'data-heading-theme-class': this.data?.content?.settings?.enabled ? this.data?.content?.heading?.textsettings?.fields?.normal?.typography_theme?.classname : undefined,
			'data-heading-style': this.data?.content?.settings?.enabled ? this.data?.content?.heading?.textsettings?.fields?.normal?.heading_style?.value : undefined,
			'data-heading-tag': this.data?.content?.settings?.enabled ? this.data?.content?.heading?.textsettings?.fields?.normal?.heading_tag?.value : undefined,
			'data-body': this.data?.content?.settings?.enabled ? this.data?.content?.body?.value : undefined,
			'data-body-theme': this.data?.content?.settings?.enabled ? this.data?.content?.body?.textsettings?.fields?.normal?.typography_theme?.theme_available : undefined,
			'data-body-theme-class': this.data?.content?.settings?.enabled ? this.data?.content?.body?.textsettings?.fields?.normal?.typography_theme?.classname : undefined,
			'data-body-style': this.data?.content?.settings?.enabled ? this.data?.content?.body?.textsettings?.fields?.normal?.body_style?.value : undefined,
			'data-button': this.data?.content?.settings?.enabled && this.data?.content?.button?.settings?.enabled ? this.data?.content?.button?.button_text?.value : undefined,
			'data-button-style': this.data?.content?.settings?.enabled && this.data?.content?.button?.settings?.enabled ? this.data?.content?.button?.button_text?.textsettings?.fields?.normal?.button_style?.value : undefined,
			'data-button-size': this.data?.content?.settings?.enabled && this.data?.content?.button?.settings?.enabled ? this.data?.content?.button?.button_text?.textsettings?.fields?.normal?.button_size?.value : undefined,
			'data-button-theme': this.data?.content?.settings?.enabled && this.data?.content?.button?.settings?.enabled ? this.data?.content?.button?.button_text?.textsettings?.fields?.normal?.button_theme?.theme_available : undefined,
			'data-button-theme-class': this.data?.content?.settings?.enabled && this.data?.content?.button?.settings?.enabled ? this.data?.content?.button?.button_text?.textsettings?.fields?.normal?.button_theme?.classname : undefined
		});
	}
};

if (!customElements.get('mmx-image-and-text')) {
	customElements.define('mmx-image-and-text', MMX_ImageAndText);
}

/* mmx-bundle-component: mmx-product-carousel */
/**
 * MMX / PRODUCT CAROUSEL
 */
window.MMX_ProductCarousel ??= class MMX_ProductCarousel extends MMX_Element {

	static get props() {
		let props = MMX.assign(MMX_ProductCarousel.carouselProps, MMX_HeroSlider.props);
		props['per-page'].default = '1,3,5';
		props['arrow-style'].default = 'button';
		props['nav-position'].default = 'none';
		props['sync-heights'].default = '.type-product-name';
		props['wrap'].default = false;
		props['autoplay'].default = false;
		return props;
	}

	static carouselProps = {
		'product-set': {
			options: [
				'auto',
				'all',
				'category',
				'related',
				'search',
				'products',
				'hybrid',
				'merchandising'
			],
			default: 'auto'
		},
		'category-code': {
			allowAny: true
		},
		'product-code': {
			allowAny: true
		},
		'merchandisingshowcase-code': {
			allowAny: true
		},
		'merchandisingshowcase-context-product-id': {
			allowAny: true
		},
		'merchandisingshowcase-context-category-id': {
			allowAny: true
		},
		'search': {
			allowAny: true
		},
		'count': {
			allowAny: true,
			isNumeric: true,
			default: 5
		},
		'sort-by': {
			allowAny: true,
			default: 'disp_order',
		},
		'image-dimensions': {
			options: [
				'100x100',
				'300x300',
				'500x500'
			],
			allowAny: true,
			default: '300x300'
		},
		'image-fit': {
			allowAny: true,
			options: [
				'cover',
				'contain',
				'fill',
				'none',
				'scale-down'
			],
			default: 'contain'
		},
		'bask-url': {
			allowAny: true
		},
		'sync-heights': {
			allowAny: true,
			default: '.type-product-name'
		},
		'show-empty-results': {
			isBoolean: true,
			default: true
		}
	};

	styleResourceCodes = ['mmx-base', 'mmx-text', 'mmx-button', 'mmx-hero', 'mmx-hero-slider'];

	products = [];
	#searchOrigin = 'Runtime API';
	#searchType = 'system';
	#searchIndex = '';
	#errorMessage;
	lifecycleReady = false;

	constructor() {
		super();
		this.makeComponent();
		this.bindRevealElement();
	}

	render() {
		if (!this.#shouldRender()) {
			return '';
		}

		return /*html*/`
			<div part="wrapper" class="mmx-product-carousel">
				<div part="title" class="mmx-product-carousel__title">
					<slot name="title"></slot>
				</div>
				${this.renderProducts()}
			</div>
		`;
	}

	#shouldRender() {
		if (this.#errorMessage) {
			return true;
		}

		if (this.products?.length) {
			return true;
		}

		return this.getPropValue('show-empty-results');
	}

	afterRender() {
		this.#debouncedAfterRender();
	}

	#debouncedAfterRender = MMX.debounce(() => {
		this.notifyOfProductPriceChanges();
	}, 100);

	notifyOfProductPriceChanges() {
		this.products?.forEach?.(product => {
			window?.MivaEvents?.ThrowEvent?.('price_changed', {
				product_code: product.code,
				price: product.price,
				additional_price: product.base_price
			});
		});
	}

	styles() {
		return /*css*/`
			slot[name="title"]::slotted(*) {
				margin: 0 auto 3%;
			}
		`;
	}

	onDataChange() {
		MMX.setElementAttributes(this, {
			'data-product-set': this.data?.products?.product_set?.value,
			'data-category-code': this.data?.products?.category?.category_code,
			'data-product-code': this.data?.products?.product?.product_code,
			'data-merchandisingshowcase-code': this.data?.products?.showcase?.code ?? this.data?.products?.prompt?.code,
			'data-merchandisingshowcase-context-product-id': this.data?.products?.showcase?.context?.product_id ?? this.data?.products?.prompt?.context?.product_id,
			'data-merchandisingshowcase-context-category-id': this.data?.products?.showcase?.context?.category_id ?? this.data?.products?.prompt?.context?.category_id,
			'data-search': this.data?.server?.search,
			'data-count': this.data?.products?.count?.value,
			'data-sort-by': MMX.concatenateSortBy(this.data?.products?.sort?.value, this.data?.products?.sort_customfield?.value),
			'data-size': this.data?.products?.image_size?.value,
			'data-image-fit': this.data?.products?.image_fit?.value,
			'data-show-empty-results': MMX.isTruthy(this.data?.advanced?.settings?.show_empty_results?.value)
		});

		this.#loadProducts();
	}

	#getProductSet() {
		const productSet = this.getPropValue('product-set');

		if (productSet === 'related' || (productSet === 'auto' && this.getPropValue('product-code'))) {
			return 'related';
		}

		if (productSet === 'category' || (productSet === 'auto' && this.getPropValue('category-code'))) {
			return 'category';
		}

		if (productSet === 'search' || (productSet === 'auto' && !MMX.valueIsEmpty(this.getPropValue('search')))) {
			return 'search';
		}

		if (productSet === 'products') {
			return 'products';
		}

		if (productSet === 'hybrid') {
			return 'hybrid';
		}

		if (productSet === 'merchandising') {
			return 'merchandising';
		}

		return 'all';
	}

	#canLoadData() {
		const productSet = this.#getProductSet();

		if (productSet == 'category' && MMX.valueIsEmpty(this?.data?.products?.category?.category_code)) {
			return false;
		}

		if (productSet == 'related' && MMX.valueIsEmpty(this?.data?.products?.product?.product_code)) {
			return false;
		}

		if (productSet == 'merchandising' && MMX.valueIsEmpty(this.getPropValue('merchandisingshowcase-code'))) {
			return false;
		}

		return true;
	}

	#loadProducts() {
		this.products = [];
		this.#errorMessage = undefined;

		const product_set = this.#getProductSet();

		if (product_set === 'products' || product_set === 'hybrid') {
			if (product_set === 'hybrid') {
				this.loadProductsFromCategory(this?.data?.products?.category?.category_code);
			}

			this.loadIndividualProducts(this?.data?.products?.products?.children);
			return;
		}

		if (!this.#canLoadData()) {
			return;
		}

		MMX.Runtime_JSON_API_Call({
			params: this.#getListLoadQueryParams()
		})
		.then(response => {
			this.products = response.data.data;
			this.forceUpdate();
		})
		.catch(response => {
			this.#errorMessage = response.error_message;
			this.forceUpdate();
		});
	}

	#getListLoadQueryFunction() {
		const productSet = this.#getProductSet();

		if (productSet === 'category') {
			return 'Runtime_CategoryProductList_Load_Query';
		}

		if (productSet === 'related') {
			return 'Runtime_RelatedProductList_Load_Query';
		}

		if (productSet === 'merchandising') {
			return 'Runtime_MerchandisingProductList_Load_Query';
		}

		return 'Runtime_ProductList_Load_Query';
	}

	#getListLoadQueryParams() {
		return {
			Function: this.#getListLoadQueryFunction(),
			Count: this.getPropValue('count'),
			Sort: this.getPropValue('sort-by'),
			Filter: this.#getListLoadQueryFilters(),
			Product_Code: this.getPropValue('product-code'),
			Category_Code: this.getPropValue('category-code'),
			...this.#getMerchandisingParams()
		};
	}

	#getListLoadQueryFilters() {
		return [
			...this.getDefaultFilters(),
			...this.#getSearchFilters(),
			...this.#getCacheKeysFilters()
		];
	}

	#getCacheKeysFilters() {
		const productSet = this.#getProductSet();

		if (productSet === 'category') {
			return MMX.cacheKeysFilters(this.data?.products?.category?.category);
		}

		if (productSet === 'related') {
			return MMX.cacheKeysFilters(this.data?.products?.product?.product);
		}

		if (productSet === 'merchandising') {
			return MMX.cacheKeysFilters([
				this.data?.products?.showcase,
				this.data?.products?.showcase?.context?.product,
				this.data?.products?.showcase?.context?.category
			]);
		}

		return [];
	}

	getDefaultFilters() {
		return [
			{
				name: 'imagetypes',
				value: {
					types: [this.getImageType()],
					sizes: ['original', this.getPropValue('image-dimensions')]
				}
			},
			{
				name: 'ondemandcolumns',
				value: [
					'sale_price',
					'attributes'
				]
			},
			{
				name: 'fragments',
				value: [
					this.getFragmentCode()
				]
			}
		];
	}

	#getSearchFilters() {
		const search = this.getPropValue('search');

		if (this.#getProductSet() != 'search' || MMX.valueIsEmpty(search)) {
			return [];
		}

		return [{
			name: 'runtime_search',
			value: {
				search: search,
				origin: this.#searchOrigin,
				type: this.#searchType,
				index: this.#searchIndex
			}
		}];
	}

	#getMerchandisingParams()
	{
		if (this.#getProductSet() !== 'merchandising') {
			return {};
		}

		const params = {
			MerchandisingShowcase_Code: this.getPropValue('merchandisingshowcase-code')
		};

		const productId = this.getPropValue('merchandisingshowcase-context-product-id');
		const categoryId = this.getPropValue('merchandisingshowcase-context-category-id');

		if (!MMX.valueIsEmpty(productId) || !MMX.valueIsEmpty(categoryId)) {
			params.Merchandising_Context = {
				product_id: productId,
				category_id: categoryId
			};
		}

		return params;
	}

	loadProductsFromCategory(category_code) {
		const filters = this.getDefaultFilters();

		filters.push(...MMX.cacheKeysFilters(this?.data?.products?.category?.category));

		if (MMX.valueIsEmpty(category_code)) {
			return;
		}

		MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Runtime_CategoryProductList_Load_Query',
				Filter: filters,
				Count: this.getPropValue('count'),
				Sort: this.getPropValue('sort-by'),
				Category_Code: category_code
			}
		})
		.then(response => {
			this.products.push(...response.data.data);
			this.forceUpdate();
		})
		.catch(response => {
			this.#errorMessage = response.error_message;
			this.forceUpdate();
		});
	}

	loadIndividualProducts(products) {
		const productCodes = this.getProductCodesToLoad(products);
		const cacheKeysFilters = MMX.cacheKeysFilters(this.#getProductsToLoad(products));

		if (!productCodes?.length) {
			return;
		}

		MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Runtime_ProductList_Load_Query',
				Filter: [
					{
						name: 'search',
						value: [
							{
								field: 'code',
								operator: 'IN',
								value: productCodes
							}
						]
					},
					...this.getDefaultFilters(),
					...cacheKeysFilters
				]
			}
		})
		.then(response => {
			// Sort products by manual sort order
			response.data.data.sort((a, b) => {
				return productCodes.indexOf(MMX.normalizeCode(a?.code)) - productCodes.indexOf(MMX.normalizeCode(b?.code));
			});

			response.data.data.map(product => {
				product.isIndividual = true;
				return product;
			});

			this.products.unshift(...response.data.data);
			this.forceUpdate();
		})
		.catch(response => {
			this.#errorMessage = response.error_message;
			this.forceUpdate();
		});
	}

	#getProductsToLoad(products) {
		if (!products?.length) {
			return [];
		}

		return products.reduce((productsToLoad, product) => {
			const currentProduct = product?.product;
			const code = MMX.normalizeCode(currentProduct?.code);

			if (!MMX.valueIsEmpty(code) && !productsToLoad.some(item => MMX.normalizeCode(item?.code) === code)) {
				productsToLoad.push(currentProduct);
			}

			return productsToLoad;
		}, []);
	}

	getProductCodesToLoad(products) {
		return this.#getProductsToLoad(products).map(product => MMX.normalizeCode(product?.code));
	}

	renderProducts() {
		if (this.#errorMessage) {
			return this.#renderMainError();
		}
		else if (!this.products?.length) {
			return '';
		}

		return /*html*/`
			<mmx-hero-slider
				part="slider"
				data-per-page="${this.getPropValue('per-page')}"
				data-per-move="${this.getPropValue('per-move')}"
				data-peek="${this.getPropValue('peek')}"
				data-gap="${this.getPropValue('gap')}"
				data-size="${this.getPropValue('size')}"
				data-autoplay="${this.getPropValue('autoplay')}"
				data-delay="${this.getPropValue('delay')}"
				data-pause-on-hover="${this.getPropValue('pause-on-hover')}"
				data-arrow-style="${this.getPropValue('arrow-style')}"
				data-nav-position="${this.getPropValue('nav-position')}"
				data-nav-button-size="${this.getPropValue('nav-button-size')}"
				data-sync-heights="${this.getPropValue('sync-heights')}"
				data-wrap="${this.getPropValue('wrap')}"
			>
				${this.products.map(product => this.renderProduct(product)).join('')}
			</mmx-hero-slider>
		`;
	}

	#renderMainError() {
		return /*html*/`
			<div part="error" class="mmx-product-carousel__error">
				${this.renderBadgeMessage({
					badgeTheme: this.data?.advanced?.message_badges?.error_badge,
					style: 'warning',
					content: `We're unable to display the products: ${MMX.encodeEntities(this.#errorMessage ?? 'There was a problem loading the products')}`
				})}
			</div>
		`;
	}

	getImageType() {
		return this?.data?.advanced?.settings?.image_type?.value ?? 'main';
	}

	getFragmentCode() {
		return this?.data?.advanced?.settings?.fragment_code?.value;
	}

	renderProduct(product) {
		const imageType = this.getImageType();
		const image = product.imagetypes?.[imageType]?.sizes?.[this.getPropValue('image-dimensions')] ?? product?.imagetypes?.[imageType]?.sizes?.original;
		product.imgSrc = image?.url ?? '';

		const themeAvailable = this.data?.advanced?.settings?.product_name_typography?.theme_available ?? false;
		const themeClassname = this.data?.advanced?.settings?.product_name_typography?.classname ?? '';
		const productNameStyles = MMX.objectToInlineStyles(this.data?.advanced?.settings?.product_name_typography?.customization?.styles);

		return /*html*/`
			<mmx-hero
				slot="hero_slide"
				part="hero_slide product ${product.isIndividual ? 'product--individual' : 'product--category'}"
				data-fit="${MMX.encodeEntities(this.getPropValue('image-fit'))}"
				data-href="${MMX.encodeEntities(product.url)}"
				data-img-src="${MMX.encodeEntitiesURI(product.imgSrc)}"
				data-img-width="${MMX.encodeEntities(image?.width)}"
				data-img-height="${MMX.encodeEntities(image?.height)}"
			>
				<div slot="content">
					<div part="product-name" class="type-product-name">
						${themeAvailable
							? /*html*/ `
								<mmx-text
									data-theme="${MMX.encodeEntities(themeAvailable)}"
									data-theme-class="${MMX.encodeEntities(themeClassname)}"
									data-chars-per-line="none"
									style="${MMX.encodeEntities(productNameStyles)}"
								>
									${this.renderThemeStylesheetTemplate(themeAvailable)}
									${MMX.encodeEntities(product.name)}
								</mmx-text>
							`
							:
							MMX.encodeEntities(product.name)
						}
					</div>
					${this.renderPrice(product)}
					${this.renderProductFragmentPart(product)}
					${this.renderButton(product)}
				</div>
			</mmx-hero>
		`;
	}

	renderPrice(product) {
		if (this?.data?.advanced?.settings?.displayed_price?.value === 'none') {
			return '';
		}

		// Price Display
		product.price_display = product.formatted_sale_price;
		if (this?.data?.advanced?.settings?.displayed_price?.value === 'base') {
			product.price_display = product.formatted_base_price;
		}
		else if (this?.data?.advanced?.settings?.displayed_price?.value === 'retail') {
			product.price_display = product.formatted_retail;
		}

		// Additional Price Display
		product.additional_price_display = '';
		if (this?.data?.advanced?.settings?.additional_price?.value === 'base') {
			product.additional_price_display = product.formatted_base_price;
		}
		else if (this?.data?.advanced?.settings?.additional_price?.value === 'retail') {
			product.additional_price_display = product.formatted_retail;
		}

		const displayedPriceThemeAvailable = this.data?.advanced?.settings?.displayed_price_typography?.theme_available ?? false;
		const displayedPriceThemeClassname = this.data?.advanced?.settings?.displayed_price_typography?.classname ?? '';
		const additionalPriceThemeAvailable = this.data?.advanced?.settings?.additional_price_typography?.theme_available ?? false;
		const additionalPriceThemeClassname = this.data?.advanced?.settings?.additional_price_typography?.classname ?? '';
		const displayedPriceStyles = MMX.objectToInlineStyles(this.data?.advanced?.settings?.displayed_price_typography?.customization?.styles);
		const additionalPriceStyles = MMX.objectToInlineStyles(this.data?.advanced?.settings?.additional_price_typography?.customization?.styles);
		const showAdditionalPrice = product.additional_price_display.length && product.additional_price_display !== product.price_display;

		return /*html*/`
			<div part="product-prices" class="type-product-prices">
				${displayedPriceThemeAvailable
					? /*html*/ `
						<mmx-text
							part="product-price"
							class="type-product-price"
							data-theme="${MMX.encodeEntities(displayedPriceThemeAvailable)}"
							data-theme-class="${MMX.encodeEntities(displayedPriceThemeClassname)}"
							data-chars-per-line="none"
							style="${MMX.encodeEntities(displayedPriceStyles)}"
						>
							${this.renderThemeStylesheetTemplate(displayedPriceThemeAvailable)}
							${MMX.encodeEntities(product.price_display)}
						</mmx-text>
					`
					: /*html*/ `
						<span part="product-price" class="type-product-price">
							${MMX.encodeEntities(product.price_display)}
						</span>
					`
				}

				${showAdditionalPrice
					? (
						additionalPriceThemeAvailable
							? /*html*/ `
								<mmx-text
									part="product-additional-price"
									class="type-product-additional-price"
									data-theme="${MMX.encodeEntities(additionalPriceThemeAvailable)}"
									data-theme-class="${MMX.encodeEntities(additionalPriceThemeClassname)}"
									data-chars-per-line="none"
									style="${MMX.encodeEntities(additionalPriceStyles)}"
								>
									${this.renderThemeStylesheetTemplate(additionalPriceThemeAvailable)}
									${MMX.encodeEntities(product.additional_price_display)}
								</mmx-text>
							`
							: /*html*/ `
								<span part="product-additional-price" class="type-product-additional-price">
									${MMX.encodeEntities(product.additional_price_display)}
								</span>
							`
					)
					: ''
				}
			</div>
		`;
	}

	renderButton(product) {
		if (MMX.isFalsy(this?.data?.advanced?.settings?.button?.settings?.enabled)) {
			return '';
		}

		const themeAvailable = this?.data?.advanced?.settings?.button?.adpr_text?.textsettings?.fields?.normal?.button_theme?.theme_available ?? false;

		return /*html*/`
			<mmx-button
				href="${MMX.encodeEntities(this.buttonUrl(product))}"
				data-style="${this?.data?.advanced?.settings?.button?.adpr_text?.textsettings?.fields?.normal?.button_style?.value ?? ''}"
				data-size="${this?.data?.advanced?.settings?.button?.adpr_text?.textsettings?.fields?.normal?.button_size?.value ?? ''}"
				data-theme="${themeAvailable}"
				data-theme-class="${MMX.encodeEntities(this?.data?.advanced?.settings?.button?.adpr_text?.textsettings?.fields?.normal?.button_theme?.classname ?? '')}"
				data-width="${!themeAvailable ? 'full' : MMX.encodeEntities(this?.data?.advanced?.settings?.button?.adpr_text?.textsettings?.fields?.normal?.button_width?.value ?? 'full')}"
				part="button"
				exportparts="button: button__inner"
			>
				${this.renderThemeStylesheetTemplate(themeAvailable)}
				${product?.attributes?.length ? this?.data?.advanced?.settings?.button?.prod_text?.value : this?.data?.advanced?.settings?.button?.adpr_text?.value}
			</mmx-button>`;
	}

	renderProductFragmentPart(product) {
		const fragmentCode		= this.getFragmentCode();
		const fragmentContent = this.renderProductFragment({product, fragmentCode});

		if (MMX.valueIsEmpty(fragmentContent)) {
			return '';
		}

		return /*html*/`
			<div part="product-fragment product-fragment__${MMX.encodeEntities(fragmentCode)}">
				${fragmentContent}
			</div>`;
	}

	getBaskUrl() {
		return this.getPropValue('bask-url') ?? MMX.longMerchantUrl({Screen: 'BASK'});
	}

	buttonUrl(product, quantity = 1) {
		// Link to PROD page when the product has attributes
		if(product?.attributes?.length) {
			return product.url;
		}

		// Otherwise, link to BASK with the ADPR action
		let adprUrl = new URL(this.getBaskUrl(), document.baseURI);
		adprUrl.searchParams.append('Action', 'ADPR');
		adprUrl.searchParams.append('Product_Code', product.code);
		adprUrl.searchParams.append('Quantity', quantity);
		return adprUrl.toString();
	}

	slider() {
		return this.shadowRoot.querySelector('[part~="slider"]');
	}

	revealElement(element) {
		this.slider()?.revealElement(element);
	}
};

if (!customElements.get('mmx-product-carousel')) {
	customElements.define('mmx-product-carousel', MMX_ProductCarousel);
}

/* mmx-bundle-component: mmx-product-fitment-list */
/**
 * MMX / PRODUCT FITMENT LIST
 */
window.MMX_ProductFitmentList ??= class MMX_ProductFitmentList extends MMX_Element {

	static get props() {
		return {};
	}

	styleResourceCodes = ['mmx-base', 'mmx-text', 'mmx-messages', 'mmx-product-fitment-list'];
	renderUniquely = true;

	#productCode = '';
	#facet = {};
	#facetCode = '';
	#fitmentData = [];
	#fitmentDataLoaded = false;
	#displayEmpty = true;
	#breakpoint = null;
	#tableStyles = null;
	#errorMessage;

	constructor() {
		super();
		this.makeComponent();
	}

	// MMX_Element Render Life Cycle
	render() {
		if (!this.#shouldRender()) {
			return '';
		}

		return /*html*/`
			<div part="wrapper" class="mmx-product-fitment-list">
				<div part="title" class="mmx-product-fitment-list__title">
					<slot name="title"></slot>
				</div>
				${this.#renderMain()}
			</div>
		`;
	}

	styles() {
		return /*css*/`
			:host {
				--mmx-product-fitment-list__list-column-count: ${this.#getFitmentListFields().length};
				--mmx-product-fitment-list__list-header-divider-color: ${MMX.valueIsEmpty(this.#tableStyles?.header_divider_color?.value) ? 'transparent' : this.#tableStyles.header_divider_color.value};
				--mmx-product-fitment-list__list-background-color: ${MMX.valueIsEmpty(this.#tableStyles?.striped_background_color?.value) ? 'transparent' : this.#tableStyles.striped_background_color.value};
			}

			@media ${MMX.buildMediaQuery(this.#breakpoint)} {
				.mmx-product-fitment-list__list-header {
					display: none;
				}

				.mmx-product-fitment-list__list-content {
					row-gap: 3px;
				}

				.mmx-product-fitment-list__list-content-column {
					display: grid;
					grid-template-columns: subgrid;
					grid-column: 1 / 4;
					align-items: center;
					column-gap: 26px;
				}

				.mmx-product-fitment-list__list-content-column-header {
					display: block;
					grid-column: 1 / 2;
				}

				.mmx-product-fitment-list__list-content-column-value {
					grid-column: 2 / calc(var(--mmx-product-fitment-list__list-column-count, 0) + 1);
				}
			}
		`;
	}

	// Data Methods
	onDataChange() {
		this.#productCode = this.data?.product?.product_code;
		this.#facetCode = this.data?.settings?.facet_code?.value;
		this.#fitmentData = this.data?.fitment_data;
		this.#fitmentDataLoaded = typeof this.#fitmentData !== 'undefined';
		this.#displayEmpty = MMX.isTruthy(this.data?.advanced?.show_empty_results?.value);
		this.#breakpoint = this.data?.settings?.breakpoint;
		this.#tableStyles = this.data?.table_styles;

		this.#loadFacet();
	}

	// Facet and Fitment Loading
	#shouldLoadFitmentData() {
		return !this.#fitmentDataLoaded && !MMX.valueIsEmpty(this.#productCode);
	}

	#loadFacet() {
		this.#facet = {};
		this.#errorMessage = undefined;

		if (MMX.valueIsEmpty(this.#facetCode)) {
			return;
		}

		MMX.Runtime_JSON_API_Call({
			params: {
				function: 'Module',
				module_code: 'combofacets',
				module_function: 'Runtime_CombinationFacetAndFieldList_Load_All',
				combinationfacet_code: this.#facetCode
			}
		})
		.then(response => {
			this.#facetLoaded(response);
		})
		.catch(response => {
			this.#facetFailedToLoad(response);
		});
	}

	#facetLoaded(response) {
		this.#facet = response.data;

		if (!this.#shouldLoadFitmentData()) {
			this.forceUpdate();
			return;
		}

		this.#loadFitmentList();
	}

	#facetFailedToLoad(response) {
		this.#errorMessage = MMX.coerceString(response?.error_message, {fallback: 'There was a problem loading the fitment data'});
		this.forceUpdate();
	}

	#loadFitmentList() {
		this.#fitmentData = [];

		MMX.Runtime_JSON_API_Call({
			params: {
				function: 'Runtime_ProductList_Load_Query',
				count: 1,
				filter:
				[
					{
						name: 'search',
						value: [
							{
								field: 'code',
								operator: 'EQ',
								value: this.#productCode
							}
						]
					},
					{
						name: 'ondemandcolumns',
						value: [`CustomField_Values:combofacets:${this.#facetCode}_fitment_list`]
					},
					...this.#getCacheKeysFilters()
				]
			}
		})
		.then(response => {
			this.#fitmentsLoaded(response);
		})
		.catch(response => {
			this.#fitmentsFailedToLoad(response);
		});
	}

	#getCacheKeysFilters() {
		return MMX.cacheKeysFilters(this.data?.product?.product);
	}

	#fitmentsLoaded(response) {
		this.#fitmentDataLoaded = true;
		this.#fitmentData = response?.data?.data?.[ 0 ]?.CustomField_Values?.combofacets?.[`${this.#facetCode}_fitment_list`] ?? [];

		this.forceUpdate();
	}

	#fitmentsFailedToLoad(response) {
		this.#errorMessage = MMX.coerceString(response?.error_message, {fallback: 'There was a problem loading the fitment data'});
		this.forceUpdate();
	}

	#getFitmentListFields() {
		return this.#facet?.fields?.filter(field => field.fitlist !== 'hidden') ?? [];
	}

	// Rendering Functions
	#shouldRender() {
		if (!MMX.valueIsEmpty(this.#errorMessage)) {
			return true;
		} else if (MMX.valueIsEmpty(this.#facet) || !this.#fitmentDataLoaded) {
			return false;
		} else if (MMX.arrayIsEmpty(this.#fitmentData) && !this.#displayEmpty) {
			return false;
		}

		return true;
	}

	#renderMain() {
		if (!MMX.valueIsEmpty(this.#errorMessage)) {
			return this.#renderMainError();
		} else if (!this.#fitmentData?.length) {
			return this.#renderEmpty();
		}

		return /*html*/`
			<div part="main" class="mmx-product-fitment-list__list">
				${this.#renderFitmentListHeader()}
				${this.#renderFitmentListContent()}
			</div>
		`;
	}

	#renderMainError() {
		return /*html*/`
			<div part="error" class="mmx-product-fitment-list__error">
				${this.renderBadgeMessage({
					badgeTheme: this.data?.advanced?.message_badges?.error_badge,
					style: 'warning',
					content: `We're unable to display fitment data: ${MMX.encodeEntities(this.#errorMessage ?? 'There was a problem loading fitment data')}`
				})}
			</div>
		`;
	}

	#renderEmpty() {
		return /*html*/`
			<div class="mmx-product-fitment-list__empty">
				${this.renderBadgeMessage({
					badgeTheme: this.data?.advanced?.message_badges?.empty_badge,
					style: 'info',
					content: 'No Fitment Data Available'
				})}
			</div>
		`;
	}

	#renderFitmentListHeader() {
		return /*html*/`
			<div part="list-header" class="mmx-product-fitment-list__list-header">
				${this.#getFitmentListFields().map(field => this.#renderFitmentListHeaderColumn(field)).join('')}
			</div>
		`;
	}

	#renderFitmentListHeaderColumn(field) {
		const theme_available = this.#tableStyles?.header_typography?.theme_available ?? false;

		return /*html*/`
			<mmx-text
				class="mmx-product-fitment-list__list-header-column"
				data-theme="${MMX.encodeEntities(theme_available)}"
				data-theme-class="${MMX.encodeEntities(this.#tableStyles?.header_typography?.classname ?? '')}"
				data-chars-per-line="none"
			>
				${this.renderThemeStylesheetTemplate(theme_available)}
				${field.name}
			</mmx-text>
		`;
	}

	#renderFitmentListContent() {
		return this.#fitmentData.map(fitment => this.#renderFitmentListContentEntry(fitment)).join('');
	}

	#renderFitmentListContentEntry(fitment) {
		const fields = this.#getFitmentListFields();

		return /*html*/`
			<div class="mmx-product-fitment-list__list-content">
				${fitment.split('>').map((value, index) => this.#renderFitmentListContentEntryColumn(fields[index], value)).join('')}
			</div>
		`;
	}

	#renderFitmentListContentEntryColumn(field, fitment_value) {
		if (!field) {
			return '';
		}

		const header_theme_available = this.#tableStyles?.header_typography?.theme_available ?? false;
		const content_theme_available = this.#tableStyles?.content_typography?.theme_available ?? false;

		return /*html*/`
			<div class="mmx-product-fitment-list__list-content-column">
				<mmx-text
					class="mmx-product-fitment-list__list-content-column-header"
					data-theme="${MMX.encodeEntities(header_theme_available)}"
					data-theme-class="${MMX.encodeEntities(this.#tableStyles?.header_typography?.classname ?? '')}"
					data-chars-per-line="none"
				>
					${this.renderThemeStylesheetTemplate(header_theme_available)}
					${field.name}
				</mmx-text>

				<mmx-text
					class="mmx-product-fitment-list__list-content-column-value"
					data-theme="${MMX.encodeEntities(content_theme_available)}"
					data-theme-class="${MMX.encodeEntities(this.#tableStyles?.content_typography?.classname ?? '')}"
					data-chars-per-line="none"
				>
					${this.renderThemeStylesheetTemplate(content_theme_available)}
					${fitment_value}
				</mmx-text>
			</div>
		`;
	}
};

if (!customElements.get('mmx-product-fitment-list')) {
	customElements.define('mmx-product-fitment-list', MMX_ProductFitmentList);
}

/* mmx-bundle-component: mmx-product-waitlist */
/**
 * MMX / PRODUCT WAITLIST
 */
window.MMX_ProductWaitlist ??= class MMX_ProductWaitlist extends MMX_Element {

	static get props() {
		return {};
	}

	styleResourceCodes = ['mmx-base', 'mmx-product-waitlist'];
	renderUniquely = true;

	#productCode = '';
	#variantId = 0;
	#outOfStock = false;
	#confirmed = false;

	#settings = {};

	constructor() {
		super();
		this.makeComponent();
	}

	// Data
	onDataChange() {
		this.#productCode = this.data?.product?.code ?? '';
		this.#variantId = MMX.coerceNumber(this.data?.product?.variant_id);
		this.#outOfStock = MMX.isTruthy(this.data?.out_of_stock);
		this.#settings = this.data?.settings ?? {};
	}

	// Public API (called by mmx-product-details on variant/pricing changes)
	setOutOfStock(outOfStock = false) {
		outOfStock = MMX.isTruthy(outOfStock);

		if (this.#outOfStock === outOfStock) {
			return;
		}

		this.#outOfStock = outOfStock;

		const wrapper = this.shadowRoot.querySelector('[part~="wrapper"]');

		if (wrapper) {
			wrapper.hidden = !outOfStock;
		}
	}

	setVariantId(variantId = 0) {
		this.#variantId = MMX.coerceNumber(variantId);
	}

	// Render
	render() {
		return /*html*/`
			<div part="wrapper" ${this.#outOfStock ? '' : 'hidden'}>
				<div part="cta-area">
					${this.#confirmed ? this.#renderConfirmation() : this.#renderCta()}
				</div>
			</div>
			${this.#renderDialog()}
		`;
	}

	afterRender() {
		this.#bindComponentEvents();
	}

	#ctaButtonText() {
		const value = this.#settings?.cta_settings?.cta_button?.value;

		return MMX.valueIsEmpty(value) ? 'Join The Waitlist' : value;
	}

	#renderCta() {
		const ctaButton = this.#settings?.cta_settings?.cta_button;
		const theme_available = ctaButton?.textsettings?.fields?.normal?.button_theme?.theme_available || false;

		return /*html*/`
			<div part="cta">
				<mmx-button
					part="cta-button"
					data-theme="${theme_available}"
					data-theme-class="${MMX.encodeEntities(ctaButton?.textsettings?.fields?.normal?.button_theme?.classname ?? '')}"
					data-width="${!theme_available ? 'full' : MMX.encodeEntities(ctaButton?.textsettings?.fields?.normal?.button_width?.value ?? 'full')}"
					data-style="${theme_available ? '' : 'secondary'}"
					data-size="${theme_available ? '' : 'm'}"
				>
					${this.renderThemeStylesheetTemplate(theme_available)}
					${MMX.encodeEntities(this.#ctaButtonText())}
				</mmx-button>
			</div>
		`;
	}

	#renderDialog() {
		return /*html*/`
			<mmx-dialog part="dialog" data-max-width="36rem">
				<div slot="header">
					${this.#renderDialogHeading()}
				</div>
				<div slot="content" part="form">
					<div part="message" role="status" aria-live="polite"></div>
					${this.#renderFormHeading()}
					${this.#renderFormFields()}
				</div>
			</mmx-dialog>
		`;
	}

	#renderDialogHeading() {
		return this.renderTextProperty(this.#settings?.dialog_heading_settings?.heading, {
			prefix: 'heading_',
			className: 'dialog-heading',
			defaultStyle: 'title-4',
			defaultTag: 'p'
		});
	}

	#renderFormHeading() {
		return this.renderTextProperty(this.#settings?.heading_settings?.heading, {
			prefix: 'heading_',
			className: 'heading',
			defaultStyle: 'body',
			defaultTag: 'p'
		});
	}

	#emailLabel() {
		return MMX.coerceString(this.#settings?.input_settings?.label?.value, {fallback: 'Email Address'});
	}

	#emailPlaceholder() {
		return this.#settings?.input_settings?.placeholder?.value ?? '';
	}

	#renderFormFields() {
		return /*html*/`
			<div part="input-group">
				<label part="input-label">${MMX.encodeEntities(this.#emailLabel())}</label>
				<input
					type="email"
					part="input input--email"
					name="Email"
					aria-label="${MMX.encodeEntities(this.#emailLabel())}"
					placeholder="${MMX.encodeEntities(this.#emailPlaceholder())}"
					required
				/>
			</div>
			${this.#renderSubmitButton()}
		`;
	}

	#renderSubmitButton() {
		const submitButtonSettings = this.#settings?.submit_button ?? {};
		const submitButtonText = MMX.valueIsEmpty(submitButtonSettings?.value) ? 'Notify Me' : submitButtonSettings.value;
		const theme_available = submitButtonSettings?.textsettings?.fields?.normal?.button_theme?.theme_available || false;

		return /*html*/`
			<mmx-button
				part="submit"
				data-type="button"
				data-theme="${theme_available}"
				data-theme-class="${MMX.encodeEntities(submitButtonSettings?.textsettings?.fields?.normal?.button_theme?.classname ?? '')}"
				data-style="${theme_available ? '' : 'primary'}"
				data-width="${theme_available ? MMX.encodeEntities(submitButtonSettings?.textsettings?.fields?.normal?.button_width?.value ?? 'full') : 'full'}"
			>
				${this.renderThemeStylesheetTemplate(theme_available)}
				${MMX.encodeEntities(submitButtonText)}
			</mmx-button>
		`;
	}

	#renderConfirmation() {
		const text = MMX.coerceString(this.#settings?.messages?.success_message?.value, {fallback: "We'll email you when it's back."});

		return this.renderBadgeMessage({
			badgeTheme: this.#settings?.messages?.success_message?.textsettings?.fields?.normal?.badge_theme,
			style: 'success',
			content: /*html*/`
				<mmx-icon data-name="check"></mmx-icon>
				${MMX.encodeEntities(text)}
			`,
			attributes: {
				part: 'confirmation',
				'data-align': 'left',
				'data-dismissible': true
			}
		});
	}

	// Listeners
	#bindComponentEvents() {
		this.on('click', '[part~="cta-button"]', () => this.#openDialog());
		this.on('dismiss', '[part~="confirmation"]', () => this.#onConfirmationDismissClick());
		this.on('click', '[part~="submit"]', (e) => this.#onFormSubmit(e));
	}

	#dialog() {
		return this.shadowRoot.querySelector('mmx-dialog[part~="dialog"]');
	}

	#openDialog() {
		const dialog = this.#dialog();
		dialog?.showModal?.();
		dialog?.addEventListener('close', () => this.#setMessage(''), { once: true });
	}

	#onConfirmationDismissClick() {
		this.#confirmed = false;
		this.forceUpdate();
	}

	// Form Submit / AJAX
	#onFormSubmit(e) {
		e?.preventDefault?.();

		const emailInput = this.shadowRoot.querySelector('input[name="Email"]');
		const submitButton = this.shadowRoot.querySelector('[part~="submit"]');

		if (submitButton?.disabled || !emailInput?.reportValidity?.()) {
			return;
		}

		this.#setMessage('');
		submitButton.disabled = true;

		MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Module',
				Module_Code: 'TGWaitlist',
				Module_Function: 'Waitlist_API',
				WaitlistFunction: 'WAITLIST_ADD',
				Email: emailInput.value,
				Product_Code: this.#productCode,
				Variant_ID: this.#variantId
			}
		})
		.then(() => this.#formSubmitted())
		.catch(response => this.#formSubmitError({response, submitButton}));
	}

	#formSubmitted() {
		this.#dialog()?.close?.();
		this.#confirmed = true;
		this.forceUpdate();
	}

	#formSubmitError({response, submitButton} = {}) {
		const fallback = MMX.coerceString(this.#settings?.messages?.error_message?.value, {fallback: 'An error has occurred.'});

		this.#setMessage(response?.error_message ?? fallback, 'error');
		submitButton.disabled = false;
	}

	#setMessage(text = '', style = '') {
		const messageElement = this.shadowRoot.querySelector('[part~="message"]');

		if (!messageElement) {
			return;
		}

		if (MMX.valueIsEmpty(text)) {
			messageElement.innerHTML = '';
			return;
		}

		messageElement.innerHTML = this.renderBadgeMessage({
			badgeTheme: style === 'error' ? this.#settings?.messages?.error_message?.textsettings?.fields?.normal?.badge_theme : {},
			style,
			content: MMX.encodeEntities(text)
		});
	}
};

if (!customElements.get('mmx-product-waitlist')) {
	customElements.define('mmx-product-waitlist', MMX_ProductWaitlist);
}

/* mmx-bundle-component: mmx-tabs */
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

/* mmx-bundle-component: mmx-product-details */
/**
 * MMX / PRODUCT DETAILS
 */

window.MMX_ProductDetails ??= class MMX_ProductDetails extends MMX_Element {

	static get props() {
		return {
			'product-code': {
				allowAny: true
			},
			'global-minibasket-url': {
				allowAny: true,
				default:  MMX.longMerchantUrl({Screen: 'BASK'})
			},
			'atwl-url': {
				allowAny: true,
				default:  MMX.longMerchantUrl({Screen: 'WISH'})
			},
			'store-name': {
				allowAny: true
			}
		};
	}

	styleResourceCodes = ['mmx-base', 'mmx-forms', 'mmx-accordion', 'mmx-tabs', 'mmx-text', 'mmx-product-details'];
	renderUniquely = true;
	lifecycleReady = false;

	// Product
	#product = {};
	#variantId = 0;
	#images = [];
	#volumePricing = [];
	#errorMessage;
	#advancedData = {};

	// Details
	#details = [];
	#flatDetails = [];

	constructor() {
		super();
		this.makeComponent();
		this.bindRevealElement();
	}

	// MMX_Element Render Life Cycle
	render() {
		if (!this.#shouldRender()) {
			return '';
		}

		return /*html*/`
			<div
				part="wrapper"
				class="mmx-product-details"
			>
				${this.#renderMain()}
			</div>
		`;
	}

	#shouldRender() {
		return !MMX.valueIsEmpty(this.#product?.code);
	}

	// Data Methods
	onDataChange() {
		MMX.setElementAttributes(this, {
			'data-product-code': this.data?.product?.specific?.product_code
		});

		this.#setDetails();
		this.#loadProduct();
	}

	// Render Events
	beforeRender() {
		this.#renderedAttributes = false;
		this.#renderedQuantity = false;
	}

	afterRender() {
		this.#bindEvents();
		this.#debouncedAfterRender();
	}

	#debouncedAfterRender = MMX.debounce(() => {
		this.#notifyProductRendered();
	}, 100);

	#bindEvents() {
		this.#listenForAddToCart();
		this.#listenForAddToWishlist();
		this.#listenForAttributeMachine();
		this.#listenForQuantityInput();
		this.#listenForRatingSummaryReveal();
		this.#listenForReviewAdded();
		this.#listenForNestedContentUpdated();
		this.#initializeReadMore();
	}

	#listenForNestedContentUpdated() {
		this.shadowRoot.querySelectorAll('mmx-product-fitment-list, mmx-rating-reviews').forEach((element) => {
			element.addEventListener('contentUpdated', () => {
				this.debouncedDispatchContentUpdated();
			});
		});
	}

	// Notifications
	#notifyProductRendered() {
		if (!this.#shouldRender()) {
			return;
		}

		this.#throwPriceChanged();
	}

	#throwPriceChanged() {
		window?.MivaEvents?.ThrowEvent?.('price_changed', {
			product_code: this.#product.code,
			price: this.#product.price,
			additional_price: this.#product.base_price
		});
	}

	#notifyProductLoaded() {
		if (!this.#shouldRender()) {
			return;
		}

		this.#debouncedDispatchGtmViewItemOnce();
	}

	// Product List Load Query Methods
	#loadProduct() {
		this.#setProduct();

		const productCode = this.getPropValue('product-code');

		if (MMX.valueIsEmpty(productCode)) {
			return;
		}

		this.#loadVolumePricingTable();

		MMX.Runtime_JSON_API_Call({
			params: this.#getListLoadQueryParams()
		})
		.then(response => {
			this.#productLoaded(response);
		})
		.catch(response => {
			this.#productFailedToLoad(response);
		});
	}

	#productLoaded(response) {
		this.#setProduct(response.data?.data?.at?.(0));
		this.#updateJsonLd();
		this.#updateFormInputs();
		this.forceUpdate();
		this.#notifyProductLoaded();
	}

	#productFailedToLoad(response = {}) {
		this.#errorMessage = MMX.coerceString(response?.error_message, {fallback: 'There was a problem loading the product'});
		this.forceUpdate();
	}

	#getListLoadQueryParams() {
		return {
			function: 'Runtime_ProductList_Load_Query',
			filter: this.#getListLoadQueryFilters(),
			count: 1
		};
	}

	#getListLoadQueryFilters() {
		return [
			...this.#getSearchFilters(),
			...this.#getVariantIdFilters(),
			...this.#getDetailsFilters(),
			...this.#getCacheKeysFilters()
		];
	}

	#getCacheKeysFilters() {
		return MMX.cacheKeysFilters(this.data?.product?.specific?.product);
	}

	#getSearchFilters() {
		return [
			{
				name: 'product_display',
				value: this.getPropValue('product-code')
			}
		];
	}

	#getVariantIdFilters(variantId = this.#getRequestParam('Variant_ID')) {
		if (MMX.valueIsEmpty(variantId)) {
			return [];
		}

		const filter = {
			name: 'variant_ids',
			value: {}
		};

		filter.value[this.getPropValue('product-code')] = variantId;

		return [filter];
	}

	#getDetailsFilters() {
		const filters = [];
		const map = this.#getDetailsFiltersMap();

		for (const key in map) {
			const values = map[key];

			if (values.size === 0) {
				continue;
			}
			else if (key === 'images') {
				filters.push({
					name: key,
					value: {
						sizes: [...values]
					}
				});
			}
			else {
				filters.push({
					name: key,
					value: [...values]
				});
			}
		}

		return filters;
	}

	// Product Data
	#setProduct(product = {}) {
		this.#product = product;
		this.#variantId = 0;
		this.#images = [];
		this.#errorMessage = undefined;

		this.#setProductAttributeValues();
		this.#setSubscriptionTerm();
		this.#setAdvancedData(product);
	}

	get product() {
		return this.#product;
	}

	get variantId() {
		return this.#variantId;
	}

	get images() {
		return this.#images;
	}
	get volumePricing() {
		return this.#volumePricing;
	}

	get advancedData() {
		return structuredClone(this.#advancedData);
	}

	#setProductAttributeValues() {
		if (this.#getRequestParam('Variant_ID') > 0) {
			return;
		}

		this.#product.attributes = this.#setAttributeValues({attributes: this.#product?.attributes});
	}

	#setAttributeValues({attributes, index = 0} = {}) {
		if (MMX.arrayIsEmpty(attributes)) {
			return attributes;
		}

		return attributes.map((attribute) => {
			attribute = this.#setAttributeValue({attribute, index});

			index += attribute.type === 'template' ? attribute.attributes.length : 1;

			return attribute;
		});
	}

	#setAttributeValue({attribute, index = 0} = {}) {
		if (attribute.type === 'template') {
			attribute.attributes = this.#setAttributeValues({index, attributes: attribute.attributes});
			return attribute;
		}

		switch (MMX.variableType(this.data?.server?.Product_Attributes)) {
			case 'object':
				attribute.value = this.data.server.Product_Attributes[attribute?.code];
				break;
			case 'array':
				attribute.value = this.data.server.Product_Attributes[index]?.value;
				break;
			case 'undefined':
			default:
				attribute.value = this.#getRequestParam(`Product_Attributes:${attribute?.code}`) ?? this.#getRequestParam(`Product_Attributes[${index + 1}]:value`) ?? undefined;
				break;
		}

		return attribute;
	}

	#setSubscriptionTerm() {
		if (MMX.arrayIsEmpty(this.#product?.subscriptionterms)) {
			return;
		}

		const requestedTermId = MMX.coerceNumber(this.#getRequestParam('Product_Subscription_Term_ID'));

		this.#product.subscriptionterms = this.#product.subscriptionterms.map(term => {
			term.selected = term.id === requestedTermId;
			return term;
		});
	}

	#productIsOutOfStock() {
		return this.#product.inv_active && this.#product.inv_level === 'out';
	}

	#getFlatProductAttributes() {
		if (MMX.arrayIsEmpty(this.#product?.attributes)) {
			return [];
		}

		return this.#product?.attributes?.reduce?.((attributes, attribute) => {
			if (attribute.type === 'template') {
				attributes.push(...attribute.attributes);
			} else {
				attributes.push(attribute);
			}

			return attributes;
		}, []);
	}

	// Details
	#setDetails() {
		this.#flatDetails = this.#flattenProductDetails(this.data?.details?.children ?? []);
		this.#details = this.data?.details ?? {};
	}

	#getDetailsByType(type = '') {
		return this.#flatDetails.filter(detail => detail?.type?.value === type);
	}

	#getDetailsFiltersMap() {
		const filtersMap = {
			fragments: new Set(),
			images: new Set(),
			ondemandcolumns: new Set(['descrip', 'category'])
		};

		this.#flatDetails.forEach(detail => {
			const type = detail?.type?.value;

			if (typeof type !== 'string') {
				return;
			}

			if (type === 'attributes') {
				filtersMap.ondemandcolumns.add('attributes').add('subscriptionsettings').add('subscriptionterms');
			}
			else if (type === 'customfield' && !MMX.valueIsEmpty(detail?.customfield?.value)) {
				filtersMap.ondemandcolumns.add(`CustomField_Values:${detail.customfield.value}`);
			}
			else if (type === 'discounts') {
				filtersMap.ondemandcolumns.add('discounts');
			}
			else if (type === 'fitment' && !MMX.valueIsEmpty(detail?.fitment_settings?.facet_code?.value)) {
				filtersMap.ondemandcolumns.add(`CustomField_Values:combofacets:${detail.fitment_settings.facet_code.value}_fit`);
			}
			else if (type === 'fitment-list' && !MMX.valueIsEmpty(detail?.fitment_list_settings?.facet_code?.value)) {
				filtersMap.ondemandcolumns.add(`CustomField_Values:combofacets:${detail.fitment_list_settings.facet_code.value}_fitment_list`);
			}
			else if (type === 'fragment' && !MMX.valueIsEmpty(detail?.fragment?.value)) {
				filtersMap.fragments.add(detail.fragment.value);
			}
			else if (type === 'images') {
				const main = detail?.image_settings?.main?.dimensions?.value;
				const closeup = detail?.image_settings?.closeup?.dimensions?.value;
				const thumbnail = detail?.image_settings?.thumbnail?.dimensions?.value;

				filtersMap.images.add('original');

				if (main) {
					filtersMap.images.add(main);
				}
				if (closeup) {
					filtersMap.images.add(closeup);
				}
				if (thumbnail) {
					filtersMap.images.add(thumbnail);
				}
			}
			else if (['inv_short', 'inv_long', 'inv_available'].includes(type)) {
				filtersMap.ondemandcolumns.add('inventory');
			}
			else if (type === 'price') {
				filtersMap.ondemandcolumns.add('sale_price');
			}
			else if (type === 'product-charges') {
				filtersMap.ondemandcolumns.add('discounts');
			}
			else if (type === 'review-summary') {
				[detail?.rating_settings?.rating_custom_field?.value, detail?.rating_settings?.count_custom_field?.value].forEach(customField => {
					if (!MMX.valueIsEmpty(customField)) {
						filtersMap.ondemandcolumns.add(`CustomField_Values:${customField}`);
					}
				});
			}
		});

		if (this.#structuredDataMode() === 'fragment' && !MMX.valueIsEmpty(this.#structuredDataFragmentCode())) {
			filtersMap.fragments.add(this.#structuredDataFragmentCode());
		}

		if (this.#hasAdvancedDataFragment()) {
			filtersMap.fragments.add(this.#advancedDataFragmentCode());
		}

		return filtersMap;
	}

	#flattenProductDetails(details = [], {detailSelector = 'detail', nthChild = 1} = {}) {
		return details.reduce((reducedDetails, detail) => {
			detail._nthChild = nthChild++;
			detail._detailSelector = `${detailSelector}__child-${detail._nthChild}`;

			if (Array.isArray(detail.details?.children)) {
				reducedDetails.push(...this.#flattenProductDetails(detail.details.children, {
					detailSelector: detail._detailSelector
				}));
			} else {
				reducedDetails.push(detail);
			}

			return reducedDetails;
		}, []);
	}

	// Main
	#renderMain() {
		if (this.#errorMessage) {
			return this.#renderMainError();
		}
		else {
			return this.#renderMainValid();
		}
	}

	#renderMainError() {
		return /*html*/`
			<div part="error" class="mmx-product-display__error">
				${this.renderBadgeMessage({
					badgeTheme: this.data?.advanced?.message_badges?.error_badge,
					style: 'warning',
					content: `We're unable to display the product: ${MMX.encodeEntities(this.#errorMessage ?? 'There was a problem loading the product')}`
				})}
			</div>
		`;
	}

	#renderMainValid() {
		return /*html*/`
			<div part="main" class="mmx-product-display__main">
				<div
					part="details"
					style="${MMX.encodeEntities(MMX.objectToInlineStyles(this.#getGapStylesObject(this.data)))}"
				>
					${this.#renderDetails(this.#details.children)}
				</div>
			</div>
		`;
	}

	// Will Render Detail
	#willRenderDetail(detail = {}) {
		switch (detail?.type?.value) {
			case 'accordion-group':
				return this.#willRenderAccordionGroup(detail);
			case 'attributes':
				return this.#willRenderAttributes(detail);
			case 'add-to-cart-button':
			case 'add-to-wishlist-button':
				return this.#willRenderButton(detail);
			case 'custom-text':
				return this.#willRenderCustomText(detail);
			case 'customfield':
				return this.#willRenderCustomField(detail);
			case 'discounts':
				return this.#willRenderDiscounts(detail);
			case 'fitment':
				return this.#willRenderFitment(detail);
			case 'fitment-list':
				return this.#willRenderFitmentList(detail);
			case 'fragment':
				return this.#willRenderFragmentDetail(detail);
			case 'images':
				return this.#willRenderImages(detail);
			case 'inline-group':
				return this.#willRenderInlineGroup(detail);
			case 'inv_available':
				return this.#willRenderInventoryAvailable(detail);
			case 'inv_short':
			case 'inv_long':
				return this.#willRenderInventoryMessage(detail);
			case 'price':
				return this.#willRenderPrice(detail);
			case 'product-charges':
				return this.#willRenderProductCharges(detail);
			case 'quantity-in-basket':
				return this.#willRenderQuantityInBasket(detail);
			case 'quantity-input':
				return this.#willRenderQuantityInput(detail);
			case 'review-form':
				return this.#willRenderRatingForm(detail);
			case 'review-summary':
				return this.#willRenderRatingSummary(detail);
			case 'reviews':
				return this.#willRenderRatingReviews(detail);
			case 'side-by-side-group':
				return this.#willRenderSideBySideGroup(detail);
			case 'tab-group':
				return this.#willRenderTabGroup(detail);
			case 'vertical-group':
				return this.#willRenderVerticalGroup(detail);
			case 'volume-pricing-table':
				return this.#willRenderVolumePricingTable(detail);
			case 'weight':
				return this.#willRenderWeight(detail);
			default:
				return this.#willRenderCoreDetail(detail);
		}
	}

	#willRenderSideBySideGroup(detail = {}) {
		return this.#willRenderGroupLowLevel(detail);
	}

	#willRenderInlineGroup(detail = {}) {
		return this.#willRenderGroupLowLevel(detail);
	}

	#willRenderVerticalGroup(detail = {}) {
		return this.#willRenderGroupLowLevel(detail);
	}

	#willRenderAccordionGroup(detail = {}) {
		return this.#willRenderGroupLowLevel(detail);
	}

	#willRenderTabGroup(detail = {}) {
		return this.#willRenderGroupLowLevel(detail);
	}

	#willRenderGroupLowLevel(detail = {}) {
		if (!MMX.arrayIsEmpty(detail.details?.children)) {
			for (const child of detail.details.children) {
				if (this.#willRenderDetail(child)) {
					return true;
				}
			}
		}

		return false;
	}

	#willRenderCoreDetail(detail = {}) {
		return !MMX.valueIsEmpty(this.#product?.[detail?.type?.value]);
	}

	#willRenderAttributes(detail = {}) {
		if (this.#renderedAttributes) {
			// Attributes can only be rendered once
			return false;
		}

		return !MMX.arrayIsEmpty(this.#product?.attributes) || !MMX.arrayIsEmpty(this.#product?.subscriptionterms);
	}

	#willRenderButton(detail = {}) {
		return true;
	}

	#willRenderFitment(detail = {}) {
		// Content may be dynamically updated with variant data
		return true;
	}

	#willRenderFitmentList(detail = {}) {
		// Content may be dynamically updated with variant data
		return true;
	}

	#willRenderCustomText(detail = {}) {
		return !MMX.valueIsEmpty(detail?.custom_text?.value);
	}

	#willRenderCustomField(detail = {}) {
		const customField = detail?.customfield?.value;
		const value = MMX.getCustomFieldValueFromRecord(customField, this.#product);

		return !MMX.valueIsEmpty(value);
	}

	#willRenderDiscounts(detail) {
		// Content may be dynamically updated with variant data
		return true;
	}

	#willRenderFragmentDetail(detail = {}) {
		const fragmentCode = detail?.fragment?.value;
		const fragmentContent = this.#product?.fragments?.[fragmentCode]?.trim?.();

		return !MMX.valueIsEmpty(fragmentContent);
	}

	#willRenderImages(detail = {}) {
		return !MMX.arrayIsEmpty(this.#product.images);
	}

	#willRenderInventoryAvailable(detail = {}) {
		// Content may be dynamically updated with variant data
		return true;
	}

	#willRenderInventoryMessage(detail = {}) {
		// Content may be dynamically updated with variant data
		return true;
	}

	#willRenderPrice(detail = {}) {
		// Content may be dynamically updated with variant data
		return true;
	}

	#willRenderProductCharges(detail = {}) {
		// Content may be dynamically updated with variant data
		return true;
	}

	#willRenderQuantityInBasket(detail = {}) {
		return !MMX.valueIsEmpty(this.#product?.quantity);
	}

	#willRenderQuantityInput(detail = {}) {
		// Quantity input can only be rendered once
		return !this.#renderedQuantity;
	}

	// instance.mvt only outputs the tgreviews data when the module is installed and the item is assigned to the page
	#hasReviewsModule() {
		return MMX.isTruthy(this.data?.server?.tgreviews?.enabled);
	}

	#willRenderRatingForm(detail = {}) {
		return this.#hasReviewsModule();
	}

	#willRenderRatingSummary(detail = {}) {
		return this.#hasReviewsModule();
	}

	#willRenderRatingReviews(detail = {}) {
		return this.#hasReviewsModule();
	}

	#willRenderWeight(detail = {}) {
		return !MMX.valueIsEmpty(this.#product?.formatted_weight);
	}

	#willRenderVolumePricingTable(detail = {}) {
		// Content may be dynamically updated with variant data
		return true;
	}

	// Details
	#renderDetails(details = []) {
		if (MMX.arrayIsEmpty(details)) {
			return '';
		}

		return details.reduce((content, detail) => {
			return content += this.#renderDetail(detail);
		}, '');
	}

	#renderDetail(detail = {}) {
		let content = '';
		let type = detail?.type?.value;

		switch (type) {
			case 'accordion-group':
				content = this.#renderAccordionGroup(detail);
				break;
			case 'attributes':
				content = this.#renderAttributes(detail);
				break;
			case 'add-to-cart-button':
			case 'add-to-wishlist-button':
				content = this.#renderButton(detail);
				break;
			case 'custom-text':
				content = this.#renderCustomText(detail);
				break;
			case 'customfield':
				content = this.#renderCustomField(detail);
				break;
			case 'discounts':
				content = this.#renderDiscounts(detail);
				break;
			case 'fitment':
				content = this.#renderFitment(detail);
				break;
			case 'fitment-list':
				content = this.#renderFitmentList(detail);
				break;
			case 'fragment':
				content = this.#renderFragmentDetail(detail);
				break;
			case 'images':
				content = this.#renderImages(detail);
				break;
			case 'inline-group':
				content = this.#renderInlineGroup(detail);
				break;
			case 'inv_available':
				content = this.#renderInventoryAvailable(detail);
				break;
			case 'inv_short':
			case 'inv_long':
				content = this.#renderInventoryMessage(detail);
				break;
			case 'price':
				content = this.#renderPrice(detail);
				break;
			case 'product-charges':
				content = this.#renderProductCharges(detail);
				break;
			case 'quantity-in-basket':
				content = this.#renderQuantityInBasket(detail);
				break;
			case 'quantity-input':
				content = this.#renderQuantityInput(detail);
				break;
			case 'review-form':
				content = this.#renderRatingForm(detail);
				break;
			case 'review-summary':
				content = this.#renderRatingSummary(detail);
				break;
			case 'reviews':
				content = this.#renderRatingReviews(detail);
				break;
			case 'side-by-side-group':
				content = this.#renderSideBySideGroup(detail);
				break;
			case 'tab-group':
				content = this.#renderTabGroup(detail);
				break;
			case 'vertical-group':
				content = this.#renderVerticalGroup(detail);
				break;
			case 'volume-pricing-table':
				content = this.#renderVolumePricingTable(detail);
				break;
			case 'weight':
				content = this.#renderWeight(detail);
				break;
			default:
				content = this.#renderCoreDetail(detail);
				break;
		}

		if (MMX.valueIsEmpty(content)) {
			type += ' empty';
		}

		return /*html*/`
			<div
				id="${MMX.encodeEntities(detail._detailSelector)}"
				part="detail ${MMX.encodeEntities(type)}"
				style="${MMX.encodeEntities(this.#getDetailStyles(detail))}"
			>
				${content}
			</div>
		`;
	}

	#getDetailStyles(detail = {}) {
		return MMX.objectToInlineStyles(this.#getDetailStyleObject(detail));
	}

	#getDetailStyleObject(detail = {}) {
		const borderWidth = MMX.objectToCssShorthand(detail.container_styles?.border_width, {key: 'border_%side%_width'});

		return {
			flexBasis: MMX.coerceString(detail?.flex_basis?.value, {suffix: '%'}),
			margin: MMX.objectToCssShorthand(detail.container_styles?.margin),
			padding: MMX.objectToCssShorthand(detail.container_styles?.padding),
			backgroundColor: MMX.coerceString(detail.container_styles?.background_color?.value),
			borderRadius: MMX.objectToCssShorthand(detail.container_styles?.border_radius, {key: 'border_%corner%_radius'}),
			borderColor: MMX.coerceString(detail.container_styles?.border_color?.value),
			boxShadow: MMX.boxShadowObjectToCssValue(detail.container_styles?.box_shadow),
			borderStyle: borderWidth ? 'solid' : undefined,
			borderWidth
		};
	}

	#updateDetailsOfType(type = '') {
		this.#getDetailsByType(type).forEach(detail => {
			const element = this.shadowRoot.querySelector(`#${detail._detailSelector}`);
			this.#replaceElementWithContent(element, this.#renderDetail(detail));
		});

		this.debouncedDispatchContentUpdated();
	}

	#replaceElementWithContent(element = {}, content = '') {
		const newElement = document.createElement('div');
		newElement.innerHTML = content;

		element?.replaceWith?.(...newElement.childNodes);
	}

	// Render: Attributes
	#renderedAttributes = false;
	#renderAttributes(detail = {}) {
		if (!this.#willRenderAttributes(detail)) {
			return '';
		}

		this.#renderedAttributes = true;
		return /*html*/`
			<mmx-product-machine
				part="attributes-product-machine"
				exportparts="product-content: attributes-product-machine-content, product-attributes: attributes-product-machine-attributes, product-attribute: attributes-product-machine-attribute"
				data-init="script"
				data-show-product-images="false"
			>
				<script type="application/json">
					${MMX.scriptSafeJSONStringify(this.#getProductMachineConfig())}
				</script>
			</mmx-product-machine>
		`;
	}

	#attributesProductMachine() {
		return this.shadowRoot.querySelector('[part~="attributes"] mmx-product-machine');
	}

	#getProductMachineConfig() {
		const attributesDetail = this.#flatDetails.find(detail => detail?.type?.value === 'attributes');

		return {
			advanced: {
				product: {
					button: {
						settings: { enabled: false }
					},
					code: { value: false },
					sku: { value: false },
					discount: { value: true },
					multiple_images: { value: false }
				},
				attribute_settings: attributesDetail?.attribute_settings,
				attribute_messages: {
					invalid_msg: {
						source: attributesDetail?.attribute_messages?.invalid_msg?.source,
						value: attributesDetail?.attribute_messages?.invalid_msg?.value
					},
					missing_text_msg: {
						source: attributesDetail?.attribute_messages?.missing_text_msg?.source,
						value: attributesDetail?.attribute_messages?.missing_text_msg?.value
					},
					missing_radio_msg: {
						source: attributesDetail?.attribute_messages?.missing_radio_msg?.source,
						value: attributesDetail?.attribute_messages?.missing_radio_msg?.value
					}
				}
			},
			product: {
				product: {
					_isPreloaded: true,
					product: this.#product,
					product_code: this.#product.code
				}
			}
		};
	}

	#getGapStylesObject(detail = {}) {
		return {
			gap: MMX.coerceString(detail?.gap?.value, {suffix: 'px'})
		};
	}

	// Render: Side By Side Group
	#renderSideBySideGroup(detail = {}) {
		return /*html*/`
			${MMX.renderBreakpointStyle({
				selector: `#${detail._detailSelector} > div`,
				breakpoint: detail?.vertical_breakpoint,
				match: {
					flexDirection: 'column'
				}
			})}
			<div
				part="detail-content detail-content__${MMX.encodeEntities(detail.type.value)}"
				style="${MMX.encodeEntities(MMX.objectToInlineStyles(this.#getGapStylesObject(detail)))}"
			>
				${this.#renderDetails(detail.details?.children)}
			</div>
		`;
	}

	// Render: Inline Group
	#renderInlineGroup(detail = {}) {
		return /*html*/`
			<div
				part="detail-content detail-content__${MMX.encodeEntities(detail.type.value)}"
				style="${MMX.encodeEntities(MMX.objectToInlineStyles(this.#getGapStylesObject(detail)))}"
			>
				${this.#renderDetails(detail.details?.children)}
			</div>
		`;
	}

	// Render: Vertical Group
	#renderVerticalGroup(detail = {}) {
		const styles = this.#getGapStylesObject(detail);
		let readMore = '';
		let maxHeightClass = '';

		if (detail?.max_height_settings?.settings?.enabled) {
			maxHeightClass = 'has-read-more';

			styles.maxHeight = `${MMX.coerceNumber(detail?.max_height_settings?.amount?.value, 10)}vh`;

			detail.max_height_settings.read_more ??= {};
			detail.max_height_settings.read_more.value = MMX.valueIsEmpty(detail.max_height_settings.read_more.value) ? 'Read More' : detail.max_height_settings.read_more.value;
			readMore = this.renderButtonProperty(detail.max_height_settings.read_more, {
				defaultStyle: 'display-link',
				className: 'read-more-button'
			});
		}

		return /*html*/`
			<div
				part="detail-content detail-content__${MMX.encodeEntities(detail.type.value)}"
				style="${MMX.encodeEntities(MMX.objectToInlineStyles(styles))}"
				class="${MMX.encodeEntities(maxHeightClass)}"
			>
				${this.#renderDetails(detail.details?.children)}
			</div>
			${readMore}
		`;
	}

	#initializeReadMore() {
		this.#readMoreButtons().forEach(button => {
			const container = button.previousElementSibling;

			if (container.offsetHeight === container.scrollHeight) {
				this.#openReadMore(button);
			} else {
				button.addEventListener('click', () => {
					this.#onReadMoreButtonClick(button);
				});
			}
		});
	}

	#readMoreButtons() {
		return this.shadowRoot.querySelectorAll('.read-more-button');
	}

	#onReadMoreButtonClick(button) {
		this.#openReadMore(button);
	}

	#openReadMore(button) {
		const container = button.previousElementSibling;
		container.style.maxHeight = null;
		container.classList.remove('has-read-more');
		button.remove();
	}

	// Render: Accordion Group
	#renderAccordionGroup(detail = {}) {
		var border_styles;

		if (MMX.arrayIsEmpty(detail.details?.children)) {
			return '';
		}

		const theme_available = detail?.accordion_settings?.heading?.typography_theme?.theme_available ?? false;
		const border_enabled = detail?.accordion_settings?.border?.settings?.enabled ?? false;

		if (!border_enabled) {
			border_styles =  '';
		}
		else {
			border_styles = /*html*/`
				--mmx-accordion__border-width-amount: ${MMX.encodeEntities(MMX.coerceNumber(detail?.accordion_settings?.border?.width?.value))};
				--mmx-accordion__border-radius-amount: ${MMX.encodeEntities(MMX.coerceNumber(detail?.accordion_settings?.border?.radius?.value))};
				--mmx-accordion__border-color: ${MMX.encodeEntities(MMX.coerceString(detail?.accordion_settings?.border?.color?.value, {fallback: 'transparent' }))};
			`;
		}

		return /*html*/`
			<div
				part="detail-content detail-content__${MMX.encodeEntities(detail.type.value)}"
			>
				<mmx-accordion
					part="accordion"
					data-border-location="${MMX.encodeEntities(MMX.coerceString(!border_enabled ? 'none' : (detail?.accordion_settings?.border?.location?.value ?? '')))}"
					data-icon-location="${MMX.encodeEntities(MMX.coerceString(detail?.accordion_settings?.icon?.location?.value))}"
					style="
						--mmx-accordion__spacing: ${MMX.encodeEntities(MMX.coerceNumber(detail?.accordion_settings?.accordion?.spacing?.value))}rem;
						${border_styles}
					"
				>
					${detail.details.children.map(child => {
						return /*html*/`
							<details
								part="accordion-details"
								slot="details"
								class="mmx-accordion__details"
							>
								<summary
									part="accordion-heading"
									class="mmx-accordion__heading"
								>
									${this.#renderAccordionGroupIcons(detail)}
									<mmx-text
										part="accordion-heading-text"
										class="mmx-accordion__heading-text"
										data-theme="${MMX.encodeEntities(theme_available)}"
										data-theme-class="${MMX.encodeEntities(detail?.accordion_settings?.heading?.typography_theme?.classname ?? '')}"
										data-tag="${MMX.encodeEntities(MMX.coerceString(detail?.accordion_settings?.heading?.tag?.value))}"
										data-chars-per-line="none"
									>
										${this.renderThemeStylesheetTemplate(theme_available)}
										${child.name?.value}
									</mmx-text>
								</summary>
								<div
									part="accordion-content"
									class="mmx-accordion__content"
								>
									${this.#renderDetail(child)}
								</div>
							</details>
						`;
					}).join('')}
				</mmx-accordion>
			</div>
		`;
	}

	#renderAccordionGroupIcons(detail = {}) {
		let closedIcon;
		let openIcon;

		switch (detail?.accordion_settings?.icon?.set?.value) {
			case 'chevrons':
				closedIcon = 'chevron-down';
				openIcon = 'chevron-up';
				break;
			case 'triangles':
				closedIcon = 'triangle-down';
				openIcon = 'triangle-up';
				break;
			case 'plus_minus':
				closedIcon = 'add';
				openIcon = 'subtract';
				break;
			default:
				break;
		}

		if (detail?.accordion_settings?.icon?.location?.value === 'none') {
			return '';
		}
		else if (!closedIcon && !openIcon) {
			return '';
		}

		return /*html*/`
			<mmx-icon
				class="mmx-accordion__heading-icon-closed"
				data-color="${MMX.encodeEntities(MMX.coerceString(detail?.accordion_settings?.heading?.font_color?.value))}"
				data-name="${MMX.encodeEntities(closedIcon)}"
			></mmx-icon>
			<mmx-icon
				class="mmx-accordion__heading-icon-open"
				data-color="${MMX.encodeEntities(MMX.coerceString(detail?.accordion_settings?.heading?.font_color?.value))}"
				data-name="${MMX.encodeEntities(openIcon)}"
			></mmx-icon>
		`;
	}

	// Render: Tab Group
	#renderTabGroup(detail = {}) {
		if (MMX.arrayIsEmpty(detail.details?.children)) {
			return '';
		}

		const theme_available = detail?.tab_settings?.typography_theme?.theme_available ?? false;

		return /*html*/`
			<div
				part="detail-content detail-content__${MMX.encodeEntities(detail.type.value)}"
			>
				<mmx-tabs part="tabs">
					${detail.details.children.map(child => {
						if (!this.#willRenderDetail(child)) {
							return '';
						}

						return /*html*/`
							<mmx-tab part="tab">
								<mmx-text
									part="tab-text"
									data-theme="${MMX.encodeEntities(theme_available)}"
									data-theme-class="${MMX.encodeEntities(detail?.tab_settings?.typography_theme?.classname ?? '')}"
									data-tag="${MMX.encodeEntities(MMX.coerceString(detail?.tab_settings?.tag?.value))}"
									data-chars-per-line="none"
								>
									${this.renderThemeStylesheetTemplate(theme_available)}
									${child.name?.value}
								</mmx-text>
							</mmx-tab>
							<mmx-tab-panel part="tab-panel">
								${this.#renderDetail(child)}
							</mmx-tab-panel>
						`;
					}).join('')}
				</mmx-tabs>
			</div>
		`;
	}

	// Render: Core Detail
	#renderCoreDetail(detail = {}) {
		const type = detail?.type?.value;

		return this.#renderTextDetail({
			value: this.#product?.[type],
			detail
		});
	}

	// Render: Text Detail
	#renderTextDetail({value, detail, source = ''} = {}) {
		const prefix = detail?.prefix?.value;
		const suffix = detail?.suffix?.value;

		if (MMX.valueIsEmpty(value)) {
			return '';
		}

		const theme_available = detail?.text_styles?.typography_theme?.theme_available ?? false;

		return /*html*/`
			<mmx-text
				part="text"
				data-theme="${MMX.encodeEntities(theme_available)}"
				data-theme-class="${MMX.encodeEntities(detail?.text_styles?.typography_theme?.classname ?? '')}"
				data-align="${MMX.encodeEntities(detail?.text_styles?.text_align?.value)}"
				data-chars-per-line="none"
				data-source="${MMX.encodeEntities(source)}"
			>
				${this.renderThemeStylesheetTemplate(theme_available)}
				${this.#renderProductDetailSpan('prefix', prefix)}
				${value}
				${this.#renderProductDetailSpan('suffix', suffix)}
			</mmx-text>
		`;
	}

	#renderProductDetailSpan(type, value) {
		if (MMX.valueIsEmpty(value)) {
			return '';
		}

		return /*html*/`
			<span part="detail-${MMX.encodeEntities(type)}">
				${MMX.encodeEntities(value)}
			</span>
		`;
	}

	// Render: Button
	#renderButton(detail = {}) {
		const type = detail?.type?.value;
		let text = '';
		let prop = {};
		let disabled = '';
		let actionUrl = '';
		let successMessage = '';
		let errorMessage = '';
		let successBadgeClass = '';
		let errorBadgeClass = '';

		if (type === 'add-to-cart-button') {
			prop = detail.add_to_cart_button;
			text = MMX.valueIsEmpty(prop?.value) ? 'Add to Cart' : prop.value;
			actionUrl = detail?.global_minibasket_url?.url ?? '';
			successMessage = detail?.add_to_cart_messages?.success_message?.value;
			errorMessage = detail?.add_to_cart_messages?.error_message?.value;
			successBadgeClass = this.#getBadgeThemeClass(detail?.add_to_cart_messages?.success_message);
			errorBadgeClass = this.#getBadgeThemeClass(detail?.add_to_cart_messages?.error_message);
			if (this.#productIsOutOfStock()) {
				disabled = 'disabled';
			}
		} else if (type === 'add-to-wishlist-button') {
			prop = detail.add_to_wishlist_button;
			text = MMX.valueIsEmpty(prop?.value) ? 'Add to Wishlist' : prop.value;
			actionUrl = detail?.atwl_url?.url ?? '';
		}

		const theme_available = prop?.textsettings?.fields?.normal?.button_theme?.theme_available || false;

		const waitlistHtml = (type === 'add-to-cart-button' && MMX.isTruthy(this.data?.server?.enable_waitlist) && detail?.waitlist_settings?.settings?.enabled)
			? /*html*/`
				<mmx-product-waitlist data-init="script">
					<script type="application/json">
						${MMX.scriptSafeJSONStringify({
							product: { code: this.#product.code, variant_id: this.#variantId },
							out_of_stock: this.#productIsOutOfStock(),
							settings: detail?.waitlist_settings
						})}
					</script>
					${this.renderThemeStylesheetTemplate(true)}
				</mmx-product-waitlist>`
			: '';

		const waitlistActive = waitlistHtml !== '';
		const buttonHidden = waitlistActive && this.#productIsOutOfStock() ? 'hidden' : '';

		if (waitlistActive) {
			disabled = '';
		}

		return /*html*/`
			<div part="button-wrapper" ${buttonHidden}>
				<mmx-button
					part="button"
					exportparts="button: button-wrapper"
					data-theme="${theme_available}"
					data-theme-class="${MMX.encodeEntities(prop?.textsettings?.fields?.normal?.button_theme?.classname ?? '')}"
					data-width="${!theme_available ? 'full' : MMX.encodeEntities(prop?.textsettings?.fields?.normal?.button_width?.value ?? 'full')}"
					data-action-url="${MMX.encodeEntities(actionUrl)}"
					data-success-message="${MMX.encodeEntities(successMessage)}"
					data-error-message="${MMX.encodeEntities(errorMessage)}"
					data-success-badge-class="${MMX.encodeEntities(successBadgeClass)}"
					data-error-badge-class="${MMX.encodeEntities(errorBadgeClass)}"
					${disabled}
				>
					${this.renderThemeStylesheetTemplate(theme_available)}
					${MMX.encodeEntities(text)}
				</mmx-button>
			</div>${waitlistHtml}`;
	}

	#onEnablePurchaseButtons() {
		this.#elementsThatCanBeDisabled().forEach(element => {
			element.disabled = false;
		});

		this.#syncWaitlist();
	}

	#onDisablePurchaseButtons() {
		this.#elementsThatCanBeDisabled().forEach(element => {
			element.disabled = true;
		});

		this.#syncWaitlist();

		// Update inventory message details
		requestAnimationFrame(() => {
			this.#updateDetailsOfType('inv_short');
			this.#updateDetailsOfType('inv_long');
		});
	}

	#syncWaitlist({outOfStock = this.#productIsOutOfStock(), variantId = this.#variantId} = {}) {
		this.shadowRoot.querySelectorAll('[part~="add-to-cart-button"]').forEach(detailEl => {
			const waitlist = detailEl.querySelector('mmx-product-waitlist');

			if (!waitlist) {
				return;
			}

			waitlist.setOutOfStock?.(outOfStock);
			waitlist.setVariantId?.(variantId);

			const buttonWrapper = detailEl.querySelector('[part~="button-wrapper"]');

			if (buttonWrapper) {
				buttonWrapper.hidden = outOfStock;
			}
		});
	}

	#elementsThatCanBeDisabled() {
		return [...this.#addToCartButtons(), this.#quantityInput()].filter(element => element instanceof HTMLElement);
	}

	// Add to Cart
	#listenForAddToCart() {
		Array.from(this.#addToCartButtons()).forEach(button => {
			button.addEventListener('click', () => {
				this.#onAddToCartButtonClick(button);
			});
		});
	}

	#addToCartButtons() {
		return this.shadowRoot.querySelectorAll('[part~="add-to-cart-button"] [part~="button"]');
	}

	#onAddToCartButtonClick(button) {
		const productMachine = this.#attributesProductMachine();
		const insertParams = productMachine?.getRuntimeBasketItemInsertParams?.() ?? {};

		if (productMachine && !productMachine?.reportFormValidity?.()) {
			return;
		}

		button.disabled = true;
		this.#removeRuntimeBasketItemInsertMessage(button);

		MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Runtime_BasketItem_Insert',
				Product_Code: this.#product.code,
				...insertParams,
				Quantity: this.#getQuantity()
			}
		})
		.then(() => {
			this.#afterRuntimeBasketItemInsert({button, productMachine});
		})
		.catch(response => {
			this.#runtimeBasketItemInsertFailed({button, response});
		})
		.finally(() => {
			button.disabled = false;
		});
	}

	#runtimeBasketItemInsertFailed({button = {}, response = {}} = {}) {
		this.#showRuntimeBasketItemInsertMessage({
			button,
			style: 'warning',
			badgeClass: button?.dataset?.errorBadgeClass,
			text: response?.error_message ?? (button?.dataset?.errorMessage || 'There was a problem adding the product to the basket.')
		});
	}

	#showRuntimeBasketItemInsertMessage({button, style = 'info', text = '', badgeClass = ''} = {}) {
		this.#removeRuntimeBasketItemInsertMessage(button);

		button.insertAdjacentHTML('afterend', this.#renderMessage({
			autoRemove: 5000,
			part: 'add-to-cart-message',
			style,
			text,
			badgeTheme: {
				theme_available: !MMX.valueIsEmpty(badgeClass),
				classname: badgeClass
			}
		}));
	}

	// Theme badge class of a text property's badge field, or empty when the theme badge isn't in use
	#getBadgeThemeClass(property = {}) {
		const badgeTheme = property?.textsettings?.fields?.normal?.badge_theme;

		return MMX.isTruthy(badgeTheme?.theme_available) ? (badgeTheme?.classname ?? '') : '';
	}

	#removeRuntimeBasketItemInsertMessage(button) {
		if (button?.nextElementSibling?.part?.contains?.('add-to-cart-message')) {
			button.nextElementSibling.remove();
		}
	}

	#afterRuntimeBasketItemInsert({button, productMachine} = {}) {
		this.#showRuntimeBasketItemInsertMessage({
			button,
			style: 'success',
			badgeClass: button?.dataset?.successBadgeClass,
			text: button?.dataset?.successMessage || 'Product added to basket!'
		});
		this.#loadMiniBasket(button);
		this.#dispatchGtmEvent('add_to_cart');
		productMachine?.initializeAttributeMachine?.();
	}

	#loadMiniBasket(button) {
		const location = new URL(button?.dataset?.actionUrl || this.getPropValue('global-minibasket-url'), document.baseURI);

		MMX.fetchQueue.request(location, {
			headers: {
				'Cache-Control': 'no-store',
				'X-Miva-Partial-Render': 'global_minibasket'
			}
		})
		.then(async response => await response.text())
		.then(content => {
			this.#dispatchMiniBasketUpdated(content);
		});
	}

	#dispatchMiniBasketUpdated(content) {
		document.dispatchEvent(new CustomEvent('global_minibasket:updated', {
			bubbles: true,
			composed: true,
			detail: {
				openMenu: true,
				content
			}
		}));
	}

	// Add to Wishlist
	#listenForAddToWishlist() {
		Array.from(this.#addToWishlistButtons()).forEach(button => {
			button.addEventListener('click', (e) => {
				this.#onAddToWishlistButtonClick({button, e});
			});
		});
	}

	#addToWishlistButtons() {
		return this.shadowRoot.querySelectorAll('[part~="add-to-wishlist-button"] [part~="button"]');
	}

	#onAddToWishlistButtonClick({button} = {}) {
		const productMachine = this.#attributesProductMachine();

		if (productMachine && !productMachine?.reportFormValidity?.()) {
			return;
		}

		this.#dispatchGtmEvent('add_to_wishlist');
		this.#goToAtwlUrl(button);
	}

	#goToAtwlUrl(button) {
		const atwlUrl = new URL(button?.dataset?.actionUrl || this.getPropValue('atwl-url'), document.baseURI);

		Object.entries(this.#getAdprObject()).forEach(([name, value]) => {
			if (name === 'Action') {
				value = 'ATWL';
			}

			atwlUrl.searchParams.append(name, value);
		});

		MMX.setWindowLocation(atwlUrl);
	}

	// Attribute Machine
	#listenForAttributeMachine() {
		Array.from(this.#productMachines()).forEach(productMachine => {
			productMachine.addEventListener('pricing_update', (e) => {
				this.#onPricingUpdate(e);
			});

			productMachine.addEventListener('enable_purchase_buttons', (e) => {
				this.#onEnablePurchaseButtons(e);
			});

			productMachine.addEventListener('disable_purchase_buttons', (e) => {
				this.#onDisablePurchaseButtons(e);
			});

			productMachine.addEventListener('variant_changed', (e) => {
				this.#onVariantChanged(e);
			});

			productMachine.addEventListener('price_changed', (e) => {
				this.#onPriceChanged(e);
			});
		});
	}

	#productMachines() {
		return this.shadowRoot.querySelectorAll('mmx-product-machine');
	}

	#onVariantChanged(e) {
		const variantId = MMX.coerceNumber(e.detail?.productData?.variant_id);

		if (this.#variantId === variantId) {
			return;
		}

		this.#variantId = variantId;
		this.#loadImages();
		this.#loadVolumePricingTable();
		this.#loadAdvancedData();
		this.#loadFitments();
		this.#updateUrl();
		this.#syncWaitlist();
		this.#dispatchVariantChanged(e);
	}

	#dispatchVariantChanged(e) {
		this.dispatchEvent(new CustomEvent('variant_changed', {
			detail: e?.detail
		}));
	}

	#onPriceChanged(e) {
		this.#dispatchPriceChanged(e);
	}

	#onPricingUpdate(e) {
		this.#setPricingData(e?.detail?.data);
		this.#updateDetailsOfType('price');
		this.#updateDetailsOfType('discounts');
		this.#updateDetailsOfType('inv_available');
		this.#updateDetailsOfType('inv_short');
		this.#updateDetailsOfType('inv_long');
		this.#updateDetailsOfType('product-charges');
		this.#syncWaitlist();
		this.#updateJsonLd();
		this.#updateFormInputs();
		this.#debouncedDispatchGtmViewItemOnce();
	}

	#setPricingData(data = {}) {
		this.#product.discounts = Array.isArray(data?.discounts) ? data.discounts : [];

		if (data?.have_price) {
			this.#product.retail = data?.retail;
			this.#product.formatted_retail = data?.formatted_retail;
			this.#product.base_price = data?.base_price;
			this.#product.formatted_base_price = data?.formatted_base_price;
			this.#product.price = data?.price;
			this.#product.formatted_price = data?.formatted_price;
			this.#product.sale_price = data?.price;
			this.#product.formatted_sale_price = data?.formatted_price;
		}

		if (data.variant) {
			this.#product.inv_active = data?.variant?.inv_active;
			this.#product.inv_available = data?.variant?.inv_available;
			this.#product.inv_instock = data?.variant?.inv_instock;
			this.#product.inv_level = data?.variant?.inv_level;
			this.#product.inv_long = data?.variant?.inv_long;
			this.#product.inv_short = data?.variant?.inv_short;
		}
	}

	#dispatchPriceChanged(e) {
		this.dispatchEvent(new CustomEvent('price_changed', {
			detail: e?.detail
		}));
	}

	// Images
	#loadImages() {
		const filtersMap = this.#getDetailsFiltersMap();
		const imageSizes = Array.from(filtersMap.images);

		MMX.Runtime_JSON_API_Call({
			params: {
				function:	'Runtime_ProductImageList_Load_Product_Variant',
				Product_Code: this.#product.code,
				Variant_ID: this.#variantId,
				Image_Sizes: imageSizes
			}
		})
		.then(response => {
			this.#setImages(response.data, imageSizes);
			this.#updateImages();
		})
		.catch(response => {});
	}

	#setImages(images = [], imageSizes = []) {
		images = Array.isArray(images) ? images : [];
		imageSizes = Array.isArray(imageSizes) ? imageSizes : [];

		this.#images = images.map(image => {
			const sizes = {};

			imageSizes.forEach((imageSize, index) => {
				sizes[imageSize] = {
					url: image?.image_data?.at?.(index)
				};
			});

			return {
				code: image?.type_code,
				sizes
			};
		});
	}

	#updateImages() {
		const imageGalleries = this.#imageGalleries();
		imageGalleries.forEach(imageGallery => {
			imageGallery.setImages(this.#images);
		});
	}

	#imageGalleries() {
		return this.shadowRoot.querySelectorAll('[part~="images"] mmx-image-gallery');
	}

	// Render: Combination Facet Fitment
	#renderFitmentList(detail = {}) {
		const facetCode = detail?.fitment_list_settings?.facet_code?.value;

		if (typeof facetCode === 'undefined') {
			return '';
		}

		return /*html*/`
			<mmx-product-fitment-list data-init="script">
				<script type="application/json">
					${MMX.scriptSafeJSONStringify({
						fitment_data: this.#product?.CustomField_Values?.combofacets?.[`${facetCode}_fitment_list`],
						settings: {
							facet_code: {
								value: facetCode
							},
							breakpoint: detail?.fitment_list_settings?.breakpoint
						},
						advanced: {
							message_badges: detail?.fitment_list_settings?.message_badges,
							show_empty_results: {
								value: true
							}
						},
						table_styles: detail?.fitment_list_table_styles
					})}
				</script>
				${this.renderThemeStylesheetTemplate(true)}
			</mmx-product-fitment-list>
		`;
	}

	// Render: Combination Facet Fitment
	#defaultFitmentMessages = {
		universal: 'This universal product works for your fitment',
		exact: 'This product works for your fitment',
		partial: 'This product may work for your fitment',
		none: 'This product does not work for your fitment'
	};

	#renderFitment(detail = {}) {
		const facetCode = detail?.fitment_settings?.facet_code?.value;
		const fitment = this.#product?.CustomField_Values?.combofacets?.[`${facetCode}_fit`];
		const text = detail.fitment_settings?.messages?.[`${fitment}_message`]?.value || this.#defaultFitmentMessages?.[fitment];

		if (typeof facetCode === 'undefined' || typeof fitment === 'undefined' || typeof text === 'undefined' || fitment === 'unknown') {
			return '';
		}

		let style = detail.fitment_settings?.messages?.[`${fitment}_message`]?.textsettings?.fields?.normal?.message_style?.value || 'auto';

		if (style === 'auto') {
			if (fitment === 'universal') {
				style = 'info';
			}
			else if (fitment === 'exact') {
				style = 'success';
			}
			else if (fitment === 'partial') {
				style = 'warning';
			}
			else if (fitment === 'none') {
				style = 'error';
			}
		}

		return this.#renderMessage({
			text,
			style,
			variant: detail.fitment_settings?.message_styles?.variant?.value,
			size: detail.fitment_settings?.message_styles?.size?.value,
			display: detail.fitment_settings?.message_styles?.display?.value,
			part: `${facetCode} ${fitment}`,
			badgeTheme: detail.fitment_settings?.messages?.[`${fitment}_message`]?.textsettings?.fields?.normal?.badge_theme
		});
	}

	#loadFitments() {
		const facetCodes = this.#getFitmentFacetCodes();
		const requests = Array.from(facetCodes).map(facetCode => {
			return this.#loadFitmentVariant(facetCode);
		});

		Promise.all(requests)
			.then(() => {
				this.#updateDetailsOfType('fitment');
			});
	}

	#getFitmentFacetCodes() {
		const fitmentDetails = this.#getDetailsByType('fitment');

		return fitmentDetails.reduce((facetCodes, fitmentDetail) => {
			const facetCode = fitmentDetail?.fitment_settings?.facet_code?.value;

			if (MMX.valueIsEmpty(facetCode)) {
				return facetCodes;
			}

			return facetCodes.add(facetCode);
		}, new Set());
	}

	#loadFitmentVariant(facetCode) {
		return MMX.Runtime_JSON_API_Call({
			params: {
				function: 'Module',
				Module_Code: 'combofacets',
				Module_Function: 'Runtime_Fitment_Load_Product_Variant',
				CombinationFacet_Code: facetCode,
				Product_Code: this.getPropValue('product-code'),
				Variant_ID: this.#variantId
			}
		})
		.then(response => {
			this.#product.CustomField_Values.combofacets[`${facetCode}_fit`] = response.data.fit;
		})
		.catch(response => {});
	}

	// Render: Custom Text
	#renderCustomText(detail = {}) {
		const value = detail?.custom_text?.source === 'markdown' ? detail?.custom_text?.value : MMX.encodeEntities(detail?.custom_text?.value);
		const source = detail?.custom_text?.source;

		return this.#renderTextDetail({value, detail, source});
	}

	// Render: Custom Field
	#renderCustomField(detail = {}) {
		const customField = detail?.customfield?.value;
		const value = MMX.getCustomFieldValueFromRecord(customField, this.#product);

		if (MMX.valueIsEmpty(value)) {
			return '';
		}

		return this.#renderTextDetail({
			value,
			detail
		});
	}

	// Render: Discounts
	#renderDiscounts(detail) {
		if (MMX.arrayIsEmpty(this.#product.discounts)) {
			return '';
		}

		return this.#product.discounts.map(discount => {
			return this.#renderDiscount({discount, detail});
		}).join('');
	}

	#renderDiscount({discount = {}, detail = {}} = {}) {
		if (typeof discount?.descrip !== 'string') {
			return '';
		}

		const theme_available = detail?.text_styles?.typography_theme?.theme_available ?? false;

		return /*html*/`
			<mmx-text
				part="discount"
				data-theme="${MMX.encodeEntities(theme_available)}"
				data-theme-class="${MMX.encodeEntities(detail?.text_styles?.typography_theme?.classname ?? '')}"
				data-align="${MMX.encodeEntities(detail?.text_styles?.text_align?.value)}"
			>
				${this.renderThemeStylesheetTemplate(theme_available)}
				${discount.descrip}: ${discount.formatted_discount}
			</mmx-text>
		`;
	}

	// Render: Fragment
	#renderFragmentDetail(detail = {}) {
    	const fragmentCode = detail?.fragment?.value;
		const fragmentContent = this.renderProductFragment({
			product: this.#product,
			fragmentCode
		});

		if (MMX.valueIsEmpty(fragmentContent)) {
			return '';
		}

		const theme_available = detail?.text_styles?.typography_theme?.theme_available ?? false;

		return /*html*/`
			<mmx-text
				part="fragment__${MMX.encodeEntities(fragmentCode)}"
				data-hide-on-empty="false"
				data-spacing="none"
				data-theme="${MMX.encodeEntities(theme_available)}"
				data-theme-class="${MMX.encodeEntities(detail?.text_styles?.typography_theme?.classname ?? '')}"
				data-align="${MMX.encodeEntities(detail?.text_styles?.text_align?.value)}"
			>
				${this.renderThemeStylesheetTemplate(theme_available)}
				${fragmentContent}
			</mmx-text>
		`;
	}

	// Render: Images
	#renderImages(detail = {}) {
		return /*html*/`
			<mmx-image-gallery data-init="script">
				<script type="application/json">
					${MMX.scriptSafeJSONStringify({
						images: this.#product.images,
						label: this.#product.name,
						settings: detail.image_settings
					})}
				</script>
			</mmx-image-gallery>
		`;
	}

	// Render: Inventory Available
	#renderInventoryAvailable(detail = {}) {
		if (!this.#product?.inv_active) {
			return '';
		}

		return this.#renderTextDetail({
			value: this.#product?.inv_available,
			detail
		});
	}

	// Render: Inventory Message
	#renderInventoryMessage(detail = {}) {
		const text = this.#getInventoryMessageText(detail);
		const style = this.#getInventoryMessageStyle(detail);
		const variant = detail?.message_styles?.variant?.value;
		const size = detail?.message_styles?.size?.value;
		const display = detail?.message_styles?.display?.value;
		const part = this.#product?.inv_active ? `inventory-message ${this.#product.inv_level}` : 'inventory-message';

		if (MMX.valueIsEmpty(text)) {
			return '';
		}

		return this.#renderMessage({
			part,
			style,
			variant,
			size,
			display,
			text,
			badgeTheme: detail?.message_styles?.[`badge_theme_${this.#getInventoryMessageLevel(detail)}`]
		});
	}

	#getInventoryMessageLevel(detail = {}) {
		if (MMX.valueIsEmpty(this.#product?.[detail?.type?.value])) {
			return 'invalid';
		}

		return this.#product?.inv_level;
	}

	#getInventoryMessageStyle(detail = {}) {
		let style = detail?.message_styles?.style?.value || 'auto';

		if (style === 'auto') {
			if (this.#product.inv_level === 'in') {
				style = 'success';
			}
			else if (this.#product.inv_level === 'low') {
				style = 'warning';
			}
			else if (this.#product.inv_level === 'out') {
				style = 'error';
			} else {
				style = 'info';
			}
		}

		return style;
	}

	#getInventoryMessageText(detail = {}) {
		const inventoryMessage = this.#product?.[detail?.type?.value];
		const attributeMachineMessage = this.#attributesProductMachine()?.inventoryMessageHtml ?? '';

		if (MMX.valueIsEmpty(inventoryMessage)) {
			return MMX.isTruthy(detail?.messages_to_display?.invalid?.value) ? attributeMachineMessage : '';
		}

		if (this.#product?.inv_active) {
			return MMX.isTruthy(detail?.messages_to_display?.[this.#product?.inv_level]?.value) ? inventoryMessage : '';
		}

		return '';
	}

	// Render: Message
	#renderMessage({part, style, variant, size, display, text, autoRemove, badgeTheme = {}} = {}) {
		const tag = style === 'none' ? 'div': 'mmx-message';
		const theme_available = MMX.isTruthy(badgeTheme?.theme_available);

		return /*html*/`
			<${tag}
				part="${MMX.encodeEntities(part)}"
				data-style="${MMX.encodeEntities(style)}"
				data-variant="${MMX.encodeEntities(variant)}"
				data-size="${MMX.encodeEntities(size)}"
				data-display="${MMX.encodeEntities(display)}"
				data-auto-remove="${MMX.encodeEntities(autoRemove)}"
				data-theme="${MMX.encodeEntities(theme_available)}"
				data-theme-class="${MMX.encodeEntities(badgeTheme?.classname ?? '')}"
			>
				${this.renderThemeStylesheetTemplate(theme_available)}
				${text}
			</${tag}>
		`;
	}

	// Render: Price
	#renderPrice(detail = {}) {
		const displayType = detail?.price?.value ?? 'sale';
		const salePrice = this.#product.formatted_sale_price ?? this.#product.formatted_price;
		const priceIsDiscounted = salePrice !== this.#product.formatted_retail;
		let displayPrice = salePrice;

		if (displayType === 'base') {
			displayPrice = this.#product.formatted_base_price;
		}
		else if (displayType === 'retail') {
			displayPrice = this.#product.formatted_retail;
		}

		if (!priceIsDiscounted && ['retail', 'base'].includes(displayType)) {
			return '';
		}

		const theme_available = detail?.text_styles?.typography_theme?.theme_available ?? false;

		return /*html*/`
			<mmx-text
				part="price-${MMX.encodeEntities(displayType)} ${displayType === 'sale' && priceIsDiscounted ? 'price-sale--discounted' : ''}"
				data-theme="${MMX.encodeEntities(theme_available)}"
				data-theme-class="${MMX.encodeEntities(detail?.text_styles?.typography_theme?.classname ?? '')}"
				data-align="${MMX.encodeEntities(detail?.text_styles?.text_align?.value)}"
			>
				${this.renderThemeStylesheetTemplate(theme_available)}
				${this.#renderProductDetailSpan('prefix', detail?.prefix?.value)}
				<span part="price-amount">${displayPrice}</span>
			</mmx-text>
		`;
	}

	// Render: Product Charges
	#renderProductCharges(detail = {}) {
		const totals = {};
		const charges = Array.isArray(this.data?.server?.productcharges?.chargetypes) ? this.data.server.productcharges.chargetypes : [];

		totals.charges = MMX.coerceNumber(this.data?.server?.productcharges?.totals?.charges);
		totals.productCharges = this.#product.price + totals.charges;
		totals.productChargesOriginal = this.#product.base_price + totals.charges;

		const width = detail?.product_charges_table_width?.value === 'narrow' ? 'narrow' : 'full';

		return /*html*/`
				<div part="product-charges__group product-charges__group--${width}">
					${this.#renderProductChargesBaseProduct(totals)}
					<div part="product-charges__list">
						${this.#renderProductChargesDiscounts(detail)}
					</div>
					<div part="product-charges__list">
						${charges.map(charge => {
							return this.#renderProductCharge({charge, detail});
						}).join('')}
						${this.#renderProductChargesSubtotal(totals)}
					</div>
				</div>
		`;
	}

	#renderProductChargesBaseProduct(totals = {}) {
		if (!totals?.charges) {
			return '';
		}

		return /*html*/`
			<div part="product-charges__list">
				<div part="product-charges__charge">
					<div part="product-charges__name">
						Base Product
					</div>
					<div part="product-charges__amount">
						${this.#product.formatted_base_price}
					</div>
				</div>
			</div>
		`;
	}

	#renderProductCharge({charge = {}, detail = {}} = {}) {
		return /*html*/`
			<div part="product-charges__charge">
				<div part="product-charges__name">
					${charge.name} ${this.#renderProductChargeDescrip({charge, detail})}
				</div>
				<div part="product-charges__amount">
					+${charge.formatted_price}
				</div>
			</div>
		`;
	}

	#renderProductChargeDescrip({charge = {}, detail = {}} = {}) {
		if (MMX.valueIsEmpty(charge?.descrip)) {
			return '';
		}

		return /*html*/`
			<mmx-dialog part="product-charges__charge-dialog-dialog" data-max-width="40vw">
				<mmx-icon part="product-charges__charge-dialog-trigger" slot="trigger" title="View Charge Description">info</mmx-icon>
				<mmx-text part="product-charges__charge-dialog-header" slot="header" data-style="title-3">${charge.name}</mmx-text>
				<div part="product-charges__charge-dialog-content"  slot="content">
					${this.renderContentIntoLightDomSlot({
						slotName: `charge-descrip-${charge.id}`,
						content: charge.descrip
					})}
				</div>
			</mmx-dialog>
		`;
	}

	#renderProductChargesDiscounts(detail = {}) {
		if (MMX.arrayIsEmpty(this.#product.discounts)) {
			return '';
		}

		return this.#product.discounts.map(discount => {
			return this.#renderProductChargesDiscount({discount, detail});
		}).join('');
	}

	#renderProductChargesDiscount({discount = {}, detail = {}} = {}) {
		if (typeof discount?.descrip !== 'string') {
			return '';
		}

		return /*html*/`
			<div part="product-charges__charge product-charges__discount">
				<div part="product-charges__name">
					${discount.descrip}
				</div>
				<div part="product-charges__amount">
					-${discount.formatted_discount}
				</div>
			</div>
		`;
	}

	#renderProductChargesSubtotal(totals = {}) {
		if (!totals?.charges) {
			return '';
		}

		return /*html*/`
			<div part="product-charges__charge product-charges__subtotal">
				<div part="product-charges__name">
					Subtotal Due Today
				</div>
				<div part="product-charges__amount">
					${!(totals.productChargesOriginal > totals.productCharges) ? '' : /*html*/`
						<s part="product-charges__amount-original">${MMCurrencyFormatter(totals.productChargesOriginal)}</s>
					`}
					<span part="product-charges__amount-total">
						${MMCurrencyFormatter(totals.productCharges)}
					</span>
				</div>
			</div>
		`;
	}

	// Render: Quantity In Basket
	#renderQuantityInBasket(detail = {}) {
		return this.#renderTextDetail({
			value: this.#product?.quantity,
			detail
		});
	}

	// Render: Quantity Input
	#renderedQuantity = false;
	#renderQuantityInput(detail = {}) {
		const disabled = this.#productIsOutOfStock() ? 'disabled' : '';
		const quantity = this.#defaultQuantity();

		if (!this.#willRenderQuantityInput(detail)) {
			return '';
		}

		this.#renderedQuantity = true;

		return /*html*/`
			<mmx-form-input-quantity
				part="form-input-quantity"
				data-name="Quantity"
				data-size="${MMX.encodeEntities(detail?.quantity_input_size?.value)}"
				data-value="${MMX.encodeEntities(quantity)}"
				data-min="${MMX.encodeEntities(this.#minQuantity())}"
				data-max="${MMX.encodeEntities(this.#maxQuantity())}"
				${disabled}
			>
			</mmx-form-input-quantity>
		`;
	}

	#quantityInput() {
		return this.shadowRoot.querySelector('[part~="quantity-input"] mmx-form-input-quantity');
	}

	#getQuantity() {
		return this.#clampQuantity(MMX.coerceNumber(this.#quantityInput()?.valueAsNumber, this.#defaultQuantity()));
	}

	#defaultQuantity() {
		return this.#clampQuantity(MMX.coerceNumber(this.#getRequestParam('Quantity'), this.#minQuantity()));
	}

	#listenForQuantityInput() {
		this.#quantityInput()?.addEventListener('input', () => {
			this.#onQuantityChange();
		});
	}

	#onQuantityChange() {
		this.#updateFormInputs();
	}

	// Render: Rating Form
	#renderRatingForm(detail = {}) {
		if (!this.#willRenderRatingForm(detail)) {
			return '';
		}

		return /*html*/`
			<mmx-rating-form data-init="script">
				<script type="application/json">
					${MMX.scriptSafeJSONStringify({
						product: {
							code: this.#product?.code
						},
						moduleSettings: this.data?.server?.tgreviews,
						flexSettings: detail?.review_form_settings
					})}
				</script>
				${this.renderThemeStylesheetTemplate(true)}
				<slot name="recaptcha" slot="recaptcha"></slot>
				<slot name="review-form-fragment" slot="review-form-fragment"></slot>
			</mmx-rating-form>
		`;
	}

	#listenForReviewAdded() {
		this.shadowRoot.querySelectorAll('mmx-rating-form').forEach((form) => {
			form.addEventListener('review:added', () => this.#onReviewAdded());
		});
	}

	#onReviewAdded() {
		this.shadowRoot.querySelector('mmx-rating-reviews')?.reload?.();
	}

	// Render: Rating Reviews
	#renderRatingReviews(detail = {}) {
		if (!this.#willRenderRatingReviews(detail)) {
			return '';
		}

		return /*html*/`
			<mmx-rating-reviews data-init="script">
				<script type="application/json">
					${MMX.scriptSafeJSONStringify({
						product: this.#product,
						moduleSettings: this.data?.server?.tgreviews,
						flexSettings: detail?.review_list_settings
					})}
				</script>
				${this.renderThemeStylesheetTemplate(true)}
			</mmx-rating-reviews>
		`;
	}

	// Render: Rating Summary
	#renderRatingSummary(detail = {}) {
		if (!this.#willRenderRatingSummary(detail)) {
			return '';
		}

		const settings = detail?.rating_settings;
		const rating = MMX.getCustomFieldValueFromRecord(settings?.rating_custom_field?.value, this.#product);
		const count = MMX.coerceNumber(MMX.getCustomFieldValueFromRecord(settings?.count_custom_field?.value, this.#product));
		const textAlign = settings?.align?.value;

		return /*html*/`
			<div
				part="rating-summary"
				${textAlign ? `style="text-align: ${MMX.encodeEntities(textAlign)};"` : ''}
			>
				<mmx-rating
					data-rating="${MMX.encodeEntities(rating)}"
					data-max-rating="${MMX.encodeEntities(settings?.max_rating?.value ?? 5)}"
					data-icon-set="${MMX.encodeEntities(settings?.icon?.value ?? 'star')}"
					data-active-color="${MMX.encodeEntities(settings?.active_color?.value ?? '')}"
					data-inactive-color="${MMX.encodeEntities(settings?.inactive_color?.value ?? '')}"
				></mmx-rating>
				${this.#renderRatingSummaryCount(count, settings)}
				${this.#renderRatingSummaryWriteReview(settings)}
			</div>
		`;
	}

	#renderRatingSummaryCount(count, settings) {
		if (count <= 0) {
			return '';
		}

		const countText = `${count} ${MMX.pluralize('Review', count)}`;

		if (!this.#hasReviewsDetail()) {
			return /*html*/`<span part="rating-summary-count">${MMX.encodeEntities(countText)}</span>`;
		}

		return this.#renderRatingSummaryLinkButton(settings, {
			part: 'rating-summary-count rating-summary-count-button',
			content: MMX.encodeEntities(countText)
		});
	}

	#renderRatingSummaryLinkButton(settings, {part = '', content = ''} = {}) {
		const buttonTheme = settings?.link_button_theme;
		const theme_available = buttonTheme?.theme_available ?? false;

		return /*html*/`
			<mmx-button
				part="${part}"
				data-type="button"
				data-theme="${theme_available}"
				data-theme-class="${MMX.encodeEntities(buttonTheme?.classname ?? '')}"
				data-style="${theme_available ? '' : 'secondary-link'}"
				data-size="${theme_available ? '' : 's'}"
			>
				${this.renderThemeStylesheetTemplate(theme_available)}
				${content}
			</mmx-button>
		`;
	}

	#hasReviewsDetail() {
		return !MMX.arrayIsEmpty(this.#getDetailsByType('reviews'));
	}

	#renderRatingSummaryWriteReview(settings) {
		if (!this.#hasReviewFormDetail()) {
			return '';
		}

		return this.#renderRatingSummaryLinkButton(settings, {
			part: 'rating-summary-write-review',
			content: 'Write a Review'
		});
	}

	#hasReviewFormDetail() {
		return !MMX.arrayIsEmpty(this.#getDetailsByType('review-form'));
	}

	#listenForRatingSummaryReveal() {
		this.shadowRoot.querySelectorAll('[part~="rating-summary-count-button"]').forEach(button => {
			button.addEventListener('click', () => {
				this.revealDetail('reviews');
			});
		});

		this.shadowRoot.querySelectorAll('[part~="rating-summary-write-review"]').forEach(button => {
			button.addEventListener('click', () => {
				this.#openReviewForm();
			});
		});
	}

	#openReviewForm() {
		this.revealDetail('review-form');

		requestAnimationFrame(() => {
			this.shadowRoot.querySelector('mmx-rating-form')?.openDialog?.();
		});
	}

	// Reveal Detail
	revealDetail(detailType) {
		const detail = this.#getDetailsByType(detailType).at(0);
		const element = detail ? this.shadowRoot.querySelector(`#${detail._detailSelector}`) : null;

		if (!element) {
			return;
		}

		this.#revealDetailContainers(element);

		requestAnimationFrame(() => {
			element.scrollIntoView({behavior: 'smooth', block: 'start'});
			element.setAttribute('tabindex', '-1');
			element.focus({preventScroll: true});
		});
	}

	#revealDetailContainers(element) {
		let container = MMX.closestElement('mmx-accordion, mmx-tabs', element);

		while (container) {
			container.revealElement?.(element);
			element = container;
			container = MMX.closestElement('mmx-accordion, mmx-tabs', container.parentElement);
		}
	}

	// Render: Weight
	#renderWeight(detail = {}) {
		return this.#renderTextDetail({
			value: this.#product?.formatted_weight,
			detail
		});
	}

	// Reveal Element
	revealElement(element) {
		this.#imageGalleries().forEach(imageGallery => {
			imageGallery.closeCloseup();
		});

		if (element?.part?.contains?.('closeup')) {
			const imageGallery = element.getRootNode().host;
			imageGallery.openCloseup({
				focus: false
			});
		}
	}

	// Volume Pricing Table
	#loadVolumePricingTable() {
		this.#volumePricing = [];

		const hasVolumePricingDetails = this.#getDetailsByType('volume-pricing-table').length > 0;

		if (!hasVolumePricingDetails) {
			return;
		}

		MMX.Runtime_JSON_API_Call({
			params: {
				function: 'Module',
				Module_Code: 'discount_volume',
				Module_Function: 'Runtime_VolumePricing_Load_Product_Variant',
				Product_Code: this.getPropValue('product-code'),
				Variant_ID: this.#variantId
			}
		})
		.then(response => {
			this.#volumePricing = response.data;
			this.#updateDetailsOfType('volume-pricing-table');
		})
		.catch(response => {});
	}

	#renderVolumePricingTable(detail = {}) {
		const volumePricing = this.#getVolumePricingWithinQuantityLimits();

		if (MMX.arrayIsEmpty(volumePricing)) {
			return '';
		}

		detail.volume_pricing_table_settings ??= {};
		detail.volume_pricing_table_settings.quantity ??= {};
		detail.volume_pricing_table_settings.price ??= {};

		if (MMX.valueIsEmpty(detail.volume_pricing_table_settings.quantity.value)) {
			detail.volume_pricing_table_settings.quantity.value = 'Quantity';
		}

		if (MMX.valueIsEmpty(detail.volume_pricing_table_settings.price.value)) {
			detail.volume_pricing_table_settings.price.value = 'Price';
		}

		return /*html*/`
			<table part="volume-pricing-table-table">
				<thead part="volume-pricing-table-thead">
					<tr part="volume-pricing-table-tr">
						<th part="volume-pricing-table-th">
							${this.renderTextProperty(detail?.volume_pricing_table_settings?.quantity, {
								prefix: 'quantity_',
								defaultStyle: 'subheading-s'
							})}
						</th>
						<th part="volume-pricing-table-th">
							${this.renderTextProperty(detail?.volume_pricing_table_settings?.price, {
								prefix: 'price_',
								defaultStyle: 'subheading-s'
							})}
						</th>
					</tr>
				</thead>
				<tbody part="volume-pricing-table-tbody">
					${volumePricing.map(pricing => {
						return this.#renderVolumePricingRow({pricing, detail});
					}).join('')}
				</tbody>
			</table>
		`;
	}

	#getVolumePricingWithinQuantityLimits() {
		if (MMX.arrayIsEmpty(this.#volumePricing)) {
			return [];
		}

		const minQuantity = this.#minQuantity();
		const maxQuantity = this.#maxQuantity();
		const maxLimit = maxQuantity ?? Infinity;

		return this.#volumePricing.flatMap(pricing => {
			const low = MMX.coerceNumber(pricing?.low);
			const high = MMX.coerceNumber(pricing?.high);
			const isOpenEnded = high === 0; // e.g. "50+"

			const isBelowMin = !isOpenEnded && high < minQuantity;
			const isAboveMax = low > maxLimit;

			if (isBelowMin || isAboveMax) {
				return [];
			}

			return {
				...pricing,
				low: Math.max(low, minQuantity),
				high: isOpenEnded ? (maxQuantity ?? 0) : Math.min(high, maxLimit)
			};
		});
	}

	#renderVolumePricingRow({pricing = {}, detail = {}} = {}) {
		let quantity = '';

		if (pricing.low === pricing.high) {
			quantity = pricing.low;
		}
		else if (pricing.high) {
			quantity = pricing.low + ' - ' + pricing.high;
		}
		else {
			quantity = pricing.low + '+';
		}

		return /*html*/`
			<tr part="volume-pricing-table-tr">
				<td part="volume-pricing-table-td">
					${MMX.encodeEntities(quantity)}
				</td>
				<td part="volume-pricing-table-td">
					${pricing.formatted_price}
				</td>
			</tr>
		`;
	}

	// Advanced Data
	#advancedDataFragmentCode() {
		return this.data?.advanced?.data_fragment?.value;
	}

	#hasAdvancedDataFragment() {
		return !MMX.valueIsEmpty(this.#advancedDataFragmentCode());
	}

	#setAdvancedData(product = {}) {
		this.#advancedData = {};

		if (!this.#hasAdvancedDataFragment() || MMX.valueIsEmpty(product?.code)) {
			return;
		}

		const fragmentCode = this.#advancedDataFragmentCode();
		const data = this.#parseAdvancedData(product?.fragments?.[fragmentCode]);

		if (data === undefined) {
			// Surface a misconfigured store fragment without breaking the render
			// eslint-disable-next-line no-console
			console.warn(`mmx-product-details: Advanced Data Fragment "${fragmentCode}" did not output a JSON object. It has been ignored.`);
			return;
		}

		this.#advancedData = data;
	}

	#parseAdvancedData(content = '') {
		try {
			const data = JSON.parse(content);

			return MMX.variableType(data) === 'object' ? data : undefined;
		}
		catch {
			return undefined;
		}
	}

	#loadAdvancedData() {
		if (!this.#hasAdvancedDataFragment()) {
			return;
		}

		MMX.Runtime_JSON_API_Call({
			params: {
				Function: 'Runtime_ProductList_Load_Query',
				Filter: [
					...this.#getSearchFilters(),
					...this.#getVariantIdFilters(this.#variantId || ''),
					{
						name: 'fragments',
						value: [this.#advancedDataFragmentCode()]
					},
					...this.#getCacheKeysFilters()
				],
				Count: 1,
				Variant_ID: this.#variantId
			}
		})
		.then(response => {
			this.#setAdvancedData(response.data?.data?.at?.(0));
			this.#applyQuantityLimits();
		})
		.catch(response => {});
	}

	// Advanced Data: Quantity Limits
	#quantityLimits() {
		return this.#advancedData?.quantity_limits ?? {};
	}

	#minQuantity() {
		return Math.max(1, MMX.coerceNumber(this.#quantityLimits().min, 1));
	}

	#maxQuantity() {
		const maxQuantity = MMX.coerceNumber(this.#quantityLimits().max);

		return maxQuantity >= this.#minQuantity() ? maxQuantity : undefined;
	}

	#clampQuantity(quantity = 1) {
		const maxQuantity = this.#maxQuantity();
		const atLeastMin = Math.max(this.#minQuantity(), quantity);

		return maxQuantity === undefined ? atLeastMin : Math.min(maxQuantity, atLeastMin);
	}

	#applyQuantityLimits() {
		const quantityInput = this.#quantityInput();

		if (quantityInput) {
			MMX.setElementAttributes(quantityInput, {
				'data-min': this.#minQuantity(),
				'data-max': this.#maxQuantity(),
				'data-value': this.#getQuantity()
			});
		}

		this.#updateDetailsOfType('volume-pricing-table');
		this.#updateFormInputs();
	}

	// JSON+LD
	#structuredDataMode() {
		return this.data?.advanced?.structured_data?.mode?.value ?? 'auto';
	}

	#structuredDataFragmentCode() {
		return this.data?.advanced?.structured_data?.fragment?.value;
	}

	#updateJsonLd() {
		switch (this.#structuredDataMode()) {
			case 'none':
				return;
			case 'fragment':
				this.#updateJsonLdFromFragment();
				return;
			default:
				this.#jsonLd().textContent = MMX.scriptSafeJSONStringify(this.#getJsonLdData());
		}
	}

	#updateJsonLdFromFragment() {
		const fragmentContent = this.#product?.fragments?.[this.#structuredDataFragmentCode()]?.trim?.();

		// Keep the server-rendered schema until the JSON API returns the fragment
		if (MMX.valueIsEmpty(fragmentContent)) {
			return;
		}

		this.#jsonLd().textContent = fragmentContent;
	}

	#jsonLd() {
		return this.querySelector(':scope > script[type="application/ld+json"]') ?? this.#createJsonLd();
	}

	#createJsonLd() {
		const jsonLd = MMX.createElement({
			type: 'script',
			attributes: {
				type: 'application/ld+json',
				class: 'mmx-skip-mutation'
			}
		});

		return this.appendChild(jsonLd);
	}

	#getJsonLdData() {
		const name = this.#product?.name;
		const description = this.#product?.descrip;
		const sku = MMX.valueIsEmpty(this.#product?.sku) ? this.#product?.code : this.#product?.sku;
		const storeName = this.getPropValue('store-name');
		const brand = this.#product?.CustomField_Values?.customfields?.brand || storeName;

		let availability = '';

		switch (this.#product?.inv_level) {
			case 'low':
				availability = 'https://schema.org/LimitedAvailability';
				break;
			case 'out':
				availability = 'https://schema.org/OutOfStock';
				break;
			case 'in':
			default:
				availability = 'https://schema.org/InStock';
				break;
		}

		const data = {
			'@type': 'Product',
			name,
			description,
			sku,
			mpn: sku,
			image: this.#product?.images?.at(0)?.sizes?.original?.url,
			category: this.#product?.category?.name,
			offers: {
				'@type': 'Offer',
				url: this.#product?.url,
				name,
				description,
				sku,
				seller: storeName,
				itemCondition: 'https://schema.org/NewCondition',
				price: this.#product?.sale_price,
				availability,
				priceCurrency: 'USD'
			}
		};

		if (!MMX.valueIsEmpty(brand)) {
			data.brand = {
				'@type': 'Brand',
				name: brand
			};
		}

		return data;
	}

	// Form Inputs
	#updateFormInputs() {
		const adprObject = this.#getAdprObject();
		const content = this.#objectToHiddenInputs(adprObject);

		this.renderContentIntoLightDomSlot({
			slotName: 'adpr-params',
			content
		});
	}

	#getAdprObject() {
		const adprData = {};
		const productMachineFormData = this.#attributesProductMachine()?.formData;

		if (productMachineFormData) {
			for (const [key, value] of productMachineFormData.entries()) {
				adprData[key] = value;
			}
		}

		adprData.Action = 'ADPR';
		adprData.Product_Code = this.#product.code;
		adprData.Quantity = this.#getQuantity();

		return adprData;
	}

	#objectToHiddenInputs(obj = {}) {
		return Object.entries(obj).map(([key, value]) => {
			return this.#renderHiddenInput(key, value);
		}).join('');
	}

	#renderHiddenInput(key, value) {
		return /*html*/`
			<input type="hidden" name="${MMX.encodeEntities(key)}" value="${MMX.encodeEntities(value)}" />
		`;
	}

	// URL Methods
	#getUrl() {
		return new URL(window.location.href);
	}

	#getRequestParam(param) {
		const lowerParam = param.toLowerCase();

		if (this.data?.server) {
			for (const key of Object.keys(this.data.server)) {
				if (key.toLowerCase() === lowerParam) {
					return this.data.server[key];
				}
			}
		}

		for (const [key, value] of this.#getUrl().searchParams.entries()) {
			if (key.toLowerCase() === lowerParam) {
				return value;
			}
		}

		return undefined;
	}

	#updateUrl() {
		if (MMX.isFalsy(this.data?.advanced?.update_url_with_variant_id?.value)) {
			return;
		}

		const url = this.#getUrl();

		for (const key of url.searchParams.keys()) {
			if (key.toLowerCase() === 'variant_id') {
				url.searchParams.delete(key);
			}
		}

		if (this.#variantId > 0) {
			url.searchParams.set('Variant_ID', this.#variantId);
		}

		window.history.replaceState(null, '', url);
	}

	// GTM/GA4 Events
	#dispatchGtmEvent(event = '') {
		const product = structuredClone(this.#product);
		product.quantity = this.#getQuantity();
		product.item_variant = this.#getGtmVariant();
		product.item_brand = this.#product?.CustomField_Values?.customfields?.brand;
		product.item_category = this.#product?.category?.name;

		this.dispatchEvent(new CustomEvent('track_mmx_event', {
			bubbles: true,
			composed: true,
			detail: {
				event,
				element: this,
				products: [product]
			}
		}));
	}

	#dispatchedViewItem = false;
	#dispatchGtmViewItemOnce() {
		if (this.#dispatchedViewItem) {
			return;
		}

		this.#dispatchedViewItem = true;
		this.#dispatchGtmEvent('view_item');
	}

	#debouncedDispatchGtmViewItemOnce = MMX.debounce(() => {
		this.#dispatchGtmViewItemOnce();
	}, 500);

	#getGtmVariant() {
		const variant = [];
		const productMachine = this.#attributesProductMachine();

		this.#getFlatProductAttributes().forEach((attribute, index) => {
			const value = productMachine.formData.get(`Product_Attributes[${index + 1}]:value`);
			if (value) {
				if (attribute.type === 'checkbox') {
					variant.push(`${attribute.code}`);
				}
				else {
					variant.push(`${attribute.code}: ${value}`);
				}
			}
		});

		const subscriptionTerm = productMachine?.selectedSubscriptionTerm?.descrip;
		if (subscriptionTerm) {
			variant.push(subscriptionTerm);
		}

		return variant.join(', ');
	}
};

if (!customElements.get('mmx-product-details')) {
	customElements.define('mmx-product-details', MMX_ProductDetails);
}

/**
 * MMX / PRODUCT MACHINE
 */

window.MMX_ProductMachine ??= class MMX_ProductMachine extends MMX_FeaturedProduct {
	constructor() {
		super();
	}

	initializeAttributeMachine_OverwriteOnPriceChanged(attributeMachine) {
		const productMachine = this;

		const methods = ['Pricing_Update', 'Disable_Purchase_Buttons', 'Enable_Purchase_Buttons'];

		methods.forEach(method => {
			const backup = `_${method}`;
			attributeMachine[backup] = attributeMachine[method];
			attributeMachine[method] = function (...args) {
				const eventName = method.toLowerCase();

				this[backup](...args);

				productMachine.dispatchEvent(new CustomEvent(eventName, {
					bubbles: true,
					composed: true,
					detail: {
						data: args.at(0),
						args
					}
				}));
			};
		});
	}
};

if (!customElements.get('mmx-product-machine')) {
	customElements.define('mmx-product-machine', MMX_ProductMachine);
}

/* mmx-bundle-component: mmx-product-list */
/**
 * MMX / PRODUCT LIST
 */
window.MMX_ProductList ??= class MMX_ProductList extends MMX_Element {

	static get props() {
		return {
			'product-set': {
				options: [
					'auto',
					'all',
					'category',
					'merchandising',
					'related',
					'search'
				],
				default: 'auto'
			},
			'category-code': {
				allowAny: true
			},
			'product-code': {
				allowAny: true
			},
			'merchandisingshowcase-code': {
				allowAny: true
			},
			'merchandisingshowcase-context-product-id': {
				allowAny: true
			},
			'merchandisingshowcase-context-category-id': {
				allowAny: true
			},
			'search': {
				allowAny: true
			},
			'structured-data-mode': {
				options: [
					'auto',
					'fragment',
					'none'
				],
				default: 'auto'
			},
			'structured-data-fragment': {
				allowAny: true
			},
			'per-page': {
				allowAny: true,
				isNumeric: true,
				default: 24
			},
			'show-pagination': {
				isBoolean: true,
				default: true
			},
			'pagination-page-numbers': {
				options: [
					'dropdown',
					'links',
					'none'
				],
				default: 'links'
			},
			'pagination-page-link-count': {
				allowAny: true,
				isNumeric: true,
				default: 7
			},
			'pagination-next-previous': {
				options: [
					'arrows',
					'text',
					'none'
				],
				default: 'arrows'
			},
			'pagination-previous-text': {
				allowAny: true
			},
			'pagination-next-text': {
				allowAny: true
			},
			'sort-by': {
				allowAny: true,
				default: 'disp_order',
			},
			'offset': {
				allowAny: true,
				isNumeric: true,
				default: 0
			},
			'submit-method': {
				options: [
					'replace',
					'reload'
				],
				default: 'replace'
			},
			'columns': {
				allowAny: true,
				default: '2,3,4'
			},
			'product-fallback-image': {
				allowAny: true
			},
			'adpr-url': {
				allowAny: true,
				default:  MMX.longMerchantUrl({Screen: 'BASK'})
			},
			'atwl-url': {
				allowAny: true,
				default:  MMX.longMerchantUrl({Screen: 'WISH'})
			},
			'show-facets': {
				isBoolean: true,
				default: true
			},
			'show-per-page': {
				isBoolean: true,
				default: true
			},
			'show-sort-by': {
				isBoolean: true,
				default: true
			},
			'expanded-facets': {
				options: [
					'expand_all',
					'expand_first_number',
					'collapse_all'
				],
				default: 'expand_all'
			},
			'expanded-facet-count': {
				allowAny: true,
				isNumeric: true,
				default: null
			},
			'show-facet-value-counts': {
				isBoolean: true,
				default: true
			},
			'show-rating-facets': {
				isBoolean: true,
				default: false
			},
			'rating-facet-suffix': {
				allowAny: true,
				default: ''
			},
			'rating-facet-icon-set': {
				options: [
					'star',
					'heart'
				],
				default: 'star'
			},
			'rating-facet-active-color': {
				allowAny: true
			},
			'rating-facet-inactive-color': {
				allowAny: true
			},
			'facets-title': {
				allowAny: true
			},
			'facets-title-theme': {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'facets-title-theme-class': {
				allowAny: true,
				default: ''
			},
			'facets-title-style': {
				allowAny: true,
				default: 'title-4'
			},
			'facets-title-styles': {
				allowAny: true,
				default: ''
			},
			'facets-width': {
				allowAny: true,
				isNumeric: true,
				default: 20
			},
			'facet-theme': {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'facet-theme-class': {
				allowAny: true,
				default: ''
			},
			'facet-style': {
				allowAny: true,
				default: 'subheading-s'
			},
			'facet-styles': {
				allowAny: true,
				default: ''
			},
			'show-details': {
				isBoolean: true,
				default: true
			},
			'show-detail-products' : {
				isBoolean: true,
				default: true
			},
			'show-detail-page' : {
				isBoolean: true,
				default: false
			},
			'show-detail-search' : {
				isBoolean: true,
				default: true
			},
			'product-show-image': {
				isBoolean: true,
				default: true
			},
			'product-image-type': {
				allowAny: true,
				default: 'main'
			},
			'product-image-dimensions': {
				allowAny: true,
				default: '350x350'
			},
			'product-image-fit': {
				allowAny: true,
				options: [
					'cover',
					'contain',
					'fill',
					'none',
					'scale-down'
				],
				default: 'contain'
			},
			'param-prefix': {
				allowAny: true
			},
			'empty-results-message': {
				allowAny: true
			},
			'empty-results-message-source': {
				allowAny: true
			},
			'show-empty-results' : {
				isBoolean: true,
				default: true
			},
			'show-category-tree': {
				isBoolean: true,
				default: false
			},
			'display-show-more-links': {
				isBoolean: true,
				default: true
			},
			'show-more-threshold': {
				allowAny: true,
				isNumeric: true,
				default: 8
			},
			'show-more-text': {
				allowAny: true
			},
			'show-less-text': {
				allowAny: true
			},
			'hide-facets-on-desktop': {
				isBoolean: true,
				default: false
			},
			'show-facets-prefix': {
				allowAny: true,
				default: 'Show'
			},
			'hide-facets-prefix': {
				allowAny: true,
				default: 'Hide'
			}
		};
	}

	styleResourceCodes = ['mmx-base', 'mmx-forms', 'mmx-accordion', 'mmx-text', 'mmx-product-list'];
	renderUniquely = true;
	lifecycleReady = false;

	#products = [];
	#facets = [];
	#facetsOpened = false;
	#appliedFacetValueCount = 0;
	#card = {};
	#pagination = {};
	#sortByOptions = [];
	#perPageOptions = [];
	#searchOrigin = 'Runtime API';
	#searchType = 'system';
	#searchIndex = '';
	#commonParamsToExclude = ['Store_Code', 'Screen', 'Action', 'Per_Page', 'Sort_By', 'Offset', 'Search'];
	#paramPrefix;
	#desktopBreakpoint = window.matchMedia('(min-width: 60em)');
	#errorMessage;
	#debounceDelay = 500;

	constructor() {
		super();
		this.makeComponent();
		this.#bindComponentEvents();
	}

	// MMX_Element Render Life Cycle
	render() {
		if (!this.#shouldRender()) {
			return '';
		}

		let showFacets = this.getPropValue('show-facets');

		if (this.getPropValue('hide-facets-on-desktop')) {
			showFacets = this.#facetsOpened;
		}

		return /*html*/`
			<div
				part="wrapper"
				class="
					mmx-product-list
					has-facets--${MMX.encodeEntities(showFacets)}
					has-per-page--${MMX.encodeEntities(this.getPropValue('show-per-page'))}
					has-sort-by--${MMX.encodeEntities(this.getPropValue('show-sort-by'))}
					has-details--${MMX.encodeEntities(this.getPropValue('show-details'))}
					hide-facets-on-desktop--${MMX.encodeEntities(this.getPropValue('hide-facets-on-desktop'))}
				"
			>
				<div part="title" class="mmx-product-list__title">
					<slot name="title"></slot>
				</div>
				${this.#renderCategoryCarousel()}
				${this.#renderMain()}
				<div part="loading-overlay" class="mmx-product-list__loading-overlay"></div>
			</div>
		`;
	}

	#shouldRender() {
		if (this.#products.length) {
			return true;
		}

		return this.getPropValue('show-empty-results');
	}

	styles() {
		const columns = this.#getColumns();
		const facetsWidth = this.getPropValue('facets-width');
		const productsWidth = 100 - facetsWidth;

		return /*css*/`
			:host {
				--mmx-product-list__columns--mobile: ${columns.mobile};
				--mmx-product-list__columns--tablet: ${columns.tablet};
				--mmx-product-list__columns--desktop: ${columns.desktop};
				--mmx-product-list__facets-width: ${facetsWidth}fr ${productsWidth}fr;
			}
		`;
	}

	// Data Methods
	onDataChange() {
		this.#card = this.data.card;
		this.#sortByOptions = Array.from(this.data?.list?.sort_by?.options?.children ?? []);
		this.#perPageOptions = Array.from(this.data?.list?.per_page?.options?.children ?? []);
		this.#searchOrigin = this.data?.advanced?.search?.origin?.value ?? 'Runtime API';
		this.#searchType = this.data?.advanced?.search?.type?.value ?? 'system';
		this.#searchIndex = this.data?.advanced?.search?.index?.value ?? '';
		this.#facetsOpened = false;

		MMX.setElementAttributes(this, {
			'data-product-set': this.data?.list?.products?.product_set?.value,
			'data-category-code': this.data?.list?.products?.category?.category_code,
			'data-product-code': this.data?.list?.products?.product?.product_code,
			'data-merchandisingshowcase-code': this.data?.list?.products?.showcase?.code ?? this.data?.list?.products?.prompt?.code,
			'data-merchandisingshowcase-context-product-id': this.data?.list?.products?.showcase?.context?.product_id ?? this.data?.list?.products?.prompt?.context?.product_id,
			'data-merchandisingshowcase-context-category-id': this.data?.list?.products?.showcase?.context?.category_id ?? this.data?.list?.products?.prompt?.context?.category_id,
			'data-search': this.data?.server?.search,
			'data-show-sort-by': this.#sortByOptions.length > 0,
			'data-sort-by': MMX.concatenateSortBy(this.data?.list?.sort_by?.default?.value, this.data?.list?.sort_by?.default_customfield?.value),
			'data-show-per-page': this.#perPageOptions.length > 0,
			'data-per-page': this.data?.list?.per_page?.default?.value,
			'data-submit-method': this.data?.advanced?.submit_method?.value,
			'data-show-facets': this.data?.list?.facets?.settings?.enabled ?? false,
			'data-show-facet-value-counts': MMX.isTruthy(this.data?.list?.facets?.show_value_counts?.value),
			'data-show-rating-facets': this.data?.list?.facets?.rating_facets?.settings?.enabled ?? false,
			'data-rating-facet-suffix': this.data?.list?.facets?.rating_facets?.suffix?.value,
			'data-rating-facet-icon-set': this.data?.list?.facets?.rating_facets?.icon?.value,
			'data-rating-facet-active-color': this.data?.list?.facets?.rating_facets?.active_color?.value,
			'data-rating-facet-inactive-color': this.data?.list?.facets?.rating_facets?.inactive_color?.value,
			'data-show-pagination': this.data?.list?.pagination?.settings?.enabled ?? false,
			'data-pagination-page-numbers': this.data?.list?.pagination?.page_numbers?.value,
			'data-pagination-page-link-count': this.data?.list?.pagination?.page_link_count?.value,
			'data-pagination-next-previous': this.data?.list?.pagination?.next_previous?.value,
			'data-pagination-next-text': this.data?.list?.pagination?.next_text?.value,
			'data-pagination-previous-text': this.data?.list?.pagination?.previous_text?.value,
			'data-facets-title': this.data?.list?.facets?.title?.value,
			'data-facets-title-theme': this.data?.list?.facets?.title?.textsettings?.fields?.normal?.typography_theme?.theme_available,
			'data-facets-title-theme-class': this.data?.list?.facets?.title?.textsettings?.fields?.normal?.typography_theme?.classname,
			'data-facets-title-style': this.data?.list?.facets?.title?.textsettings?.fields?.normal?.title_style?.value,
			'data-facets-title-styles': this.data?.list?.facets?.title?.textsettings?.styles?.normal,
			'data-facets-width': this.data?.list?.facets?.width?.value,
			'data-facet-theme': this.data?.list?.facets?.facet_styles?.typography_theme?.theme_available,
			'data-facet-theme-class': this.data?.list?.facets?.facet_styles?.typography_theme?.classname,
			'data-facet-style': this.data?.list?.facets?.facet_styles?.facet_style?.value,
			'data-facet-styles': this.getStylesFromGroup(this.data?.list?.facets?.facet_styles),
			'data-columns': [
				MMX.coerceNumber(this.data?.list?.columns?.mobile?.value, 2),
				MMX.coerceNumber(this.data?.list?.columns?.tablet?.value, 3),
				MMX.coerceNumber(this.data?.list?.columns?.desktop?.value, 4)
			].join(','),
			'data-structured-data-mode': this.data?.advanced?.structured_data?.mode?.value,
			'data-structured-data-fragment': this.data?.advanced?.structured_data?.fragment?.value,
			'data-expanded-facets': this.data?.list?.facets?.expanded_facets?.value,
			'data-expanded-facet-count': this.data?.list?.facets?.expanded_facet_count?.value,
			'data-show-details': this.data?.list?.details?.settings?.enabled ?? false,
			'data-show-detail-products': MMX.isTruthy(this.data?.list?.details?.show_total_products?.value),
			'data-show-detail-page': this.data?.list?.details?.show_current_page?.value,
			'data-show-detail-search': MMX.isTruthy(this.data?.list?.details?.show_search_term?.value),
			'data-product-show-image': this.data?.card?.image?.settings?.enabled ?? false,
			'data-product-image-type': this.data?.card?.image?.type?.value,
			'data-product-image-dimensions': this.data?.card?.image?.dimensions?.value,
			'data-product-image-fit': this.data?.card?.image?.fit?.value,
			'data-product-fallback-image': this.data?.fallback_product_image,
			'data-param-prefix': this.data?.advanced?.param_prefix?.value,
			'data-empty-results-message': this.data?.advanced?.empty_results_message?.value,
			'data-empty-results-message-source': this.data?.advanced?.empty_results_message?.source,
			'data-show-empty-results': MMX.isTruthy(this.data?.advanced?.show_empty_results?.value),
			'data-show-category-tree': this.data?.list?.facets?.show_category_tree?.value,
			'data-display-show-more-links': MMX.isTruthy(this.data?.list?.facets?.display_show_more_links?.value),
			'data-show-more-threshold': this.data?.list?.facets?.show_more_threshold?.value,
			'data-show-more-text': this.data?.list?.facets?.show_more_text?.value,
			'data-show-less-text': this.data?.list?.facets?.show_less_text?.value,
			'data-hide-facets-on-desktop': this.data?.list?.facets?.hide_facets_on_desktop?.value,
			'data-show-facets-prefix': this.data?.list?.facets?.show_facets_prefix?.value,
			'data-hide-facets-prefix': this.data?.list?.facets?.hide_facets_prefix?.value,
			'data-add-to-wishlist-settings-provider': this.#addToWishlistEnabled() ? true : undefined
		});

		this.#setParamPrefix();
		this.#loadProducts();
	}

	// Events
	afterRender() {
		this.#replaceProducts();
		this.#bindEvents();
		this.#debouncedAfterRender();
	}

	#debouncedAfterRender = MMX.debounce(() => {
		this.#notifyProductsRendered();
	}, 100);

	#bindComponentEvents() {
		this.#desktopBreakpoint.addEventListener('change', () => this.#onDesktopBreakpointChange());

		history.scrollRestoration = 'manual';
		addEventListener('popstate', (e) => this.#onPopState(e));
	}

	#onDesktopBreakpointChange() {
		this.#handleOpenMobileFacet();
		this.#handleFacetDetails();
	}

	#handleOpenMobileFacet() {
		if (this.#desktopBreakpoint.matches) {
			this.#closeFacetsDialog();
		}
	}

	#handleFacetDetails() {
		if (this.#desktopBreakpoint.matches) {
			this.#restoreFacetDetails();
		} else {
			this.#closeFacetDetails();
		}
	}

	#restoreFacetDetails() {
		this.#facetDetails()?.forEach((detail, i) => {
			detail.open = this.#shouldFacetBeOpen(i);
		});
	}

	#bindEvents() {
		this.#facetsTitleButton()?.addEventListener?.('click', () => {
			this.#onFacetsTitleButtonClick();
		});

		this.#facetList()?.querySelectorAll('input, select')?.forEach(element => {
			element.addEventListener('input', () => this.#onManagedFacetInput());
		});

		this.#facetList()?.querySelectorAll('mmx-form-input-range')?.forEach(element => {
			element.addEventListener('input', () => this.#debouncedManagedFacetInput());
		});

		this.#managedDropdowns()?.forEach(dropdown => {
			dropdown.addEventListener('input', () => this.#onManagedDropdownInput(dropdown));
		});

		this.#managedLinks()?.forEach(link => {
			link.addEventListener('click', (e) => this.#onManagedLinkClick(e));
		});

		this.#facetValues()?.forEach(facetValue => {
			facetValue.addEventListener('click', (e) => this.#onFacetValueClick(e));
		});

		this.#facetsDialogOpen()?.addEventListener('click', () => {
			this.#onFacetsDialogOpenClick();
		});

		this.#facetsDialogClose()?.addEventListener('click', () => {
			this.#onFacetsDialogCloseClick();
		});

		this.on('click', '[part~="facets-dialog"]', this.#onFacetsDialogClick.bind(this));

		this.#productCards()?.forEach((product, index) => {
			product.addEventListener('click', () => this.#onProductClicked({
				product: this.#products[index],
				index
			}));
		});

		this.#facetShowMoreButtons()?.forEach(btn => {
			btn.addEventListener('click', (e) => this.#onFacetShowMoreButtonClick(btn, e));
		});
	}

	#onFacetsDialogClick(e, dialog) {
		const rect = dialog.getBoundingClientRect();
		const clickedInsideDialog =
			e.clientX >= rect.left &&
			e.clientX <= rect.right &&
			e.clientY >= rect.top &&
			e.clientY <= rect.bottom;

		if (!clickedInsideDialog) {
			this.#closeFacetsDialog();
		}
	}

	#facetShowMoreButtons() {
		return this.#facetList()?.querySelectorAll('.mmx-product-list__facet-values-toggle');
	}

	#onFacetShowMoreButtonClick(btn, e) {
		e.preventDefault();

		const facetCode = btn?.dataset?.facetCode;

		if (!facetCode) return;

		const isOpen = this.#toggleShowMoreFacetState(facetCode);

		this.#toggleFacetHiddenValues(facetCode, isOpen);
		this.#toggleShowMoreLessText(btn, isOpen);
	}

	#toggleShowMoreFacetState(facetCode) {
		if (this.#openShowMoreFacets.has(facetCode)) {
			this.#openShowMoreFacets.delete(facetCode);
			return false;
		}
		this.#openShowMoreFacets.add(facetCode);
		return true;
	}

	#toggleFacetHiddenValues(facetCode, isOpen) {
		const element = this.#facetList()?.querySelector(`.mmx-product-list__facet-values-hidden[data-facet-code="${facetCode}"]`);

		if (!element) return;

		if (isOpen) {
			this.#showHiddenFacetValues(element);
		} else {
			this.#hideHiddenFacetValues(element);
		}
	}

	#showHiddenFacetValues(element) {
		element.classList.add('is-open');
		element.setAttribute('aria-hidden', 'false');
		element.style.height = '0px';

		const targetHeight = element.scrollHeight;

		element.style.height = `${targetHeight}px`;

		const onOpenEnd = (e) => {
			if (e.propertyName !== 'height') return;
			element.removeEventListener('transitionend', onOpenEnd);
			element.style.height = 'auto';
		};

		element.addEventListener('transitionend', onOpenEnd);
		return;
	}

	#hideHiddenFacetValues(element) {
		element.setAttribute('aria-hidden', 'true');

		const startHeight = element.scrollHeight;

		element.style.height = `${startHeight}px`;
		element.offsetHeight;
		element.style.height = '0px';
		element.classList.remove('is-open');
	}

	#debouncedManagedFacetInput = MMX.debounce(() => {
		this.#onManagedFacetInput();
	}, this.#debounceDelay);

	#onManagedFacetInput() {
		this.#submit();
	}

	#managedDropdowns() {
		return this.shadowRoot.querySelectorAll('[part~="pagination-select-dropdown"], [part~="per-page-select-dropdown"], [part~="sort-by-select-dropdown"]');
	}

	#onManagedDropdownInput(dropdown) {
		const urlOptions = {};
		urlOptions[dropdown.name] = dropdown.value;

		const url = this.#getDestinationUrl(urlOptions);
		this.#submit(url);
	}

	#managedLinks() {
		return this.shadowRoot.querySelectorAll('[part~="pagination"] mmx-button, [part~="facet-applied-values"] mmx-button, [part~="clear-all"]');
	}

	#onManagedLinkClick(e) {
		e.preventDefault();
		this.#submit(e.currentTarget.getAttribute('href'));
	}

	// Details
	#getDataCardDetails() {
		const details = this.#card?.details?.children;
		return Array.isArray(details) ? details : [];
	}

	// Prop Methods
	#getColumns() {
		const columns = this.getPropValue('columns');

		let [mobile, tablet, desktop] = columns.split(',').map(column => {
			return MMX.coerceNumber(column, 1);
		});

		mobile = MMX.coerceNumber(mobile, 1);
		tablet = MMX.coerceNumber(tablet, mobile);
		desktop = MMX.coerceNumber(desktop, mobile);

		return {
			mobile,
			tablet,
			desktop
		};
	}

	#getProductSet() {
		const productSet = this.getPropValue('product-set');

		if (productSet === 'merchandising') {
			return 'merchandising';
		}

		if (productSet === 'related' || (productSet === 'auto' && this.getPropValue('product-code'))) {
			return 'related';
		}

		if (productSet === 'category' || (productSet === 'auto' && this.getPropValue('category-code'))) {
			return 'category';
		}

		if (productSet === 'search' || (productSet === 'auto' && !MMX.valueIsEmpty(this.#getSearch()))) {
			return 'search';
		}

		return 'all';
	}

	// Product List Load Query Methods
	#setLoading() {
		this.#container()?.classList?.add?.('is-loading');
	}

	#clearLoading() {
		this.#container()?.classList?.remove?.('is-loading');
	}

	#container() {
		return this.shadowRoot.querySelector('.mmx-product-list');
	}

	#loadProducts() {
		this.#products = [];
		this.#facets = [];
		this.#errorMessage = undefined;
		this.#clearPagination();
		this.#setLoading();

		MMX.Runtime_JSON_API_Call({
			params: this.#getListLoadQueryParams()
		})
		.then(response => {
			this.#productsLoaded(response);
		})
		.catch(response => {
			this.#productsFailedToLoad(response);
		})
		.finally(() => {
			this.#clearLoading();
		});
	}

	#productsLoaded(response) {
		this.#products = response.data.data;
		this.#initializeFacets(response.data.facets);
		this.#setPagination(response);
		this.forceUpdate();
		this.#renderJsonLd();
		this.#notifyProductsLoaded();
	}

	#productsFailedToLoad(response) {
		this.#errorMessage = response.error_message;
		this.forceUpdate();
	}

	#notifyProductsRendered() {
		if (!this.#products?.length) {
			return;
		}

		this.#products.forEach(product => {
			window?.MivaEvents?.ThrowEvent?.('price_changed', {
				product_code: product.code,
				price: product.price,
				additional_price: product.base_price
			});
		});
	}

	#notifyProductsLoaded() {
		this.dispatchEvent(new CustomEvent('view_item_list', {
			bubbles: true,
			composed: true,
			detail: {
				item_list_id: this.id,
				item_list_name: this.data?.heading?.heading_text?.value,
				products: this.#products,
				element: this
			}
		}));
	}

	#onProductClicked({product, index} = {}) {
		this.#notifyProductClicked({product, index});
	}

	#notifyProductClicked({product, index} = {}) {
		product.index = index + 1;
		this.dispatchEvent(new CustomEvent('select_item', {
			bubbles: true,
			composed: true,
			detail: {
				item_list_id: this.id,
				item_list_name: this.data?.heading?.heading_text?.value,
				products: [product],
				element: this
			}
		}));
	}

	#getListLoadQueryParams() {
		return {
			function: this.#getListLoadQueryFunction(),
			count: this.#getPerPage(),
			sort: this.#getSortBy(),
			offset: this.#getOffset(),
			filter: this.#getListLoadQueryFilters(),
			product_code: this.getPropValue('product-code'),
			category_code: this.getPropValue('category-code'),
			...this.#getMerchandisingParams()
		};
	}

	#getListLoadQueryFunction() {
		const productSet = this.#getProductSet();

		if (productSet === 'category') {
			return 'Runtime_CategoryProductList_Load_Query';
		}

		if (productSet === 'related') {
			return 'Runtime_RelatedProductList_Load_Query';
		}

		if (productSet === 'merchandising') {
			return 'Runtime_MerchandisingProductList_Load_Query';
		}

		return 'Runtime_ProductList_Load_Query';
	}

	#getListLoadQueryFilters() {
		return [
			...this.#getDetailsFilters(),
			...this.#getImageFilters(),
			...this.#getSearchFilters(),
			...this.#getFacetFilters(),
			...this.#getAddToWishlistFilters(),
			...this.#getAttributeSwatchFilters(),
			...this.#getFlagsFilters(),
			...this.#getCacheKeysFilters()
		];
	}

	#getDetailsFilters() {
		const details = this.#getDataCardDetails();
		const fragmentCodes = new Set();
		const filters = details.reduce((filters, detail) => {
			const type = detail?.type?.value;

			if (typeof type !== 'string') {
				return filters;
			}

			if (type === 'descrip') {
				filters.push({
					name: 'ondemandcolumns',
					value: ['descrip']
				});
			}

			if (type === 'customfield' && !MMX.valueIsEmpty(detail?.customfield?.value)) {
				filters.push({
					name: 'ondemandcolumns',
					value: [`CustomField_Values:${detail.customfield.value}`]
				});
			}

			if (type === 'rating') {
				const value = [];

				if (!MMX.valueIsEmpty(detail?.rating_settings?.rating_custom_field?.value)) {
					value.push(`CustomField_Values:${detail.rating_settings.rating_custom_field.value}`);
				}

				if (!MMX.valueIsEmpty(detail?.rating_settings?.count_custom_field?.value)) {
					value.push(`CustomField_Values:${detail.rating_settings.count_custom_field.value}`);
				}

				if (value.length) {
					filters.push({
						name: 'ondemandcolumns',
						value
					});
				}
			}

			if (type === 'fragment' && !MMX.valueIsEmpty(detail?.fragment?.value)) {
				fragmentCodes.add(detail.fragment.value);
			}

			if (type === 'discounts') {
				filters.push({
					name: 'ondemandcolumns',
					value: ['discounts']
				});
			}

			if (type === 'price') {
				filters.push({
					name: 'ondemandcolumns',
					value: ['sale_price']
				});
			}

			if (['inv_short', 'inv_long', 'inv_available'].includes(type)) {
				filters.push({
					name: 'ondemandcolumns',
					value: ['inventory']
				});
			}

			return filters;
		}, []);

		if (this.getPropValue('structured-data-mode') === 'fragment') {
			const structuredDataFragment = this.getPropValue('structured-data-fragment');

			if (!MMX.valueIsEmpty(structuredDataFragment)) {
				fragmentCodes.add(structuredDataFragment);
			}
		}

		if (fragmentCodes.size) {
			filters.push({
				name: 'fragments',
				value: [...fragmentCodes]
			});
		}

		return filters;
	}

	#getImageFilters() {
		if (!this.getPropValue('product-show-image')) {
			return [];
		}

		const productImageTypes = [this.getPropValue('product-image-type')];
		const hoverImageType = this.#card?.image?.hover_image?.type?.value;

		if (!MMX.valueIsEmpty(hoverImageType)) {
			productImageTypes.push(hoverImageType);
		}

		return [{
			name: 'imagetypes',
			value: {
				types: productImageTypes,
				sizes: ['original', this.getPropValue('product-image-dimensions')]
			}
		}];
	}

	#getSearchFilters() {
		const search = this.#getSearch();
		if (this.#getProductSet() === 'merchandising' || MMX.valueIsEmpty(search)) {
			return [];
		}

		return [{
			name: 'runtime_search',
			value: {
				search: search,
				origin: this.#searchOrigin,
				type: this.#searchType,
				index: this.#searchIndex
			}
		}];
	}

	#getFacetFilters() {
		if (!this.getPropValue('show-facets') && !this.#isCategoryCarouselEnabled()) {
			return [];
		}

		return [
			{
				name: 'ondemandcolumns',
				value: ['facets']
			},
			{
				name: 'facets',
				value: this.#getAppliedValuesFromUrl()
			}
		];
	}

	#getMerchandisingParams() {
		if (this.#getProductSet() !== 'merchandising') {
			return {};
		}

		const params = {
			MerchandisingShowcase_Code: this.getPropValue('merchandisingshowcase-code')
		};

		const productId = this.getPropValue('merchandisingshowcase-context-product-id');
		const categoryId = this.getPropValue('merchandisingshowcase-context-category-id');

		if (!MMX.valueIsEmpty(productId) || !MMX.valueIsEmpty(categoryId)) {
			params.Merchandising_Context = {
				product_id: productId,
				category_id: categoryId
			};
		}

		return params;
	}

	#getAppliedValuesFromUrl() {
		const values = {};
		const url = this.#getUrlFromLocation();

		url.searchParams.forEach((value, name) => {
			const unScopedName = this.#unScopeParam(name);

			if (this.#commonParamsToExclude.includes(unScopedName)) {
				return;
			}

			if (!this.#isScopedParam(name)) {
				return;
			}

			if (Array.isArray(values[unScopedName])) {
				values[unScopedName].push(value);
			} else {
				values[unScopedName] = [value];
			}
		});

		return values;
	}

	// Add to Wishlist
	getAddToWishlistSettings() {
		return this.#card?.add_to_wishlist ?? {};
	}

	#addToWishlistEnabled() {
		return MMX.isTruthy(this.getAddToWishlistSettings()?.settings?.enabled);
	}

	#getAddToWishlistFilters() {
		if (this.#addToWishlistEnabled()) {
			return [
				{
					name: 'ondemandcolumns',
					value: ['quantity_in_wishlists']
				}
			];
		}
		else {
			return [];
		}
	}

	// Attribute Swatches
	#getAttributeSwatchFilters() {
		if (MMX.isTruthy(this.#card?.image?.swatches?.settings?.enabled)) {
			return [
				{
					name: 'ondemandcolumns',
					value: ['attributes']
				},
				{
					name: 'productvariant_possible',
					value: {
						select_one: false,
						dependency_resolution: 'first'
					}
				}
			];
		}
		else {
			return [];
		}
	}

	// Flags
	#getFlagsFilters() {
		if (!MMX.isTruthy(this.#card?.flags?.settings?.enabled)) {
			return [];
		}

		const flags = Array.isArray(this.#card?.flags?.list?.children) ? this.#card.flags.list.children : [];

		return flags.reduce((filters, flag) => {
			const type = flag?.type?.value;

			if (type === 'customfield' && !MMX.valueIsEmpty(flag?.customfield?.value)) {
				filters.push({
					name: 'ondemandcolumns',
					value: [`CustomField_Values:${flag.customfield.value}`]
				});
			}
			else if (type === 'inv_short') {
				filters.push({
					name: 'ondemandcolumns',
					value: ['inventory']
				});
			}
			else if (type === 'sale') {
				filters.push({
					name: 'ondemandcolumns',
					value: ['sale_price']
				});
			}

			return filters;
		}, []);
	}

	#getCacheKeysFilters() {
		switch (this.#getProductSet()) {
			case 'category':
				return MMX.cacheKeysFilters(this.data?.list?.products?.category?.category);
			case 'related':
				return MMX.cacheKeysFilters(this.data?.list?.products?.product?.product);
			case 'merchandising':
				return MMX.cacheKeysFilters([
					this.data?.list?.products?.showcase,
					this.data?.list?.products?.showcase?.context?.product,
					this.data?.list?.products?.showcase?.context?.category
				]);
			default:
				return [];
		}
	}

	// Category Carousel
	#isCategoryCarouselEnabled() {
		return MMX.isTruthy(this.data?.list?.categories?.settings?.enabled);
	}

	#isCategoryFacet(facet) {
		return facet.code === 'category' && facet.module_code === 'stdfacets';
	}

	#isRatingFacet(facet) {
		return facet.code === 'tgr_rating' && facet.module_code === 'tgreviews';
	}

	#getCategoryFacet() {
		return this.#facets.find(facet => this.#isCategoryFacet(facet));
	}

	#getCategoryFacetIds() {
		const facet = this.#getCategoryFacet();

		if (!facet?.values?.length) {
			return [];
		}

		return facet.values
			.map(value => parseInt(value.value.split('-')[0], 10))
			.filter(id => !isNaN(id) && id > 0);
	}

	#getMaxCategories() {
		const desktopPerPage = MMX.coerceNumber(MMX.splitString(this.data?.list?.categories?.per_page?.value)?.at?.(-1));
		return desktopPerPage * 2;
	}

	#renderCategoryCarousel() {
		if (!this.#isCategoryCarouselEnabled()) {
			return '';
		}

		const categoryIds = this.#getCategoryFacetIds().slice(0, this.#getMaxCategories());

		if (!categoryIds.length) {
			return '';
		}

		const categories = this.data?.list?.categories;
		const imageType = categories?.image_type?.value ?? 'cattree';
		const imageSize = parseInt(categories?.image_size?.value, 10);
		const scriptData = {
			category_group: {
				source: { value: 'ids' },
				categories: { ids: categoryIds },
				category_image: {
					image: { value: imageType },
					settings: { enabled: !MMX.valueIsEmpty(imageType) }
				},
				image_size: { value: imageSize > 0 ? `${imageSize}px` : undefined },
				image_fit: { value: categories?.image_fit?.value }
			},
			advanced: {
				slide_controls: {
					per_page: { value: categories?.per_page?.value },
					per_move: { value: categories?.per_move?.value }
				}
			}
		};

		const carouselInitialHeight = (imageSize > 0 ? imageSize : 0) + 24;

		return /*html*/`
			<div part="category-carousel" class="mmx-product-list__category-carousel">
				<mmx-category-carousel
					data-init="script"
					data-arrow-style="${MMX.encodeEntities(categories?.arrow_style?.value || 'button')}"
					data-nav-position="${MMX.encodeEntities(categories?.nav_position?.value || 'none')}"
					data-nav-button-size="${MMX.encodeEntities(categories?.nav_button_size?.value || '24')}"
					data-fallback-image="${MMX.encodeEntities(this.getPropValue('product-fallback-image'))}"
					style="--mmx-initial-height: ${carouselInitialHeight}px"
				>
					<script type="application/json">${MMX.scriptSafeJSONStringify(scriptData)}</script>
				</mmx-category-carousel>
			</div>
		`;
	}

	// Main
	#renderMain() {
		const totalProducts = this.#pagination?.totals?.products;
		const totalFacets = this.#facets?.length;

		if (this.#errorMessage) {
			return this.#renderMainError();
		}
		else if (totalProducts > 0 || totalFacets > 0) {
			return this.#renderMainValid();
		}
		else if (totalProducts === 0 && totalFacets === 0) {
			return this.#renderMainEmpty();
		}
		else {
			return this.#renderMainLoading();
		}
	}

	#renderMainValid() {
		return /*html*/`
			<div part="main" class="mmx-product-list__main">
				${this.#renderHeader()}
				${this.#renderProducts()}
				${this.#renderFooter()}
				${this.#renderFacets()}
			</div>
		`;
	}

	#renderMainError() {
		return /*html*/`
			<div part="error" class="mmx-product-list__error">
				${this.renderBadgeMessage({
					badgeTheme: this.data?.advanced?.message_badges?.error_badge,
					style: 'warning',
					content: `We're unable to display the products: ${MMX.encodeEntities(this.#errorMessage ?? 'There was a problem loading the products')}`
				})}
			</div>
		`;
	}

	#renderMainEmpty() {
		const message = this.getPropValue('empty-results-message');
		const source = this.getPropValue('empty-results-message-source');

		if (MMX.valueIsEmpty(message)) {
			return '';
		}

		return /*html*/`
			<div part="empty" class="mmx-product-list__empty">
				${this.renderBadgeMessage({
					badgeTheme: this.data?.advanced?.empty_results_message?.textsettings?.fields?.normal?.badge_theme,
					style: 'info',
					content: source === 'markdown' ? message : MMX.encodeEntities(message)
				})}
			</div>
		`;
	}

	#renderMainLoading() {
		return /*html*/`
			<div part="loading" class="mmx-product-list__loading"></div>
		`;
	}

	// Header
	#renderHeader() {
		if (!this.getPropValue('show-facets') && !this.getPropValue('show-details') && !this.getPropValue('show-per-page') && !this.getPropValue('show-sort-by')) {
			return '';
		}

		return /*html*/`
			<div
				class="mmx-product-list__header"
				part="header"
			>
				${this.#renderFacetsDialogOpen()}
				${this.#renderFacetsTitleButton()}
				${this.#renderDetails()}
				${this.#renderPerPageSortBy({location: 'header'})}
			</div>
		`;
	}

	// List Details
	#renderDetails() {
		if (!this.getPropValue('show-details') || typeof this.#pagination?.totals === 'undefined') {
			return '';
		}

		const search = this.#getSearch();

		return /*html*/`
			<div part="details" class="mmx-product-list__details">
				${this.getPropValue('show-detail-search') && search?.length ? /*html*/`
					<div part="detail detail-search-term" class="mmx-product-list__detail">
						Search: "${MMX.encodeEntities(search)}"
					</div>
				` : ''}
				${this.getPropValue('show-detail-products') ? /*html*/`<div part="detail detail-total-products" class="mmx-product-list__detail">
					${MMX.encodeEntities(this.#pagination.totals.products)} ${MMX.pluralize('Item', this.#pagination.totals.products)}
				</div>` : ''}
				${this.getPropValue('show-detail-page') ? /*html*/`<div part="detail detail-current-page" class="mmx-product-list__detail">
					Page ${MMX.encodeEntities(this.#pagination.pages.current)} of ${MMX.encodeEntities(this.#pagination.pages.last)}
				</div>` : ''}
			</div>
		`;
	}

	#renderPerPageSortBy(options = {}) {
		if (!this.getPropValue('show-per-page') && !this.getPropValue('show-sort-by')) {
			return '';
		}

		return /*html*/`
			<div
				class="mmx-product-list__per-page-sort-by"
				part="per-page-sort-by"
			>
				${this.#renderPerPage(options)}
				${this.#renderSortBy(options)}
			</div>
		`;
	}

	// Per Page
	#renderPerPage({location} = {}) {
		if (!this.getPropValue('show-per-page')) {
			return '';
		}

		const encodedId = `per-page-select-dropdown--${MMX.encodeEntities(location)}`;

		return /*html*/`
			<div
				class="mmx-product-list__per-page"
				part="per-page"
			>
				<label
					class="mmx-form-label mmx-form-label--required"
					part="per-page-label"
					for="${encodedId}"
				>
					View:
				</label>
				<div
					class="mmx-form-select mmx-form-select--minimal"
					part="per-page-select"
				>
					<select
						name="Per_Page"
						class="mmx-form-select__dropdown"
						part="per-page-select-dropdown"
						id="${encodedId}"
						title="Products Per Page Options"
						required
					>
						${this.#perPageOptions.map(option => this.#renderPerPageOption(option)).join('')}
					</select>
				</div>
			</div>
		`;
	}

	#renderPerPageOption(option = {}) {
		const value = option?.amount?.value;
		const label = option?.label?.value;
		const selected = value == this.#getPerPage() ? 'selected' : '';
		return /*html*/`
			<option value="${MMX.encodeEntities(value)}" ${selected}>${label}</option>
		`;
	}

	// Sort By
	#sortValueLabelMap = {
		relevance: 'Relevance',
		disp_order: 'Display Order',
		disp_order_desc: 'Display Order Descending',
		newest: 'Newest',
		oldest: 'Oldest',
		updated: 'Recently Updated',
		code_asc: 'Code Ascending',
		code_desc: 'Code Descending',
		name_asc: 'Name Ascending',
		name_desc: 'Name Descending',
		price_asc: 'Price Ascending',
		price_desc: 'Price Descending',
		bestsellers: 'Best Sellers',
		customfield: 'Custom Field Ascending',
		customfield_desc: 'Custom Field Descending'
	};

	#renderSortBy({location} = {}) {
		if (!this.getPropValue('show-sort-by')) {
			return '';
		}

		const encodedId = `sort-by-select-dropdown--${MMX.encodeEntities(location)}`;

		return /*html*/`
			<div
				class="mmx-product-list__sort-by"
				part="sort-by"
			>
				<label
					class="mmx-form-label mmx-form-label--required"
					part="sort-by-label"
					for="${encodedId}"
				>
					Sort By:
				</label>
				<div
					class="mmx-form-select mmx-form-select--minimal"
					part="sort-by-select"
				>
					<select
						name="Sort_By"
						class="mmx-form-select__dropdown"
						part="sort-by-select-dropdown"
						id="${encodedId}"
						title="Sort By Options"
						required
					>
						${this.#sortByOptions.map(option => this.#renderSortByOption(option)).join('')}
					</select>
				</div>
			</div>
		`;
	}

	#renderSortByOption(option = {}) {
		const value = MMX.concatenateSortBy(option?.code?.value, option?.code_customfield?.value);
		const label = option?.label?.value ?? this.#sortValueLabelMap[value];
		const selected = value === this.#getSortBy() ? 'selected' : '';
		return /*html*/`
			<option value="${MMX.encodeEntities(value)}" ${selected}>${label}</option>
		`;
	}

	// Products
	#renderProducts() {
		return /*html*/`
			<div
				class="mmx-product-list__products"
				part="products"
			>
				${this.#pagination?.totals?.products > 0 ? /*html*/`<slot name="products"></slot>` : this.#renderMainEmpty()}
			</div>
		`;
	}

	#productsContainer() {
		return this.querySelector('[slot="products"]');
	}

	#replaceProducts() {
		this.renderContentIntoLightDomSlot({slotName: 'products', content: ''});
		this.#productsContainer()?.replaceChildren?.(this.#createProducts());
	}

	#createProducts() {
		if (!Array.isArray(this.#products)) {
			return '';
		}

		const parent = new DocumentFragment();
		const attributes = {
			'data-adpr-url': this.getPropValue('adpr-url'),
			'data-fallback-image': this.getPropValue('product-fallback-image'),
			'data-image-dimensions': this.getPropValue('product-image-dimensions'),
			'data-image-fit': this.getPropValue('product-image-fit'),
			'data-image-type': this.getPropValue('product-image-type'),
			'data-show-image': this.getPropValue('product-show-image'),
			'data-atwl-url': this.getPropValue('atwl-url')
		};

		const content = /*html*/`
			${this.renderThemeStylesheetTemplate(true)}
		`;

		this.#products.forEach(product => {
			attributes['data-product-code'] = product.code;
			MMX_ProductCard.create({
				product,
				card: this.#card,
				parent,
				attributes,
				content
			});
		});

		return parent;
	}

	#productCards() {
		return this.querySelectorAll('mmx-product-card');
	}

	// Product List Parameters
	#setParamPrefix() {
		const prefix = this.getPropValue('param-prefix');

		if (!MMX.valueIsEmpty(prefix)) {
			return this.#paramPrefix = prefix;
		}

		const productLists = document.querySelectorAll('mmx-product-list:not([data-param-prefix])');
		const myProductListIndex = Array.from(productLists).findIndex(productList => {
			return productList === this;
		});

		if (myProductListIndex <= 0) {
			return this.#paramPrefix = undefined;
		}

		return this.#paramPrefix = `ProductList${myProductListIndex}_`;
	}

	#scopeParam(param) {
		return this.#paramPrefix ? `${this.#paramPrefix}${param}` : param;
	}

	#unScopeParam(param) {
		if (!this.#paramPrefix) {
			return param;
		}

		const paramPattern = new RegExp(`^${this.#paramPrefix}`);
		return param.replace(paramPattern, '');
	}

	#isScopedParam(param) {
		return typeof this.#paramPrefix === 'undefined' || param.indexOf(this.#paramPrefix) === 0;
	}

	#getUrlFromLocation() {
		return new URL(window.location.href);
	}

	#buildUrlToSelf({Per_Page, Sort_By, Offset, omitFacets = false} = {}) {
		const url = this.#getUrlFromLocation();

		// Per Page
		const perPage = MMX.coerceNumber(Per_Page, this.#getPerPage());
		const perPageParam = this.#scopeParam('Per_Page');
		url.searchParams.delete(perPageParam);
		if (perPage !== this.getPropValue('per-page')) {
			url.searchParams.set(perPageParam, perPage);
		}

		// Sort By
		const sortBy = Sort_By ?? this.#getSortBy();
		const sortByParam = this.#scopeParam('Sort_By');
		url.searchParams.delete(sortByParam);
		if (sortBy !== this.getPropValue('sort-by')) {
			url.searchParams.set(sortByParam, sortBy);
		}

		// Offset
		const offset = MMX.coerceNumber(Offset, this.#getOffset());
		const offsetParam = this.#scopeParam('Offset');
		url.searchParams.delete(offsetParam);
		if (offset !== this.getPropValue('offset')) {
			url.searchParams.set(offsetParam, offset);
		}

		// Facets
		this.#facets.forEach(facet => {
			const facetParam = this.#scopeParam(facet.code);
			url.searchParams.delete(facetParam);

			if (omitFacets) {
				return;
			}

			facet.appliedValues.forEach(appliedValue => {
				url.searchParams.append(facetParam, appliedValue);
			});
		});

		return url;
	}

	#getDestinationUrl({Per_Page, Sort_By, Offset, omitFacets} = {}) {
		const url = this.#buildUrlToSelf({Per_Page, Sort_By, Offset, omitFacets});

		if (MMX.valueIsEmpty(Offset)) {
			url.searchParams.delete(this.#scopeParam('Offset'));
		}

		this.#facets.forEach(facet => {
			url.searchParams.delete(this.#scopeParam(facet.code));
		});

		const facetFormData = new FormData(this.#facetForm());

		for (const [facetCode, value] of facetFormData.entries()) {
			if (!this.#hasValidFacetValue({facetCode, value})) {
				continue;
			}

			url.searchParams.append(this.#scopeParam(facetCode), value);
		}

		return url;
	}

	#submit(url = this.#getDestinationUrl()) {
		if (this.getPropValue('submit-method') === 'replace') {
			this.#submitReplace(url);
			return;
		}

		this.#submitReload(url);
	}

	#submitReplace(url) {
		const state = {};

		if (this.hasAttribute('id')) {
			state[this.constructor.name] = this.id;
		}

		history.pushState(state, '', url);

		this.#scrollIntoView();
		this.#loadProducts();
	}

	#scrollIntoView() {
		this.scrollIntoView({
			behavior: 'smooth'
		});
	}

	#onPopState(e) {
		const shouldScrollIntoView = e.state?.[this.constructor.name] === this.id;

		if (shouldScrollIntoView) {
			this.#scrollIntoView();
		}

		this.#loadProducts();
	}

	#submitReload(url) {
		window.location = url;
	}

	#getParameter(name) {
		const url = this.#getUrlFromLocation();
		return url.searchParams.get(this.#scopeParam(name));
	}

	#getSortBy() {
		return this.#getParameter('Sort_By') ?? this.getPropValue('sort-by');
	}

	#getPerPage() {
		return MMX.coerceNumber(this.#getParameter('Per_Page') ?? this.getPropValue('per-page'));
	}

	#getOffset() {
		return MMX.coerceNumber(this.#getParameter('Offset') ?? this.getPropValue('offset'));
	}

	#getSearch() {
		return this.#getParameter('Search') ?? this.getPropValue('search');
	}

	// Footer
	#renderFooter() {
		if (!this.getPropValue('show-pagination')) {
			return '';
		}

		return /*html*/`
			<div
				class="mmx-product-list__footer"
				part="footer"
			>
				${this.#renderPagination()}
			</div>
		`;
	}

	// Pagination: State
	#clearPagination() {
		this.#pagination = {};
	}

	#setPagination(response) {
		const pagination = {
			perPage: this.#getPerPage(),
			pages: {},
			offsets: {},
			totals: {},
			links: []
		};

		pagination.totals.products = MMX.coerceNumber(response.data.total_count);
		pagination.totals.productsOnPage = MMX.coerceNumber(response?.data?.data?.length);
		pagination.totals.pages = Math.ceil(pagination.totals.products / pagination.perPage);

		pagination.offsets.current = MMX.coerceNumber(response.data.start_offset);

		pagination.offsets.next = pagination.offsets.current + pagination.perPage;
		pagination.offsets.next = pagination.offsets.next > pagination.totals.products ? null : pagination.offsets.next;

		pagination.offsets.previous = pagination.offsets.current - pagination.perPage;
		pagination.offsets.previous = pagination.offsets.previous < 0 ? null : pagination.offsets.previous;

		pagination.pages.first = 1;
		pagination.pages.last = pagination.totals.pages;

		pagination.pages.current = Math.floor((pagination.offsets.current / pagination.perPage) + 1);

		pagination.pages.isOnFirst = pagination.pages.current === pagination.pages.first;
		pagination.pages.isOnLast = pagination.pages.current === pagination.pages.last;

		pagination.pages.next = pagination.pages.current + 1;
		pagination.pages.next = pagination.pages.next > pagination.totals.pages ? null : pagination.pages.next;

		pagination.pages.previous = pagination.pages.current - 1;
		pagination.pages.previous = pagination.pages.previous < 1 ? null : pagination.pages.previous;

		pagination.links = {
			list: this.#buildPaginationLinks(pagination)
		};

		pagination.links.first = pagination.links.list.at(0);
		pagination.links.last = pagination.links.list.at(-1);

		pagination.links.previous = pagination.pages.previous === null ? null : pagination.links.list.at(pagination.pages.previous - 1);
		pagination.links.next = pagination.pages.next === null ? null : pagination.links.list.at(pagination.pages.next - 1);

		this.#pagination = pagination;
	}

	#buildPaginationLinks(pagination = {}) {
		const links = [];
		const linkCount = this.getPropValue('pagination-page-link-count');
		const linkCountPeek = Math.floor(linkCount / 2);
		let displayMin = Math.max(1, pagination.pages.current - linkCountPeek + 1);
		let displayMax = Math.min(pagination.pages.last, pagination.pages.current + linkCountPeek - 1);

		if (displayMin === 1) {
			displayMax = Math.min(pagination.pages.last, displayMin + linkCount - 2);
		}

		if (displayMax === pagination.pages.last) {
			displayMin = Math.max(1, displayMax - linkCount + 2);
		}

		for (let page = 1; page <= pagination.totals.pages; page++) {
			const link = {};

			link.page = page;
			link.isFirst = link.page === 1;
			link.isLast = link.page === pagination.pages.last;
			link.shouldDisplay = link.isFirst || link.isLast || (link.page >= displayMin && link.page <= displayMax);
			link.offset =  pagination.perPage * (page - 1);
			link.isCurrentPage = pagination.offsets.current === link.offset;

			link.url = this.#buildUrlToSelf();

			if (link.offset === 0) {
				link.url.searchParams.delete(this.#scopeParam('Offset'));
			}
			else {
				link.url.searchParams.set(this.#scopeParam('Offset'), link.offset);
			}

			links.push(link);
		}

		this.#markPaginationGaps(links.filter(link => link.shouldDisplay));

		return links;
	}

	#markPaginationGaps(displayedLinks) {
		displayedLinks.forEach((link, index) => {
			const previous = displayedLinks[index - 1];
			const next = displayedLinks[index + 1];

			link.isCurrentPageNeighbor = Boolean(previous?.isCurrentPage || next?.isCurrentPage);
		});

		displayedLinks.forEach((link, index) => {
			const next = displayedLinks[index + 1];

			if (!next) {
				return;
			}

			link.hasGap = (next.page - link.page) > 1;

			if (link.hasGap) {
				return;
			}

			const isRevealedOnMobile = link.isFirst || link.isLast || link.isCurrentPage;
			const isNextRevealedOnMobile = next.isFirst || next.isLast || next.isCurrentPage;
			const isRevealedOnTablet = isRevealedOnMobile || link.isCurrentPageNeighbor;
			const isNextRevealedOnTablet = isNextRevealedOnMobile || next.isCurrentPageNeighbor;

			link.hasGapOnMobile = isRevealedOnMobile && !isNextRevealedOnMobile;
			link.hasGapOnTablet = isRevealedOnTablet && !isNextRevealedOnTablet;
		});
	}

	#paginationSupported() {
		return this.getPropValue('show-pagination') && this.#hasMultiplePages();
	}

	#hasMultiplePages() {
		return MMX.coerceNumber(this.#pagination?.totals?.pages) > 1;
	}

	// Pagination: Dropdown
	#renderPagination() {
		if (!this.#paginationSupported()) {
			return '';
		}

		return /*html*/`
			<div
				class="mmx-product-list__pagination"
				part="pagination"
			>
				${this.#renderPaginationPreviousButton()}
				${this.#renderPaginationType()}
				${this.#renderPaginationNextButton()}
			</div>
		`;
	}

	#renderPaginationType(type = this.getPropValue('pagination-page-numbers')) {
		let links = '';

		if (type === 'dropdown') {
			links = this.#renderPaginationTypeDropdown();
		}
		else if (type === 'links') {
			links = this.#renderPaginationTypeLinks();
		}
		else {
			return '';
		}

		return /*html*/`
			<div
				part="pagination-page-numbers pagination-page-numbers-${MMX.encodeEntities(type)}"
			>
				${links}
			</div>
		`;
	}

	#renderPaginationTypeDropdown() {
		return /*html*/`
			<div
				class="mmx-form-select"
				part="pagination-select"
			>
				<select
					name="Offset"
					class="mmx-form-select__dropdown"
					part="pagination-select-dropdown"
					title="Pagination Current Page"
					required
				>
					${this.#renderPaginationOptions()}
				</select>
			</div>
		`;
	}

	#renderPaginationOptions() {
		let options = '';

		for (let index = 1; index <= this.#pagination.totals.pages; index++) {
			const offset = (index - 1) * this.#pagination.perPage;
			const selected = this.#pagination.offsets.current === offset ? 'selected' : '';
			const label = `Page ${index} of ${this.#pagination.totals.pages}`;

			options += /*html*/`<option value="${offset}" ${selected}>${label}</option>`;
		}

		return options;
	}

	#renderPaginationTypeLinks() {
		return this.#pagination.links.list.map(link => {
			if (!link.shouldDisplay) {
				return '';
			}

			return /*html*/`
				<mmx-button
					data-style="display-link"
					data-shape="round"
					href="${MMX.encodeEntities(link.url)}"
					class="mmx-product-list__pagination-page ${link.isCurrentPage ? 'hover' : ''}"
					part="pagination-page ${link.isCurrentPage ? 'pagination-page-current' : ''}"
					${link.isCurrentPage ? '' : 'hidden'}
					${link.hasGap ? 'data-gap' : ''}
					${link.hasGapOnMobile ? 'data-gap-mobile' : ''}
					${link.hasGapOnTablet ? 'data-gap-tablet' : ''}
				>
					${link.page}
				</mmx-button>
			`;
		}).join('');
	}

	// Pagination: Previous Button
	#renderPaginationPreviousButton() {
		const nextPreviousType = this.getPropValue('pagination-next-previous');

		if (nextPreviousType === 'none' || !this.#pagination.links.previous) {
			return '';
		}

		const text = this.getPropValue('pagination-previous-text');

		return /*html*/`
			<mmx-button
				part="pagination-previous"
				class="mmx-product-list__pagination-previous"
				data-style="display-link"
				data-shape="${nextPreviousType === 'arrows' ? 'round' : ''}"
				title="${MMX.encodeEntities(text)} Page"
				href="${MMX.encodeEntities(this.#pagination.links.previous.url)}"
			>
				${nextPreviousType === 'arrows' ? /*html*/`<mmx-icon part="pagination-previous-icon" data-name="chevron-left">${MMX.encodeEntities(text)} Page</mmx-icon>` : MMX.encodeEntities(text)}
			</mmx-button>
		`;
	}

	// Pagination: Next Button
	#renderPaginationNextButton() {
		const nextPreviousType = this.getPropValue('pagination-next-previous');

		if (nextPreviousType === 'none' || !this.#pagination.links.next) {
			return '';
		}

		const text = this.getPropValue('pagination-next-text');

		return /*html*/`
			<mmx-button
				part="pagination-next"
				class="mmx-product-list__pagination-next"
				data-style="display-link"
				data-shape="${nextPreviousType === 'arrows' ? 'round' : ''}"
				href="${MMX.encodeEntities(this.#pagination.links.next.url)}"
				title="${MMX.encodeEntities(text)} Page"
			>
				${nextPreviousType === 'arrows' ? /*html*/`<mmx-icon part="pagination-next-icon" data-name="chevron-right">${MMX.encodeEntities(text)} Page</mmx-icon>` : MMX.encodeEntities(text)}
			</mmx-button>
		`;
	}

	// Pagination: Methods
	goToPreviousPage() {
		this.goToPage(this.#pagination?.pages?.previous);
	}

	goToNextPage() {
		this.goToPage(this.#pagination?.pages?.next);
	}

	goToPage(page = 1) {
		if (!this.#paginationSupported() || isNaN(page)) {
			return;
		}

		if (page < 1) {
			page = 1;
		}

		if (page > this.#pagination.totals.pages) {
			page = this.#pagination.totals.pages;
		}

		const url = this.#pagination.links.list.at(page - 1)?.url;

		if (!url) {
			return;
		}

		this.#submit(url);
	}

	// Render: Facets
	#initializeFacets(facetObject = {}) {
		const facetArray = [];
		const url = this.#getUrlFromLocation();
		this.#appliedFacetValueCount = 0;

		for (const facetCode in facetObject) {
			const facet = facetObject[facetCode];
			facet.code = facetCode;

			facet.appliedValues = url.searchParams.getAll(this.#scopeParam(facet.code));
			facet.appliedValuesCount = facet.appliedValues.length;
			this.#appliedFacetValueCount += facet.appliedValuesCount;

			facet.applied = facet.applied_values?.reduce((applied, value, i) => {
				applied.push({
					value,
					prompt: facet.applied_prompts[i],
					selected: true
				});

				return applied;
			}, []) ?? [];

			facet.selectedValues = this.#determineSelectedValues({facet});

			facetArray.push(facet);
		}

		facetArray.sort((left, right) => {
			if (left.priority < right.priority)			return 1;
			else if	(left.priority > right.priority)	return -1;
			else if (left.name < right.name)			return -1;
			else if	(left.name > right.name)			return 1;
			else										return 0;
		});

		this.#facets = facetArray;
	}

	#determineSelectedValues({facet}) {
		if (facet.type !== 'rangeslider') {
			return facet?.values?.filter?.(facetValue => facetValue.selected);
		}

		if (facet.selected_value_low === 0 && facet.selected_value_high === 0) {
			return [];
		}

		const value = `${facet.selected_value_low}-${facet.selected_value_high}`;
		const prompt = facet.formatting === 'currency' ? `${MMCurrencyFormatter(facet.selected_value_low, true)} - ${MMCurrencyFormatter(facet.selected_value_high, true)}` : `${facet.selected_value_low} - ${facet.selected_value_high}`;

		return [{
			value,
			prompt
		}];
	}

	#hasValidFacetValue({facetCode, value} = {}) {
		const facet = this.#getFacetByCode(facetCode);

		if (!facet) {
			return false;
		}

		if (facet.type === 'rangeslider') {
			return this.#hasValidRangeFacetValue({facet, value});
		}

		return !MMX.valueIsEmpty(value);
	}

	#hasValidRangeFacetValue({facet, value} = {}) {
		if (value === '0-0') {
			return false;
		}

		const defaultMinMaxValue = `${facet.value_low}-${facet.value_high}`;
		if (value === defaultMinMaxValue) {
			return false;
		}

		return !MMX.valueIsEmpty(value);
	}

	#getFacetByCode(code) {
		return this.#facets.find(facet => {
			return facet.code === code;
		});
	}

	#facetForm() {
		return this.shadowRoot.querySelector('[part~="facets-form"]');
	}

	#renderFacets() {
		if (!this.getPropValue('show-facets') && !this.getPropValue('show-per-page') && !this.getPropValue('show-sort-by')) {
			return '';
		}

		return /*html*/`
			<dialog
				part="facets facets-dialog"
				class="mmx-product-list__facets mmx-product-list__facets-dialog"
			>
				<form
					part="facets-form"
					class="mmx-product-list__facets-form"
				>
					${this.#renderFacetsHeader()}
					${this.#renderPerPageSortBy({location: 'facets-dialog'})}
					${this.#renderAppliedFacets()}
					${this.#renderFacetsList()}
					${this.#renderCategoryTree()}
				</form>
				<mmx-button
					part="facets-dialog-close"
					class="mmx-product-list__facets-dialog-close"
					data-style="display-link"
					data-shape="round"
					title="Close Dialog?"
				>
					<mmx-icon>cross</mmx-icon>
				</mmx-button>
			</dialog>
		`;
	}

	#facetsDialog() {
		return this.shadowRoot.querySelector('[part~="facets-dialog"]');
	}

	#renderFacetsDialogOpen() {
		if (!this.getPropValue('show-facets') && !this.getPropValue('show-per-page') && !this.getPropValue('show-sort-by')) {
			return '';
		}

		return /*html*/`
			<mmx-button
				data-style="secondary"
				data-size="xs"
				part="facets-dialog-open"
				class="mmx-product-list__facets-dialog-open"
			>
				<mmx-icon>controls</mmx-icon>
				${MMX.encodeEntities(this.getPropValue('facets-title'))}
			</mmx-button>
		`;
	}

	#facetsDialogOpen() {
		return this.shadowRoot.querySelector('[part~="facets-dialog-open"]');
	}

	#onFacetsDialogOpenClick() {
		this.#openFacetsDialog();
	}

	#openFacetsDialog() {
		this.#facetsDialog()?.showModal();
	}

	#facetsDialogClose() {
		return this.shadowRoot.querySelector('[part~="facets-dialog-close"]');
	}

	#onFacetsDialogCloseClick() {
		this.#closeFacetsDialog();
	}

	#closeFacetsDialog() {
		this.#facetsDialog()?.close();
	}

	#facetDetails() {
		return this.shadowRoot.querySelectorAll('[part~="facets"] details');
	}

	#closeFacetDetails() {
		this.#facetDetails()?.forEach(detail => {
			detail.open = false;
		});
	}

	// Render: Facets Header
	#renderFacetsHeader({withPrefix = false} = {}) {
		const theme_available = this.getPropValue('facets-title-theme');

		return /*html*/`
			<div
				class="mmx-product-list__facets-header"
				part="facets-header"
			>
				${this.#renderFacetsTitle({withPrefix})}
				${this.#renderClearAllFacetsLink()}
			</div>
		`;
	}

	#renderFacetsTitle({withPrefix = false} = {}) {
		const theme_available = this.getPropValue('facets-title-theme');

		return /*html*/`
			<mmx-text
				class="mmx-product-list__facets-title"
				part="facets-title"
				data-theme="${MMX.encodeEntities(theme_available)}"
				data-theme-class="${MMX.encodeEntities(this.getPropValue('facets-title-theme-class'))}"
				data-style="${MMX.encodeEntities(this.getPropValue('facets-title-style'))}"
			>
				${this.renderLegacyStylesTemplate(theme_available, this.getPropValue('facets-title-styles'))}
				${this.renderThemeStylesheetTemplate(theme_available)}
				${withPrefix ? /*html*/`
					<mmx-icon>controls</mmx-icon>
					<span
						class="mmx-product-list__facets-title-prefix"
						data-show-facets-prefix="${MMX.encodeEntities(this.getPropValue('show-facets-prefix'))}"
						data-hide-facets-prefix="${MMX.encodeEntities(this.getPropValue('hide-facets-prefix'))}"
					></span>
				` : ''}
				${MMX.encodeEntities(this.getPropValue('facets-title'))}
			</mmx-text>
		`;
	}

	#renderFacetsTitleButton() {
		if (!this.getPropValue('hide-facets-on-desktop')) {
			return '';
		}

		return /*html*/`
			<button
				type="button"
				class="mmx-product-list__facets-title-button"
				part="facets-title-button"
			>
				${this.#renderFacetsTitle({withPrefix: true})}
			</button>
		`;
	}

	#facetsTitleButton() {
		return this.shadowRoot.querySelector('[part~="facets-title-button"]');
	}

	#onFacetsTitleButtonClick() {
		this.#toggleDesktopFacetLayout();
	}

	#toggleDesktopFacetLayout() {
		if (!this.getPropValue('show-facets')) {
			return;
		}

		const wrapper = this.shadowRoot.querySelector('[part~="wrapper"]');

		if (wrapper.classList.contains('has-facets--false')) {
			this.#facetsOpened = true;
			wrapper.classList.replace('has-facets--false', 'has-facets--true');
		} else {
			this.#facetsOpened = false;
			wrapper.classList.replace('has-facets--true', 'has-facets--false');
		}
	}

	#renderClearAllFacetsLink() {
		if (this.#appliedFacetValueCount === 0) {
			return '';
		}

		const url = this.#buildUrlToSelf({Offset: 0, omitFacets: true});

		return /*html*/`
			<mmx-button
				part="clear-all"
				class="mmx-product-list__clear-all"
				data-style="secondary-link"
				href="${MMX.encodeEntities(url)}"
			>
				<mmx-icon data-size="0.75em" data-name="cross"></mmx-icon> Clear All
			</mmx-button>
		`;
	}

	// Render: Applied Facets
	#renderAppliedFacets() {
		const appliedFacets = this.#facets.map(facet => this.#renderAppliedFacet(facet)).join('');

		if (MMX.valueIsEmpty(appliedFacets)) {
			return '';
		}

		return /*html*/`
			<div
				class="mmx-product-list__facet-applied-values"
				part="facet-applied-values"
			>
				${appliedFacets}
			</div>
		`;
	}

	#renderAppliedFacet(facet = {}) {
		return facet.selectedValues.map(facetValue => {
			return this.#renderAppliedFacetValue({facet, facetValue});
		}).join('');
	}

	#renderAppliedFacetValue({facet, facetValue} = {}) {
		const clearFacetUrl = this.#getUrlToClearFacet({facet, facetValue});

		return /*html*/`
			<mmx-button
				data-style="pill"
				title='Remove "${MMX.encodeEntities(facetValue.prompt)}"?'
				href="${MMX.encodeEntities(clearFacetUrl)}"
			>
				<mmx-icon data-size="0.75em" data-name="cross"></mmx-icon>
				${facetValue.prompt}
			</mmx-button>
		`;
	}

	#getUrlToClearFacet({facet, facetValue} = {}) {
		const removeUrl = this.#buildUrlToSelf({Offset: 0});
		removeUrl.searchParams.delete(this.#scopeParam(facet?.code), facetValue?.value);
		return removeUrl;
	}

	#facetList() {
		return this.shadowRoot.querySelector('[part~="facet-list"]');
	}

	#renderFacetsList() {
		return /*html*/`
			<mmx-accordion
				part="facet-list"
				class="mmx-product-list__facet-list"
				data-border-location="underline"
				data-icon-location="right"
			>
				${this.#facets.map((facet, facetIndex) => {
					return this.#renderFacet(facet, facetIndex);
				}).join('')}
			</mmx-accordion>
		`;
	}

	// Render: Facet
	#renderFacet(facet = {}, facetIndex = 0) {
		const theme_available = this.getPropValue('facet-theme');
		const open = this.#shouldFacetBeOpen(facetIndex);

		return /*html*/`
			<details
				slot="details"
				part="facet facet--${MMX.encodeEntities(facet.code)}"
				class="mmx-product-list__facet mmx-accordion__details"
				${open ? 'open' : ''}
			>
				<summary class="mmx-accordion__heading">
					<mmx-text
						class="mmx-product-list__facet-title mmx-accordion__heading-text"
						part="facet-title"
						data-theme="${MMX.encodeEntities(theme_available)}"
						data-theme-class="${MMX.encodeEntities(this.getPropValue('facet-theme-class'))}"
						data-style="${MMX.encodeEntities(this.getPropValue('facet-style'))}"
					>
						${this.renderLegacyStylesTemplate(theme_available, this.getPropValue('facet-styles'))}
						${this.renderThemeStylesheetTemplate(theme_available)}
						${facet?.name}
					</mmx-text>
					<mmx-icon
						class="mmx-accordion__heading-icon-open"
						data-name="subtract"
					></mmx-icon>
					<mmx-icon
						class="mmx-accordion__heading-icon-closed"
						data-name="add"
					></mmx-icon>
				</summary>
				<div class="mmx-accordion__content">
					${this.#renderFacetValuesByType(facet)}
				</div>
			</details>
		`;
	}

	#shouldFacetBeOpen(facetIndex) {
		const expandedFacets = this.getPropValue('expanded-facets');
		const expandedFacetCount = MMX.coerceNumber(this.getPropValue('expanded-facet-count'));

		if (expandedFacets === 'collapse_all') {
			return false;
		}

		if (expandedFacets === 'expand_first_number' && ((facetIndex + 1) > expandedFacetCount)) {
			return false;
		}

		return true;
	}

	#renderFacetValuesByType(facet) {
		if (facet.type === 'select') {
			return this.#renderFacetValuesSelect(facet);
		}

		if (facet.type === 'nested') {
			return this.#renderFacetValuesNested(facet);
		}

		if (facet.type === 'rangeslider') {
			return this.#renderFacetValueRange(facet);
		}

		if (this.#isRatingFacet(facet) && this.getPropValue('show-rating-facets')) {
			return this.#renderFacetValuesRating(facet);
		}

		return this.#renderFacetValuesControls(facet);
	}

	// Radio/Checkbox Facet
	#renderFacetValuesControls(facet) {
		return /*html*/`
			<fieldset
				class="mmx-product-list__facet-values mmx-form-fieldset"
				part="facet-values facet-values-list"
			>
				${this.#renderShowMoreFacetValues({ facet, facetValues: facet?.values ?? [] })}
			</fieldset>
		`;
	}

	#renderShowMoreFacetValues({ facet, facetValues, depth = 0, renderFacetValue = (options) => this.#renderFacetValueControl(options) }) {
		const displayShowMoreLinks = this.getPropValue('display-show-more-links');
		const showMoreThreshold = MMX.coerceNumber(this.getPropValue('show-more-threshold'));
		const facetCode = facet?.code ?? '';

		const showMoreOpen = this.#openShowMoreFacets.has(facetCode);

		let visibleFacetValues = facetValues;
		let hiddenFacetValues = [];

		if (displayShowMoreLinks && showMoreThreshold > 0 && facetValues.length > showMoreThreshold) {
			visibleFacetValues = facetValues.slice(0, showMoreThreshold);
			hiddenFacetValues = facetValues.slice(showMoreThreshold);
		}

		const hasHidden = hiddenFacetValues.length > 0;

		return /*html*/`
			${visibleFacetValues.map(facetValue => renderFacetValue({ facet, facetValue, depth })).join('')}

			${hasHidden ? /*html*/`
				<div
					class="mmx-form-fieldset mmx-product-list__facet-values-hidden ${showMoreOpen ? 'is-open' : ''}"
					part="facet-values facet-values-hidden"
					data-facet-code="${facetCode}"
					aria-hidden="${showMoreOpen ? 'false' : 'true'}"
					style="height:${showMoreOpen ? 'auto' : '0px'};"
				>
					${hiddenFacetValues.map(facetValue => renderFacetValue({ facet, facetValue, depth })).join('')}
				</div>

				<mmx-button
					data-style="secondary-link"
					class="mmx-product-list__facet-values-toggle"
					part="facet-values facet-values-toggle"
					data-facet-code="${facetCode}"
					aria-expanded="${showMoreOpen ? 'true' : 'false'}"
				>
					${showMoreOpen ? MMX.encodeEntities(this.getPropValue('show-less-text')) : MMX.encodeEntities(this.getPropValue('show-more-text'))}
				</mmx-button>
			` : ''}
		`;
	}

	#toggleShowMoreLessText(btn, isOpen) {
		btn.textContent = isOpen ? this.getPropValue('show-less-text') : this.getPropValue('show-more-text');
		btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
	}

	#openShowMoreFacets = new Set();

	#renderFacetValueControl({facet, facetValue, depth = 0, ariaLabel = '', caption = ''} = {}) {
		const controlType = this.#getFacetValueControlType(facet);
		const checked = facetValue.selected ? 'checked' : '';
		depth = MMX.coerceNumber(depth);

		return /*html*/`
			<label
				class="mmx-product-list__facet-value mmx-form-${controlType}"
				part="facet-value"
				style="--mmx-product-list__facet-value-depth: ${depth};"
				data-depth="${depth}"
			>
				<input
					type="${controlType}"
					class="mmx-form-${controlType}__input"
					name="${MMX.encodeEntities(facet.code)}"
					value="${MMX.encodeEntities(facetValue.value)}"
					${ariaLabel ? `aria-label="${MMX.encodeEntities(ariaLabel)}"` : ''}
					${checked}
				>
				${caption || /*html*/`
					<span class="mmx-form-caption mmx-form-${controlType}__caption">${facetValue.prompt}</span>
					${this.#renderFacetValueCount(facetValue)}
				`}
			</label>
		`;
	}

	#getFacetValueControlType(facet) {
		return facet.type === 'radio' ? 'radio' : 'checkbox';
	}

	#renderFacetValueCount(facetValue, {ariaHidden = false} = {}) {
		if (!this.#shouldShowFacetValueCount(facetValue)) {
			return '';
		}

		return /*html*/`
			<span
				part="facet-value-count"
				class="mmx-product-list__facet-value-count"
				${ariaHidden ? 'aria-hidden="true"' : ''}
			>(${facetValue.count})</span>
		`;
	}

	#shouldShowFacetValueCount(facetValue) {
		return this.getPropValue('show-facet-value-counts') && !isNaN(facetValue?.count);
	}

	// Rating Facet
	#renderFacetValuesRating(facet) {
		return /*html*/`
			<fieldset
				class="mmx-product-list__facet-values mmx-form-fieldset"
				part="facet-values facet-values-list facet-values-rating"
			>
				${this.#renderShowMoreFacetValues({
					facet,
					facetValues: facet?.values ?? [],
					renderFacetValue: (options) => this.#renderRatingFacetValueControl(options)
				})}
			</fieldset>
		`;
	}

	// The visible label is iconography, so the input carries a plain language name (ex. "4 stars & Up, 294 products")
	#renderRatingFacetValueControl({facet, facetValue, depth = 0} = {}) {
		const rating = MMX.coerceNumber(facetValue?.value);

		if (rating <= 0) {
			return this.#renderFacetValueControl({facet, facetValue, depth});
		}

		const controlType = this.#getFacetValueControlType(facet);

		return this.#renderFacetValueControl({
			facet,
			facetValue,
			depth,
			ariaLabel: this.#getRatingFacetValueLabel({rating, facetValue}),
			caption: /*html*/`
				${this.#renderRatingFacetValueCaption({controlType, rating})}
				${this.#renderFacetValueCount(facetValue, {ariaHidden: true})}
			`
		});
	}

	#getRatingFacetValueLabel({rating, facetValue} = {}) {
		const iconSet = this.getPropValue('rating-facet-icon-set');
		const suffix = this.getPropValue('rating-facet-suffix');
		const label = [rating, MMX.pluralize(iconSet, rating), suffix].filter(part => !MMX.valueIsEmpty(part)).join(' ');

		if (!this.#shouldShowFacetValueCount(facetValue)) {
			return label;
		}

		const count = MMX.coerceNumber(facetValue.count);

		return `${label}, ${count} ${MMX.pluralize('product', count)}`;
	}

	#renderRatingFacetValueCaption({controlType, rating} = {}) {
		const suffix = this.getPropValue('rating-facet-suffix');

		return /*html*/`
			<span
				class="mmx-form-caption mmx-form-${controlType}__caption mmx-product-list__facet-value-rating"
				part="facet-value-rating"
				aria-hidden="true"
			>
				<mmx-rating
					data-rating="${MMX.encodeEntities(rating)}"
					data-icon-set="${MMX.encodeEntities(this.getPropValue('rating-facet-icon-set'))}"
					data-active-color="${MMX.encodeEntities(this.getPropValue('rating-facet-active-color'))}"
					data-inactive-color="${MMX.encodeEntities(this.getPropValue('rating-facet-inactive-color'))}"
				></mmx-rating>
				${MMX.valueIsEmpty(suffix) ? '' : /*html*/`
					<span
						class="mmx-product-list__facet-value-rating-suffix"
						part="facet-value-rating-suffix"
					>${MMX.encodeEntities(suffix)}</span>
				`}
			</span>
		`;
	}

	#facetValues() {
		return this.shadowRoot.querySelectorAll('[part~="facet-value"]');
	}

	#onFacetValueClick(e) {
		this.#uncheckNestedFacetValues(e.currentTarget);
	}

	#uncheckNestedFacetValues(facetValue) {
		const currentDepth = MMX.coerceNumber(facetValue?.dataset?.depth);
		const nextFacetValue = facetValue?.nextElementSibling;
		const nextDepth = MMX.coerceNumber(nextFacetValue?.dataset?.depth);
		const nextCheckbox = nextFacetValue?.querySelector('[type="checkbox"]');

		if (nextDepth > currentDepth && nextCheckbox.checked) {
			nextCheckbox.checked = false;
			this.#uncheckNestedFacetValues(nextFacetValue);
		}
	}

	// Select Facet
	#renderFacetValuesSelect(facet) {
		return /*html*/`
			<div
				class="mmx-product-list__facet-values mmx-form-select"
				part="facet-values facet-values-select"
			>
				<select
					name="${MMX.encodeEntities(facet.code)}"
					class="mmx-form-select__dropdown"
					part="facet-values facet-values-select-dropdown"
					title="${MMX.encodeEntities(facet.name)} Facet Options"
				>
					<option value="">&lt;Select One&gt;</option>
					${facet?.values?.map(facetValue => this.#renderFacetValuesSelectOption({facet, facetValue})).join('')}
				</select>
			</div>
		`;
	}

	#renderFacetValuesSelectOption({facet, facetValue} = {}) {
		const selected = facetValue.selected ? 'selected' : '';

		return /*html*/`<option value="${MMX.encodeEntities(facetValue.value)}" ${selected}>${facetValue.prompt}</option>`;
	}

	// Nested Facet
	#renderFacetValuesNested(facet) {
		return /*html*/`
			<div
				class="mmx-product-list__facet-values mmx-form-fieldset"
				part="facet-values facet-values-nested"
			>
				${this.#renderFacetValuesNestedApplied({facet})}
				${this.#renderFacetValuesNestedUnapplied({facet})}
			</div>
		`;
	}

	#renderFacetValuesNestedApplied({facet}) {
		return facet.applied.map((facetValue, depth) => {
			return this.#renderFacetValueControl({
				facet,
				facetValue,
				depth
			});
		}).join('');
	}

	#renderFacetValuesNestedUnapplied({facet}) {
		return this.#renderShowMoreFacetValues({
			facet,
			facetValues: facet?.values ?? [],
			depth: facet.appliedValuesCount
		});
	}

	#renderFacetValueRange(facet) {
		const low = facet.selected_value_low || facet.value_low;
		const high = facet.selected_value_high || facet.value_high;
		const formatter = facet.formatting === 'currency' ? 'MMCurrencyFormatter' : '';

		return /*html*/`
			<div
				class="mmx-product-list__facet-values"
				part="facet-values facet-values-range"
			>
				<mmx-form-input-range
					data-name="${MMX.encodeEntities(facet.code)}"
					data-min="${MMX.encodeEntities(facet.value_low)}"
					data-max="${MMX.encodeEntities(facet.value_high)}"
					data-low="${MMX.encodeEntities(low)}"
					data-high="${MMX.encodeEntities(high)}"
					data-formatter="${formatter}"
				>
				</mmx-form-input-range>
			</div>
		`;
	}

	// Category Tree
	#renderCategoryTree() {
		if (!this.getPropValue('show-category-tree')) {
			return '';
		}

		return /*html*/`
			<slot part="category-tree" name="category-tree"></slot>
		`;
	}

	// Schema Data
	#renderJsonLd() {
		const data = this.#getJsonLdData();

		// Fragment: keep the server-rendered output when the JSON API returns no usable fragment output
		if (this.getPropValue('structured-data-mode') === 'fragment' && MMX.valueIsEmpty(data)) {
			return;
		}

		MMX.upsertJsonLd({parent: this, data});
	}

	#getJsonLdData() {
		const mode = this.getPropValue('structured-data-mode');

		if (mode === 'none' || !this.#products.length) {
			return null;
		}

		const listItems = this.#products
			.map((product) => (mode === 'fragment' ? this.#getFragmentListItem(product) : this.#getAutoListItem(product)))
			.filter((listItem) => !MMX.valueIsEmpty(listItem));

		if (!listItems.length) {
			return null;
		}

		const itemListElements = listItems.map((listItem, index) => {
			return {
				'@type': 'ListItem',
				position: index + 1,
				...listItem
			};
		});

		return {
			'@context': 'https://schema.org',
			'@type': 'ItemList',
			itemListElement: itemListElements,
			numberOfItems: itemListElements.length
		};
	}

	#getAutoListItem(product = {}) {
		return {
			name: product.name,
			url: product.url
		};
	}

	#getFragmentListItem(product = {}) {
		try {
			const productSchema = JSON.parse(product?.fragments?.[this.getPropValue('structured-data-fragment')]);

			if (productSchema?.constructor !== Object || MMX.valueIsEmpty(productSchema)) {
				return {};
			}

			return {
				name: productSchema.name,
				url: productSchema.url ?? productSchema.offers?.url
			};
		}
		catch {
			return {};
		}
	}
};

if (!customElements.get('mmx-product-list')) {
	customElements.define('mmx-product-list', MMX_ProductList);
}

/* mmx-bundle-component: mmx-quick-order */
window.MMX_QuickOrder ??= class MMX_QuickOrder extends MMX_Element {

	static get props() {
		return {
			'bask-url': {
				allowAny: true,
				default: MMX.longMerchantUrl({Screen: 'BASK'})
			},
			'add-row-style': {
				allowAny: true,
				default: 'primary-link'
			},
			'add-row-size': {
				allowAny: true,
				default: 'm'
			},
			'add-row-theme': {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'add-row-theme-class': {
				allowAny: true,
				default: ''
			},
			'add-row-text': {
				allowAny: true,
				default: 'Add Row'
			},
			'add-to-cart-style': {
				allowAny: true,
				default: 'primary'
			},
			'add-to-cart-size': {
				allowAny: true,
				default: 'm'
			},
			'add-to-cart-theme': {
				allowAny: true,
				isBoolean: true,
				default: false
			},
			'add-to-cart-theme-class': {
				allowAny: true,
				default: ''
			},
			'add-to-cart-text': {
				allowAny: true,
				default: 'Add to Cart'
			},
			'image-dimensions': {
				allowAny: true,
				default: '50x50'
			},
			'image-type': {
				allowAny: true,
				default: 'main'
			},
			'image-fit': {
				allowAny: true,
				default: 'contain'
			},
			'initial-row-count': {
				allowAny: true,
				isNumeric: true,
				default: 5
			},
			'message-inv-in': {
				allowAny: true,
				default: 'In Stock'
			},
			'message-attributes-required': {
				allowAny: true,
				default: 'Missing required attributes'
			},
			'message-product-available': {
				allowAny: true,
				default: 'Product ready'
			},
			'message-product-missing-short': {
				allowAny: true,
				default: 'Product not found'
			},
			'message-product-missing-long': {
				allowAny: true,
				default: 'This item was not found. Be sure that you have entered a valid product code or try a different value.'
			},
			'message-product-unavailable-short': {
				allowAny: true,
				default: 'Product unavailable'
			},
			'message-product-unavailable-long': {
				allowAny: true,
				default: `This item is unable to be purchased. It is likely out-of-stock or it has an invalid attribute selection.${String.fromCharCode(10)}${String.fromCharCode(10)}Remove the row or try a different attribute combination.`
			},
			'search-method': {
				allowAny: true,
				default: 'runtime'
			},
			'search-sort': {
				allowAny: true,
				default: 'disp_order'
			},
			'search-placeholder-code': {
				allowAny: true,
				default: 'Enter a product code...'
			},
			'search-placeholder-runtime': {
				allowAny: true,
				default: 'Search for a product...'
			},
			'search-results-title': {
				allowAny: true,
				default: ''
			},
			'enable-bulk': {
				isBoolean: true,
				default: true
			},
			'enable-csv': {
				isBoolean: true,
				default: true
			},
			'show-code' : {
				isBoolean: true,
				default: true
			},
			'show-discount' : {
				isBoolean: true,
				default: true
			},
			'show-link' : {
				isBoolean: true,
				default: true
			},
			'show-image': {
				isBoolean: true,
				default: true
			},
			'show-inv-message' : {
				isBoolean: true,
				default: true
			},
			'show-inv-available' : {
				isBoolean: true,
				default: true
			},
			'show-sku' : {
				isBoolean: true,
				default: true
			},
			'fallback-product-image': {
				allowAny: true,
				default: 'graphics/en-US/cssui/blank.gif'
			}
		};
	}

	styleResourceCodes = ['mmx-base', 'mmx-forms', 'mmx-text', 'mmx-button', 'mmx-quick-order'];
	renderUniquely = true;

	loadedProducts = new Map();
	maxCountForLoadQuery = 30;
	maxAdpmCount = 100;
	#selectingSearchResult = false;

	constructor() {
		super();
		this.makeComponent();
	}

	styles() {
		const dimensions = this.getPropValue('image-dimensions');
		const imageWidth = MMX.coerceNumber(dimensions?.split?.('x').at(0));
		const imageHeight = MMX.coerceNumber(dimensions?.split?.('x').at(1));

		return /*css*/`
			:host {
				--mmx-quick-order__image-width: ${imageWidth}px;
				--mmx-quick-order__image-height: ${imageHeight}px;
				--mmx-quick-order__image-fit: ${this.getPropValue('image-fit')};
				--mmx-quick-order__image-aspect-ratio: ${imageWidth} / ${imageHeight};
			}

			${this.stylesForShowImage()}
			${this.stylesForShowInvMessage()}
		`;
	}

	stylesForShowImage() {
		if (this.getPropValue('show-image')) {
			return '';
		}

		return /*css*/`
			mmx-featured-product::part(image-slider) {
				display: none;
			}
		`;
	}

	stylesForShowInvMessage() {
		if (this.getPropValue('show-inv-message')) {
			return '';
		}

		return /*css*/`
			mmx-featured-product::part(inventory-message) {
				display: none;
			}
		`;
	}

	render() {
		return /*html*/`
			<div part="wrapper" class="mmx-quick-order">
				<div part="title" class="mmx-quick-order__title">
					<slot name="title"></slot>
				</div>
				<div class="mmx-quick-order__form" part="form">
					${this.renderActions()}
					<div class="mmx-quick-order__row-container" part="row-container"></div>
					${this.renderAddRowButton()}
					${this.renderAddToCartButton()}
					<dialog class="mmx-quick-order__dialog" part="dialog">
						${this.renderBulkDialog()}
						${this.renderCsvDialog()}
					<div>
				</div>
			</div>
		`;
	}

	renderActions() {
		const enableBulkImport = this.getPropValue('enable-bulk');
		const enableCsvImport = this.getPropValue('enable-csv');

		if (!enableBulkImport && !enableCsvImport) {
			return '';
		}

		return /*html*/`
			<div class="mmx-quick-order__actions">
				${enableBulkImport ? /*html*/`<mmx-button class="mmx-quick-order__show-bulk" part="show-bulk" exportparts="button: show-bulk__inner" data-style="display-link">${this?.data?.bulk?.heading?.value ?? 'Bulk Import'}</mmx-button>` : ''}
				${enableCsvImport ? /*html*/`<mmx-button class="mmx-quick-order__show-csv" part="show-csv" exportparts="button: show-csv__inner"  data-style="display-link">${this?.data?.csv?.heading?.value ?? 'CSV Import'}</mmx-button>` : ''}
			</div>
		`;
	}

	renderAddRowButton() {
		return /*html*/`
			<mmx-button
				class="mmx-quick-order__add-row"
				part="add-row"
				exportparts="button: add-row__inner"
				data-style="${MMX.encodeEntities(this.getPropValue('add-row-style'))}"
				data-size="${MMX.encodeEntities(this.getPropValue('add-row-size'))}"
				data-theme="${MMX.encodeEntities(this.getPropValue('add-row-theme'))}"
				data-theme-class="${MMX.encodeEntities(this.getPropValue('add-row-theme-class'))}"
			>
				${this.renderThemeStylesheetTemplate(this.getPropValue('add-row-theme'))}
				<mmx-icon class="mmx-quick-order__add-row-icon" part="add-row-icon">add-circle</mmx-icon>${this.getPropValue('add-row-text')}
			</mmx-button>
		`;
	}

	renderAddToCartButton() {
		return /*html*/`
			<mmx-button
				class="mmx-quick-order__add-to-cart"
				part="add-to-cart"
				exportparts="button: add-to-cart__inner"
				data-style="${MMX.encodeEntities(this.getPropValue('add-to-cart-style'))}"
				data-size="${MMX.encodeEntities(this.getPropValue('add-to-cart-size'))}"
				data-theme="${MMX.encodeEntities(this.getPropValue('add-to-cart-theme'))}"
				data-theme-class="${MMX.encodeEntities(this.getPropValue('add-to-cart-theme-class'))}"
			>
				${this.renderThemeStylesheetTemplate(this.getPropValue('add-to-cart-theme'))}
				${this.getPropValue('add-to-cart-text')}
			</mmx-button>
		`;
	}

	renderBulkDialog() {
		const enableBulkImport = this.getPropValue('enable-bulk');

		if (!enableBulkImport) {
			return '';
		}

		return /*html*/`
			<div class="mmx-quick-order__bulk-container" hidden>
				${this.renderTextProperty(this?.data?.bulk?.subheading, {
					prefix: 'subheading_',
					className: 'mmx-quick-order__dialog-subheading',
					defaultStyle: 'subheading-s'
				})}
				${this.renderTextProperty(this?.data?.bulk?.heading, {
					prefix: 'heading_',
					className: 'mmx-quick-order__dialog-heading',
					defaultStyle: 'title-3'
				})}
				${this.renderTextProperty(this?.data?.bulk?.body, {
					prefix: 'body_',
					className: 'mmx-quick-order__dialog-body',
					defaultStyle: ''
				})}
				<textarea class="mmx-quick-order__bulk-textarea mmx-form-textarea" part="bulk-textarea" placeholder="${MMX.encodeEntities(this.csvArrayToString(this.exampleRows))}" required></textarea>
				${this.renderButtonProperty(this?.data?.bulk?.button, {
					className: 'mmx-quick-order__load-bulk'
				})}
				<button
					type="button"
					class="mmx-quick-order__dialog-close mmx-quick-order__cancel-bulk"
					part="dialog-close cancel-bulk"
					title="Close"
				>
					<mmx-icon class="mmx-quick-order__dialog-close-icon" part="dialog-close-icon">exit-circle</mmx-icon>
				</button>
			</div>
		`;
	}

	exampleRows = [
		['simple-product', '1'],
		['another-product', '10'],
		['with-attributes', '1', 'size', 'small', 'color', 'green', 'terms', true],
		['with-subscription', '1', 'subscription_term_descrip', 'Reorder annually'],
		['with-both', '1', 'color', 'green', 'subscription_term_descrip', 'Reorder annually']
	];

	renderCsvDialog() {
		const enableCsvImport = this.getPropValue('enable-csv');

		if (!enableCsvImport) {
			return '';
		}

		return /*html*/`
			<div class="mmx-quick-order__csv-container" hidden>
				${this.renderTextProperty(this?.data?.csv?.subheading, {
					prefix: 'subheading_',
					className: 'mmx-quick-order__dialog-subheading',
					defaultStyle: 'subheading-s'
				})}
				${this.renderTextProperty(this?.data?.csv?.heading, {
					prefix: 'heading_',
					className: 'mmx-quick-order__dialog-heading',
					defaultStyle: 'title-3'
				})}
				${this.renderTextProperty(this?.data?.csv?.body, {
					prefix: 'body_',
					className: 'mmx-quick-order__dialog-body',
					defaultStyle: ''
				})}
				<input class="mmx-quick-order__csv-file" part="csv-file" type="file" accept=".csv, .tsv, .txt" multiple required>
				${this.renderCsvExampleLink()}
				${this.renderButtonProperty(this?.data?.csv?.button, {
					className: 'mmx-quick-order__load-csv'
				})}
				<button
					type="button"
					class="mmx-quick-order__dialog-close mmx-quick-order__cancel-csv"
					part="dialog-close cancel-csv"
					title="Close"
				>
					<mmx-icon class="mmx-quick-order__dialog-close-icon" part="dialog-close-icon">exit-circle</mmx-icon>
				</button>
			</div>
		`;
	}

	renderCsvExampleLink() {
		return /*html*/`
			<mmx-button
				part="csv-example"
				data-style="primary-link"
				href="${MMX.encodeEntities(this.renderCsvExampleHref())}"
				download="quick-order-import.csv"
			>
				Download an example CSV file
			</mmx-button>
		`;
	}

	renderCsvExampleHref() {
		return encodeURI(`data:text/csv;charset=utf-8,${this.csvArrayToString(this.exampleRows)}`);
	}

	csvArrayToString(rows = [[]]) {
		const newline = String.fromCharCode(10);
		return rows.map(row => row.join(', ')).join(newline);
	}

	afterRender() {
		this.addRows(this.getPropValue('initial-row-count'));
		this.bindEvents();
	}

	onDataChange() {
		this.setSpacing(this.data?.advanced?.spacing);
		MMX.setElementAttributes(this, {
			'data-add-row-text': this?.data?.add_row_text?.value,
			'data-add-row-style': this.data?.add_row_text?.textsettings?.fields?.normal?.button_style?.value,
			'data-add-row-size': this.data?.add_row_text?.textsettings?.fields?.normal?.button_size?.value,
			'data-add-row-theme': this.data?.add_row_text?.textsettings?.fields?.normal?.button_theme?.theme_available,
			'data-add-row-theme-class': this.data?.add_row_text?.textsettings?.fields?.normal?.button_theme?.classname,
			'data-add-to-cart-text': this?.data?.add_to_cart_text?.value,
			'data-add-to-cart-style': this.data?.add_to_cart_text?.textsettings?.fields?.normal?.button_style?.value,
			'data-add-to-cart-size': this.data?.add_to_cart_text?.textsettings?.fields?.normal?.button_size?.value,
			'data-add-to-cart-theme': this.data?.add_to_cart_text?.textsettings?.fields?.normal?.button_theme?.theme_available,
			'data-add-to-cart-theme-class': this.data?.add_to_cart_text?.textsettings?.fields?.normal?.button_theme?.classname,
			'data-enable-bulk': MMX.isTruthy(this?.data?.bulk?.settings?.enabled),
			'data-enable-csv': MMX.isTruthy(this?.data?.csv?.settings?.enabled),
			'data-fallback-product-image': this.data?.fallback_product_image,
			'data-image-dimensions': this?.data?.advanced?.settings?.product?.image_group?.image_dimensions?.value,
			'data-image-fit': this?.data?.advanced?.settings?.product?.image_group?.image_fit?.value,
			'data-image-type': this?.data?.advanced?.settings?.product?.image_group?.image_type?.value,
			'data-initial-row-count': this?.data?.advanced?.settings?.initial_row_count?.value,
			'data-message-attributes-required': this?.data?.advanced?.settings?.messages?.attributes_required?.value,
			'data-message-product-available': this?.data?.advanced?.settings?.messages?.product_available?.value,
			'data-message-product-missing-short': this?.data?.advanced?.settings?.messages?.product_missing_short?.value,
			'data-message-product-missing-long': this?.data?.advanced?.settings?.messages?.product_missing_long?.value,
			'data-message-product-unavailable-short': this?.data?.advanced?.settings?.messages?.product_unavailable_short?.value,
			'data-message-product-unavailable-long': this?.data?.advanced?.settings?.messages?.product_unavailable_long?.value,
			'data-search-method': this?.data?.advanced?.settings?.search_method?.value,
			'data-search-sort': MMX.concatenateSortBy(this?.data?.advanced?.settings?.search_sort?.value, this?.data?.advanced?.settings?.search_sort_customfield?.value),
			'data-search-placeholder-code': this?.data?.advanced?.settings?.search_placeholder_code?.value,
			'data-search-placeholder-runtime': this?.data?.advanced?.settings?.search_placeholder_runtime?.value,
			'data-search-results-title': this?.data?.advanced?.settings?.search_results_title?.value,
			'data-show-code': MMX.isTruthy(this?.data?.advanced?.settings?.product?.show_code?.value),
			'data-show-discount': MMX.isTruthy(this?.data?.advanced?.settings?.product?.show_discount?.value),
			'data-show-image': MMX.isTruthy(this?.data?.advanced?.settings?.product?.image_group?.settings?.enabled),
			'data-show-inv-available': MMX.isTruthy(this?.data?.advanced?.settings?.product?.show_inv_available?.value),
			'data-show-inv-message': MMX.isTruthy(this?.data?.advanced?.settings?.product?.show_inv_message?.value),
			'data-show-link': MMX.isTruthy(this?.data?.advanced?.settings?.product?.show_link?.value),
			'data-show-sku': MMX.isTruthy(this?.data?.advanced?.settings?.product?.show_sku?.value)
		});
	}

	bindEvents() {
		this.addRowButton().addEventListener('click', (e) => {
			this.onAddRowButtonClick(e);
		});

		this.addToCartButton().addEventListener('click', () => {
			this.onAddToCartButtonClick();
		});

		this.dialog().addEventListener('close', () => {
			this.onDialogClose();
		});

		this.bindBulkEvents();
		this.bindCsvEvents();
	}

	// Utilities
	first(array = []){
		return Array.from(array ?? []).at(0);
	}

	isKeyboardEvent(e) {
		if (typeof e === 'undefined') {
			return false;
		}

		if (typeof e?.pointerType === 'string') {
			return e.pointerType === '';
		}

		return MMX.coerceNumber(e?.offsetX) === 0 && MMX.coerceNumber(e?.offsetY) === 0;
	}

	scrollIntoView(element) {
		element?.scrollIntoView({
			behavior: 'smooth',
			block: 'center'
		});
	}

	setElementHidden(element, hidden = false) {
		if (element) {
			element.hidden = hidden;
		}
	}

	// Dialog Elements
	dialog() {
		return this.shadowRoot.querySelector('.mmx-quick-order__dialog');
	}

	// Dialog Events
	onDialogClose() {
		this.hideCsv();
		this.hideBulk();
	}

	// Dialog Methods
	showDialog() {
		this.dialog().showModal();
	}

	hideDialog() {
		this.dialog().close();
		this.setElementHidden(this.csvContainer(), true);
		this.setElementHidden(this.bulkContainer(), true);
	}

	// Bulk Elements
	bulkContainer() {
		return this.shadowRoot.querySelector('.mmx-quick-order__bulk-container');
	}

	showBulkButton() {
		return this.shadowRoot.querySelector('.mmx-quick-order__show-bulk');
	}

	loadBulkButton() {
		return this.shadowRoot.querySelector('.mmx-quick-order__load-bulk');
	}

	cancelBulkButton() {
		return this.shadowRoot.querySelector('.mmx-quick-order__cancel-bulk');
	}

	bulkTextarea() {
		return this.shadowRoot.querySelector('.mmx-quick-order__bulk-textarea');
	}

	// Bulk Events
	bindBulkEvents() {
		if (!this.getPropValue('enable-bulk')) {
			return;
		}

		this.showBulkButton()?.addEventListener('click', () => {
			this.onShowBulkButtonClick();
		});

		this.loadBulkButton()?.addEventListener('click', () => {
			this.onLoadBulkButtonClick();
		});

		this.cancelBulkButton()?.addEventListener('click', () => {
			this.onCancelBulkButtonClick();
		});
	}

	onShowBulkButtonClick() {
		this.showBulk();
	}

	onLoadBulkButtonClick() {
		this.importBulk();
	}

	onCancelBulkButtonClick() {
		this.hideBulk();
	}

	// Bulk Methods
	showBulk() {
		this.setElementHidden(this.bulkContainer(), false);
		this.showDialog();
	}

	hideBulk() {
		this.hideDialog();
	}

	importBulk() {
		const textarea = this.bulkTextarea();

		if (!textarea.reportValidity()) {
			return;
		}

		this.hideBulk();
		this.parseImportAndLoadProducts(textarea.value);
		textarea.value = '';
	}

	// CSV Elements
	csvContainer() {
		return this.shadowRoot.querySelector('.mmx-quick-order__csv-container');
	}

	showCsvButton() {
		return this.shadowRoot.querySelector('.mmx-quick-order__show-csv');
	}

	loadCsvButton() {
		return this.shadowRoot.querySelector('.mmx-quick-order__load-csv');
	}

	cancelCsvButton() {
		return this.shadowRoot.querySelector('.mmx-quick-order__cancel-csv');
	}

	csvFile() {
		return this.shadowRoot.querySelector('.mmx-quick-order__csv-file');
	}

	// CSV Events
	bindCsvEvents() {
		if (!this.getPropValue('enable-csv')) {
			return;
		}

		this.showCsvButton()?.addEventListener('click', () => {
			this.onShowCsvButtonClick();
		});

		this.loadCsvButton()?.addEventListener('click', () => {
			this.onLoadCsvButtonClick();
		});

		this.cancelCsvButton()?.addEventListener('click', () => {
			this.onCancelCsvButtonClick();
		});
	}

	onShowCsvButtonClick() {
		this.showCsv();
	}

	onLoadCsvButtonClick() {
		this.importCsv();
	}

	onCancelCsvButtonClick() {
		this.hideCsv();
	}

	// CSV Methods
	showCsv() {
		this.setElementHidden(this.csvContainer(), false);
		this.showDialog();
	}

	hideCsv() {
		this.hideDialog();
	}

	importCsv() {
		const csvFile = this.csvFile();
		const importFiles = [...csvFile.files];
		const fileContents = [];

		if (!csvFile.reportValidity()) {
			return;
		}

		importFiles.forEach(importFile => {
			const fileReader = new FileReader();

			fileReader.addEventListener('error', () => {
				alert(`An error occurred reading file "${importFile.name}". Please confirm the file exists and is readable, then try again.`);
			});

			fileReader.addEventListener('load', () => {
				fileContents.push(fileReader.result);
				if (fileContents.length === importFiles.length) {
					this.importedCsv(fileContents);
				}
			});

			fileReader.readAsText(importFile);
		});

		csvFile.value = null;
	}

	importedCsv(fileContents = []) {
		this.hideCsv();
		fileContents.forEach(fileContent => {
			this.parseImportAndLoadProducts(fileContent);
		});
	}

	// Form Elements
	rowContainer() {
		return this.shadowRoot.querySelector('.mmx-quick-order__row-container');
	}

	rows() {
		return this.shadowRoot.querySelectorAll('.mmx-quick-order__row');
	}

	addRowButton() {
		return this.shadowRoot.querySelector('.mmx-quick-order__add-row');
	}

	addToCartButton() {
		return this.shadowRoot.querySelector('.mmx-quick-order__add-to-cart');
	}

	// Form Events
	onAddRowButtonClick(e) {
		this.addRow();

		if (this.isKeyboardEvent(e)) {
			this.focusLastSearchInput();
		}
	}

	onAddToCartButtonClick() {
		this.addSelectedProductsToCart();
	}

	enableAddToCartButton() {
		this.addToCartButton().disabled = false;
	}

	disableAddToCartButton() {
		this.addToCartButton().disabled = true;
	}

	// Form Methods
	getBaskUrl() {
		return this.getPropValue('bask-url');
	}

	addRows(count = 1) {
		for(let i = 0; i < count; i++) {
			this.addRow();
		}
	}

	addRow(values = {}, method = 'append') {
		const row = this.createRow(values);

		if (method === 'prepend') {
			this.rowContainer().prepend(row);
		} else {
			this.rowContainer().append(row);
		}

		this.bindRowEvents(row);
		return row;
	}

	addSelectedProductsToCart() {
		if (this.addToCartButton().disabled) {
			return;
		}

		this.disableAddToCartButton();
		const results = this.validateRows();

		if (results.invalid.length) {
			this.reportInvalidResults(results.invalid);
			this.enableAddToCartButton();
			return;
		}

		if (results.unavailable.length) {
			this.reportUnavailableResults(results.unavailable);
			this.enableAddToCartButton();
			return;
		}

		if (results.unselected.length) {
			this.reportUnselectedResults(results.unselected);
			this.enableAddToCartButton();
			return;
		}

		if (results.unselected.length) {
			this.reportUnselectedResults(results.unselected);
			return;
		}

		if (results.valid.length) {
			this.adpmValidResults(results.valid)
				.finally(() => {
					this.enableAddToCartButton();
					this.visitBASK();
				});
			return;
		}

		this.enableAddToCartButton();
	}

	visitBASK() {
		window.location = this.getBaskUrl();
	}

	validateRows() {
		const results = {
			empty: [],
			unavailable: [],
			unselected: [],
			invalid: [],
			valid: []
		};

		[...this.rows()].forEach(row => {
			const result = this.validateRow(row);

			if (!result.hasSearchQuery) {
				results.empty.push(result);
			}
			else if (!result.hasSelection) {
				results.unselected.push(result);
			}
			else if (!result.hasValidAttributes) {
				results.invalid.push(result);
			}
			else if (!result.hasAvailableProduct) {
				results.unavailable.push(result);
			}
			else {
				results.valid.push(result);
			}
		});

		return results;
	}

	validateRow(row) {
		const featuredProduct = this.rowFeaturedProduct(row);
		const searchInput = this.rowSearchInput(row);

		const result = {
			row,
			searchInput,
			featuredProduct,
			hasSearchQuery: searchInput?.value?.length > 0,
			hasSelection: featuredProduct ? true : false,
			hasValidAttributes: featuredProduct?.formValidity?.hasValidAttributes ?? false,
			hasAvailableProduct: featuredProduct?.formValidity?.canPurchase ?? false
		};

		return result;
	}

	reportInvalidResults([invalidResult] = []) {
		invalidResult.featuredProduct.reportFormValidity();
	}

	reportUnavailableResults([disabledResult] = []) {
		const searchInput = this.rowSearchInput(disabledResult.row);
		this.scrollIntoView(searchInput);
		searchInput.focus();
		alert(this.getPropValue('message-product-unavailable-long'));
	}

	reportUnselectedResults([unselectedResult] = []) {
		this.scrollIntoView(unselectedResult.searchInput);
		unselectedResult.searchInput.focus();
		alert(this.getPropValue('message-product-missing-long'));
	}

	adpmValidResults(validResults = []) {
		if (!Array.isArray(validResults) || !validResults.length) {
			return Promise.resolve();
		}

		const adpmChunk = validResults.splice(0, this.maxAdpmCount);
		const adpmForm = this.createAdpmFormFromValidResults(adpmChunk);

		return MMX.fetchForm(adpmForm)
			.catch(response => {})
			.finally(() => {
				if (validResults.length) {
					return this.adpmValidResults(validResults);
				}
			});
	}

	createAdpmFormFromValidResults(validResults = []) {
		const adpmForm = MMX.createElement({
			type: 'form',
			attributes: {
				method: 'POST',
				action: this.getBaskUrl()
			},
			content: /*html*/`
				<input type="hidden" name="Action" value="ADPM">
				<input type="hidden" name="Attributes" value="Yes">
			`
		});

		validResults.forEach((result, i) => {
			const adprFormData = result.featuredProduct?.formData ?? new FormData();
			const nameRoot = `Products[${i+1}]`;

			for (const [adprName, adprValue] of adprFormData.entries()) {
				const adpmField = document.createElement('input');
				adpmField.setAttribute('type', 'hidden');

				if (adprName === 'Product_Code') {
					adpmField.setAttribute('name', `${nameRoot}:code`);
					adpmField.value = adprValue;
				}
				else if (adprName === 'Quantity') {
					adpmField.setAttribute('name', `${nameRoot}:quantity`);
					adpmField.value = this.rowQuantityInput(result.row).value;
				}
				else if (adprName === 'Product_Subscription_Term_ID') {
					adpmField.setAttribute('name', `${nameRoot}:subterm_id`);
					adpmField.value = adprValue;
				}
				else if (adprName.indexOf('Product_Attributes') > -1) {
					adpmField.setAttribute('name', `${nameRoot}:${adprName.replace('Product_Attributes', 'attributes')}`);
					adpmField.value = adprValue;
				}

				if (adpmField.name) {
					adpmForm.appendChild(adpmField);
				}
			}
		});

		return adpmForm;
	}

	// Row Elements
	removeRowButtons(parent = this.shadowRoot) {
		return parent.querySelectorAll('.mmx-quick-order__remove');
	}

	rowRemoveButton(row) {
		return this.first(this.removeRowButtons(row));
	}

	searchInputs(parent = this.shadowRoot) {
		return parent.querySelectorAll('.mmx-quick-order__search-input');
	}

	rowSearchInput(row) {
		return this.first(this.searchInputs(row));
	}

	quantityInputs(parent = this.shadowRoot) {
		return parent.querySelectorAll('.mmx-quick-order__quantity');
	}

	rowQuantityInput(row) {
		return this.first(this.quantityInputs(row));
	}

	searchResultsContainers(parent = this.shadowRoot) {
		return parent.querySelectorAll('.mmx-quick-order__search-results-container');
	}

	rowSearchResultsContainer(row) {
		return this.first(this.searchResultsContainers(row));
	}

	searchResults(parent = this.shadowRoot) {
		return parent.querySelectorAll('.mmx-quick-order__search-result');
	}

	isSearchResult(element) {
		return element?.classList?.contains('mmx-quick-order__search-result') === true;
	}

	selectedProductContainers(parent = this.shadowRoot) {
		return parent.querySelectorAll('.mmx-quick-order__selected-product');
	}

	rowSelectedProductContainer(row) {
		return this.first(this.selectedProductContainers(row));
	}

	featuredProducts(parent = this.shadowRoot) {
		return parent.querySelectorAll('mmx-featured-product');
	}

	rowFeaturedProduct(row) {
		return this.first(this.featuredProducts(row));
	}

	statusMessage(parent = this.shadowRoot) {
		return parent.querySelectorAll('.mmx-quick-order__status-message');
	}

	rowStatusMessage(row) {
		return this.first(this.statusMessage(row));
	}

	// Row Methods
	createRow({search = '', quantity = 1} = {}) {
		const placeholder = this.getPropValue('search-method') === 'code' ? this.getPropValue('search-placeholder-code') : this.getPropValue('search-placeholder-runtime');
		return MMX.createElement({
			type: 'div',
			attributes: {
				class: 'mmx-quick-order__row',
				part: 'row'
			},
			content: /*html*/`
				<input class="mmx-quick-order__search-input" part="search-input" type="search" placeholder="${MMX.encodeEntities(placeholder)}" value="${MMX.encodeEntities(search)}">
				<div class="mmx-quick-order__search-results-container" part="search-results-container"></div>
				<input class="mmx-quick-order__quantity" part="quantity" type="number" value="${MMX.coerceNumber(quantity, 1)}" min="1" step="1" placeholder="1" required>
				<mmx-button class="mmx-quick-order__remove" part="remove" data-width="full" data-style="secondary" title="Remove">
					<mmx-icon class="mmx-quick-order__remove-icon" part="remove-icon">remove</mmx-icon>
				</mmx-button>
				<div class="mmx-quick-order__selected-product" part="selected-product"></div>
				<div class="mmx-quick-order__status-message" part="status-message"></div>
			`
		});
	}

	closestRow(element) {
		return element.closest('.mmx-quick-order__row');
	}

	resetRows(rows = []) {
		rows.forEach(row => this.resetRow(row));
	}

	resetRow(row) {
		this.clearRowSearchInput(row);
		this.clearRowSearchResultsContainer(row);
		this.clearRowSelectedProductContainer(row);
		this.clearRowStatusMessage(row);
		this.resetRowQuantity(row);
	}

	setRowSearchInput(row, value) {
		this.rowSearchInput(row).value = value;
	}

	clearRowSearchInput(row) {
		this.setRowSearchInput(row, '');
	}

	setRowQuantity(row, quantity) {
		this.rowQuantityInput(row).value = quantity;
	}

	resetRowQuantity(row) {
		this.setRowQuantity(row, 1);
	}

	coerceQuantityValidity(row) {
		const quantity = this.rowQuantityInput(row);

		if (quantity.checkValidity()) {
			return;
		}

		quantity.stepUp();
		quantity.stepDown();

		if (isNaN(quantity.value)) {
			quantity.value = quantity.min;
		}
	}

	focusLastSearchInput() {
		const lastRow = Array.from(this.rows()).at(-1);
		const lastSearchInputs = this.searchInputs(lastRow);
		lastSearchInputs[0].focus();
	}

	// Row Events
	bindRowEvents(row) {
		row.addEventListener('focusout', (e) => {
			this.onRowFocusout(row, e);
		});

		row.addEventListener('keydown', (e) => {
			this.onRowKeydown(row, e);
		});

		const removeButton = this.rowRemoveButton(row);
		removeButton.addEventListener('click', (e) => {
			this.onRemoveButtonClick(e);
		});

		const quantityInput = this.rowQuantityInput(row);
		quantityInput.addEventListener('blur', () => {
			this.onQuantityBlur(row);
		});

		const searchInput = this.rowSearchInput(row);
		searchInput.addEventListener('focus', (e) => {
			this.onSearchFocus(row, e);
		});

		searchInput.addEventListener('input', (e) => {
			this.onSearchInput(e);
		});
	}

	onRowFocusout(row, e) {
		if (e.relatedTarget?.classList.contains('mmx-quick-order__search-input') || e.relatedTarget?.classList.contains('mmx-quick-order__search-result')) {
			return;
		}

		if(!this.#selectingSearchResult) {
			this.hideRowSearchResultsContainer(row);
			this.updateRowStatusMessage(row);
		}
	}

	onRowKeydown(row, e) {
		if (e.key === 'ArrowUp') {
			this.focusNextResult(row, 'prev', e);
		}
		else if (e.key === 'ArrowDown') {
			this.focusNextResult(row, 'next', e);
		}
		else if (e.key === 'Escape') {
			this.onEscapeKeydown(row, e);
		}
	}

	focusNextResult(row, direction = 'next', e) {
		const activeElement = this.shadowRoot.activeElement;
		const searchResults = [...this.searchResults(row)];
		const defaultIndex = direction === 'prev' ? -1 : 0;

		if (!searchResults.length) {
			return;
		}

		if (this.isSearchResult(activeElement)) {
			e.preventDefault?.();
			if (direction === 'next' && this.isSearchResult(activeElement.nextElementSibling)) {
				activeElement.nextElementSibling.focus();
			}
			else if (direction === 'prev' && this.isSearchResult(activeElement.previousElementSibling)) {
				activeElement.previousElementSibling.focus();
			}
			else {
				searchResults.at(defaultIndex).focus();
			}
		}
		else if (activeElement === this.rowSearchInput(row)) {
			e.preventDefault?.();
			searchResults.at(defaultIndex).focus();
		}
	}

	onEscapeKeydown(row, e) {
		const searchInput = this.rowSearchInput(row);
		if (e.target === searchInput) {
			this.resetRow(row);
			return;
		}
		else if (this.isSearchResult(e.target)) {
			searchInput.focus();
		}
	}

	onRemoveButtonClick(e) {
		const button = e.target;
		const row = this.closestRow(button);
		const nextRow = row.nextElementSibling;
		const nextSearchInputs = nextRow ? this.searchInputs(nextRow) : null;
		const previousRow = row.previousElementSibling;
		const previousSearchInputs = previousRow ? this.searchInputs(previousRow) : null;
		const siblingRowExists = nextRow || previousRow;

		row.remove();

		if (!siblingRowExists) {
			this.addRow();
		}

		if (!this.isKeyboardEvent(e)) {
			return;
		}

		if (nextSearchInputs) {
			nextSearchInputs[0].focus();
		}
		else if (previousSearchInputs) {
			previousSearchInputs[0].focus();
		}
	}

	onQuantityBlur(row) {
		this.coerceQuantityValidity(row);
	}

	// Status Methods
	updateRowStatusMessage(row) {
		const result = this.validateRow(row);

		if (!result.hasSearchQuery) {
			return this.clearRowStatusMessage(row);
		}

		if (!result.hasSelection) {
			return this.setRowStatusInfo(row, this.getPropValue('message-product-missing-short'));
		}

		if (!result.hasValidAttributes) {
			return this.setRowStatusWarning(row, this.getPropValue('message-attributes-required'));
		}

		if (!result.hasAvailableProduct) {
			return this.setRowStatusError(row, this.getPropValue('message-product-unavailable-short'));
		}

		return this.setRowStatusSuccess(row, this.getPropValue('message-product-available'));
	}

	clearRowStatusMessage(row) {
		this.setRowStatus(row, '', '');
	}

	setRowStatusError(row, message, icon = 'error') {
		this.setRowStatus(row, 'error', message, icon);
	}

	setRowStatusInfo(row, message, icon = 'warning') {
		this.setRowStatus(row, 'info', message, icon);
	}

	setRowStatusWarning(row, message, icon = 'warning') {
		this.setRowStatus(row, 'warning', message, icon);
	}

	setRowStatusSuccess(row, message, icon = 'check') {
		this.setRowStatus(row, 'success', message, icon);
	}

	setRowStatus(row, type = '', message = '', icon = '') {
		if (!(row instanceof HTMLElement)) {
			return;
		}

		row.setAttribute('data-status', type);

		if (typeof message !== 'string') {
			return;
		}

		row.title = message;

		const statusMessage = this.rowStatusMessage(row);
		statusMessage.innerHTML = /*html*/`
			${typeof icon === 'string' && icon.length > 0 ? /*html*/`<mmx-icon data-name="${MMX.encodeEntities(icon)}"></mmx-icon>` : ''}
			${message}
		`;
	}

	// Search
	onSearchFocus(row, e) {
		this.showRowSearchResultsContainer(this.closestRow(e.target));
		this.clearRowStatusMessage(row);
	}

	onSearchInput(e) {
		const searchInput = e.target;
		if (!searchInput.value.trim().length) {
			this.resetRow(this.closestRow(searchInput));
			return;
		}

		this.debouncedSearch(searchInput);
	}

	debouncedSearch = MMX.debounce((input) => {
		this.runtimeSearch(input);
	}, 500);

	runtimeSearch(input) {
		const query = input.value;

		MMX.Runtime_JSON_API_Call({
			params: {
				function: 'Runtime_ProductList_Load_Query',
				count: this.maxCountForLoadQuery,
				sort: this.getPropValue('search-sort'),
				filter: [
					this.getSearchFilter(query),
					...this.getProductListFilters()
				]
			}
		})
		.then(response => {
			const row = this.closestRow(input);
			this.handleSearchResponse(row, response);
		})
		.catch(response => {});
	}

	getSearchFilter(query) {
		if (this.getPropValue('search-method') === 'code') {
			return {
				name: 'search',
				value: [
					{
						field: 'code',
						operator: 'EQ',
						value: query
					}
				]
			};
		} else {
			return {
				name: 'runtime_search',
				value: query
			};
		}
	}

	getProductListFilters() {
		const featuredProduct = this.createFeaturedProduct();
		return featuredProduct.getDefaultFilters();
	}

	getOnDemandColumns() {
		const columns = ['sale_price'];

		if (this?.data?.advanced?.settings?.product?.show_inv_message?.value || this?.data?.advanced?.settings?.product?.show_inv_available?.value) {
			columns.push('inventory');
		}

		return columns;
	}

	handleSearchResponse(row, response) {
		const products = response?.data?.data;

		if (!Array.isArray(products)) {
			return;
		}

		this.saveProducts(products);
		this.renderSearchResultContainer(row, products);
	}

	saveProducts(products = []) {
		if (!Array.isArray(products)) {
			return;
		}

		products.forEach(product => {
			this.loadedProducts.set(String(product?.code), product);
		});
	}

	renderSearchResultContainer(row, products) {
		if (!products.length) {
			this.setRowNoSearchResults(row);
			return;
		}

		if (this.getPropValue('search-method') === 'code' && products.length === 1) {
			this.setRowSelectedProductContainer(row, products[0].code);
			return;
		}

		this.renderRowSearchResults(row, products);
	}

	showRowSearchResultsContainer(row) {
		this.rowSearchResultsContainer(row).style.display = '';
	}

	hideRowSearchResultsContainer(row) {
		this.rowSearchResultsContainer(row).style.display = 'none';
	}

	clearRowSearchResultsContainer(row) {
		this.rowSearchResultsContainer(row).innerHTML = '';
	}

	setRowNoSearchResults(row) {
		this.clearRowSelectedProductContainer(row);
		this.clearRowSearchResultsContainer(row);
		this.updateRowStatusMessage(row);
	}

	renderRowSearchResults(row, products) {
		this.showRowSearchResultsContainer(row);

		if (!Array.isArray(products)) {
			return;
		}

		const searchResultsTitle = this.getPropValue('search-results-title');

		this.rowSearchResultsContainer(row).innerHTML = /*html*/`
			${searchResultsTitle?.length ? /*html*/`<mmx-text part="search-results-title" data-style="title-4">${searchResultsTitle}</mmx-text>` : ''}
			${products.map(product => this.renderSearchResult(product)).join('')}
		`;
		this.bindRowSearchResultsEvents(row);
	}

	bindRowSearchResultsEvents(row) {
		this.searchResults(row).forEach(searchResult => {
			searchResult.addEventListener('mousedown', () => {
				this.#selectingSearchResult = true;
			});

			searchResult.addEventListener('mouseup', () => {
				this.onSearchResultSelected(searchResult);
				this.#selectingSearchResult = false;
			});

			searchResult.addEventListener('keyup', (e) => {
				if (['Enter', ' '].includes(e.key)){
					this.onSearchResultSelected(searchResult);
				}
			});
		});
	}

	// Product
	renderSearchResult(product = {}) {
		const hasImage = this.getPropValue('show-image') ? 'has-image' : '';

		return /*html*/`
			<button part="search-result" class="mmx-quick-order__search-result ${hasImage}" type="button" data-product-code="${MMX.encodeEntities(product.code)}">
				${this.renderImage(product)}
				<div part="search-result-content" class="mmx-quick-order__search-result-content">
					${this.getPropValue('show-code') ? /*html*/`<div part="search-result-code" class="type-paragraph-xs">Code: ${product.code}</div>` : ''}
					${this.getPropValue('show-sku') && !MMX.valueIsEmpty(product?.sku) ? /*html*/`<div part="search-result-sku" class="type-paragraph-xs">SKU: ${product.sku}</div>` : ''}
					<div part="search-result-name" class="type-product-name">${product.name}</div>
					${this.renderPrice(product)}
					${this.renderInventory(product)}
					${this.getPropValue('show-inv-available') && product.inv_active ? /*html*/`<div part="search-result-inv-available" class="type-paragraph-xs">Available: ${product.inv_available ?? '&infin;'}</div>` : ''}
					${this.getPropValue('show-link') ? /*html*/`<a part="search-result-link" exportparts="button: search-result-link__inner" class="mmx-button mmx-button__link mmx-button__size--s mmx-button__link mmx-button__primary-link" href="${MMX.encodeEntities(product.url)}" target="_blank">View Product</a>` : ''}
				</div>
			</button>
		`;
	}

	renderImage(product = {}) {
		const showImage = this.getPropValue('show-image');

		if (!showImage) {
			return '';
		}

		product.image = this.getProductImage(product, showImage);

		return /*html*/`
			<img
				part="search-result-image"
				class="mmx-quick-order__search-result-image"
				src="${MMX.encodeEntitiesURI(product.image.url)}"
				width="${MMX.encodeEntities(product.image.width)}"
				height="${MMX.encodeEntities(product.image.height)}"
				loading="lazy"
				alt=""
			>
		`;
	}

	getProductImage(product = {}, showImage = true) {
		const defaultImage = {
			url: this.getPropValue('fallback-product-image'),
			height: '',
			width: ''
		};

		if (!showImage) {
			return defaultImage;
		}

		const imageType = this.getPropValue('image-type');
		const image = product?.images?.find(image => image.code === imageType) ?? product?.images?.at(0);

		if (!image) {
			return defaultImage;
		}

		const imageDimensions = this.getPropValue('image-dimensions');
		return image?.sizes?.[imageDimensions] ?? image?.sizes?.original ?? defaultImage;
	}

	renderInventory(product = {}) {
		if (!this.getPropValue('show-inv-message')) {
			return '';
		}

		return /*html*/`
			<div
				part="search-result-inv-message search-result-inv-message--${MMX.encodeEntities(product.inv_level)}"
				class="type-paragraph-xs mmx-quick-order__search-result-inv-level--${MMX.encodeEntities(product.inv_level)}"
			>
				${product.inv_active ? product.inv_short : this.getPropValue('message-inv-in')}
			</div>
		`;
	}

	renderPrice(product = {}) {
		const showDiscount = this.getPropValue('show-discount');
		product.additional_price_display = showDiscount ? product.formatted_base_price : '';

		return /*html*/`
			<div part="search-result-prices" class="type-product-prices">
				<span part="search-result-price" class="type-product-price">${product.formatted_sale_price}</span>
				${product.additional_price_display.length && product.additional_price_display !== product.formatted_sale_price ? /*html*/`<span part="search-result-additional-price" class="type-product-additional-price">${product.additional_price_display}</span>` : ''}
			</div>
		`;
	}

	// Selected Product
	onSearchResultSelected(searchResult) {
		this.setRowSelectedProductContainer(this.closestRow(searchResult), searchResult.dataset.productCode);
	}

	setRowSelectedProductContainer(row, productCode = '', attributeValues = {}) {
		const product = this.loadedProducts.get(String(productCode));

		if (!product) {
			return;
		}

		this.hideRowSearchResultsContainer(row);
		this.renderRowSelectedProductContainer(row, product, attributeValues);
		this.focusRowQuantityAfterSelection(row);
		this.updateRowStatusMessage(row);
	}

	focusRowQuantityAfterSelection(row) {
		const input = this.rowQuantityInput(row);

		if (document.activeElement?.shadowRoot?.activeElement?.part?.value === 'quantity') {
			return;
		}

		if (this.getPropValue('search-method') === 'runtime') {
			input.focus();
		}
	}

	clearRowSelectedProductContainer(row) {
		this.rowSelectedProductContainer(row).innerHTML = '';
	}

	renderRowSelectedProductContainer(row, product = {}, attributeValues = {}) {
		const selectedProductContainer = this.rowSelectedProductContainer(row);
		selectedProductContainer.innerHTML = '';
		const featuredProduct = this.createFeaturedProduct(product);
		featuredProduct.product = this.selectProductAttributeValues(product, attributeValues);
		featuredProduct.classList.add(`has-inv-level--${product.inv_level}`);
		selectedProductContainer.append(featuredProduct);
		this.bindRowSelectedProductContainerEvents(row);
	}

	selectProductAttributeValues(product = {}, attributeValues = {}) {
		const updatedProduct = MMX.copy(product);

		for (const key in attributeValues) {
			const attributeValue = attributeValues[key];
			const [attributeCode, linkedAttributeCode] = String(key).split(' ');
			const attribute = this.findAttributeByCode(updatedProduct.attributes, attributeCode) ?? this.findAttributeByCode(updatedProduct.attributes, key);

			if (!attribute) {
				continue;
			}

			if (attribute.attemp_id > 0) {
				const linkedAttribute = this.findAttributeByCode(attribute.attributes, linkedAttributeCode);

				if (linkedAttribute) {
					linkedAttribute.value = attributeValue;
				}
			} else {
				attribute.value = attributeValue;
			}
		}

		updatedProduct?.subscriptionterms?.map(term => {
			term.selected = attributeValues?.subscription_term_descrip === term.descrip || attributeValues?.subscription_term_id === term.id;
			return term;
		});

		return updatedProduct;
	}

	findAttributeByCode(attributes = [], code) {
		return attributes?.find(attribute => MMX.normalizeCode(attribute.code) === MMX.normalizeCode(code));
	}

	createFeaturedProduct(product) {
		const imageDimensions = this.getPropValue('image-dimensions');
		return MMX.createElement({
			type: 'mmx-featured-product',
			attributes: {
				'data-bask-url': this.getBaskUrl(),
				'data-init': 'script',
				'data-desktop-image-size': imageDimensions,
				'data-mobile-image-size': imageDimensions,
				part: 'selected-product-featured-product',
				exportparts: [
					'product-code: selected-product-code',
					'product-sku: selected-product-sku',
					'product-name: selected-product-name',
					'pricing: selected-product-prices',
					'current-price: selected-product-price',
					'original-price: selected-product-additional-price',
					'inventory-message: selected-product-inv-message'
				].join(', ')
			},
			content: /*html*/`
				<script type="application/json">
					${MMX.scriptSafeJSONStringify(this.getFeaturedProductConfig(product))}
				</script>
			`
		});
	}

	bindRowSelectedProductContainerEvents(row) {
		const featuredProduct = this.rowFeaturedProduct(row);

		featuredProduct.addEventListener('product:load', () => {
			this.onRowFeaturedProductLoaded(row);
		});

		featuredProduct.addEventListener('variant_changed', () => {
			this.onRowFeaturedProductVariantChanged(row);
		});

		featuredProduct.addEventListener('price_changed', () => {
			this.onRowFeaturedProductPriceChanged(row);
		});

		featuredProduct.shadowRoot.addEventListener('submit', (e) => {
			e.preventDefault();
		});
	}

	onRowFeaturedProductLoaded(row) {
		this.updateRowStatusMessage(row);
	}

	onRowFeaturedProductVariantChanged(row) {
		this.updateRowStatusMessage(row);
	}

	onRowFeaturedProductPriceChanged(row) {
		this.updateRowStatusMessage(row);
	}

	getFeaturedProductConfig(product = {}) {
		return {
			advanced: {
				product: {
					button: {
						settings: { enabled: true },
						button_text: { value: this.getPropValue('add-to-cart-text') }
					},
					code: { value: this.getPropValue('show-code') },
					sku: { value: this.getPropValue('show-sku') },
					discount: { value: this.getPropValue('show-discount') },
					image_fit: { value: this.getPropValue('image-fit') },
					image_type: { value: this.getPropValue('image-type') },
					multiple_images: { value: false },
					product_name_tag: { value: 'div' }
				},
			},
			product: {
				product: { product, product_code: product?.code }
			},
			text: {
				product_name: {
					product_name_style: { value: 'product-name' }
				},
				description: {
					overwritten_description: {
						settings: { enabled: true },
						text: { value: '' }
					}
				}
			},
			fallback_product_image_default: this.getPropValue('fallback-product-image')
		};
	}

	// Import Methods
	parseImportAndLoadProducts(text = '') {
		const importResults = this.parseCSV(text);
		this.disableAddToCartButton();
		this.loadProductsFromImport(importResults);
	}

	parseCSV(text = '') {
		const csvParser = new MMX_CSVParser({trim: true});
		const rows = csvParser.autoParse(text);
		const results = rows.reduce((results, columns) => {
			const result = {
				productCode: String(columns?.at(0)).trim() ?? '',
				quantity: Math.round(MMX.coerceNumber(columns?.at(1), 1)),
				attributeValues: this.columnsToObject(columns.slice(2))
			};

			if (result.productCode.length) {
				results.push(result);
			}

			return results;
		}, []);

		return results;
	}

	columnsToObject(columns = []) {
		const result = {};

		if (!Array.isArray(columns)) {
			return result;
		}

		for(var i = 0, len = columns.length; i < (len - 1); i += 2) {
			const key = columns.at(i);
			const value = columns.at(i+1);

			if (typeof key === 'string' && key.length) {
				result[key] = value;
			}
		}

		return result;
	}

	loadProductsFromImport(importResults = []) {
		if (!Array.isArray(importResults) || !importResults.length) {
			this.handleRemainingImportResults();
			return;
		}

		const remainingImportResults = structuredClone(importResults);
		const importResultsChunk = remainingImportResults.splice(0, this.maxCountForLoadQuery);
		const productCodes = this.productCodesToLoadFromImport(importResultsChunk);

		if (!productCodes.length) {
			this.updateRowsFromImport(importResultsChunk);
			this.handleRemainingImportResults(remainingImportResults);
			return;
		}

		MMX.Runtime_JSON_API_Call({
			params: {
				function: 'Runtime_ProductList_Load_Query',
				count: 0,
				filter: [
					{
						name: 'search',
						value: [
							{
								field: 'code',
								operator: 'IN',
								value: productCodes
							}
						]
					},
					...this.getProductListFilters()
				]
			}
		})
		.then(response => {
			this.handleLoadedProductsFromImport(importResultsChunk, response.data.data);
		})
		.catch(response => {})
		.finally(() => {
			this.handleRemainingImportResults(remainingImportResults);
		});
	}

	handleRemainingImportResults(importResults = []) {
		if (Array.isArray(importResults) && importResults.length) {
			this.loadProductsFromImport(importResults);
			return;
		}

		this.importCompleted();
	}

	productCodesToLoadFromImport(importResults = []) {
		return Array.from(
			importResults.reduce((codes, result) => {
				const productCode = String(result.productCode);
				const hasLoadedProduct = this.loadedProducts.has(productCode);
				if (hasLoadedProduct) {
					return codes;
				}

				return codes.add(productCode);
			}, new Set())
		);
	}

	handleLoadedProductsFromImport(importResults = [], products = []) {
		this.saveProducts(products);
		this.updateRowsFromImport(importResults);
		this.dispatchEvent(new CustomEvent('import:chunk', {
			detail: {
				importResults,
				products
			}
		}));
	}

	importCompleted() {
		this.enableAddToCartButton();
		this.dispatchEvent(new CustomEvent('import:load'));
	}

	updateRowsFromImport(importResults = []) {
		if (!Array.isArray(importResults)) {
			return;
		}

		importResults.forEach(importResult => {
			const row = this.addRow({
				search: importResult.productCode,
				quantity: importResult.quantity
			});

			const importedProduct = this.loadedProducts.get(String(importResult.productCode));
			if (importedProduct?.id > 0) {
				this.setRowSelectedProductContainer(row, importedProduct.code, importResult.attributeValues);
			} else {
				this.updateRowStatusMessage(row);
			}
		});
	}
};

if (!customElements.get('mmx-quick-order')) {
	customElements.define('mmx-quick-order', MMX_QuickOrder);
}

/* mmx-bundle-component: mmx-text-editor */
/**
 * MMX / RICH TEXT EDITOR
 */
window.MMX_TextEditor ??= class MMX_TextEditor extends MMX_Element {

	static get props() {
		return {
			content: {
				allowAny: true,
				default: ''
			},
			width: {
				default: 'auto',
				isPercentage: true,
				allowAny: true
			}
		};
	}

	styleResourceCodes = ['mmx-base', 'mmx-text-editor'];

	constructor() {
		super();
		this.makeComponent();
	}

	render() {
		return /*html*/`
			<div part="content" class="mmx-text-editor">
				${this.renderContent()}
				<slot></slot>
			</div>
		`;
	}

	styles() {
		return /*css*/`
			:host {
				--mmx-text-editor__width: ${MMX.encodeEntities(this.getPropValue('width'))};
			}
		`;
	}

	renderContent() {
		return this.getPropValue('content');
	}
};

if (!customElements.get('mmx-text-editor')) {
	customElements.define('mmx-text-editor', MMX_TextEditor);
}

/* mmx-bundle-component: mmx-video */
/**
 * MMX / VIDEO
 */
window.MMX_Video ??= class MMX_Video extends MMX_Hero {

	static get props() {
		return MMX.assign(MMX_Video.videoProps, MMX_Hero.props);
	}

	static videoProps = {
		'video': {
			allowAny: true,
			default: null
		},
		'autoplay': {
			isBoolean: true,
			default: true
		},
		'muted': {
			isBoolean: true,
			default: true
		},
		'loop': {
			isBoolean: true,
			default: true
		},
		'controls': {
			isBoolean: true,
			default: false
		},
		'start': {
			isNumeric: true,
			allowAny: true,
			default: 0
		}
	};

	sizeToRatioMap = {
		s: '1440 / 520',
		m: '1440 / 648',
		l: '1440 / 810'
	};

	renderUniquely = true;

	constructor() {
		super();
	}

	renderImage() {
		if (this.slottedImage()) {
			return '';
		}

		return this.renderVideo();
	}

	renderVideo() {
		// Validate we have a video
		const videoUrl = this.getPropValue('video');

		if (!videoUrl) {
			return this.#renderPlaceholder();
		}

		this.provider = this.videoProviders.find(provider => {
			return provider?.match(videoUrl);
		});

		return this.provider?.render(videoUrl, {
			autoplay: this.getPropValue('autoplay'),
			loop: this.getPropValue('loop'),
			muted: this.getPropValue('muted'),
			controls: this.getPropValue('controls'),
			start: this.getPropValue('start')
		});
	}

	youtubeProvider = {
		pattern: /youtu?.be.*(?:\/|%3D|v=|vi=)([0-9A-z-_]{11})/,
		match(url) {
			const matches = String(url).match(this.pattern);
			return matches ? matches[1] : null;
		},
		render(url, options) {
			const videoId = this.match(url);

			if (!videoId) {
				return '';
			}

			// https://developers.google.com/youtube/player_parameters
			// https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=XtayETPXD2k&format=json
			const defaultEmbedParameters = 'playsinline=1&rel=0&disablekb=0&modestbranding=1';
			const autoplay = options?.autoplay ? 'autoplay=1' : 'autoplay=0';
			const loop = options?.loop ? `playlist=${videoId}&loop=1`: 'loop=0';
			const muted = options?.muted ? 'mute=1' : 'mute=0';
			const controls = options?.controls ? 'controls=1' : 'controls=0';
			const embedUrl = `https://www.youtube.com/embed/${videoId}?${defaultEmbedParameters}&${controls}&${autoplay}&${muted}&${loop}&start=${options?.start}`;

			return /*html*/`
				<iframe part="video" src="${MMX.encodeEntitiesURI(embedUrl)}" title="YouTube Video"  frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture;" allowfullscreen></iframe>
			`;
		}
	};

	vimeoProvider = {
		pattern: /vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/(?:[^\\/]*)\/videos\/|video\/|)(\d+)/,
		match(url) {
			const matches = String(url).match(this.pattern);
			return matches ? matches[1] : null;
		},
		render(url, options) {
			const videoId = this.match(url);

			if (!videoId) {
				return '';
			}

			// https://vimeo.zendesk.com/hc/en-us/articles/360001494447-Player-parameters-overview
			// https://vimeo.zendesk.com/hc/en-us/articles/360000121668-Start-playback-at-a-specific-timecode
			const autoplay = options?.autoplay ? 'autoplay=1' : 'autoplay=0';
			const loop = options?.loop ? 'loop=1' : 'loop=0';
			const muted = options?.muted ? 'muted=1' : 'muted=0';
			const controls = options?.controls ? 'controls=1' : 'controls=0';
			const embedUrl = `https://player.vimeo.com/video/${videoId}?playsinline=1&${loop}&${autoplay}&${controls}&${muted}#t=${options?.start}`;

			return /*html*/`
				<iframe part="video" src="${MMX.encodeEntitiesURI(embedUrl)}" title="Vimeo Video" frameborder="0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>
			`;
		}
	};

	htmlProvider = {
		match() {
			return true;
		},
		render(url, options) {
			// https://developer.mozilla.org/en-US/docs/Web/HTML/Element/video
			// https://www.w3.org/TR/media-frags/#media-fragment-syntax
			const autoplay = options?.autoplay ? 'autoplay' : '';
			const loop = options?.loop ? 'loop' : '';
			const muted = options?.muted ? 'muted' : '';
			const controls = options?.controls ? 'controls' : '';
			const embedUrl = `${url}#t=${options?.start}`;

			return /*html*/`
				<video part="video" playsinline ${autoplay} ${loop} ${muted} ${controls}>
					<source src="${MMX.encodeEntitiesURI(embedUrl)}">
				</video>
			`;
		}
	};

	videoProviders = [
		this.youtubeProvider,
		this.vimeoProvider,
		this.htmlProvider // Should be last as it always renders
	];

	#renderPlaceholder() {
		return /*html*/`
			<div part="video placeholder" class="mmx-video-placeholder">
				<mmx-icon part="placeholder-icon" class="mmx-video-placeholder__icon" data-name="triangle-right"></mmx-icon>
			</div>
		`;
	}
};

if (!customElements.get('mmx-video')) {
	customElements.define('mmx-video', MMX_Video);
}
