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
