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