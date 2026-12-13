import { useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties } from 'react'
import './App.css'
import featureFlags from '../config/feature-flags.json'
import shippingConfig from '../config/shipping.json'
import brandLogo from './assets/paperitukkuLogo-removebg-preview.png'
import heroBgImage from './assets/hero-background-new.jpg'
import invoiceComparisonImage from './assets/invoice-comparison-savings.png'
import paytrailBadge from './assets/paytrail-logo.png'
import visaLogo from './assets/payment-brands/visa.svg'
import mastercardLogo from './assets/payment-brands/mastercard-symbol.svg'
import americanExpressLogo from './assets/payment-brands/american-express.svg'
import accountCircleIcon from './assets/ui-icons/account-circle.svg'
import cartCircleIcon from './assets/ui-icons/cart-circle.svg'

type Lang = 'fi' | 'en'
type ShippingPricingMode = 'tiered' | 'legacy'

type ProductOptionValue = {
  id: string
  label: string
  detail?: string
  price?: number
}

type ProductOptionGroup = {
  id: string
  name: string
  values: ProductOptionValue[]
}

type SelectedProductOption = {
  groupId: string
  groupName: string
  valueId: string
  valueLabel: string
  valueDetail?: string
  valuePrice?: number
}

type CartLine = {
  id: string
  productId: string
  quantity: number
  selectedOptions: SelectedProductOption[]
}

type AdminOptionValueForm = {
  id: string
  label: string
  detail: string
  price: string
}

type AdminOptionGroupForm = {
  id: string
  name: string
  values: AdminOptionValueForm[]
  draftLabel: string
  draftDetail: string
  draftPrice: string
}

type Product = {
  id: string
  slug?: string
  name: string
  category: string
  price: number
  regularPrice?: number
  customerPrice?: number
  priceUnit: string
  unitNote?: string
  sku: string
  stock: number
  image: string
  images: string[]
  description: string
  seoTitle?: string
  metaDescription?: string
  searchKeywords?: string[]
  featured?: boolean
  featuredRank?: number
  optionGroups?: ProductOptionGroup[]
  createdAt?: string
  updatedAt?: string
}

type AdminProductForm = {
  id: string | null
  name: string
  sku: string
  category: string
  price: string
  priceUnit: string
  unitNote: string
  stock: string
  images: string[]
  description: string
  seoTitle: string
  metaDescription: string
  searchKeywords: string
  featured: boolean
  featuredRank: string
  optionGroups: AdminOptionGroupForm[]
}

const isCategoryOnlyAdminChange = (current: AdminProductForm, original: AdminProductForm) => {
  const { category: currentCategory, ...currentProductFields } = current
  const { category: originalCategory, ...originalProductFields } = original

  return (
    normalizeCategoryId(currentCategory) !== normalizeCategoryId(originalCategory) &&
    JSON.stringify(currentProductFields) === JSON.stringify(originalProductFields)
  )
}

type CustomerAddress = {
  streetAddress: string
  postalCode: string
  city: string
  country: string
}

type CustomerProfile = {
  id: string
  approvalStatus: 'pending' | 'approved'
  approvedAt: string | null
  firstName: string
  lastName: string
  companyName: string
  businessId: string
  phone: string
  email: string
  eInvoiceAddress: string
  shippingPricingMode: ShippingPricingMode
  defaultShippingAddress: CustomerAddress | null
  defaultBillingCompany: string
  defaultBillingAddress: CustomerAddress | null
}

type LoginForm = {
  email: string
  password: string
}

type RegisterForm = {
  firstName: string
  lastName: string
  companyName: string
  businessId: string
  phone: string
  email: string
  eInvoiceAddress: string
  password: string
}

type PasswordResetForm = {
  password: string
  passwordConfirm: string
}

type PasswordChangeForm = PasswordResetForm & {
  currentPassword: string
}

type CheckoutForm = {
  company: string
  contact: string
  email: string
  phone: string
  address: string
  zip: string
  city: string
  deliveryAddress: string
  deliveryZip: string
  deliveryCity: string
  deliveryDate: string
  billingCompany: string
  billingAddress: string
  billingZip: string
  billingCity: string
  eInvoiceAddress: string
  notes: string
  paymentMethod: 'invoice' | 'card'
}

type CategoryDef = {
  id: string
  slug: string
  nameFi: string
  nameEn: string
  parentId?: string
}

type AdminCategoryDraft = Pick<CategoryDef, 'nameFi' | 'nameEn'> & { parentId: string }

type CatalogPayload = {
  products: Product[]
  categories: CategoryDef[]
}

type RouteState = {
  type: 'home' | 'product' | 'cart' | 'checkout' | 'auth' | 'forgot-password' | 'reset-password' | 'paytrail-return' | 'terms'
  slug: string | null
  categorySlug: string | null
  searchQuery: string | null
  legacyProductId: string | null
  authMode: 'login' | 'register'
  nextPath: string | null
  paytrailResult: 'success' | 'cancel' | null
  guestCheckout: boolean
  resetToken: string | null
}

type CheckoutSuccessState = {
  orderId: string
  paymentMethod: 'invoice' | 'paytrail'
  paymentStatus: 'invoice_pending' | 'paid'
  isGuest: boolean
}

type CartToast = {
  id: number
  productName: string
  image: string
  quantity: number
  linePrice: number
  selectedOptionsText?: string
}

type ShippingBenefitBanner = {
  id: number
  message: string
}

declare global {
  interface Window {
    __INITIAL_CATALOG__?: CatalogPayload
    __INITIAL_ROUTE__?: Partial<RouteState> | null
    __SITE_URL__?: string
  }
}

type OrderStatus = 'new' | 'shipped' | 'delivered'

type AdminOrderItem = {
  productId: string
  sku?: string
  name: string
  quantity: number
  unitPrice: number
  priceUnit: string
  selectedOptions?: SelectedProductOption[]
}

type AdminOrder = {
  id: string
  lang?: Lang
  status: OrderStatus
  createdAt: string
  shippedAt: string | null
  paymentMethod?: 'invoice' | 'paytrail'
  paymentStatus?: string
  confirmationEmailSentAt?: string | null
  archivedAt?: string | null
  archivedBy?: string | null
  customer: {
    company: string
    contact: string
    email: string
    phone: string
    address: string
    zip: string
    city: string
    deliveryDate?: string
    billingCompany: string
    billingAddress: string
    billingZip?: string
    billingCity?: string
    eInvoiceAddress?: string
    notes: string
    businessId?: string
  }
  items: AdminOrderItem[]
  subtotal: number
  shipping: number
  total: number
  vatAmount?: number
  grossTotal?: number
}

type CustomerOrder = Omit<AdminOrder, 'customer' | 'confirmationEmailSentAt'> & {
  deliveryDate?: string
}

const isAcceptedOrderPayment = (order: Pick<AdminOrder, 'paymentMethod' | 'paymentStatus'>) =>
  order.paymentMethod !== 'paytrail' || order.paymentStatus === 'paid'

type AdminCustomer = {
  id: string
  createdAt: string
  updatedAt: string
  approvalStatus: 'pending' | 'approved'
  approvedAt: string | null
  firstName: string
  lastName: string
  companyName: string
  businessId: string
  phone: string
  email: string
  eInvoiceAddress: string
  shippingPricingMode: ShippingPricingMode
}

type AdminCustomerDraft = Pick<
  AdminCustomer,
  'id' | 'firstName' | 'lastName' | 'companyName' | 'businessId' | 'phone' | 'email' | 'eInvoiceAddress'
>

type AdminCustomerPrice = {
  customerId: string
  productId: string
  price: number
  createdAt: string
  updatedAt: string
}

type AdminPriceTemplateItem = {
  productId: string
  price: number
}

type AdminPriceTemplate = {
  id: string
  name: string
  items: AdminPriceTemplateItem[]
  createdAt: string
  updatedAt: string
}

type AdminPriceTemplatePreviewChange = {
  customerId: string
  companyName: string
  productId: string
  productName: string
  productNumber: string
  variant: string
  currentPrice: number | null
  newPrice: number
}

type AdminPriceTemplatePreview = {
  templateId: string
  customerIds: string[]
  changes: AdminPriceTemplatePreviewChange[]
  previewToken: string
  customerCount: number
}

type InvoiceComparisonStatus = 'new' | 'processing' | 'offer_sent' | 'done'

type AdminInvoiceComparison = {
  id: string
  createdAt: string
  updatedAt: string
  company: string
  contactName: string
  email: string
  phone: string
  message: string
  status: InvoiceComparisonStatus
  internalNote: string
  attachment: {
    originalName: string
    mimeType: string
    size: number
  }
}

const svgData = (label: string, color: string) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="300" viewBox="0 0 420 300">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${color}" />
      <stop offset="100%" stop-color="#ffffff" />
    </linearGradient>
  </defs>
  <rect width="420" height="300" rx="22" fill="url(#g)" />
  <rect x="28" y="28" width="120" height="120" rx="16" fill="#ffffff" opacity="0.9" />
  <rect x="168" y="60" width="200" height="36" rx="10" fill="#ffffff" opacity="0.92" />
  <rect x="168" y="110" width="160" height="22" rx="8" fill="#ffffff" opacity="0.8" />
  <text x="32" y="220" font-family="Manrope, Arial" font-size="26" fill="#1d2a44">${label}</text>
</svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

const productImages = {
  wc: svgData('WC-paperi', '#dbe8ff'),
  towel: svgData('Käsipyyhe', '#e7f7f0'),
  soap: svgData('Saippua', '#fff0d9'),
  roll: svgData('Rulla', '#f1e9ff'),
  spray: svgData('Suihke', '#e8f2ff'),
  trash: svgData('Jätesäkki', '#fff1f1'),
} as const


const fixMojibake = (value: string) => {
  const pairs: Array<[string, string]> = [
    ['\u00C3\u0192\u00C2\u00A4', '\u00E4'],
    ['\u00C3\u0192\u00C2\u00B6', '\u00F6'],
    ['\u00C3\u0192\u00C2\u00A5', '\u00E5'],
    ['\u00C3\u0192\u00E2\u20AC\u017E', '\u00C4'],
    ['\u00C3\u0192\u00E2\u20AC\u201C', '\u00D6'],
    ['\u00C3\u0192\u00E2\u20AC\u00A6', '\u00C5'],
    ['\u00C3\u00A4', '\u00E4'],
    ['\u00C3\u00B6', '\u00F6'],
    ['\u00C3\u00A5', '\u00E5'],
    ['\u00C3\u201E', '\u00C4'],
    ['\u00C3\u2013', '\u00D6'],
    ['\u00C3\u2026', '\u00C5'],
    ['\u00C3\u2014', '\u00D7'],
    ['\u00C3\u201A\u00C2\u00B7', '\u00B7'],
    ['\u00C2\u00B7', '\u00B7'],
    ['\u00E2\u201A\u00AC', '\u20AC'],
    ['\u00E2\u20AC\u201C', '\u2013'],
    ['\u00E2\u20AC\u201D', '\u2014'],
  ]

  return pairs.reduce((current, [fromEscaped, toEscaped]) => {
    const from = JSON.parse(`"${fromEscaped}"`) as string
    const to = JSON.parse(`"${toEscaped}"`) as string
    return current.split(from).join(to)
  }, value)
}

const deepFixText = <T,>(input: T): T => {
  if (typeof input === 'string') {
    return fixMojibake(input) as T
  }
  if (Array.isArray(input)) {
    return input.map((item) => deepFixText(item)) as T
  }
  if (input && typeof input === 'object') {
    const result: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      result[key] = deepFixText(value)
    }
    return result as T
  }
  return input
}

const shippingTiers = [...shippingConfig.tiers].sort((left, right) => left.minimumSubtotal - right.minimumSubtotal)
const freeShippingThreshold = shippingTiers.at(-1)?.minimumSubtotal ?? 800
const legacyShippingFee = Number(shippingConfig.legacy.fee)
const legacyFreeShippingThreshold = Number(shippingConfig.legacy.freeShippingThreshold)
const siteTimeZone = 'Europe/Helsinki'

const rawText = {
  fi: {
    nav: ['Kategoriat', 'Tuotteet', 'Kirjaudu'],
    heroTitle: 'Tervetuloa Suomen Paperitukkuun',
    heroText: 'Suomen edullisimpia saniteettitarvikkeita laskulla?\nMeilt\u00E4 mahdollista tilata helposti, nopeasti ja kilpailukykyisin hinnoin.',
    ctaShop: 'Selaa tuotteita',
    ctaAccount: 'Pyydä yritystili',
    trustTitle: 'Luotettava yritystoimittaja',
    trustItems: [
      { title: 'Nopea toimitus', text: '1–3 arkipäivää varastolta.' },
      { title: 'Laskulla', text: 'Selkeä yrityslaskutus 14 pv.' },
      { title: 'Asiakastuki', text: 'Ma–Pe 8–16, nopea vaste.' },
    ],
    categoriesTitle: 'Kategoriat',
    productsTitle: 'Tuotteet',
    productsNote: '',
    productsBillingNote: 'Maksu laskulla',
    productsShippingNote: 'Toimitusmaksu määräytyy tilauksen arvon mukaan',
    productsFreeShippingNote: `Ilmainen toimitus vähintään ${freeShippingThreshold} € tilauksille`,
    featuredTitle: 'Suosittelemme juuri nyt',
    featuredText: 'Tutustu ajankohtaisiin suosikkeihimme ja löydä parhaat tuotteet helposti.',
    productsShown: 'Näkyvillä',
    filtersTitle: 'Rajaa tuotteita',
    clearFilters: 'Tyhjennä kaikki',
    search: 'Etsi tuotteita',
    add: 'Lisää koriin',
    view: 'Näytä tuote',
    backToProducts: 'Takaisin tuotteisiin',
    related: 'Ehdotetut tuotteet',
    cartTitle: 'Ostoskori',
    cartEmpty: 'Ostoskori on tyhjä',
    subtotal: 'Välisumma',
    delivery: 'Toimitus',
    total: 'Yhteensä',
    clearCart: 'Tyhjennä kori',
    cartAddedSingle: 'tuote lisätty ostoskoriin',
    cartAddedMulti: 'tuotetta lisätty ostoskoriin',
    checkoutTitle: 'Tilauksen tiedot',
    checkoutNote: 'Täytä ensin yhteystiedot, sitten laskutustiedot.',
    checkoutStepInfo: 'Yhteystiedot',
    checkoutStepBilling: 'Laskutustiedot',
    checkoutContinue: 'Jatka laskutustietoihin',
    checkoutBack: 'Takaisin',
    checkoutClose: 'Sulje',
    checkoutSuccess: 'Kiitos! Tilauksen tiedot on vastaanotettu.',
    form: {
      company: 'Yrityksen nimi',
      contact: 'Yhteyshenkilö',
      email: 'Sähköposti',
      phone: 'Puhelin',
      address: 'Toimitusosoite',
      zip: 'Postinumero',
      city: 'Kaupunki',
      deliveryDate: 'Toimituspäivä',
      deliveryDateHint: 'Valitse aikaisintaan huominen.',
      billingCompany: 'Laskutusyritys',
      billingAddress: 'Laskutusosoite',
      eInvoiceAddress: 'Verkkolaskuosoite',
      notes: 'Lisätiedot',
      order: 'Tee tilaus',
    },
    product: {
      online: 'Verkkokaupan saatavuus',
      inStock: 'Varastossa',
      priceLabel: 'Hinta',
      vatNote: '(alv 0%)',
    },
    contactTitle: 'Ota yhteyttä',
    contactText: 'Tarvitsetko tarjouksen tai isomman erän? Autetaan nopeasti.',
    contactCta: 'Lähetä viesti',
    adminTitle: 'Kirjaudu',
    adminNote: 'Tuotehallinta',
    adminLogin: {
      title: 'Kirjaudu',
      user: 'Käyttäjä',
      pass: 'Salasana',
      login: 'Kirjaudu',
      hint: '',
    },
    adminForm: {
      name: 'Tuotteen nimi',
      price: 'Hinta',
      category: 'Kategoria',
      stock: 'Varasto',
      save: 'Tallenna',
      logout: 'Kirjaudu ulos',
    },
    footer: {
      brand: 'Suomen Paperitukku',
      service: 'Asiakaspalvelu',
      phone: '+358 44 978 2446',
      email: 'info@suomenpaperitukku.fi',
      terms: 'Tilaus- ja toimitusehdot',
      hours: '',
      legal: '3590057-8',
      copyright: '© 2026 Suomen Paperitukku - Kastamonu Tmi',
    },
  },
  en: {
    nav: ['Categories', 'Products', 'Login'],
    heroTitle: 'Welcome to Suomen Paperitukku',
    heroText: "Some of Finland's most affordable sanitary supplies on invoice?\nOrder easily, quickly and at competitive prices from us.",
    ctaShop: 'Browse products',
    ctaAccount: 'Request company account',
    trustTitle: 'Reliable business supplier',
    trustItems: [
      { title: 'Fast delivery', text: '1–3 business days from stock.' },
      { title: 'Invoice', text: 'Simple B2B billing, Net 14.' },
      { title: 'Support', text: 'Mon–Fri 8–16, quick response.' },
    ],
    categoriesTitle: 'Categories',
    productsTitle: 'Products',
    productsNote: '',
    productsBillingNote: 'Pay by invoice',
    productsShippingNote: 'Delivery fee is based on the order value',
    productsFreeShippingNote: `Free delivery for orders of at least ${freeShippingThreshold} €`,
    featuredTitle: 'Recommended right now',
    featuredText: 'Browse current favorites and find the best products quickly.',
    productsShown: 'Showing',
    filtersTitle: 'Filters',
    clearFilters: 'Clear all',
    search: 'Search products',
    add: 'Add to cart',
    view: 'View product',
    backToProducts: 'Back to products',
    related: 'Related products',
    cartTitle: 'Cart',
    cartEmpty: 'Your cart is empty',
    subtotal: 'Subtotal',
    delivery: 'Delivery',
    total: 'Total',
    clearCart: 'Clear cart',
    cartAddedSingle: 'item added to cart',
    cartAddedMulti: 'items added to cart',
    checkoutTitle: 'Order details',
    checkoutNote: 'First fill contact details, then billing details.',
    checkoutStepInfo: 'Contact details',
    checkoutStepBilling: 'Billing details',
    checkoutContinue: 'Continue to billing',
    checkoutBack: 'Back',
    checkoutClose: 'Close',
    checkoutSuccess: 'Thanks! Your order details were received.',
    form: {
      company: 'Company name',
      contact: 'Contact person',
      email: 'Email',
      phone: 'Phone',
      address: 'Delivery address',
      zip: 'Postal code',
      city: 'City',
      deliveryDate: 'Delivery date',
      deliveryDateHint: 'Choose tomorrow or a later date.',
      billingCompany: 'Billing company',
      billingAddress: 'Billing address',
      eInvoiceAddress: 'E-invoice address',
      notes: 'Notes',
      order: 'Place order',
    },
    product: {
      online: 'Online availability',
      inStock: 'In stock',
      priceLabel: 'Price',
      vatNote: '(VAT 0%)',
    },
    contactTitle: 'Contact us',
    contactText: 'Need a quote or a larger batch? We reply quickly.',
    contactCta: 'Send message',
    adminTitle: 'Login',
    adminNote: 'Product management',
    adminLogin: {
      title: 'Login',
      user: 'Username',
      pass: 'Password',
      login: 'Login',
      hint: '',
    },
    adminForm: {
      name: 'Product name',
      price: 'Price',
      category: 'Category',
      stock: 'Stock',
      save: 'Save',
      logout: 'Log out',
    },
    footer: {
      brand: 'Suomen Paperitukku',
      service: 'Customer service',
      phone: '+358 44 978 2446',
      email: 'info@suomenpaperitukku.fi',
      terms: 'Terms of sale and delivery',
      hours: '',
      legal: '3590057-8',
      copyright: '© 2026 Suomen Paperitukku - Kastamonu Tmi',
    },
  },
} as const

const text = deepFixText(rawText)

const termsSections = [
  {
    title: 'Yleistä',
    paragraphs: [
      'Naita Suomen Paperitukun myynti- ja toimitusehtoja sovelletaan kaikkiin verkkokaupan tilauksiin, ellei asiakkaan ja myyjan valilla ole kirjallisesti sovittu toisin. Ehdot ovat voimassa toistaiseksi.',
      'Kaikki verkkokaupassa ilmoitetut hinnat ja mahdolliset lisamaksut ovat arvonlisaverottomia, ellei toisin ilmoiteta. Hintoihin lisataan kulloinkin voimassa oleva arvonlisavero.',
      'Pidatamme oikeuden muutoksiin tuotteissa, hinnoissa, toimitustavoissa ja naissa ehdoissa.',
    ],
  },
  {
    title: 'Tilaaminen',
    paragraphs: [
      'Tilaajan tulee antaa tilauksen kasittelya ja toimitusta varten oikeat ja riittavat tiedot.',
      'Verkkokaupasta tilaaminen edellyttaa, etta asiakas hyvaksyy verkkokaupan ehdot ja antaa omat tietonsa tasmallisesti ja totuudenmukaisesti. Jos tiedoissa on virhe, asiakkaan tulee korjata ne ilman aiheetonta viivytysta.',
      'Suomen Paperitukku ei vastaa siita, jos tilaus, saapumisilmoitus, tilausvahvistus, toimitusvahvistus tai muu viesti ei saavu asiakkaalle puutteellisten tai virheellisten tietojen vuoksi.',
    ],
  },
  {
    title: 'Hinnat ja selvät hintavirheet',
    paragraphs: [
      'Verkkokaupassa nakyvat hinnat ovat voimassa toistaiseksi. Pidatamme oikeuden hintojen paivittamiseen ilman ennakkoilmoitusta.',
      'Suomen Paperitukulla on oikeus perua tilaus, jos kyseessa on ilmeinen ja olennainen hintavirhe. Selvana hintavirheena voidaan pita esimerkiksi tilannetta, jossa tuotteen hinnaksi on merkitty 0,00 euroa, hinta puuttuu kokonaan tai ilmoitettu hinta poikkeaa selvasti tuotteen tavanomaisesta hintatasosta siten, etta virheen olisi pitanyt olla ostajalle ilmeinen.',
    ],
  },
  {
    title: 'Toimitusehdot',
    paragraphs: [
      'Toimitamme tuotteita valtakunnallisesti Suomessa.',
      'Toimitusmaksu pienenee tilausarvon kasvaessa ja maaraytyy automaattisesti ostoskorin arvon perusteella. Toimitusmaksut ja tilausrajat (alv 0 %): alle 60 euroa 28,90 euroa; 60-299,99 euroa 21,90 euroa; 300-799,99 euroa 14,90 euroa; vahintaan 800 euroa maksuton toimitus.',
      'Pidatamme oikeuden veloittaa normaalin toimitusmaksun ylittavat lisakustannukset, jos toimitus edellyttaa poikkeavia jarjestelyja, aikataulutettuja toimituksia, erilliskasittelya tai muita asiakkaasta tai toimituspaikasta johtuvia lisatoimenpiteita.',
    ],
  },
  {
    title: 'Tuotteiden saatavuus ja mahdolliset muutokset',
    paragraphs: [
      'Jos tilattu tuote on loppunut varastosta tai sita ei voida toimittaa tilauksen mukaisesti, voimme ehdottaa asiakkaalle vastaavaa korvaavaa tuotetta.',
      'Jos kyse on kayttotarkoitukseltaan ja hinnaltaan vastaavasta tuotteesta, voimme korvata tuotteen tilaukselle myos suoraan. Mikali korvaava tuote ei sovi asiakkaalle, puuttuva tuote hyvitetaan kaytetyn maksutavan mukaisesti.',
      'Myyjalla on tarvittaessa oikeus perua kauppa. Jos jonkin tuotteen kysynta ylittaa saatavilla olevan maaran, voimme rajoittaa tilausmaaria, jotta tuotetta voidaan toimittaa mahdollisimman monelle asiakkaalle.',
    ],
  },
  {
    title: 'Ylivoimainen este',
    paragraphs: [
      'Suomen Paperitukku ei vastaa viivastyksista tai vahingoista, jotka johtuvat vaikutusmahdollisuuksiemme ulkopuolella olevasta esteesta, jota ei ole kohtuudella voitu ennakoida tai jonka seurauksia ei ole voitu valttaa.',
      'Ylivoimaiseksi esteeksi voidaan katsoa esimerkiksi tyotaistelutoimet, henkiloston laaja sairastuminen, epidemiat, viranomaisrajoitukset, tuonti- ja vientikiellot, hairiot tietoliikenneyhteyksissa, sahkokatkot seka kuljetus- ja jakeluhaoriot.',
      'Jos ylivoimainen este jatkuu yli kuukauden, seka asiakkaalla etta myyjalla on oikeus purkaa kauppa ilman vahingonkorvaus- tai viivastysseuraamuksia.',
    ],
  },
  {
    title: 'Kuluttaja-asiakkaiden palautukset',
    paragraphs: [
      'Kuluttaja-asiakkailla on kuluttajansuojalain mukainen 14 paivan palautus- ja vaihto-oikeus, ellei tuotteelle sovelleta lain mukaista poikkeusta.',
      'Palautuksen edellytyksena on, etta tuote on kayttamaton, alkuperaisessa kunnossa ja mahdollisuuksien mukaan alkuperaispakkauksessa. Palautuksen toimituskulut jaavat asiakkaan maksettavaksi, ellei palautuksen syyna ole toimitusvirhe tai tuotteen virheellisyys.',
      'Hyvitamme palautetun tuotteen maksetun hinnan ilman alkuperaisia toimituskuluja viimeistaan 14 paivan kuluessa siita, kun palautus on saapunut meille ja sen kunto on tarkastettu. Hyvitys tehdaan samalla maksutavalla, jota tilauksessa kaytettiin.',
      'Personoiduilla tai asiakkaalle erikseen valmistetuilla tuotteilla ei ole vaihto- eika palautusoikeutta.',
    ],
  },
  {
    title: 'Yritysasiakkaiden palautukset ja tarkastusvelvollisuus',
    paragraphs: [
      'Vastaanottajan tulee tarkistaa toimituksen sisalto, kunto ja kollien maara vastaanoton yhteydessa. Havaitut puutteet tai vauriot on merkittava rahtikirjaan ennen vastaanottokuittausta.',
      'Allekirjoitettu rahtikirja ilman puute- tai vauriomerkintoja katsotaan toimituksen hyvaksytyksi.',
      'Mahdollisesta toimitusvirheesta tulee ilmoittaa Suomen Paperitukun asiakaspalveluun viimeistaan 7 arkipaivan kuluessa. Jos tuotteessa on valmistusvirhe tai muu vika, jota ei ole voitu havaita heti vastaanoton yhteydessa, voimme hyvaksy ilmoituksen myos myohemmin.',
      'Jos toimitus ei vastaa tilausta tai tuote on virheellinen, palautus jarjestetaan asiakkaalle ilman palautuskuluja. Muista palautuksista voidaan peria 20 euron kasittelykulu seka toteutuneet rahtikustannukset.',
      'Palautettavien tuotteiden tulee olla kayttamattomia, alkuperaispakkauksissa ja jälleenmyyntikelpoisessa kunnossa. Palautuksesta tulee aina sopia etukateen asiakaspalvelumme kanssa.',
    ],
  },
  {
    title: 'Reklamaatiot',
    paragraphs: [
      'Tarkista lahetys mahdollisimman pian vastaanoton jalkeen ja varmista, etta toimitus vastaa tilausta.',
      'Jos havaitset virheen, puutteen, vaurion tai liikatoimituksen, ilmoita siita asiakaspalveluumme mahdollisimman nopeasti ja viimeistaan 7 arkipaivan kuluessa. Varaa yhteydenottoa varten esille tilausnumero, asiakasnumero, tuotteen nimi, mahdollinen tuotekoodi seka toimitettu maara.',
      'Jos reklamaatio koskee viallista tuotetta, pida reklamoitava tuote erillaan ja kayttamattomana, kunnes jatkotoimista on sovittu asiakaspalvelumme kanssa.',
    ],
  },
  {
    title: 'Lavapalautukset',
    paragraphs: [
      'Mahdollisista lavapalautuksista sovitaan aina etukateen Suomen Paperitukun myynnin tai asiakaspalvelun kanssa.',
      'Palautukseen hyvaksytaan vain ehjat ja palautukseen erikseen sovitut lavat. Mahdolliset hyvitykset, kuljetuskustannukset ja kasittelykulut maaraytyvat tapauskohtaisesti.',
    ],
  },
  {
    title: 'Toimituksen estyminen',
    paragraphs: [
      'Jos toimitusta ei voida toimittaa asiakkaan kanssa sovittuna ajankohtana eika esteesta ole ilmoitettu meille riittavan ajoissa, asiakkaalta voidaan veloittaa toimituksen estymisesta tai uudelleenjakelusta aiheutuneet lisakulut.',
    ],
  },
  {
    title: 'Omistuksen pidätys',
    paragraphs: [
      'Tuotteet sailyvat Suomen Paperitukun omaisuutena siihen saakka, kunnes niiden kauppahinta on kokonaisuudessaan maksettu.',
    ],
  },
  {
    title: 'Laskutus',
    paragraphs: [
      'Yritysasiakkaille tarjoamme mahdollisuuden laskulla maksamiseen hyvaksytyille yritystileille. Mahdollisista asiakaskohtaisista maksuehdoista sovitaan erikseen.',
      'Mahdollisista laskutuslisista tai muista tilauskohtaisista lisakuluista ilmoitetaan asiakkaalle tilauksen yhteydessa ennen tilauksen vahvistamista.',
    ],
  },
] as const

const paytrailTerms = {
  title: 'Maksupalvelutarjoaja',
  paragraphs: [
    'Maksunvälityspalvelun toteuttajana ja maksupalveluntarjoajana toimii Paytrail Oyj (2122839-7) yhteistyössä suomalaisten pankkien ja luottolaitosten kanssa. Paytrail Oyj näkyy maksun saajana tiliotteella tai korttilaskulla ja välittää maksun kauppiaalle. Paytrail Oyj:llä on maksulaitoksen toimilupa. Reklamaatiotapauksissa pyydämme ottamaan ensisijaisesti yhteyttä tuotteen toimittajaan.',
    'Paytrail Oyj, y-tunnus: 2122839-7',
    'Innova 2',
    'Lutakonaukio 7',
    '40100 Jyväskylä',
    'Puhelin: 0207 181830',
    'paytrail.com/kuluttaja/tietoa-maksamisesta',
  ],
} as const

void termsSections
void paytrailTerms

const renderedTermsSections = [
  {
    title: 'Yleist\u00E4',
    paragraphs: [
      'N\u00E4it\u00E4 Suomen Paperitukun myynti- ja toimitusehtoja sovelletaan kaikkiin verkkokaupan tilauksiin, ellei asiakkaan ja myyj\u00E4n v\u00E4lill\u00E4 ole kirjallisesti sovittu toisin. Ehdot ovat voimassa toistaiseksi.',
      'Kaikki verkkokaupassa ilmoitetut hinnat ja mahdolliset lis\u00E4maksut ovat arvonlis\u00E4verottomia, ellei toisin ilmoiteta. Hintoihin lis\u00E4t\u00E4\u00E4n kulloinkin voimassa oleva arvonlis\u00E4vero.',
      'Pid\u00E4t\u00E4mme oikeuden muutoksiin tuotteissa, hinnoissa, toimitustavoissa ja n\u00E4iss\u00E4 ehdoissa.',
    ],
  },
  {
    title: 'Tilaaminen',
    paragraphs: [
      'Tilaajan tulee antaa tilauksen k\u00E4sittely\u00E4 ja toimitusta varten oikeat ja riitt\u00E4v\u00E4t tiedot.',
      'Verkkokaupasta tilaaminen edellytt\u00E4\u00E4, ett\u00E4 asiakas hyv\u00E4ksyy verkkokaupan ehdot ja antaa omat tietonsa t\u00E4sm\u00E4llisesti ja totuudenmukaisesti. Jos tiedoissa on virhe, asiakkaan tulee korjata ne ilman aiheetonta viivytyst\u00E4.',
      'Suomen Paperitukku ei vastaa siit\u00E4, jos tilaus, saapumisilmoitus, tilausvahvistus, toimitusvahvistus tai muu viesti ei saavu asiakkaalle puutteellisten tai virheellisten tietojen vuoksi.',
    ],
  },
  {
    title: 'Hinnat ja selv\u00E4t hintavirheet',
    paragraphs: [
      'Verkkokaupassa n\u00E4kyv\u00E4t hinnat ovat voimassa toistaiseksi. Pid\u00E4t\u00E4mme oikeuden hintojen p\u00E4ivitt\u00E4miseen ilman ennakkoilmoitusta.',
      'Suomen Paperitukulla on oikeus perua tilaus, jos kyseess\u00E4 on ilmeinen ja olennainen hintavirhe. Selv\u00E4n\u00E4 hintavirheen\u00E4 voidaan pit\u00E4\u00E4 esimerkiksi tilannetta, jossa tuotteen hinnaksi on merkitty 0,00 euroa, hinta puuttuu kokonaan tai ilmoitettu hinta poikkeaa selv\u00E4sti tuotteen tavanomaisesta hintatasosta siten, ett\u00E4 virheen olisi pit\u00E4nyt olla ostajalle ilmeinen.',
    ],
  },
  {
    title: 'Toimitusehdot',
    paragraphs: [
      'Toimitamme tuotteita valtakunnallisesti Suomessa.',
      'Toimitusmaksu pienenee tilausarvon kasvaessa ja m\u00E4\u00E4r\u00E4ytyy automaattisesti ostoskorin arvon perusteella. Toimitusmaksut ja tilausrajat (alv 0 %): alle 60 euroa 28,90 euroa; 60\u2013299,99 euroa 21,90 euroa; 300\u2013799,99 euroa 14,90 euroa; v\u00E4hint\u00E4\u00E4n 800 euroa maksuton toimitus.',
      'Pid\u00E4t\u00E4mme oikeuden veloittaa normaalin toimitusmaksun ylitt\u00E4v\u00E4t lis\u00E4kustannukset, jos toimitus edellytt\u00E4\u00E4 poikkeavia j\u00E4rjestelyj\u00E4, aikataulutettuja toimituksia, erillisk\u00E4sittely\u00E4 tai muita asiakkaasta tai toimituspaikasta johtuvia lis\u00E4toimenpiteit\u00E4.',
    ],
  },
  {
    title: 'Tuotteiden saatavuus ja mahdolliset muutokset',
    paragraphs: [
      'Jos tilattu tuote on loppunut varastosta tai sit\u00E4 ei voida toimittaa tilauksen mukaisesti, voimme ehdottaa asiakkaalle vastaavaa korvaavaa tuotetta.',
      'Jos kyse on k\u00E4ytt\u00F6tarkoitukseltaan ja hinnaltaan vastaavasta tuotteesta, voimme korvata tuotteen tilaukselle my\u00F6s suoraan. Mik\u00E4li korvaava tuote ei sovi asiakkaalle, puuttuva tuote hyvitet\u00E4\u00E4n k\u00E4ytetyn maksutavan mukaisesti.',
      'Myyj\u00E4ll\u00E4 on tarvittaessa oikeus perua kauppa. Jos jonkin tuotteen kysynt\u00E4 ylitt\u00E4\u00E4 saatavilla olevan m\u00E4\u00E4r\u00E4n, voimme rajoittaa tilausm\u00E4\u00E4ri\u00E4, jotta tuotetta voidaan toimittaa mahdollisimman monelle asiakkaalle.',
    ],
  },
  {
    title: 'Ylivoimainen este',
    paragraphs: [
      'Suomen Paperitukku ei vastaa viiv\u00E4styksist\u00E4 tai vahingoista, jotka johtuvat vaikutusmahdollisuuksiemme ulkopuolella olevasta esteest\u00E4, jota ei ole kohtuudella voitu ennakoida tai jonka seurauksia ei ole voitu v\u00E4ltt\u00E4\u00E4.',
      'Ylivoimaiseksi esteeksi voidaan katsoa esimerkiksi ty\u00F6taistelutoimet, henkil\u00F6st\u00F6n laaja sairastuminen, epidemiat, viranomaisrajoitukset, tuonti- ja vientikiellot, h\u00E4iri\u00F6t tietoliikenneyhteyksiss\u00E4, s\u00E4hk\u00F6katkot sek\u00E4 kuljetus- ja jakeluh\u00E4iri\u00F6t.',
      'Jos ylivoimainen este jatkuu yli kuukauden, sek\u00E4 asiakkaalla ett\u00E4 myyj\u00E4ll\u00E4 on oikeus purkaa kauppa ilman vahingonkorvaus- tai viiv\u00E4stysseuraamuksia.',
    ],
  },
  {
    title: 'Kuluttaja-asiakkaiden palautukset',
    paragraphs: [
      'Kuluttaja-asiakkailla on kuluttajansuojalain mukainen 14 p\u00E4iv\u00E4n palautus- ja vaihto-oikeus, ellei tuotteelle sovelleta lain mukaista poikkeusta.',
      'Palautuksen edellytyksen\u00E4 on, ett\u00E4 tuote on k\u00E4ytt\u00E4m\u00E4t\u00F6n, alkuper\u00E4isess\u00E4 kunnossa ja mahdollisuuksien mukaan alkuper\u00E4ispakkauksessa. Palautuksen toimituskulut j\u00E4\u00E4v\u00E4t asiakkaan maksettavaksi, ellei palautuksen syyn\u00E4 ole toimitusvirhe tai tuotteen virheellisyys.',
      'Hyvit\u00E4mme palautetun tuotteen maksetun hinnan ilman alkuper\u00E4isi\u00E4 toimituskuluja viimeist\u00E4\u00E4n 14 p\u00E4iv\u00E4n kuluessa siit\u00E4, kun palautus on saapunut meille ja sen kunto on tarkastettu. Hyvitys tehd\u00E4\u00E4n samalla maksutavalla, jota tilauksessa k\u00E4ytettiin.',
      'Personoiduilla tai asiakkaalle erikseen valmistetuilla tuotteilla ei ole vaihto- eik\u00E4 palautusoikeutta.',
    ],
  },
  {
    title: 'Yritysasiakkaiden palautukset ja tarkastusvelvollisuus',
    paragraphs: [
      'Vastaanottajan tulee tarkistaa toimituksen sis\u00E4lt\u00F6, kunto ja kollien m\u00E4\u00E4r\u00E4 vastaanoton yhteydess\u00E4. Havaitut puutteet tai vauriot on merkitt\u00E4v\u00E4 rahtikirjaan ennen vastaanottokuittausta.',
      'Allekirjoitettu rahtikirja ilman puute- tai vauriomerkint\u00F6j\u00E4 katsotaan toimituksen hyv\u00E4ksytyksi.',
      'Mahdollisesta toimitusvirheest\u00E4 tulee ilmoittaa Suomen Paperitukun asiakaspalveluun viimeist\u00E4\u00E4n 7 arkip\u00E4iv\u00E4n kuluessa. Jos tuotteessa on valmistusvirhe tai muu vika, jota ei ole voitu havaita heti vastaanoton yhteydess\u00E4, voimme hyv\u00E4ksy\u00E4 ilmoituksen my\u00F6s my\u00F6hemmin.',
      'Jos toimitus ei vastaa tilausta tai tuote on virheellinen, palautus j\u00E4rjestet\u00E4\u00E4n asiakkaalle ilman palautuskuluja. Muista palautuksista voidaan peri\u00E4 20 euron k\u00E4sittelykulu sek\u00E4 toteutuneet rahtikustannukset.',
      'Palautettavien tuotteiden tulee olla k\u00E4ytt\u00E4m\u00E4tt\u00F6mi\u00E4, alkuper\u00E4ispakkauksissa ja j\u00E4lleenmyyntikelpoisessa kunnossa. Palautuksesta tulee aina sopia etuk\u00E4teen asiakaspalvelumme kanssa.',
    ],
  },
  {
    title: 'Reklamaatiot',
    paragraphs: [
      'Tarkista l\u00E4hetys mahdollisimman pian vastaanoton j\u00E4lkeen ja varmista, ett\u00E4 toimitus vastaa tilausta.',
      'Jos havaitset virheen, puutteen, vaurion tai liikatoimituksen, ilmoita siit\u00E4 asiakaspalveluumme mahdollisimman nopeasti ja viimeist\u00E4\u00E4n 7 arkip\u00E4iv\u00E4n kuluessa. Varaa yhteydenottoa varten esille tilausnumero, asiakasnumero, tuotteen nimi, mahdollinen tuotekoodi sek\u00E4 toimitettu m\u00E4\u00E4r\u00E4.',
      'Jos reklamaatio koskee viallista tuotetta, pid\u00E4 reklamoitava tuote erill\u00E4\u00E4n ja k\u00E4ytt\u00E4m\u00E4tt\u00F6m\u00E4n\u00E4, kunnes jatkotoimista on sovittu asiakaspalvelumme kanssa.',
    ],
  },
  {
    title: 'Lavapalautukset',
    paragraphs: [
      'Mahdollisista lavapalautuksista sovitaan aina etuk\u00E4teen Suomen Paperitukun myynnin tai asiakaspalvelun kanssa.',
      'Palautukseen hyv\u00E4ksyt\u00E4\u00E4n vain ehj\u00E4t ja palautukseen erikseen sovitut lavat. Mahdolliset hyvitykset, kuljetuskustannukset ja k\u00E4sittelykulut m\u00E4\u00E4r\u00E4ytyv\u00E4t tapauskohtaisesti.',
    ],
  },
  {
    title: 'Toimituksen estyminen',
    paragraphs: [
      'Jos toimitusta ei voida toimittaa asiakkaan kanssa sovittuna ajankohtana eik\u00E4 esteest\u00E4 ole ilmoitettu meille riitt\u00E4v\u00E4n ajoissa, asiakkaalta voidaan veloittaa toimituksen estymisest\u00E4 tai uudelleenjakelusta aiheutuneet lis\u00E4kulut.',
    ],
  },
  {
    title: 'Omistuksen pid\u00E4tys',
    paragraphs: [
      'Tuotteet s\u00E4ilyv\u00E4t Suomen Paperitukun omaisuutena siihen saakka, kunnes niiden kauppahinta on kokonaisuudessaan maksettu.',
    ],
  },
  {
    title: 'Laskutus',
    paragraphs: [
      'Yritysasiakkaille tarjoamme mahdollisuuden laskulla maksamiseen hyv\u00E4ksytyille yritystileille. Mahdollisista asiakaskohtaisista maksuehdoista sovitaan erikseen.',
      'Mahdollisista laskutuslisist\u00E4 tai muista tilauskohtaisista lis\u00E4kuluista ilmoitetaan asiakkaalle tilauksen yhteydess\u00E4 ennen tilauksen vahvistamista.',
    ],
  },
] as const

const renderedPaytrailTerms = {
  title: 'Maksupalvelutarjoaja',
  paragraphs: [
    'Maksunv\u00E4lityspalvelun toteuttajana ja maksupalveluntarjoajana toimii Paytrail Oyj (2122839-7) yhteisty\u00F6ss\u00E4 suomalaisten pankkien ja luottolaitosten kanssa. Paytrail Oyj n\u00E4kyy maksun saajana tiliotteella tai korttilaskulla ja v\u00E4litt\u00E4\u00E4 maksun kauppiaalle. Paytrail Oyj:ll\u00E4 on maksulaitoksen toimilupa. Reklamaatiotapauksissa pyyd\u00E4mme ottamaan ensisijaisesti yhteytt\u00E4 tuotteen toimittajaan.',
    'Paytrail Oyj, y-tunnus: 2122839-7',
    'Innova 2',
    'Lutakonaukio 7',
    '40100 Jyv\u00E4skyl\u00E4',
    'Puhelin: 0207 181830',
    'paytrail.com/kuluttaja/tietoa-maksamisesta',
  ],
} as const

const products: Record<Lang, Product[]> = {
  fi: [
    {
      id: 'wc',
      name: 'Tork H2 Xpress® Multifold Soft käsipyyhe 2-ker. luonnonvalkoinen 3800 ark',
      category: 'Käsipyyhkeet',
      price: 21.55,
      priceUnit: '€ / säkki',
      unitNote: '5,67 € / 1000 ark',
      sku: '471103',
      stock: 140,
      image: productImages.towel,
      images: [productImages.towel],
      description: 'Pehmeä ja imukykyinen käsipyyhe suurkulutukseen.',
    },
    {
      id: 'towel',
      name: 'Tork T4 Universal wc-paperi 2-krs 38,30m/42rll',
      category: 'WC-paperit',
      price: 15.86,
      priceUnit: '€ / säkki',
      unitNote: '9,94 € / 1000 m',
      sku: '472246',
      stock: 122,
      image: productImages.wc,
      images: [productImages.wc],
      description: 'Luotettava peruspaperi yrityskäyttöön.',
    },
    {
      id: 'soap',
      name: 'Tork H3 Universal käsipyyhe C-taitto 2-krs luonnonvalkoinen 2400 ark',
      category: 'Käsipyyhkeet',
      price: 18.68,
      priceUnit: '€ / säkki',
      unitNote: '7,78 € / 1000 ark',
      sku: 'N953102',
      stock: 96,
      image: productImages.roll,
      images: [productImages.roll],
      description: 'Laadukas taittopaperi annostelijoihin.',
    },
    {
      id: 'spray',
      name: 'Yleispuhdistussuihke 750 ml, sitrus',
      category: 'Puhdistus',
      price: 6.95,
      priceUnit: '€ / kpl',
      sku: 'S71421',
      stock: 28,
      image: productImages.spray,
      images: [productImages.spray],
      description: 'Raikas ja tehokas yleispuhdistaja pinnoille.',
    },
    {
      id: 'bag',
      name: 'Jätesäkki 240 L, vahva 10 kpl',
      category: 'Jätesäkit',
      price: 8.9,
      priceUnit: '€ / rulla',
      sku: 'B24010',
      stock: 88,
      image: productImages.trash,
      images: [productImages.trash],
      description: 'Vahvat jätesäkit isoihin astioihin.',
    },
    {
      id: 'soap5',
      name: 'Nestesaippua 5 L, hellävarainen',
      category: 'Saippuat',
      price: 14.9,
      priceUnit: '€ / kanisteri',
      sku: 'S5001',
      stock: 8,
      image: productImages.soap,
      images: [productImages.soap],
      description: 'Hellävarainen nestesaippua ammattilaiskäyttöön.',
    },
  ],  en: [
    {
      id: 'wc',
      name: 'Tork H2 Xpress® Multifold Soft hand towel 2-ply 3800 sheets',
      category: 'Hand towels',
      price: 21.55,
      priceUnit: '€ / pack',
      unitNote: '5.67 € / 1000 sheets',
      sku: '471103',
      stock: 140,
      image: productImages.towel,
      images: [productImages.towel],
      description: 'Soft and absorbent towels for heavy use.',
    },
    {
      id: 'towel',
      name: 'Tork T4 Universal toilet paper 2-ply 38.3m/42 rolls',
      category: 'Toilet paper',
      price: 15.86,
      priceUnit: '€ / pack',
      unitNote: '9.94 € / 1000 m',
      sku: '472246',
      stock: 122,
      image: productImages.wc,
      images: [productImages.wc],
      description: 'Reliable everyday toilet paper for businesses.',
    },
    {
      id: 'soap',
      name: 'Tork H3 Universal C-fold hand towel 2-ply 2400 sheets',
      category: 'Hand towels',
      price: 18.68,
      priceUnit: '€ / pack',
      unitNote: '7.78 € / 1000 sheets',
      sku: 'N953102',
      stock: 96,
      image: productImages.roll,
      images: [productImages.roll],
      description: 'Quality folded towels for dispensers.',
    },
    {
      id: 'spray',
      name: 'All-purpose spray 750 ml, citrus',
      category: 'Cleaning',
      price: 6.95,
      priceUnit: '€ / pc',
      sku: 'S71421',
      stock: 28,
      image: productImages.spray,
      images: [productImages.spray],
      description: 'Fresh, effective cleaner for daily surfaces.',
    },
    {
      id: 'bag',
      name: 'Waste bag 240 L, heavy duty 10 pcs',
      category: 'Waste bags',
      price: 8.9,
      priceUnit: '€ / roll',
      sku: 'B24010',
      stock: 88,
      image: productImages.trash,
      images: [productImages.trash],
      description: 'Durable waste bags for large bins.',
    },
    {
      id: 'soap5',
      name: 'Liquid soap 5 L, gentle',
      category: 'Soaps',
      price: 14.9,
      priceUnit: '€ / canister',
      sku: 'S5001',
      stock: 8,
      image: productImages.soap,
      images: [productImages.soap],
      description: 'Gentle liquid soap for professional use.',
    },
  ],
}

const pageSize = 36
const defaultCategories: CategoryDef[] = [
  { id: 'wc-paperit', slug: 'wc-paperit', nameFi: 'WC-paperit', nameEn: 'Toilet paper' },
  { id: 'kasipyyhkeet', slug: 'kasipyyhkeet', nameFi: 'Käsipyyhkeet', nameEn: 'Hand towels' },
  { id: 'saippuat', slug: 'saippuat', nameFi: 'Saippuat', nameEn: 'Soaps' },
  { id: 'puhdistus', slug: 'puhdistus', nameFi: 'Puhdistus', nameEn: 'Cleaning' },
  { id: 'jatesakit', slug: 'jatesakit', nameFi: 'Jätesäkit', nameEn: 'Waste bags' },
  { id: 'muut', slug: 'muut', nameFi: 'Muut', nameEn: 'Other' },
]
const vatMultiplier = 1.255
const categoryAliases = defaultCategories.reduce<Record<string, string>>((acc, item) => {
  acc[item.id] = item.id
  acc[item.slug] = item.id
  acc[item.nameFi] = item.id
  acc[item.nameEn] = item.id
  return acc
}, { Other: 'muut', Muut: 'muut' })

const slugify = (value: string) =>
  value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')

const parseOptionPrice = (value: string) => {
  const normalized = value.replace(/€/g, '').replace(/\s+/g, '').replace(',', '.').trim()
  if (!normalized) {
    return undefined
  }
  const numeric = Number(normalized)
  return Number.isFinite(numeric) ? numeric : undefined
}

const normalizeOptionGroups = (groups?: ProductOptionGroup[]): ProductOptionGroup[] => {
  if (!Array.isArray(groups)) {
    return []
  }

  return groups.reduce<ProductOptionGroup[]>((acc, group, groupIndex) => {
    const name = String(group?.name ?? '').trim()
    const values = Array.isArray(group?.values)
      ? group.values.reduce<ProductOptionValue[]>((valueAcc, value, valueIndex) => {
          const label = String(value?.label ?? '').trim()
          if (!label) {
            return valueAcc
          }

          valueAcc.push({
            id: String(value?.id ?? '').trim() || slugify(`${name || 'option'}-${label}-${valueIndex + 1}`) || `value-${valueIndex + 1}`,
            label,
            detail: String(value?.detail ?? '').trim() || undefined,
            price: Number.isFinite(Number(value?.price)) ? Number(value.price) : undefined,
          })
          return valueAcc
        }, [])
      : []

    if (!name || values.length === 0) {
      return acc
    }

    acc.push({
      id: String(group?.id ?? '').trim() || slugify(`${name}-${groupIndex + 1}`) || `option-${groupIndex + 1}`,
      name,
      values,
    })
    return acc
  }, [])
}

const createAdminOptionGroup = (): AdminOptionGroupForm => ({
  id: `option-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  name: '',
  values: [],
  draftLabel: '',
  draftDetail: '',
  draftPrice: '',
})

const parseAdminOptionGroups = (groups: AdminOptionGroupForm[]): ProductOptionGroup[] =>
  normalizeOptionGroups(
    groups.map((group, groupIndex) => ({
      id: group.id || `option-${groupIndex + 1}`,
      name: group.name,
      values: group.values.map((value, valueIndex) => ({
        id: value.id || slugify(`${group.name || 'option'}-${value.label}-${valueIndex + 1}`) || `value-${valueIndex + 1}`,
        label: value.label,
        detail: value.detail.trim() || undefined,
        price: parseOptionPrice(value.price),
      })),
    })),
  )

const formatAdminOptionGroups = (groups?: ProductOptionGroup[]): AdminOptionGroupForm[] =>
  normalizeOptionGroups(groups).map((group) => ({
    id: group.id,
    name: group.name,
    values: group.values.map((value) => ({
      id: value.id,
      label: value.label,
      detail: value.detail ?? '',
      price: value.price !== undefined ? String(value.price).replace('.', ',') : '',
    })),
    draftLabel: '',
    draftDetail: '',
    draftPrice: '',
  }))

const extractUnitLabel = (priceUnit: string, lang: Lang) => {
  const unit = priceUnit
    .replace(/€/g, '')
    .split('/')
    .pop()
    ?.trim()
    .replace(/^\(|\)$/g, '')

  if (unit) {
    return unit.charAt(0).toUpperCase() + unit.slice(1)
  }

  return lang === 'fi' ? 'Kpl' : 'Pc'
}

const getPriceUnitSuffix = (priceUnit: string, vatNote: string) => {
  const suffix = String(priceUnit ?? '')
    .replace(/[€?]/g, '')
    .trim()

  return suffix ? `${suffix} ${vatNote}` : vatNote
}

const getDisplayOptionGroups = (product: Product | null, lang: Lang): ProductOptionGroup[] => {
  const groups = normalizeOptionGroups(product?.optionGroups)
  if (groups.length > 0) {
    return groups
  }

  if (!product) {
    return []
  }

  return [
    {
      id: 'default-unit',
      name: lang === 'fi' ? 'Yksikkö' : 'Unit',
      values: [
        {
          id: 'default-unit-value',
          label: extractUnitLabel(product.priceUnit, lang),
          detail: '1',
          price: product.price,
        },
      ],
    },
  ]
}

const getDefaultOptionSelections = (product: Product | null, lang: Lang): Record<string, string> => {
  const groups = getDisplayOptionGroups(product, lang)

  return groups.reduce<Record<string, string>>((acc, group) => {
    if (group.values[0]) {
      acc[group.id] = group.values[0].id
    }
    return acc
  }, {})
}

const resolveSelectedOptions = (product: Product | null, selections: Record<string, string>, lang: Lang): SelectedProductOption[] => {
  const groups = getDisplayOptionGroups(product, lang)

  return groups.reduce<SelectedProductOption[]>((acc, group) => {
      const selectedValueId = selections[group.id] || group.values[0]?.id
      const value = group.values.find((item) => item.id === selectedValueId) ?? group.values[0]
      if (!value) {
        return acc
      }
      acc.push({
        groupId: group.id,
        groupName: group.name,
        valueId: value.id,
        valueLabel: value.label,
        valueDetail: value.detail,
        valuePrice: value.price,
      })
      return acc
    }, [])
}

const buildCartLineId = (productId: string, selectedOptions: SelectedProductOption[]) => {
  const suffix = selectedOptions.map((item) => `${item.groupId}:${item.valueId}`).join('|')
  return suffix ? `${productId}__${suffix}` : productId
}

const cartStorageKey = 'spt_cart_v2'
const checkoutSuccessStorageKey = 'spt_checkout_success_v1'

const readStoredCart = (): Record<string, CartLine> => {
  if (typeof window === 'undefined') {
    return {}
  }

  try {
    const raw = window.localStorage.getItem(cartStorageKey)
    if (!raw) {
      return {}
    }

    const parsed = JSON.parse(raw) as Record<string, CartLine>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

const buildAuthHref = (mode: 'login' | 'register', nextPath: string | null = null) => {
  const search = new URLSearchParams()
  search.set('mode', mode)
  if (nextPath) {
    search.set('next', nextPath)
  }
  return `/tili${search.toString() ? `?${search.toString()}` : ''}`
}

const formatBusinessIdInput = (value: string) => {
  const cleaned = value.replace(/[^0-9]/g, '').slice(0, 8)
  if (cleaned.length <= 7) {
    return cleaned
  }
  return `${cleaned.slice(0, 7)}-${cleaned.slice(7)}`
}

const isValidBusinessId = (value: string) => {
  const normalized = formatBusinessIdInput(value)
  return /^\d{7}-\d$/.test(normalized.trim())
}

const formatPostalCodeInput = (value: string) => value.replace(/\D/g, '').slice(0, 5)

const isValidPostalCode = (value: string) => /^\d{5}$/.test(formatPostalCodeInput(value))

const normalizePhoneInput = (value: string) => {
  const trimmed = value.trim()
  const hasLeadingPlus = trimmed.startsWith('+')
  const digits = trimmed.replace(/\D/g, '').slice(0, 15)

  if (hasLeadingPlus) {
    return digits ? `+${digits}` : '+'
  }

  return digits
}

const isValidPhone = (value: string) => {
  const digitCount = value.replace(/\D/g, '').length
  return digitCount >= 7 && digitCount <= 15
}

const normalizeSearchText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fi')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

const getEditDistance = (left: string, right: string) => {
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index)

  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    const current = [leftIndex]
    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      const substitutionCost = left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1
      current[rightIndex] = Math.min(
        current[rightIndex - 1] + 1,
        previous[rightIndex] + 1,
        previous[rightIndex - 1] + substitutionCost,
      )
    }
    previous.splice(0, previous.length, ...current)
  }

  return previous[right.length]
}

const isAdjacentTransposition = (left: string, right: string) => {
  if (left.length !== right.length) {
    return false
  }

  const differingIndexes = Array.from(left)
    .map((character, index) => (character === right[index] ? -1 : index))
    .filter((index) => index >= 0)

  return differingIndexes.length === 2 &&
    differingIndexes[1] === differingIndexes[0] + 1 &&
    left[differingIndexes[0]] === right[differingIndexes[1]] &&
    left[differingIndexes[1]] === right[differingIndexes[0]]
}

const searchTokenMatches = (queryToken: string, candidateToken: string) => {
  if (
    candidateToken === queryToken ||
    candidateToken.startsWith(queryToken) ||
    (queryToken.length >= 3 && candidateToken.includes(queryToken))
  ) {
    return true
  }

  if (queryToken.length < 4 || Math.abs(queryToken.length - candidateToken.length) > 2) {
    return false
  }

  const allowedDistance = queryToken.length >= 7 ? 2 : 1
  return isAdjacentTransposition(queryToken, candidateToken) ||
    getEditDistance(queryToken, candidateToken) <= allowedDistance
}

const matchesProductSearch = (query: string, values: Array<string | undefined>) => {
  const normalizedQuery = normalizeSearchText(query)
  if (!normalizedQuery) {
    return true
  }

  const normalizedValues = values
    .map((value) => normalizeSearchText(value ?? ''))
    .filter(Boolean)
  const normalizedContent = normalizedValues.join(' ')
  if (normalizedContent.includes(normalizedQuery)) {
    return true
  }

  const compactQuery = normalizedQuery.replace(/\s+/g, '')
  if (normalizedValues.some((value) => value.replace(/\s+/g, '').includes(compactQuery))) {
    return true
  }

  const queryTokens = normalizedQuery.split(' ')
  const candidateTokens = Array.from(new Set(normalizedContent.split(' ')))
  return queryTokens.every((queryToken) =>
    candidateTokens.some((candidateToken) => searchTokenMatches(queryToken, candidateToken)),
  )
}

const localizeAuthMessage = (message: string | undefined, lang: Lang) => {
  if (!message || lang !== 'fi') {
    return message
  }

  const translations: Record<string, string> = {
    'Invalid email or password.': 'Virheellinen s\u00E4hk\u00F6posti tai salasana.',
    'Business ID must be valid and in the format 1234567-8.': 'Anna kelvollinen y-tunnus muodossa 1234567-8.',
    'Enter a valid email address.': 'Anna kelvollinen s\u00E4hk\u00F6postiosoite.',
    'Password must be at least 8 characters long.': 'Salasanassa tulee olla v\u00E4hint\u00E4\u00E4n 8 merkki\u00E4.',
    'Passwords do not match.': 'Salasanat eiv\u00E4t t\u00E4sm\u00E4\u00E4.',
    'Current password is incorrect.': 'Nykyinen salasana ei ole oikein.',
    'An account with this email already exists.': 'T\u00E4ll\u00E4 s\u00E4hk\u00F6postiosoitteella on jo olemassa tili.',
    'Authentication required.': 'Kirjautuminen vaaditaan.',
    'Account pending approval.': 'Tilisi odottaa viel\u00E4 yll\u00E4pidon hyv\u00E4ksynt\u00E4\u00E4. Saat s\u00E4hk\u00F6postin, kun tili on aktivoitu.',
  }

  return translations[message] ?? message
}

const localizeAdminMessage = (message: string | undefined, lang: Lang) => {
  if (!message || lang !== 'fi') {
    return message
  }

  const translations: Record<string, string> = {
    'Unauthorized': 'V\u00E4\u00E4r\u00E4 k\u00E4ytt\u00E4j\u00E4 tai salasana.',
    'Admin login is not configured on the server. Set ADMIN_USER (or ADMIN_USERNAME) and ADMIN_PASS (or ADMIN_PASSWORD).':
      'Admin-kirjautumista ei ole m\u00E4\u00E4ritetty palvelimelle. Aseta ADMIN_USER tai ADMIN_USERNAME sek\u00E4 ADMIN_PASS tai ADMIN_PASSWORD.',
    'Customer not found.': 'K\u00E4ytt\u00E4j\u00E4\u00E4 ei l\u00F6ytynyt.',
    'Missing customer fields.': 'T\u00E4yt\u00E4 asiakkaan kaikki pakolliset tiedot.',
    'Business ID must be valid and in the format 1234567-8.': 'Anna kelvollinen y-tunnus muodossa 1234567-8.',
    'Phone number must contain 7-15 digits.': 'Puhelinnumerossa tulee olla 7-15 numeroa.',
    'Enter a valid email address.': 'Anna kelvollinen s\u00E4hk\u00F6postiosoite.',
    'An account with this email already exists.': 'T\u00E4ll\u00E4 s\u00E4hk\u00F6postiosoitteella on jo olemassa toinen tili.',
  }

  return translations[message] ?? message
}

const readStoredCheckoutSuccess = (): CheckoutSuccessState | null => {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    const raw = window.sessionStorage.getItem(checkoutSuccessStorageKey)
    if (!raw) {
      return null
    }

    const parsed = JSON.parse(raw) as CheckoutSuccessState | null
    if (!parsed?.orderId || !parsed?.paymentMethod || !parsed?.paymentStatus) {
      return null
    }

    return {
      orderId: String(parsed.orderId),
      paymentMethod: parsed.paymentMethod === 'paytrail' ? 'paytrail' : 'invoice',
      paymentStatus: parsed.paymentStatus === 'paid' ? 'paid' : 'invoice_pending',
      isGuest: Boolean(parsed.isGuest),
    }
  } catch {
    return null
  }
}

const getDisplayName = (customer: CustomerProfile | null) =>
  customer ? [customer.firstName, customer.lastName].filter(Boolean).join(' ').trim() : ''

const formatSelectedOptionsText = (selectedOptions: SelectedProductOption[], separator = ' • ') =>
  selectedOptions
    .map((item) => `${item.groupName}: ${item.valueLabel}${item.valueDetail ? ` (${item.valueDetail})` : ''}`)
    .join(separator)

const getRouteFromUrl = (): RouteState => {
  if (typeof window === 'undefined') {
    return {
      type: 'home',
      slug: null,
      categorySlug: null,
      searchQuery: null,
      legacyProductId: null,
      authMode: 'login',
      nextPath: null,
      paytrailResult: null,
      guestCheckout: false,
      resetToken: null,
    }
  }
  const url = new URL(window.location.href)
  const pathname = url.pathname.replace(/\/+$/g, '') || '/'
  const productMatch = pathname.match(/^\/tuote\/([^/]+)$/)
  const paytrailMatch = pathname.match(/^\/kassa\/paytrail\/(success|cancel)$/)
  const guestCheckout = url.searchParams.get('guest') === '1'
  let type: RouteState['type'] = 'home'

  if (productMatch) {
    type = 'product'
  } else if (pathname === '/ostoskori') {
    type = 'cart'
  } else if (pathname === '/kassa') {
    type = 'checkout'
  } else if (pathname === '/tili') {
    type = 'auth'
  } else if (pathname === '/tili/unohditko-salasanasi') {
    type = 'forgot-password'
  } else if (pathname === '/tili/vaihda-salasana') {
    type = 'reset-password'
  } else if (pathname === '/ehdot') {
    type = 'terms'
  } else if (paytrailMatch) {
    type = 'paytrail-return'
  }

  return {
    type,
    slug: productMatch ? decodeURIComponent(productMatch[1]) : null,
    categorySlug: type === 'home' ? getCategorySlugFromPath(pathname) ?? url.searchParams.get('category') : null,
    searchQuery: type === 'home' ? url.searchParams.get('q') : null,
    legacyProductId: url.searchParams.get('product'),
    authMode: url.searchParams.get('mode') === 'register' ? 'register' : 'login',
    nextPath: url.searchParams.get('next'),
    paytrailResult: paytrailMatch ? (paytrailMatch[1] as 'success' | 'cancel') : null,
    guestCheckout,
    resetToken: type === 'reset-password' ? url.searchParams.get('token') : null,
  }
}

const getStockTone = (stock: number): 'ok' | 'warn' | 'low' => {
  if (stock <= 10) {
    return 'low'
  }
  if (stock <= 40) {
    return 'warn'
  }
  return 'ok'
}

const getStockLabel = (stock: number, lang: Lang) => {
  if (stock <= 0) {
    return lang === 'fi' ? 'Loppu' : 'Out of stock'
  }
  if (stock <= 10) {
    return lang === 'fi' ? 'Vähissä' : 'Low stock'
  }
  if (stock <= 40) {
    return lang === 'fi' ? 'Saatavilla' : 'Available'
  }
  return lang === 'fi' ? 'Varastossa' : 'In stock'
}

const formatPrice = (value: number, lang: Lang) => {
  return new Intl.NumberFormat(lang === 'fi' ? 'fi-FI' : 'en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

const roundCurrency = (value: number) => Math.round(value * 100) / 100

const getRegularProductPrice = (product: Product) => product.regularPrice ?? product.price

const parseOptionQuantity = (detail?: string) => {
  const match = String(detail ?? '')
    .replace(/\s+/g, '')
    .match(/\d+(?:[.,]\d+)?/)
  if (!match) {
    return null
  }

  const quantity = Number(match[0].replace(',', '.'))
  return Number.isFinite(quantity) && quantity > 0 ? quantity : null
}

const getUnitOptionGroup = (product: Product) => {
  const groups = normalizeOptionGroups(product.optionGroups)
  const namedUnitGroup = groups.find((group) => /yksikk|unit/i.test(group.name))
  if (namedUnitGroup) {
    return namedUnitGroup
  }

  if (groups.length === 1) {
    const [onlyGroup] = groups
    if (onlyGroup.values.length > 1 && onlyGroup.values.every((value) => parseOptionQuantity(value.detail) !== null)) {
      return onlyGroup
    }
  }

  return null
}

const getSelectedUnitOption = (product: Product, selectedOptions: SelectedProductOption[]) => {
  const unitGroup = getUnitOptionGroup(product)
  if (!unitGroup) {
    return null
  }

  const selection = selectedOptions.find((item) => (
    item.groupId === unitGroup.id
    || item.groupName.trim().toLowerCase() === unitGroup.name.trim().toLowerCase()
  ))

  return unitGroup.values.find((value) => value.id === selection?.valueId) ?? unitGroup.values[0] ?? null
}

const getCustomerUnitMultiplier = (product: Product, selectedOptions: SelectedProductOption[]) => {
  const unitGroup = getUnitOptionGroup(product)
  const baseValue = unitGroup?.values[0]
  const selectedValue = getSelectedUnitOption(product, selectedOptions)
  if (!baseValue || !selectedValue) {
    return 1
  }

  const baseQuantity = parseOptionQuantity(baseValue.detail) ?? 1
  const selectedQuantity = parseOptionQuantity(selectedValue.detail) ?? baseQuantity
  return selectedQuantity / baseQuantity
}

const getResolvedUnitPrice = (product: Product, selectedOptions: SelectedProductOption[]) => {
  if (product.customerPrice !== undefined) {
    const resolvedPrice = product.customerPrice * getCustomerUnitMultiplier(product, selectedOptions)
    return Math.round((resolvedPrice + Number.EPSILON) * 100) / 100
  }

  return selectedOptions.find((item) => item.valuePrice !== undefined)?.valuePrice ?? product.price
}

const getResolvedPriceUnit = (product: Product, selectedOptions: SelectedProductOption[]) => {
  const selectedUnit = getSelectedUnitOption(product, selectedOptions)
  return selectedUnit?.label ? `€ / ${selectedUnit.label}` : product.priceUnit
}

const getBaseUnitLabel = (product: Product, lang: Lang) =>
  getUnitOptionGroup(product)?.values[0]?.label || extractUnitLabel(product.priceUnit, lang)

const formatOptionValueMeta = (
  groupName: string,
  detail: string | undefined,
  price: number | undefined,
  lang: Lang,
  priceUnit: string,
) => {
  const isUnitGroup = /yksikk|unit/i.test(groupName)
  const parts: string[] = []
  if (detail) {
    parts.push(detail)
  }
  if (price !== undefined && (!isUnitGroup || !detail)) {
    parts.push(`${formatPrice(price, lang)} ${priceUnit}`)
  }
  return parts.join(' • ')
}

const getOptionMetaHeader = (groupName: string, lang: Lang) =>
  /yksikk|unit/i.test(groupName)
    ? (lang === 'fi' ? 'Määrä' : 'Qty')
    : (lang === 'fi' ? 'Lisätieto' : 'Detail')

const padDatePart = (value: number) => String(value).padStart(2, '0')

const parseIsoDate = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) {
    return null
  }

  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  }
}

const formatIsoDateParts = (year: number, month: number, day: number) =>
  `${year}-${padDatePart(month)}-${padDatePart(day)}`

const getCurrentDateInTimeZone = (timeZone = siteTimeZone) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())

  const year = Number(parts.find((part) => part.type === 'year')?.value ?? 0)
  const month = Number(parts.find((part) => part.type === 'month')?.value ?? 0)
  const day = Number(parts.find((part) => part.type === 'day')?.value ?? 0)

  return formatIsoDateParts(year, month, day)
}

const addDaysToIsoDate = (value: string, days: number) => {
  const parsed = parseIsoDate(value)
  if (!parsed) {
    return value
  }

  const next = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day))
  next.setUTCDate(next.getUTCDate() + days)
  return formatIsoDateParts(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate())
}

const isWeekendDate = (value: string) => {
  const parsed = parseIsoDate(value)
  if (!parsed) {
    return false
  }

  const weekday = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)).getUTCDay()
  return weekday === 0 || weekday === 6
}

const getNextWeekday = (value: string) => {
  let next = value
  while (isWeekendDate(next)) {
    next = addDaysToIsoDate(next, 1)
  }
  return next
}

const getEarliestDeliveryDate = () => getNextWeekday(addDaysToIsoDate(getCurrentDateInTimeZone(), 2))

const isValidDeliveryDateInput = (value: string) => {
  if (!parseIsoDate(value)) {
    return false
  }

  return value >= getEarliestDeliveryDate() && !isWeekendDate(value)
}

const formatCalendarDate = (value: string, lang: Lang) => {
  const parsed = parseIsoDate(value)
  if (!parsed) {
    return value
  }

  return new Intl.DateTimeFormat(lang === 'fi' ? 'fi-FI' : 'en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: siteTimeZone,
  }).format(new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day, 12)))
}

type DeliveryCalendarProps = {
  value: string
  min: string
  lang: Lang
  onChange: (value: string) => void
}

const DeliveryCalendar = ({ value, min, lang, onChange }: DeliveryCalendarProps) => {
  const initialMonth = `${(value || min).slice(0, 7)}-01`
  const [visibleMonth, setVisibleMonth] = useState(initialMonth)
  const visibleMonthParts = parseIsoDate(visibleMonth) ?? parseIsoDate(min)
  const minMonth = min.slice(0, 7)

  useEffect(() => {
    const selectedMonth = (value || min).slice(0, 7)
    if (selectedMonth) {
      setVisibleMonth(`${selectedMonth}-01`)
    }
  }, [min, value])

  if (!visibleMonthParts) {
    return null
  }

  const monthStart = new Date(Date.UTC(visibleMonthParts.year, visibleMonthParts.month - 1, 1))
  const daysInMonth = new Date(Date.UTC(visibleMonthParts.year, visibleMonthParts.month, 0)).getUTCDate()
  const leadingEmptyDays = (monthStart.getUTCDay() + 6) % 7
  const calendarDays = Array.from({ length: leadingEmptyDays + daysInMonth }, (_, index) => {
    const day = index - leadingEmptyDays + 1
    return day > 0
      ? formatIsoDateParts(visibleMonthParts.year, visibleMonthParts.month, day)
      : null
  })
  const monthLabel = new Intl.DateTimeFormat(lang === 'fi' ? 'fi-FI' : 'en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: siteTimeZone,
  }).format(monthStart)
  const weekdayLabels = lang === 'fi'
    ? ['Ma', 'Ti', 'Ke', 'To', 'Pe', 'La', 'Su']
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

  const changeMonth = (offset: number) => {
    const nextMonth = new Date(Date.UTC(visibleMonthParts.year, visibleMonthParts.month - 1 + offset, 1))
    setVisibleMonth(formatIsoDateParts(nextMonth.getUTCFullYear(), nextMonth.getUTCMonth() + 1, 1))
  }

  return (
    <div className="delivery-calendar" aria-label={lang === 'fi' ? 'Valitse toimituspäivä' : 'Choose delivery date'}>
      <div className="delivery-calendar-head">
        <button
          className="delivery-calendar-nav"
          type="button"
          aria-label={lang === 'fi' ? 'Edellinen kuukausi' : 'Previous month'}
          disabled={visibleMonth.slice(0, 7) <= minMonth}
          onClick={() => changeMonth(-1)}
        >
          &#8249;
        </button>
        <strong>{monthLabel}</strong>
        <button
          className="delivery-calendar-nav"
          type="button"
          aria-label={lang === 'fi' ? 'Seuraava kuukausi' : 'Next month'}
          onClick={() => changeMonth(1)}
        >
          &#8250;
        </button>
      </div>
      <div className="delivery-calendar-grid">
        {weekdayLabels.map((label) => (
          <span className="delivery-calendar-weekday" key={label}>{label}</span>
        ))}
        {calendarDays.map((date, index) => {
          if (!date) {
            return <span aria-hidden="true" key={`empty-${index}`} />
          }

          const disabled = date < min || isWeekendDate(date)
          return (
            <button
              className={`delivery-calendar-day ${date === value ? 'selected' : ''}`}
              type="button"
              key={date}
              disabled={disabled}
              aria-label={formatCalendarDate(date, lang)}
              aria-pressed={date === value}
              onClick={() => onChange(date)}
            >
              {Number(date.slice(-2))}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const formatDateTime = (value: string, lang: Lang) => {
  const locale = lang === 'fi' ? 'fi-FI' : 'en-GB'
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

const deliveryCost = (subtotal: number, pricingMode: ShippingPricingMode = 'tiered') => {
  const normalizedSubtotal = Math.max(0, Number(subtotal) || 0)
  if (pricingMode === 'legacy') {
    return normalizedSubtotal < legacyFreeShippingThreshold ? legacyShippingFee : 0
  }

  let applicableFee = shippingTiers[0]?.fee ?? 0

  for (const tier of shippingTiers) {
    if (normalizedSubtotal < tier.minimumSubtotal) {
      break
    }
    applicableFee = tier.fee
  }

  return applicableFee
}

const formatDelivery = (value: number, lang: Lang) => {
  if (value === 0) {
    return lang === 'fi' ? 'Ilmainen' : 'Free'
  }
  return `${formatPrice(value, lang)} €`
}

const getShippingTierIndex = (subtotal: number) => {
  const normalizedSubtotal = Math.max(0, Number(subtotal) || 0)
  let tierIndex = 0

  shippingTiers.forEach((tier, index) => {
    if (normalizedSubtotal >= tier.minimumSubtotal) {
      tierIndex = index
    }
  })

  return tierIndex
}

const getShippingBenefitMessage = (subtotal: number, lang: Lang, pricingMode: ShippingPricingMode = 'tiered') => {
  if (pricingMode === 'legacy') {
    if (subtotal >= legacyFreeShippingThreshold) {
      return lang === 'fi'
        ? 'Hienoa! Tilauksesi toimitetaan veloituksetta.'
        : 'Great! Your order qualifies for free delivery.'
    }

    const remaining = roundCurrency(Math.max(0, legacyFreeShippingThreshold - subtotal))
    return lang === 'fi'
      ? `Tilaa vielä ${formatPrice(remaining, lang)} €, niin saat ilmaisen toimituksen!`
      : `Order ${formatPrice(remaining, lang)} € more to get free delivery!`
  }

  const currentTierIndex = getShippingTierIndex(subtotal)
  const currentTier = shippingTiers[currentTierIndex]
  const nextTier = shippingTiers[currentTierIndex + 1]

  if (!currentTier || !nextTier) {
    return lang === 'fi'
      ? 'Hienoa! Tilauksesi toimitetaan veloituksetta.'
      : 'Great! Your order qualifies for free delivery.'
  }

  const remaining = roundCurrency(Math.max(0, nextTier.minimumSubtotal - subtotal))
  if (nextTier.fee === 0) {
    return lang === 'fi'
      ? `Tilaa vielä ${formatPrice(remaining, lang)} €, niin saat ilmaisen toimituksen!`
      : `Order ${formatPrice(remaining, lang)} € more to get free delivery!`
  }

  const savings = roundCurrency(currentTier.fee - nextTier.fee)
  return lang === 'fi'
    ? `Tilaa vielä ${formatPrice(remaining, lang)} €, niin säästät ${formatPrice(savings, lang)} € toimituskuluissa!`
    : `Order ${formatPrice(remaining, lang)} € more to save ${formatPrice(savings, lang)} € on delivery!`
}

const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())

const grossPrice = (value: number) => roundCurrency(value * vatMultiplier)

const grossProductDisplayPrice = (value: number) => {
  const netMinorUnits = Math.round((value + Number.EPSILON) * 100)
  return Math.round((netMinorUnits * 12_550) / 10_000) / 100
}

const normalizeCategoryId = (rawCategory: string) => {
  const trimmed = rawCategory.trim()
  if (!trimmed) {
    return 'muut'
  }
  const alias = categoryAliases[trimmed]
  if (alias) {
    return alias
  }
  return slugify(trimmed) || 'muut'
}

const normalizeCategoryDef = (item: CategoryDef | string): CategoryDef => {
  if (typeof item === 'string') {
    const id = normalizeCategoryId(item)
    return { id, slug: id, nameFi: item, nameEn: item }
  }
  const id = normalizeCategoryId(item.id || item.slug || item.nameFi || item.nameEn)
  return {
    id,
    slug: item.slug?.trim() || id,
    nameFi: item.nameFi?.trim() || id,
    nameEn: item.nameEn?.trim() || item.nameFi?.trim() || id,
    parentId: item.parentId ? normalizeCategoryId(item.parentId) : undefined,
  }
}

const normalizeProduct = (product: Product): Product => {
  const images = Array.isArray(product.images) && product.images.length > 0 ? product.images : [product.image]
  return {
    ...product,
    slug: product.slug?.trim() || slugify(product.name || product.id) || product.id,
    category: normalizeCategoryId(product.category),
    image: images[0],
    images,
    seoTitle: product.seoTitle?.trim() || undefined,
    metaDescription: product.metaDescription?.trim() || undefined,
    searchKeywords: Array.isArray(product.searchKeywords)
      ? product.searchKeywords.map((item) => item.trim()).filter(Boolean)
      : [],
    featured: Boolean(product.featured),
    featuredRank: Number.isFinite(Number(product.featuredRank)) ? Number(product.featuredRank) : 999,
    optionGroups: normalizeOptionGroups(product.optionGroups),
  }
}

const normalizeCatalog = (payload?: Partial<CatalogPayload> | null): CatalogPayload => ({
  categories: Array.isArray(payload?.categories) && payload.categories.length > 0
    ? payload.categories.map(normalizeCategoryDef)
    : defaultCategories,
  products: Array.isArray(payload?.products)
    ? payload.products.map(normalizeProduct)
    : [],
})

const getInitialCatalog = () => normalizeCatalog(typeof window !== 'undefined' ? window.__INITIAL_CATALOG__ : null)

const getProductHref = (product: Product) => `/tuote/${encodeURIComponent(product.slug || slugify(product.name || product.id) || product.id)}`

const reservedCategoryPaths = new Set([
  'api',
  'assets',
  'brand-logo.png',
  'ehdot',
  'favicon.svg',
  'kassa',
  'kategoria',
  'media',
  'og',
  'ostoskori',
  'products',
  'robots.txt',
  'sitemap.xml',
  'tili',
  'tuote',
  'vite.svg',
])

const getCategoryHref = (category: CategoryDef) => {
  const encodedSlug = encodeURIComponent(category.slug)
  return reservedCategoryPaths.has(category.slug) ? `/kategoria/${encodedSlug}` : `/${encodedSlug}`
}

const getCategorySlugFromPath = (pathname: string) => {
  const nestedMatch = pathname.match(/^\/kategoria\/([^/]+)$/)
  if (nestedMatch) {
    return decodeURIComponent(nestedMatch[1])
  }
  const directMatch = pathname.match(/^\/([^/]+)$/)
  if (!directMatch || reservedCategoryPaths.has(directMatch[1])) {
    return null
  }
  return decodeURIComponent(directMatch[1])
}

const getCategoryDescription = (category: CategoryDef, parentCategory?: CategoryDef) => {
  const parentContext = parentCategory ? ` osana ${parentCategory.nameFi}-valikoimaa` : ''
  return `${category.nameFi} yrityksille kilpailukykyiseen hintaan${parentContext}. Tilaa tuotteet Suomen Paperitukusta toimitettuna ympäri Suomen.`
}

const knownProductBrands = [
  'Tork',
  'Katrin',
  'Kiilto',
  'Vileda',
  'TASKI',
  'Bioska',
  'BioBag',
  'Nilfisk',
  'Abena',
  'Erisan',
  'TECcare',
  'Oxivir',
  'Comfort',
  'Glade',
  'Mr Muscle',
  'Sun',
]

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const getProductBrand = (product: Product) =>
  knownProductBrands.find((brand) => new RegExp(`(^|[^a-z0-9])${escapeRegExp(brand)}([^a-z0-9]|$)`, 'iu').test(product.name))

const getProductSeoTitle = (product: Product) => {
  const name = fixMojibake(product.name).trim()
  const storedTitle = fixMojibake(product.seoTitle ?? '').trim()

  return storedTitle.toLocaleLowerCase('fi').startsWith(name.toLocaleLowerCase('fi'))
    ? storedTitle
    : `${name} | Suomen Paperitukku`
}

const toAbsoluteUrl = (siteUrl: string, target: string) => new URL(target, siteUrl).toString()

const compareFeaturedPriority = (a: Product, b: Product) => {
  const aFeatured = Boolean(a.featured)
  const bFeatured = Boolean(b.featured)

  if (aFeatured !== bFeatured) {
    return aFeatured ? -1 : 1
  }

  if (aFeatured && bFeatured) {
    const rankDiff = (a.featuredRank ?? 999) - (b.featuredRank ?? 999)
    if (rankDiff !== 0) {
      return rankDiff
    }
  }

  return a.name.localeCompare(b.name, 'fi')
}

const getFeaturedProducts = (items: Product[], limit = 12) =>
  [...items]
    .filter((item) => item.featured)
    .sort(compareFeaturedPriority)
    .slice(0, limit)

const getProductImage = (product: Product) => (product.images && product.images.length > 0 ? product.images[0] : product.image)
const getProductAlt = (product: Product) => `${product.name} yrityksille`

const getRelated = (items: Product[], currentProduct: Product, maxItems = 4) => {
  return items
    .filter((item) => item.id !== currentProduct.id && item.category === currentProduct.category)
    .slice(0, maxItems)
}

const getSiteUrl = () => {
  return (typeof window !== 'undefined' ? window.__SITE_URL__ : '') || 'https://suomenpaperitukku.fi'
}

const seoHintByCategory: Record<string, { fi: string; en: string }> = {
  'wc-paperit': { fi: 'edullinen wc-paperi', en: 'toilet paper for businesses' },
  kasipyyhkeet: { fi: 'laadukas käsipyyhe', en: 'hand towel for businesses' },
  saippuat: { fi: 'ammattitason saippua', en: 'soap for businesses' },
  puhdistus: { fi: 'tehokas puhdistusaine', en: 'cleaning product for businesses' },
  jatesakit: { fi: 'kestävä jätesäkki', en: 'durable waste bag' },
}

const shortenText = (value: string, maxLength: number) => {
  const trimmed = value.trim()
  if (trimmed.length <= maxLength) {
    return trimmed
  }
  return `${trimmed.slice(0, Math.max(0, maxLength - 1)).trim()}…`
}

const buildSeoTitle = (name: string, categoryId: string, lang: Lang) => {
  if (!name.trim()) {
    return ''
  }
  const suffix = seoHintByCategory[categoryId]?.[lang] || (lang === 'fi' ? 'yrityksille nopeasti' : 'for businesses')
  return `${name} – ${suffix} | Suomen Paperitukku`
}

const buildMetaDescription = (name: string, description: string, categoryLabel: string, lang: Lang) => {
  if (!name.trim()) {
    return ''
  }
  const base =
    lang === 'fi'
      ? `${name}. ${description || `${categoryLabel} yrityksille.`} Tilaa laskulla nopeasti Suomen Paperitukusta.`
      : `${name}. ${description || `${categoryLabel} for businesses.`} Fast invoice ordering from Suomen Paperitukku.`
  return shortenText(base, 155)
}

const buildSearchKeywords = (name: string, categoryLabel: string, sku: string) => {
  if (!name.trim()) {
    return []
  }
  const rawParts = [
    name,
    categoryLabel,
    sku,
    ...name.split(/[,.]/g).map((item) => item.trim()),
    ...name.split(/\s+/g).slice(0, 4),
  ]

  return Array.from(
    new Set(
      rawParts
        .map((item) => item.trim())
        .filter((item) => item.length >= 3),
    ),
  )
}

const upsertMeta = (selector: string, attributes: Record<string, string>) => {
  let element = document.head.querySelector(selector) as HTMLMetaElement | HTMLLinkElement | null
  if (!element) {
    const tagName = selector.startsWith('link') ? 'link' : 'meta'
    element = document.createElement(tagName) as HTMLMetaElement | HTMLLinkElement
    document.head.appendChild(element)
  }
  Object.entries(attributes).forEach(([key, value]) => {
    element?.setAttribute(key, value)
  })
}

const applyStructuredData = (data: unknown[]) => {
  let script = document.head.querySelector('script[data-seo="structured-data"]') as HTMLScriptElement | null
  if (!script) {
    script = document.createElement('script')
    script.type = 'application/ld+json'
    script.dataset.seo = 'structured-data'
    document.head.appendChild(script)
  }
  script.textContent = JSON.stringify(data)
}

const publicRobotsContent = 'index,follow,max-image-preview:large'
const adminRobotsContent = 'noindex,nofollow,noarchive'
const homeSeoTitle = 'Suomen Paperitukku \u2013 Käsi- ja wc-paperit sekä saniteettitarvikkeet yrityksille'
const homeSeoDescription =
  'Suomen Paperitukku toimittaa käsipaperit, WC-paperit ja saniteettitarvikkeet yrityksille nopeasti ja edullisesti koko Suomeen. | Suomen Paperitukku'

const applyHomeSeo = (products: Product[] = []) => {
  const siteUrl = getSiteUrl()
  const normalizedTitle = fixMojibake(homeSeoTitle)
  const normalizedDescription = fixMojibake(homeSeoDescription)
  document.title = normalizedTitle
  upsertMeta('meta[name="description"]', { name: 'description', content: normalizedDescription })
  upsertMeta('meta[name="robots"]', { name: 'robots', content: publicRobotsContent })
  upsertMeta('meta[property="og:title"]', { property: 'og:title', content: normalizedTitle })
  upsertMeta('meta[property="og:description"]', { property: 'og:description', content: normalizedDescription })
  upsertMeta('meta[property="og:url"]', { property: 'og:url', content: `${siteUrl}/` })
  upsertMeta('meta[property="og:image"]', { property: 'og:image', content: `${siteUrl}/brand-logo.png` })
  upsertMeta('meta[property="og:type"]', { property: 'og:type', content: 'website' })
  upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' })
  upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: normalizedTitle })
  upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: normalizedDescription })
  upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: `${siteUrl}/brand-logo.png` })
  upsertMeta('meta[name="twitter:url"]', { name: 'twitter:url', content: `${siteUrl}/` })
  upsertMeta('link[rel="canonical"]', { rel: 'canonical', href: `${siteUrl}/` })

  const featuredProducts = (getFeaturedProducts(products, 8).length > 0 ? getFeaturedProducts(products, 8) : [...products].sort(compareFeaturedPriority).slice(0, 8)).map((product, index) => {
    const brand = getProductBrand(product)
    return {
      '@type': 'ListItem',
      position: index + 1,
      url: `${siteUrl}${getProductHref(product)}`,
      item: {
        '@type': 'Product',
        name: product.name,
        image: toAbsoluteUrl(siteUrl, product.images[0] || product.image),
        description: product.metaDescription || product.description,
        sku: product.sku,
        ...(brand
          ? {
              brand: {
                '@type': 'Brand',
                name: brand,
              },
            }
          : {}),
        offers: {
          '@type': 'Offer',
          priceCurrency: 'EUR',
          price: product.price.toFixed(2),
          availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          url: `${siteUrl}${getProductHref(product)}`,
        },
      },
    }
  })

  applyStructuredData([
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'Suomen Paperitukku',
      url: `${siteUrl}/`,
      logo: `${siteUrl}/brand-logo.png`,
      email: 'info@suomenpaperitukku.fi',
      telephone: '+358449782446',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'S\u00E4ynetie 16',
        postalCode: '01490',
        addressLocality: 'Vantaa',
        addressCountry: 'FI',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Suomen Paperitukku',
      url: `${siteUrl}/`,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${siteUrl}/?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Suosittuja tuotteita',
      itemListElement: featuredProducts,
    },
  ])
}

const applyAdminSeo = (lang: Lang, adminAuthed: boolean) => {
  const siteUrl = getSiteUrl()
  const title = adminAuthed
    ? (lang === 'fi' ? 'Hallinta | Suomen Paperitukku' : 'Admin | Suomen Paperitukku')
    : (lang === 'fi' ? 'Kirjaudu sis\u00E4\u00E4n | Suomen Paperitukku' : 'Sign in | Suomen Paperitukku')
  const description = adminAuthed
    ? (lang === 'fi'
        ? 'Suomen Paperitukun hallintapaneeli tuotteiden, tilausten ja k\u00E4ytt\u00E4jien k\u00E4sittelyyn.'
        : 'Suomen Paperitukku admin for managing products, orders, and customers.')
    : (lang === 'fi'
        ? 'Kirjaudu Suomen Paperitukun hallintaan.'
        : 'Sign in to Suomen Paperitukku admin.')

  document.title = title
  upsertMeta('meta[name="description"]', { name: 'description', content: description })
  upsertMeta('meta[name="robots"]', { name: 'robots', content: adminRobotsContent })
  upsertMeta('meta[property="og:title"]', { property: 'og:title', content: title })
  upsertMeta('meta[property="og:description"]', { property: 'og:description', content: description })
  upsertMeta('meta[property="og:url"]', { property: 'og:url', content: `${siteUrl}/` })
  upsertMeta('meta[property="og:image"]', { property: 'og:image', content: `${siteUrl}/brand-logo.png` })
  upsertMeta('meta[property="og:type"]', { property: 'og:type', content: 'website' })
  upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' })
  upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title })
  upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description })
  upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: `${siteUrl}/brand-logo.png` })
  upsertMeta('meta[name="twitter:url"]', { name: 'twitter:url', content: `${siteUrl}/` })
  upsertMeta('link[rel="canonical"]', { rel: 'canonical', href: `${siteUrl}/` })
  applyStructuredData([])
}

const applyUtilitySeo = (title: string, description: string, path: string) => {
  const siteUrl = getSiteUrl()
  document.title = title
  upsertMeta('meta[name="description"]', { name: 'description', content: description })
  upsertMeta('meta[name="robots"]', { name: 'robots', content: adminRobotsContent })
  upsertMeta('meta[property="og:title"]', { property: 'og:title', content: title })
  upsertMeta('meta[property="og:description"]', { property: 'og:description', content: description })
  upsertMeta('meta[property="og:url"]', { property: 'og:url', content: `${siteUrl}${path}` })
  upsertMeta('meta[property="og:image"]', { property: 'og:image', content: `${siteUrl}/brand-logo.png` })
  upsertMeta('meta[property="og:type"]', { property: 'og:type', content: 'website' })
  upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' })
  upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title })
  upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description })
  upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: `${siteUrl}/brand-logo.png` })
  upsertMeta('meta[name="twitter:url"]', { name: 'twitter:url', content: `${siteUrl}${path}` })
  upsertMeta('link[rel="canonical"]', { rel: 'canonical', href: `${siteUrl}${path}` })
  applyStructuredData([])
}

const applyCategorySeo = (category: CategoryDef, parentCategory?: CategoryDef) => {
  const siteUrl = getSiteUrl()
  const path = getCategoryHref(category)
  const canonical = `${siteUrl}${path}`
  const title = `${category.nameFi} yrityksille | Suomen Paperitukku`
  const description = getCategoryDescription(category, parentCategory)
  const breadcrumbItems: Array<Record<string, unknown>> = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Etusivu',
      item: `${siteUrl}/`,
    },
  ]

  if (parentCategory) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: breadcrumbItems.length + 1,
      name: parentCategory.nameFi,
      item: `${siteUrl}${getCategoryHref(parentCategory)}`,
    })
  }

  breadcrumbItems.push({
    '@type': 'ListItem',
    position: breadcrumbItems.length + 1,
    name: category.nameFi,
    item: canonical,
  })

  document.title = title
  upsertMeta('meta[name="description"]', { name: 'description', content: description })
  upsertMeta('meta[name="robots"]', { name: 'robots', content: publicRobotsContent })
  upsertMeta('meta[property="og:title"]', { property: 'og:title', content: title })
  upsertMeta('meta[property="og:description"]', { property: 'og:description', content: description })
  upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonical })
  upsertMeta('meta[property="og:image"]', { property: 'og:image', content: `${siteUrl}/brand-logo.png` })
  upsertMeta('meta[property="og:type"]', { property: 'og:type', content: 'website' })
  upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' })
  upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title })
  upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description })
  upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: `${siteUrl}/brand-logo.png` })
  upsertMeta('meta[name="twitter:url"]', { name: 'twitter:url', content: canonical })
  upsertMeta('link[rel="canonical"]', { rel: 'canonical', href: canonical })
  applyStructuredData([
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbItems,
    },
  ])
}

const applyProductSeo = (product: Product, category: CategoryDef | undefined) => {
  const siteUrl = getSiteUrl()
  const canonical = `${siteUrl}${getProductHref(product)}`
  const description = fixMojibake(
    product.metaDescription ||
      buildMetaDescription(product.name, product.description, category?.nameFi ?? product.category, 'fi'),
  )
  const ogImage = `${siteUrl}/og/product/${encodeURIComponent(product.slug || slugify(product.name || product.id) || product.id)}.svg`
  const title = getProductSeoTitle(product)
  const keywords = fixMojibake((product.searchKeywords ?? []).join(', '))
  const brand = getProductBrand(product)

  document.title = title
  upsertMeta('meta[name="description"]', { name: 'description', content: description })
  upsertMeta('meta[name="keywords"]', { name: 'keywords', content: keywords })
  upsertMeta('meta[name="robots"]', { name: 'robots', content: publicRobotsContent })
  upsertMeta('meta[property="og:title"]', { property: 'og:title', content: title })
  upsertMeta('meta[property="og:description"]', { property: 'og:description', content: description })
  upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonical })
  upsertMeta('meta[property="og:image"]', { property: 'og:image', content: ogImage })
  upsertMeta('meta[property="og:type"]', { property: 'og:type', content: 'product' })
  upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' })
  upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title })
  upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description })
  upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: ogImage })
  upsertMeta('meta[name="twitter:url"]', { name: 'twitter:url', content: canonical })
  upsertMeta('link[rel="canonical"]', { rel: 'canonical', href: canonical })
  applyStructuredData([
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Etusivu',
          item: `${siteUrl}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: category?.nameFi ?? 'Tuotteet',
          item: `${siteUrl}${category ? getCategoryHref(category) : '/'}`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: product.name,
          item: canonical,
        },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description,
      sku: product.sku,
      image: [toAbsoluteUrl(siteUrl, product.images[0] || product.image)].filter(Boolean),
      category: category?.nameFi ?? product.category,
      keywords,
      ...(brand
        ? {
            brand: {
              '@type': 'Brand',
              name: brand,
            },
          }
        : {}),
      offers: {
        '@type': 'Offer',
        priceCurrency: 'EUR',
        price: product.price.toFixed(2),
        availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        url: canonical,
        seller: {
          '@type': 'Organization',
          name: 'Suomen Paperitukku',
        },
      },
    },
  ])
}

function InvoiceIcon({ small = false }: { small?: boolean }) {
  const gradientId = small ? 'invoice-icon-gradient-small' : 'invoice-icon-gradient'

  return (
    <span className={`payment-method-icon invoice${small ? ' small' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <defs>
          <linearGradient id={gradientId} x1="4" y1="3" x2="20" y2="21" gradientUnits="userSpaceOnUse">
            <stop stopColor="#0f4eae" />
            <stop offset="1" stopColor="#2677ed" />
          </linearGradient>
        </defs>
        <path d="M4.6 2.8h9.2l4.4 4.4v13.9H4.6z" stroke={`url(#${gradientId})`} strokeWidth="1.75" />
        <path d="M13.8 2.8v4.4h4.4" stroke={`url(#${gradientId})`} strokeWidth="1.75" />
        <path d="M11.9 8.8c-.45-.4-1.03-.62-1.72-.62-1.72 0-2.88 1.38-2.88 3.42s1.16 3.42 2.88 3.42c.69 0 1.27-.22 1.72-.62" stroke={`url(#${gradientId})`} strokeWidth="1.65" />
        <path d="M6.7 10.7h4.1M6.7 12.5h3.8" stroke={`url(#${gradientId})`} strokeWidth="1.55" />
        <path d="M7 16.8h5.5M7 19h4.2" stroke="#5d9df2" strokeWidth="1.45" />
        <circle cx="18" cy="18" r="4.35" fill={`url(#${gradientId})`} stroke="#eef5ff" strokeWidth="0.8" />
        <path d="m15.9 18 1.35 1.35 2.9-3.1" stroke="#fff" strokeWidth="1.7" />
      </svg>
    </span>
  )
}

function App() {
  const initialCatalog = getInitialCatalog()
  const hasInitialCatalog = initialCatalog.products.length > 0 && initialCatalog.categories.length > 0
  const initialRouteFromServer = typeof window !== 'undefined' ? window.__INITIAL_ROUTE__ : null
  const initialRouteState = { ...(initialRouteFromServer ?? {}), ...getRouteFromUrl() } as RouteState
  const initialCategoryId = initialRouteState.categorySlug
    ? initialCatalog.categories.find(
        (category) => category.slug === initialRouteState.categorySlug || category.id === initialRouteState.categorySlug,
      )?.id
    : null
  const initialCheckoutSuccessRef = useRef<CheckoutSuccessState | null>(readStoredCheckoutSuccess())
  const adminOriginalProductFormRef = useRef<AdminProductForm | null>(null)
  const initialCheckoutSuccess = initialCheckoutSuccessRef.current
  const lang: Lang = 'fi'
  const [productCatalog, setProductCatalog] = useState<Product[]>(initialCatalog.products)
  const [categories, setCategories] = useState<CategoryDef[]>(initialCatalog.categories)
  const [, setCatalogLoading] = useState(!hasInitialCatalog)
  const [cart, setCart] = useState<Record<string, CartLine>>(() => readStoredCart())
  const [cartToast, setCartToast] = useState<CartToast | null>(null)
  const [shippingBenefitBanner, setShippingBenefitBanner] = useState<ShippingBenefitBanner | null>(null)
  const [orderSent, setOrderSent] = useState(Boolean(initialCheckoutSuccess))
  const [isAdminPage, setIsAdminPage] = useState(false)
  const [adminUser, setAdminUser] = useState('')
  const [adminPass, setAdminPass] = useState('')
  const [adminError, setAdminError] = useState('')
  const [adminAuthed, setAdminAuthed] = useState(false)
  const [adminSessionLoading, setAdminSessionLoading] = useState(false)
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null)
  const [customerSessionLoading, setCustomerSessionLoading] = useState(true)
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState('')
  const [authNotice, setAuthNotice] = useState('')
  const [paymentReturnLoading, setPaymentReturnLoading] = useState(false)
  const [paymentReturnMessage, setPaymentReturnMessage] = useState('')
  const [loginForm, setLoginForm] = useState<LoginForm>({ email: '', password: '' })
  const [registerForm, setRegisterForm] = useState<RegisterForm>({
    firstName: '',
    lastName: '',
    companyName: '',
    businessId: '',
    phone: '',
    email: '',
    eInvoiceAddress: '',
    password: '',
  })
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('')
  const [passwordResetForm, setPasswordResetForm] = useState<PasswordResetForm>({ password: '', passwordConfirm: '' })
  const [passwordChangeForm, setPasswordChangeForm] = useState<PasswordChangeForm>({
    currentPassword: '',
    password: '',
    passwordConfirm: '',
  })
  const [passwordResetLoading, setPasswordResetLoading] = useState(false)
  const [passwordResetError, setPasswordResetError] = useState('')
  const [passwordResetNotice, setPasswordResetNotice] = useState('')
  const [resetTokenStatus, setResetTokenStatus] = useState<'idle' | 'checking' | 'valid' | 'invalid'>('idle')
  const [passwordChangeLoading, setPasswordChangeLoading] = useState(false)
  const [passwordChangeError, setPasswordChangeError] = useState('')
  const [passwordChangeNotice, setPasswordChangeNotice] = useState('')
  const [productQuery, setProductQuery] = useState(() => initialRouteState.searchQuery ?? '')
  const [activeCategory, setActiveCategory] = useState(initialCategoryId ?? 'all')
  const [currentPage, setCurrentPage] = useState(1)
  const [sortBy, setSortBy] = useState<'relevance' | 'price' | 'name'>('relevance')
  const [adminQuery, setAdminQuery] = useState('')
  const [adminPage, setAdminPage] = useState(1)
  const [adminCategoryName, setAdminCategoryName] = useState('')
  const [adminCategoryNameEn, setAdminCategoryNameEn] = useState('')
  const [adminCategoryParentId, setAdminCategoryParentId] = useState('')
  const [adminCategoryDrafts, setAdminCategoryDrafts] = useState<Record<string, AdminCategoryDraft>>({})
  const [adminNewOptionGroupName, setAdminNewOptionGroupName] = useState('')
  const [selectedQuantity, setSelectedQuantity] = useState(1)
  const [selectedOptionSelections, setSelectedOptionSelections] = useState<Record<string, string>>({})
  const [detailImageIndex, setDetailImageIndex] = useState(0)
  const [adminImageUrl, setAdminImageUrl] = useState('')
  const [showContactPanel, setShowContactPanel] = useState(false)
  const [adminProductForm, setAdminProductForm] = useState<AdminProductForm>({
    id: null,
    name: '',
    sku: '',
    category: '',
    price: '',
    priceUnit: lang === 'fi' ? '€ / kpl' : '€ / pc',
    unitNote: '',
    stock: '',
    images: [],
    description: '',
    seoTitle: '',
    metaDescription: '',
    searchKeywords: '',
    featured: false,
    featuredRank: '',
    optionGroups: [],
  })
  const [adminSeoTouched, setAdminSeoTouched] = useState(false)
  const [adminMetaTouched, setAdminMetaTouched] = useState(false)
  const [adminKeywordsTouched, setAdminKeywordsTouched] = useState(false)
  const [adminProductSaving, setAdminProductSaving] = useState(false)
  const [routeState, setRouteState] = useState<RouteState>(initialRouteState)
  const [checkoutForm, setCheckoutForm] = useState<CheckoutForm>({
    company: '',
    contact: '',
    email: '',
    phone: '',
    address: '',
    zip: '',
    city: '',
    deliveryAddress: '',
    deliveryZip: '',
    deliveryCity: '',
    deliveryDate: getEarliestDeliveryDate(),
    billingCompany: '',
    billingAddress: '',
    billingZip: '',
    billingCity: '',
    eInvoiceAddress: '',
    notes: '',
    paymentMethod: 'invoice',
  })
  const [formError, setFormError] = useState('')
  const [placingOrder, setPlacingOrder] = useState(false)
  const [lastOrderId, setLastOrderId] = useState(initialCheckoutSuccess?.orderId ?? '')
  const [checkoutSuccess, setCheckoutSuccess] = useState<CheckoutSuccessState | null>(initialCheckoutSuccess)
  const [customerOrders, setCustomerOrders] = useState<CustomerOrder[]>([])
  const [customerOrdersLoading, setCustomerOrdersLoading] = useState(false)
  const [customerOrdersError, setCustomerOrdersError] = useState('')
  const [adminOrders, setAdminOrders] = useState<AdminOrder[]>([])
  const [adminOrdersLoading, setAdminOrdersLoading] = useState(false)
  const [adminOrdersError, setAdminOrdersError] = useState('')
  const [archiveActionOrderId, setArchiveActionOrderId] = useState<string | null>(null)
  const [adminInvoiceComparisons, setAdminInvoiceComparisons] = useState<AdminInvoiceComparison[]>([])
  const [adminInvoiceComparisonsLoading, setAdminInvoiceComparisonsLoading] = useState(false)
  const [adminInvoiceComparisonsError, setAdminInvoiceComparisonsError] = useState('')
  const [adminInvoiceComparisonsNotice, setAdminInvoiceComparisonsNotice] = useState('')
  const [adminInvoiceComparisonSavingId, setAdminInvoiceComparisonSavingId] = useState<string | null>(null)
  const [adminCustomers, setAdminCustomers] = useState<AdminCustomer[]>([])
  const [adminCustomersLoading, setAdminCustomersLoading] = useState(false)
  const [adminCustomersError, setAdminCustomersError] = useState('')
  const [adminCustomersNotice, setAdminCustomersNotice] = useState('')
  const [adminCustomerDraft, setAdminCustomerDraft] = useState<AdminCustomerDraft | null>(null)
  const [adminPriceCustomerId, setAdminPriceCustomerId] = useState('')
  const [adminPriceProductId, setAdminPriceProductId] = useState('')
  const [adminPriceValue, setAdminPriceValue] = useState('')
  const [adminPriceQuery, setAdminPriceQuery] = useState('')
  const [adminCustomerPrices, setAdminCustomerPrices] = useState<AdminCustomerPrice[]>([])
  const [adminCustomerPricesLoading, setAdminCustomerPricesLoading] = useState(false)
  const [adminCustomerPricesError, setAdminCustomerPricesError] = useState('')
  const [adminCustomerPricesNotice, setAdminCustomerPricesNotice] = useState('')
  const [adminPriceTemplates, setAdminPriceTemplates] = useState<AdminPriceTemplate[]>([])
  const [adminPriceTemplatesLoading, setAdminPriceTemplatesLoading] = useState(false)
  const [adminPriceTemplatesError, setAdminPriceTemplatesError] = useState('')
  const [adminPriceTemplatesNotice, setAdminPriceTemplatesNotice] = useState('')
  const [adminPriceTemplateId, setAdminPriceTemplateId] = useState('')
  const [adminPriceTemplateName, setAdminPriceTemplateName] = useState('')
  const [adminPriceTemplateUpdatedAt, setAdminPriceTemplateUpdatedAt] = useState('')
  const [adminPriceTemplateItems, setAdminPriceTemplateItems] = useState<AdminPriceTemplateItem[]>([])
  const [adminPriceTemplateQuery, setAdminPriceTemplateQuery] = useState('')
  const [adminPriceTemplateProductId, setAdminPriceTemplateProductId] = useState('')
  const [adminPriceTemplateValue, setAdminPriceTemplateValue] = useState('')
  const [adminPriceTemplateCustomerIds, setAdminPriceTemplateCustomerIds] = useState<string[]>([])
  const [adminPriceTemplatePreview, setAdminPriceTemplatePreview] = useState<AdminPriceTemplatePreview | null>(null)
  const [customerActionCustomerId, setCustomerActionCustomerId] = useState<string | null>(null)
  const [customerActionType, setCustomerActionType] = useState<'approve' | 'delete' | 'save' | 'shipping' | null>(null)
  const [shipActionOrderId, setShipActionOrderId] = useState<string | null>(null)
  const [deliverActionOrderId, setDeliverActionOrderId] = useState<string | null>(null)
  const isGuestCheckout = routeState.type === 'checkout' && routeState.guestCheckout && !customerProfile
  const selectedPaymentMethod = isGuestCheckout ? 'card' : checkoutForm.paymentMethod
  const previousStorePageRef = useRef(currentPage)
  const checkoutErrorRef = useRef<HTMLDivElement | null>(null)
  const heroStyle = { '--hero-bg': `url(${heroBgImage})` } as CSSProperties
  const t = useMemo(() => text[lang], [lang])
  const categoryMap = useMemo(() => {
    return categories.reduce<Record<string, CategoryDef>>((acc, item) => {
      acc[item.id] = item
      return acc
    }, {})
  }, [categories])
  const categoriesForFilters = useMemo(() => categories.filter((item) => !item.parentId), [categories])
  const categoryChildrenMap = useMemo(() => {
    return categories.reduce<Record<string, CategoryDef[]>>((acc, item) => {
      if (item.parentId) {
        acc[item.parentId] = [...(acc[item.parentId] ?? []), item]
      }
      return acc
    }, {})
  }, [categories])
  const activeCategoryDefinition = activeCategory === 'all' ? undefined : categoryMap[activeCategory]
  const activeParentCategory = activeCategoryDefinition?.parentId
    ? categoryMap[activeCategoryDefinition.parentId]
    : undefined
  const activeMainCategory = activeCategoryDefinition?.parentId
    ? categoryMap[activeCategoryDefinition.parentId]
    : activeCategoryDefinition
  const activeSubcategories = activeMainCategory ? categoryChildrenMap[activeMainCategory.id] ?? [] : []
  const isCategoryPage = routeState.type === 'home' && Boolean(routeState.categorySlug && activeCategoryDefinition)
  const activeCategoryIds = useMemo(() => {
    if (activeCategory === 'all') {
      return null
    }
    if (categoryMap[activeCategory]?.parentId) {
      return new Set([activeCategory])
    }
    return new Set([activeCategory, ...(categoryChildrenMap[activeCategory] ?? []).map((item) => item.id)])
  }, [activeCategory, categoryChildrenMap, categoryMap])
  const adminCategoriesForDisplay = useMemo(
    () => categoriesForFilters.flatMap((category) => [category, ...(categoryChildrenMap[category.id] ?? [])]),
    [categoriesForFilters, categoryChildrenMap],
  )
  const categorySiblingPositions = useMemo(() => {
    return adminCategoriesForDisplay.reduce<Record<string, { index: number; total: number }>>((acc, category) => {
      const siblings = category.parentId ? categoryChildrenMap[category.parentId] ?? [] : categoriesForFilters
      acc[category.id] = { index: siblings.findIndex((item) => item.id === category.id), total: siblings.length }
      return acc
    }, {})
  }, [adminCategoriesForDisplay, categoriesForFilters, categoryChildrenMap])
  const getCategoryLabel = (categoryId: string) => {
    const match = categoryMap[categoryId]
    if (!match) {
      return categoryId
    }
    return lang === 'fi' ? match.nameFi : match.nameEn
  }
  const adminCategoryLabel = adminProductForm.category ? (categoryMap[adminProductForm.category]?.nameFi ?? adminProductForm.category) : 'tuote'
  const generatedAdminSeoTitle = buildSeoTitle(adminProductForm.name.trim(), adminProductForm.category, 'fi')
  const generatedAdminMetaDescription = buildMetaDescription(
    adminProductForm.name.trim(),
    adminProductForm.description.trim(),
    adminCategoryLabel,
    'fi',
  )
  const generatedAdminKeywords = buildSearchKeywords(
    adminProductForm.name.trim(),
    adminCategoryLabel,
    adminProductForm.sku.trim(),
  ).join(', ')

  const clearOrderState = (options: { keepPaymentMessage?: boolean } = {}) => {
    setCheckoutSuccess(null)
    setOrderSent(false)
    setLastOrderId('')
    if (!options.keepPaymentMessage) {
      setPaymentReturnMessage('')
    }
  }

  const rememberOrderSuccess = (success: CheckoutSuccessState, message = '') => {
    setCheckoutSuccess(success)
    setOrderSent(true)
    setLastOrderId(success.orderId)
    setPaymentReturnMessage(message)
  }

  const filteredProducts = useMemo(() => {
    const query = productQuery.trim()
    let next = productCatalog.filter((item) => {
      const categoryTerms = categoryMap[item.category]
        ? `${categoryMap[item.category].nameFi} ${categoryMap[item.category].nameEn}`
        : item.category
      const matchesQuery = matchesProductSearch(query, [
        item.name,
        item.sku,
        item.description,
        item.category,
        categoryTerms,
        ...(item.searchKeywords ?? []),
      ])
      const matchesCategory = activeCategoryIds === null || activeCategoryIds.has(item.category)
      return matchesQuery && matchesCategory
    })

    if (sortBy === 'relevance') {
      next = [...next].sort(compareFeaturedPriority)
    } else if (sortBy === 'price') {
      next = [...next].sort((a, b) => a.price - b.price)
    } else if (sortBy === 'name') {
      next = [...next].sort((a, b) => a.name.localeCompare(b.name, lang === 'fi' ? 'fi' : 'en'))
    }

    return next
  }, [activeCategoryIds, categoryMap, lang, productCatalog, productQuery, sortBy])

  const totalCount = filteredProducts.length
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const listStart = (safeCurrentPage - 1) * pageSize
  const pagedProducts = filteredProducts.slice(listStart, listStart + pageSize)
  const selectedProduct = routeState.slug ? productCatalog.find((item) => item.slug === routeState.slug) ?? null : null
  const selectedCategory = selectedProduct ? categoryMap[selectedProduct.category] : undefined
  const selectedProductImages = selectedProduct ? (selectedProduct.images.length > 0 ? selectedProduct.images : [selectedProduct.image]) : []
  const selectedProductOptionGroups = useMemo(() => getDisplayOptionGroups(selectedProduct, lang), [lang, selectedProduct])
  const selectedProductOptions = useMemo(
    () => resolveSelectedOptions(selectedProduct, selectedOptionSelections, lang),
    [lang, selectedOptionSelections, selectedProduct],
  )
  const selectedProductUnitPrice = selectedProduct ? getResolvedUnitPrice(selectedProduct, selectedProductOptions) : 0
  const selectedProductOutOfStock = selectedProduct ? selectedProduct.stock <= 0 : false
  const relatedProducts = selectedProduct ? getRelated(productCatalog, selectedProduct, 4) : []
  const featuredHomeProducts = useMemo(() => getFeaturedProducts(productCatalog, 12), [productCatalog])
  const adminPriceProducts = useMemo(() => {
    const query = adminPriceQuery.trim()
    return [...productCatalog]
      .filter((product) => !query || matchesProductSearch(query, [product.name, product.sku]))
      .sort((left, right) => left.name.localeCompare(right.name, 'fi'))
  }, [adminPriceQuery, productCatalog])
  const adminPriceTemplateProducts = useMemo(() => {
    const query = adminPriceTemplateQuery.trim()
    return [...productCatalog]
      .filter((product) => !query || matchesProductSearch(query, [product.name, product.sku]))
      .sort((left, right) => left.name.localeCompare(right.name, 'fi'))
  }, [adminPriceTemplateQuery, productCatalog])
  const selectedAdminPriceCustomer = adminCustomers.find((customer) => customer.id === adminPriceCustomerId) ?? null
  const selectedAdminPriceProduct = productCatalog.find((product) => product.id === adminPriceProductId) ?? null
  const selectedAdminPriceTemplate = adminPriceTemplates.find((template) => template.id === adminPriceTemplateId) ?? null
  const adminPriceTemplateHasUnsavedChanges = !selectedAdminPriceTemplate
    || selectedAdminPriceTemplate.name !== adminPriceTemplateName.trim()
    || JSON.stringify(selectedAdminPriceTemplate.items) !== JSON.stringify(adminPriceTemplateItems)
  const showFeaturedHomeSection = activeCategory === 'all' && productQuery.trim() === ''
  const minDeliveryDate = getEarliestDeliveryDate()

  useEffect(() => {
    if (hasInitialCatalog) {
      setCatalogLoading(false)
      return
    }

    let active = true

    const loadCatalog = async () => {
      try {
        const response = await fetch('/api/catalog')
        const payload = normalizeCatalog((await response.json()) as CatalogPayload)
        if (!active) {
          return
        }
        setProductCatalog(payload.products)
        setCategories(payload.categories)
      } catch {
        if (!active) {
          return
        }
        if (initialCatalog.products.length === 0) {
          setProductCatalog(products.fi.map(normalizeProduct))
          setCategories(defaultCategories)
        }
      } finally {
        if (active) {
          setCatalogLoading(false)
        }
      }
    }

    void loadCatalog()

    return () => {
      active = false
    }
  }, [hasInitialCatalog, initialCatalog.products.length, routeState.type])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    try {
      window.localStorage.setItem(cartStorageKey, JSON.stringify(cart))
    } catch {
      // Ignore storage quota and private browsing failures.
    }
  }, [cart])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    try {
      if (checkoutSuccess) {
        window.sessionStorage.setItem(checkoutSuccessStorageKey, JSON.stringify(checkoutSuccess))
      } else {
        window.sessionStorage.removeItem(checkoutSuccessStorageKey)
      }
    } catch {
      // Ignore storage failures in private browsing or full quotas.
    }
  }, [checkoutSuccess])

  useEffect(() => {
    let active = true
    setCustomerSessionLoading(true)

    const restoreCustomerSession = async () => {
      try {
        const response = await fetch('/api/customer/session', {
          credentials: 'include',
        })
        if (!active) {
          return
        }

        if (!response.ok) {
          setCustomerProfile(null)
          return
        }

        const payload = (await response.json()) as { customer?: CustomerProfile }
        setCustomerProfile(payload.customer ?? null)
      } catch {
        if (active) {
          setCustomerProfile(null)
        }
      } finally {
        if (active) {
          setCustomerSessionLoading(false)
        }
      }
    }

    void restoreCustomerSession()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (customerSessionLoading) {
      return
    }

    let active = true
    const loadPricedCatalog = async () => {
      try {
        const response = await fetch('/api/catalog', {
          credentials: 'include',
          cache: 'no-store',
        })
        if (!response.ok) {
          return
        }
        const payload = normalizeCatalog((await response.json()) as CatalogPayload)
        if (active) {
          setProductCatalog(payload.products)
          setCategories(payload.categories)
        }
      } catch {
        // Keep the currently rendered catalog if refreshing account prices fails.
      }
    }

    void loadPricedCatalog()
    return () => {
      active = false
    }
  }, [customerProfile?.id, customerSessionLoading, routeState.type])

  useEffect(() => {
    if (!customerProfile) {
      setCustomerOrders([])
      setCustomerOrdersError('')
      setCustomerOrdersLoading(false)
      return
    }

    if (routeState.type !== 'auth') {
      return
    }

    let active = true
    const controller = new AbortController()
    setCustomerOrdersLoading(true)
    setCustomerOrdersError('')

    const loadCustomerOrders = async () => {
      try {
        const response = await fetch('/api/customer/orders', {
          credentials: 'include',
          cache: 'no-store',
          signal: controller.signal,
        })
        const payload = (await response.json()) as { orders?: CustomerOrder[]; message?: string }
        if (!active) {
          return
        }
        if (!response.ok) {
          setCustomerOrdersError(localizeAuthMessage(payload.message, lang) ?? (lang === 'fi' ? 'Tilausten haku epäonnistui.' : 'Failed to load orders.'))
          return
        }
        setCustomerOrders(Array.isArray(payload.orders) ? payload.orders : [])
      } catch {
        if (active && !controller.signal.aborted) {
          setCustomerOrdersError(lang === 'fi' ? 'Tilausten haku epäonnistui.' : 'Failed to load orders.')
        }
      } finally {
        if (active) {
          setCustomerOrdersLoading(false)
        }
      }
    }

    void loadCustomerOrders()
    return () => {
      active = false
      controller.abort()
    }
  }, [customerProfile, lang, routeState.type])

  useEffect(() => {
    setCurrentPage(1)
  }, [productQuery, activeCategory, sortBy])

  useEffect(() => {
    setAdminCategoryDrafts(
      categories.reduce<Record<string, AdminCategoryDraft>>((acc, category) => {
        acc[category.id] = {
          nameFi: category.nameFi,
          nameEn: category.nameEn,
          parentId: category.parentId ?? '',
        }
        return acc
      }, {}),
    )
  }, [categories])

  useEffect(() => {
    setSelectedQuantity(1)
    setSelectedOptionSelections(getDefaultOptionSelections(selectedProduct, lang))
    setDetailImageIndex(0)
  }, [lang, routeState.slug, selectedProduct])

  useEffect(() => {
    if (!customerProfile) {
      return
    }

    setCheckoutForm((prev) => ({
      ...prev,
      deliveryAddress: prev.deliveryAddress || customerProfile.defaultShippingAddress?.streetAddress || '',
      deliveryZip: prev.deliveryZip || customerProfile.defaultShippingAddress?.postalCode || '',
      deliveryCity: prev.deliveryCity || customerProfile.defaultShippingAddress?.city || '',
      billingCompany: prev.billingCompany || customerProfile.defaultBillingCompany || customerProfile.companyName,
      billingAddress: prev.billingAddress || customerProfile.defaultBillingAddress?.streetAddress || '',
      billingZip: prev.billingZip || customerProfile.defaultBillingAddress?.postalCode || '',
      billingCity: prev.billingCity || customerProfile.defaultBillingAddress?.city || '',
      eInvoiceAddress: prev.eInvoiceAddress || customerProfile.eInvoiceAddress || '',
    }))
  }, [customerProfile])

  useEffect(() => {
    if (!isGuestCheckout) {
      return
    }

    setCheckoutForm((prev) => {
      const next = {
        ...prev,
        paymentMethod: 'card' as const,
      }

      const changed =
        next.paymentMethod !== prev.paymentMethod

      return changed ? next : prev
    })
  }, [isGuestCheckout])

  useEffect(() => {
    if (routeState.type !== 'checkout' || !customerProfile) {
      return
    }

    setCheckoutForm((prev) => (
      prev.paymentMethod === 'invoice'
        ? prev
        : { ...prev, paymentMethod: 'invoice' }
    ))
  }, [customerProfile, routeState.type])

  useEffect(() => {
    if (routeState.type !== 'reset-password') {
      setResetTokenStatus('idle')
      return
    }

    const token = routeState.resetToken?.trim() ?? ''
    if (!token) {
      setResetTokenStatus('invalid')
      return
    }

    let cancelled = false
    setResetTokenStatus('checking')
    setPasswordResetError('')
    void fetch(`/api/customer/password-reset/validate?token=${encodeURIComponent(token)}`, {
      credentials: 'include',
    })
      .then((response) => {
        if (!cancelled) {
          setResetTokenStatus(response.ok ? 'valid' : 'invalid')
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResetTokenStatus('invalid')
        }
      })

    return () => {
      cancelled = true
    }
  }, [routeState.resetToken, routeState.type])

  useEffect(() => {
    if (!formError || routeState.type !== 'checkout') {
      return
    }

    const frameId = window.requestAnimationFrame(() => {
      checkoutErrorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      checkoutErrorRef.current?.focus({ preventScroll: true })
    })

    return () => window.cancelAnimationFrame(frameId)
  }, [formError, routeState.type])

  useEffect(() => {
    if (!cartToast) {
      return
    }
    const timer = window.setTimeout(() => {
      setCartToast(null)
    }, 3200)
    return () => window.clearTimeout(timer)
  }, [cartToast])

  useEffect(() => {
    if (!shippingBenefitBanner) {
      return
    }
    const timer = window.setTimeout(() => {
      setShippingBenefitBanner(null)
    }, 5000)
    return () => window.clearTimeout(timer)
  }, [shippingBenefitBanner])

  useEffect(() => {
    setRouteState(getRouteFromUrl())
  }, [])

  useEffect(() => {
    const onPopState = () => {
      setRouteState(getRouteFromUrl())
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    if (routeState.type !== 'home') {
      return
    }
    const currentCategory = routeState.categorySlug
    if (!currentCategory) {
      setActiveCategory('all')
      return
    }
    const match = categories.find((item) => item.slug === currentCategory || item.id === currentCategory)
    if (match) {
      setActiveCategory(match.id)
    }
  }, [categories, routeState.categorySlug, routeState.type])

  useEffect(() => {
    if (routeState.type === 'home') {
      setProductQuery(routeState.searchQuery ?? '')
    }
  }, [routeState.searchQuery, routeState.type])

  useEffect(() => {
    if (routeState.type !== 'paytrail-return') {
      return
    }

    let active = true
    setPaymentReturnLoading(true)
    setPaymentReturnMessage('')

    const confirmReturn = async () => {
      try {
        const response = await fetch(`/api/paytrail/redirect/confirm${window.location.search}`, {
          credentials: 'include',
        })
        const payload = (await response.json()) as { orderId?: string; paymentStatus?: string; isGuest?: boolean; mailWarning?: boolean; message?: string }
        if (!active) {
          return
        }

        if (!response.ok) {
          setPaymentReturnMessage(
            payload.message ??
              (lang === 'fi' ? 'Korttimaksun vahvistus ei onnistunut.' : 'Card payment confirmation failed.'),
          )
          return
        }

        setLastOrderId(payload.orderId ?? '')
        if (payload.paymentStatus === 'paid') {
          const isGuest = Boolean(payload.isGuest ?? routeState.guestCheckout)
          rememberOrderSuccess(
            {
              orderId: payload.orderId ?? '',
              paymentMethod: 'paytrail',
              paymentStatus: 'paid',
              isGuest,
            },
            payload.mailWarning
              ? (lang === 'fi'
                  ? 'Korttimaksu onnistui, mutta tilausvahvistuksen sähköpostia ei saatu lähetettyä juuri nyt.'
                  : 'Card payment succeeded, but the order confirmation email could not be sent right now.')
              : (lang === 'fi'
                  ? 'Korttimaksu onnistui ja tilaus on vahvistettu maksetuksi.'
                  : 'Card payment succeeded and the order has been marked as paid.'),
          )
          setCart({})
          navigateTo(isGuest ? '/kassa/paytrail/success?guest=1' : '/kassa/paytrail/success', true)
          return
        }

        clearOrderState({ keepPaymentMessage: true })
        setPaymentReturnMessage(
          routeState.paytrailResult === 'cancel'
            ? (lang === 'fi' ? 'Maksu keskeytettiin. Voit yrittää uudelleen kassalla.' : 'Payment was cancelled. You can try again in checkout.')
            : (lang === 'fi' ? 'Maksu odottaa vahvistusta. Tarkista tila hetken kuluttua.' : 'Payment is still pending. Please check again in a moment.'),
        )
      } catch {
        if (active) {
          setPaymentReturnMessage(lang === 'fi' ? 'Korttimaksun vahvistus ei onnistunut.' : 'Card payment confirmation failed.')
        }
      } finally {
        if (active) {
          setPaymentReturnLoading(false)
        }
      }
    }

    void confirmReturn()

    return () => {
      active = false
    }
  }, [lang, routeState.guestCheckout, routeState.paytrailResult, routeState.type])

  useEffect(() => {
    if (routeState.legacyProductId && productCatalog.length > 0) {
      const match = productCatalog.find((item) => item.id === routeState.legacyProductId)
      if (match) {
        window.history.replaceState({}, '', getProductHref(match))
        setRouteState(getRouteFromUrl())
      }
    }
  }, [productCatalog, routeState.legacyProductId])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  useEffect(() => {
    if (isAdminPage) {
      applyAdminSeo(lang, adminAuthed)
      return
    }
    if (selectedProduct) {
      applyProductSeo(selectedProduct, selectedCategory)
      return
    }
    if (isCategoryPage && activeCategoryDefinition) {
      applyCategorySeo(activeCategoryDefinition, activeParentCategory)
      return
    }
    if (routeState.type === 'cart') {
      applyUtilitySeo(
        lang === 'fi' ? 'Ostoskori | Suomen Paperitukku' : 'Cart | Suomen Paperitukku',
        lang === 'fi' ? 'Tarkista ostoskorin sisältö ja siirry kassalle.' : 'Review your cart and proceed to checkout.',
        '/ostoskori',
      )
      return
    }
    if (routeState.type === 'checkout') {
      applyUtilitySeo(
        lang === 'fi' ? 'Kassa | Suomen Paperitukku' : 'Checkout | Suomen Paperitukku',
        lang === 'fi' ? 'Viimeistele tilaus yritystilillä.' : 'Complete your order with your company account.',
        '/kassa',
      )
      return
    }
    if (routeState.type === 'auth') {
      applyUtilitySeo(
        routeState.authMode === 'register'
          ? (lang === 'fi' ? 'Rekisteröidy | Suomen Paperitukku' : 'Register | Suomen Paperitukku')
          : (lang === 'fi' ? 'Kirjaudu | Suomen Paperitukku' : 'Sign in | Suomen Paperitukku'),
        lang === 'fi' ? 'Luo yritystili tai kirjaudu sisään tilausta varten.' : 'Create a company account or sign in to order.',
        '/tili',
      )
      return
    }
    if (routeState.type === 'forgot-password') {
      applyUtilitySeo(
        lang === 'fi' ? 'Unohditko salasanasi? | Suomen Paperitukku' : 'Forgot your password? | Suomen Paperitukku',
        lang === 'fi' ? 'Pyydä turvallinen linkki salasanan vaihtamiseen.' : 'Request a secure link to change your password.',
        '/tili/unohditko-salasanasi',
      )
      return
    }
    if (routeState.type === 'reset-password') {
      applyUtilitySeo(
        lang === 'fi' ? 'Vaihda salasana | Suomen Paperitukku' : 'Change password | Suomen Paperitukku',
        lang === 'fi' ? 'Aseta uusi salasana asiakastilillesi.' : 'Set a new password for your account.',
        '/tili/vaihda-salasana',
      )
      return
    }
    if (routeState.type === 'terms') {
      applyUtilitySeo(
        lang === 'fi' ? 'Tilaus- ja toimitusehdot | Suomen Paperitukku' : 'Terms of sale and delivery | Suomen Paperitukku',
        lang === 'fi' ? 'Suomen Paperitukun verkkokaupan myynti-, toimitus- ja maksuehdot.' : 'Terms of sale, delivery and payment for Suomen Paperitukku.',
        '/ehdot',
      )
      return
    }
    if (routeState.type === 'paytrail-return') {
      applyUtilitySeo(
        lang === 'fi' ? 'Maksun vahvistus | Suomen Paperitukku' : 'Payment confirmation | Suomen Paperitukku',
        lang === 'fi' ? 'Korttimaksun vahvistus.' : 'Card payment confirmation.',
        routeState.paytrailResult === 'cancel' ? '/kassa/paytrail/cancel' : '/kassa/paytrail/success',
      )
      return
    }
    applyHomeSeo(productCatalog)
  }, [activeCategoryDefinition, activeParentCategory, adminAuthed, isAdminPage, isCategoryPage, productCatalog, routeState.authMode, routeState.paytrailResult, routeState.type, selectedCategory, selectedProduct, lang])

  useEffect(() => {
    document.getElementById('ssr-root')?.remove()
    document.getElementById('root')?.removeAttribute('data-booting')
  }, [])

  useEffect(() => {
    setAdminPage(1)
  }, [adminQuery])

  useEffect(() => {
    if (previousStorePageRef.current !== currentPage && !selectedProduct && !isAdminPage) {
      document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    previousStorePageRef.current = currentPage
  }, [currentPage, isAdminPage, selectedProduct])

  useEffect(() => {
    if (isAdminPage && adminAuthed) {
      void loadAdminOrders()
      void loadAdminInvoiceComparisons()
      void loadAdminCustomers()
      void loadAdminPriceTemplates()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdminPage, adminAuthed])

  useEffect(() => {
    if (!isAdminPage || adminAuthed) {
      setAdminSessionLoading(false)
      return
    }

    let active = true
    setAdminSessionLoading(true)

    const restoreAdminSession = async () => {
      try {
        const response = await fetch('/api/admin/session', {
          credentials: 'include',
        })
        if (!active) {
          return
        }
        setAdminAuthed(response.ok)
      } catch {
        if (active) {
          setAdminAuthed(false)
        }
      } finally {
        if (active) {
          setAdminSessionLoading(false)
        }
      }
    }

    void restoreAdminSession()

    return () => {
      active = false
    }
  }, [adminAuthed, isAdminPage])

  useEffect(() => {
    setAdminProductForm((prev) =>
      prev.id
        ? prev
        : {
            ...prev,
            priceUnit: lang === 'fi' ? '€ / kpl' : '€ / pc',
          }
    )
  }, [lang])

  useEffect(() => {
    setAdminProductForm((prev) => {
      const originalProductForm = adminOriginalProductFormRef.current
      if (
        prev.id &&
        originalProductForm?.id === prev.id &&
        isCategoryOnlyAdminChange(prev, originalProductForm)
      ) {
        return prev
      }

      const next = { ...prev }
      let changed = false

      if (!adminSeoTouched && prev.seoTitle !== generatedAdminSeoTitle) {
        next.seoTitle = generatedAdminSeoTitle
        changed = true
      }

      if (!adminMetaTouched && prev.metaDescription !== generatedAdminMetaDescription) {
        next.metaDescription = generatedAdminMetaDescription
        changed = true
      }

      if (!adminKeywordsTouched && prev.searchKeywords !== generatedAdminKeywords) {
        next.searchKeywords = generatedAdminKeywords
        changed = true
      }

      return changed ? next : prev
    })
  }, [
    adminKeywordsTouched,
    adminMetaTouched,
    adminSeoTouched,
    generatedAdminKeywords,
    generatedAdminMetaDescription,
    generatedAdminSeoTitle,
  ])

  const addToCart = (product: Product, quantity = 1, selectedOptions: SelectedProductOption[] = []) => {
    if (product.stock <= 0) {
      return
    }

    clearOrderState()
    const qty = Math.max(1, quantity)
    const lineId = buildCartLineId(product.id, selectedOptions)
    const unitPrice = getResolvedUnitPrice(product, selectedOptions)
    setCart((prev) => ({
      ...prev,
      [lineId]: {
        id: lineId,
        productId: product.id,
        quantity: (prev[lineId]?.quantity ?? 0) + qty,
        selectedOptions,
      },
    }))
    setCartToast({
      id: Date.now(),
      productName: product.name,
      image: getProductImage(product),
      quantity: qty,
      linePrice: unitPrice * qty,
      selectedOptionsText: selectedOptions.length > 0 ? formatSelectedOptionsText(selectedOptions, ' • ') : undefined,
    })
    const pricingMode = customerProfile?.shippingPricingMode ?? 'tiered'
    const nextSubtotal = roundCurrency(subtotal + unitPrice * qty)
    setShippingBenefitBanner({
      id: Date.now(),
      message: getShippingBenefitMessage(nextSubtotal, lang, pricingMode),
    })
  }

  const updateCartLineQuantity = (lineId: string, delta: number) => {
    clearOrderState()
    setCart((prev) => {
      const next = { ...prev }
      const line = next[lineId]
      if (!line) {
        return prev
      }
      const count = line.quantity + delta
      if (count <= 0) {
        delete next[lineId]
      } else {
        next[lineId] = { ...line, quantity: count }
      }
      return next
    })
  }

  const clearCart = () => {
    clearOrderState()
    setCart({})
  }

  const updateForm = <K extends keyof CheckoutForm>(field: K, value: CheckoutForm[K]) => {
    setCheckoutForm((prev) => ({ ...prev, [field]: value }))
  }

  const navigateTo = (path: string, replace = false) => {
    const nextPath = path || '/'
    if (replace) {
      window.history.replaceState({}, '', nextPath)
    } else {
      window.history.pushState({}, '', nextPath)
    }
    setRouteState(getRouteFromUrl())
  }

  const scrollToSectionId = (sectionId: string) => {
    let attempts = 0
    const scrollWhenReady = () => {
      const section = document.getElementById(sectionId)
      if (!section && attempts < 5) {
        attempts += 1
        window.setTimeout(scrollWhenReady, 50)
        return
      }
      if (!section) {
        return
      }

      const headerHeight = document.querySelector<HTMLElement>('.top')?.getBoundingClientRect().height ?? 0
      const sectionTop = section.getBoundingClientRect().top + window.scrollY - headerHeight - 12
      window.scrollTo({ top: Math.max(0, sectionTop), behavior: 'smooth' })
    }

    window.setTimeout(scrollWhenReady, 0)
  }

  const syncProductInUrl = (product: Product | null, nextQuery: string | null = null) => {
    const url = new URL(window.location.href)
    if (product) {
      url.pathname = getProductHref(product)
      url.search = ''
      url.hash = ''
    } else {
      url.pathname = activeCategory !== 'all' && categoryMap[activeCategory]
        ? getCategoryHref(categoryMap[activeCategory])
        : '/'
      url.searchParams.delete('product')
      url.searchParams.delete('category')
      const query = nextQuery ?? productQuery.trim()
      if (query.trim()) {
        url.searchParams.set('q', query.trim())
      } else {
        url.searchParams.delete('q')
      }
    }
    navigateTo(`${url.pathname}${url.search}${url.hash}`)
  }

  const goToAuth = (mode: 'login' | 'register', nextPath: string | null = null, replace = false) => {
    setIsAdminPage(false)
    setAuthError('')
    navigateTo(buildAuthHref(mode, nextPath), replace)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const goToCart = () => {
    setIsAdminPage(false)
    setFormError('')
    navigateTo('/ostoskori')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const goToCheckout = () => {
    setIsAdminPage(false)
    clearOrderState()
    if (!customerProfile) {
      goToAuth('login', '/kassa')
      return
    }
    setFormError('')
    navigateTo('/kassa')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const goToGuestCheckout = () => {
    setIsAdminPage(false)
    clearOrderState()
    setCheckoutForm((prev) => ({
      ...prev,
      paymentMethod: 'card',
    }))
    setFormError('')
    navigateTo('/kassa?guest=1')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleTopSearch = (value: string) => {
    setProductQuery(value)
    const shouldScrollToProducts = !window.matchMedia('(max-width: 1100px)').matches
    if (routeState.type !== 'home' && routeState.type !== 'product') {
      const url = new URL(window.location.href)
      url.pathname = '/'
      url.hash = ''
      url.searchParams.delete('product')
      if (activeCategory !== 'all' && categoryMap[activeCategory]) {
        url.searchParams.set('category', categoryMap[activeCategory].slug)
      } else {
        url.searchParams.delete('category')
      }
      if (value.trim()) {
        url.searchParams.set('q', value.trim())
      } else {
        url.searchParams.delete('q')
      }
      navigateTo(`${url.pathname}${url.search}`)
      if (shouldScrollToProducts) {
        scrollToSectionId('products')
      }
      return
    }

    if (selectedProduct) {
      const url = new URL('/', window.location.origin)
      if (value.trim()) {
        url.searchParams.set('q', value.trim())
      }
      setActiveCategory('all')
      navigateTo(`${url.pathname}${url.search}`)
    } else {
      const url = new URL(window.location.href)
      if (routeState.categorySlug) {
        url.pathname = '/'
        url.searchParams.delete('category')
        setActiveCategory('all')
      }
      if (value.trim()) {
        url.searchParams.set('q', value.trim())
      } else {
        url.searchParams.delete('q')
      }
      navigateTo(`${url.pathname}${url.search}${url.hash}`, true)
    }
    if (shouldScrollToProducts) {
      scrollToSectionId('products')
    }
  }

  const selectCategory = (categoryId: string) => {
    const selectedCategory = categoryMap[categoryId]
    const nextCategoryId = categoryId === activeCategory && selectedCategory?.parentId
      ? selectedCategory.parentId
      : categoryId

    setProductQuery('')
    setActiveCategory(nextCategoryId)

    const nextPath = nextCategoryId !== 'all' && categoryMap[nextCategoryId]
      ? getCategoryHref(categoryMap[nextCategoryId])
      : '/'
    navigateTo(nextPath)
  }

  const openProduct = (product: Product) => {
    syncProductInUrl(product)
    scrollToSectionId('product-detail')
  }

  const closeProduct = () => {
    syncProductInUrl(null)
    scrollToSectionId('products')
  }

  const goPrevDetailImage = () => {
    if (selectedProductImages.length <= 1) {
      return
    }
    setDetailImageIndex((prev) => (prev - 1 + selectedProductImages.length) % selectedProductImages.length)
  }

  const goNextDetailImage = () => {
    if (selectedProductImages.length <= 1) {
      return
    }
    setDetailImageIndex((prev) => (prev + 1) % selectedProductImages.length)
  }

  const goHome = () => {
    setIsAdminPage(false)
    setActiveCategory('all')
    navigateTo('/')
    scrollToSectionId('home')
  }

  const goToSection = (sectionId: 'categories' | 'products') => {
    setIsAdminPage(false)
    if (selectedProduct) {
      setActiveCategory('all')
      navigateTo('/')
      scrollToSectionId(sectionId)
      return
    }
    if (routeState.type !== 'home' || routeState.categorySlug) {
      setActiveCategory('all')
      navigateTo('/')
    }
    scrollToSectionId(sectionId)
  }

  const goToContact = () => {
    setIsAdminPage(false)
    setShowContactPanel(true)
    if (routeState.type !== 'home' || routeState.categorySlug || selectedProduct) {
      setActiveCategory('all')
      navigateTo('/#contact')
    }
    scrollToSectionId('contact')
  }

  const cartItems = Object.values(cart)
    .map((line) => {
      const product = productCatalog.find((item) => item.id === line.productId)
      return product ? { ...line, product } : null
    })
    .filter((item): item is CartLine & { product: Product } => Boolean(item))
  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = roundCurrency(cartItems.reduce((sum, item) => sum + getResolvedUnitPrice(item.product, item.selectedOptions) * item.quantity, 0))
  const activeShippingPricingMode = customerProfile?.shippingPricingMode ?? 'tiered'
  const activeFreeShippingThreshold = activeShippingPricingMode === 'legacy'
    ? legacyFreeShippingThreshold
    : freeShippingThreshold
  const shipping = totalItems === 0 ? 0 : deliveryCost(subtotal, activeShippingPricingMode)
  const total = roundCurrency(subtotal + shipping)
  const vatAmount = roundCurrency(grossPrice(total) - total)
  const grossTotal = grossPrice(total)
  const showFinalPricing = routeState.type === 'checkout'
  const calculatedAtCheckoutText = lang === 'fi' ? 'Lasketaan kassalla' : 'Calculated at checkout'
  const deliverySummaryValue = totalItems === 0
    ? '-'
    : formatDelivery(shipping, lang)
  const vatSummaryValue = totalItems === 0
    ? '-'
    : showFinalPricing
      ? `${formatPrice(vatAmount, lang)} €`
      : calculatedAtCheckoutText
  const grossTotalSummaryValue = totalItems === 0
    ? '-'
    : showFinalPricing
      ? `${formatPrice(grossTotal, lang)} €`
      : calculatedAtCheckoutText

  const validateCheckout = () => {
    if (!customerProfile && !isGuestCheckout) {
      return lang === 'fi' ? 'Kirjaudu sisään jatkaaksesi kassalle.' : 'Sign in to continue to checkout.'
    }
    if (totalItems === 0) {
      return lang === 'fi' ? 'Lisää tuotteita koriin.' : 'Add items to cart.'
    }
    if (isGuestCheckout) {
      if (!checkoutForm.company.trim() || !checkoutForm.contact.trim() || !checkoutForm.email.trim() || !checkoutForm.phone.trim()) {
        return lang === 'fi'
          ? 'Täytä yrityksen nimi, yhteyshenkilö, sähköposti ja puhelin.'
          : 'Fill in company name, contact person, email and phone.'
      }
      if (!isValidEmail(checkoutForm.email)) {
        return lang === 'fi' ? 'Anna kelvollinen sähköpostiosoite.' : 'Enter a valid email address.'
      }
      if (!isValidPhone(checkoutForm.phone)) {
        return lang === 'fi' ? 'Puhelinnumerossa tulee olla 7-15 numeroa.' : 'Phone number must contain 7-15 digits.'
      }
    }
    if (!checkoutForm.deliveryAddress || !checkoutForm.deliveryZip || !checkoutForm.deliveryCity) {
      return lang === 'fi'
        ? 'Täytä toimitusosoite, postinumero ja kaupunki.'
        : 'Fill in delivery address, postal code and city.'
    }
    if (!isValidPostalCode(checkoutForm.deliveryZip)) {
      return lang === 'fi' ? 'Toimituksen postinumerossa tulee olla 5 numeroa.' : 'Delivery postal code must contain 5 digits.'
    }
    if (!isValidDeliveryDateInput(checkoutForm.deliveryDate)) {
      return lang === 'fi'
        ? 'Valitse toimituspäivä vähintään kahden päivän päähän ja arkipäivälle.'
        : 'Choose a weekday at least two days from today.'
    }
    if (selectedPaymentMethod === 'invoice' && !checkoutForm.billingCompany) {
      return lang === 'fi'
        ? 'Täytä laskutusyritys.'
        : 'Fill in the billing company.'
    }
    if (
      selectedPaymentMethod === 'invoice'
      && !checkoutForm.eInvoiceAddress.trim()
      && (!checkoutForm.billingAddress || !checkoutForm.billingZip || !checkoutForm.billingCity)
    ) {
      return lang === 'fi'
        ? 'Täytä verkkolaskuosoite tai tavallisen laskun laskutusosoite, postinumero ja kaupunki.'
        : 'Enter an e-invoice address or the postal billing address, postal code and city.'
    }
    if (selectedPaymentMethod === 'invoice' && !checkoutForm.eInvoiceAddress.trim() && !isValidPostalCode(checkoutForm.billingZip)) {
      return lang === 'fi' ? 'Laskutuksen postinumerossa tulee olla 5 numeroa.' : 'Billing postal code must contain 5 digits.'
    }
    return ''
  }

  const handleOrder = async () => {
    const validationMessage = validateCheckout()
    if (validationMessage) {
      setFormError(validationMessage)
      return
    }

    setFormError('')
    setPlacingOrder(true)
    try {
      const payload = {
        lang,
        ...checkoutForm,
        ...(isGuestCheckout
          ? {
              billingCompany: '',
              billingAddress: '',
              billingZip: '',
              billingCity: '',
              eInvoiceAddress: '',
            }
          : {}),
        paymentMethod: selectedPaymentMethod,
        items: cartItems.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
          selectedOptions: item.selectedOptions,
        })),
      }

      const endpoint =
        selectedPaymentMethod === 'card'
          ? (isGuestCheckout ? '/api/checkout/paytrail/guest/start' : '/api/checkout/paytrail/start')
          : '/api/checkout/invoice'
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(payload),
      })
      const data = (await response.json()) as { orderId?: string; message?: string; redirectUrl?: string; mailWarning?: boolean }
      if (!response.ok) {
        setFormError(data.message ?? (lang === 'fi' ? 'Tilauksen lähetys epäonnistui.' : 'Order submission failed.'))
        return
      }

      if (selectedPaymentMethod === 'card') {
        if (!data.redirectUrl) {
          setFormError(lang === 'fi' ? 'Korttimaksun aloitus epäonnistui.' : 'Failed to start card payment.')
          return
        }
        window.location.assign(data.redirectUrl)
        return
      }

      rememberOrderSuccess({
        orderId: data.orderId ?? '',
        paymentMethod: 'invoice',
        paymentStatus: 'invoice_pending',
        isGuest: false,
      }, data.mailWarning
        ? (lang === 'fi'
            ? 'Tilaus vastaanotettiin, mutta tilausvahvistuksen sähköpostia ei saatu lähetettyä juuri nyt.'
            : 'Order received, but the confirmation email could not be sent right now.')
        : '')
      setCart({})
    } catch {
      setFormError(lang === 'fi' ? 'Tilauksen lähetys epäonnistui.' : 'Order submission failed.')
    } finally {
      setPlacingOrder(false)
    }
  }

  const handleCustomerLogin = async () => {
    if (!isValidEmail(loginForm.email)) {
      setAuthError(lang === 'fi' ? 'Anna kelvollinen sähköpostiosoite.' : 'Enter a valid email address.')
      return
    }
    if (!loginForm.password) {
      setAuthError(lang === 'fi' ? 'Anna salasana.' : 'Enter your password.')
      return
    }

    setAuthLoading(true)
    setAuthError('')
    try {
      const response = await fetch('/api/customer/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(loginForm),
      })
      const payload = (await response.json()) as { customer?: CustomerProfile; message?: string }
      if (!response.ok) {
        setAuthError(localizeAuthMessage(payload.message, lang) ?? (lang === 'fi' ? 'Kirjautuminen epäonnistui.' : 'Sign in failed.'))
        return
      }

      setCustomerProfile(payload.customer ?? null)
      setAuthNotice('')
      setLoginForm((prev) => ({ ...prev, password: '' }))
      navigateTo(routeState.nextPath || '/', true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      setAuthError(lang === 'fi' ? 'Kirjautuminen epäonnistui.' : 'Sign in failed.')
    } finally {
      setAuthLoading(false)
    }
  }

  const handleCustomerRegister = async () => {
    if (
      !registerForm.firstName.trim()
      || !registerForm.lastName.trim()
      || !registerForm.companyName.trim()
      || !registerForm.phone.trim()
      || !registerForm.email.trim()
      || !registerForm.password
    ) {
      setAuthError(lang === 'fi' ? 'Täytä kaikki rekisteröitymisen kentät.' : 'Fill in all registration fields.')
      return
    }

    if (!isValidBusinessId(registerForm.businessId)) {
      setAuthError(lang === 'fi' ? 'Anna kelvollinen y-tunnus muodossa 1234567-8.' : 'Enter a valid business ID in the format 1234567-8.')
      return
    }

    if (!isValidPhone(registerForm.phone)) {
      setAuthError(lang === 'fi' ? 'Puhelinnumerossa tulee olla 7-15 numeroa.' : 'Phone number must contain 7-15 digits.')
      return
    }

    if (!isValidEmail(registerForm.email)) {
      setAuthError(lang === 'fi' ? 'Anna kelvollinen sähköpostiosoite.' : 'Enter a valid email address.')
      return
    }

    if (registerForm.password.length < 8) {
      setAuthError(lang === 'fi' ? 'Salasanassa tulee olla vähintään 8 merkkiä.' : 'Password must be at least 8 characters long.')
      return
    }

    setAuthLoading(true)
    setAuthError('')
    try {
      const response = await fetch('/api/customer/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          ...registerForm,
          businessId: formatBusinessIdInput(registerForm.businessId),
          phone: normalizePhoneInput(registerForm.phone),
          email: registerForm.email.trim(),
        }),
      })
      const payload = (await response.json()) as { message?: string; mailWarning?: boolean }
      if (!response.ok) {
        setAuthError(localizeAuthMessage(payload.message, lang) ?? (lang === 'fi' ? 'Tilin luonti epäonnistui.' : 'Account creation failed.'))
        return
      }

      const nextPath = routeState.nextPath || '/'
      setAuthNotice(
        payload.mailWarning
          ? (lang === 'fi'
              ? 'Tili luotiin odottamaan hyv\u00E4ksynt\u00E4\u00E4, mutta vahvistuss\u00E4hk\u00F6postia ei saatu l\u00E4hetetty\u00E4 juuri nyt. Hyv\u00E4ksynn\u00E4st\u00E4 l\u00E4htee uusi viesti.'
              : 'Account created and is waiting for approval, but the confirmation email could not be sent right now. A new email will be sent after approval.')
          : (lang === 'fi'
              ? 'Tili luotiin ja l\u00E4hetettiin hyv\u00E4ksytt\u00E4v\u00E4ksi. Saat s\u00E4hk\u00F6postin, kun yll\u00E4pito on hyv\u00E4ksynyt tilin.'
              : 'Account created and sent for approval. You will receive an email once the admin approves the account.'),
      )
      setLoginForm({ email: registerForm.email.trim(), password: '' })
      setRegisterForm({
        firstName: '',
        lastName: '',
        companyName: '',
        businessId: '',
        phone: '',
        email: '',
        eInvoiceAddress: '',
        password: '',
      })
      navigateTo(buildAuthHref('login', nextPath), true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      setAuthError(lang === 'fi' ? 'Tilin luonti ep\u00E4onnistui.' : 'Account creation failed.')
    } finally {
      setAuthLoading(false)
    }
  }

  const handleForgotPassword = async () => {
    if (!isValidEmail(forgotPasswordEmail)) {
      setPasswordResetError(lang === 'fi' ? 'Anna kelvollinen s\u00E4hk\u00F6postiosoite.' : 'Enter a valid email address.')
      return
    }

    setPasswordResetLoading(true)
    setPasswordResetError('')
    setPasswordResetNotice('')
    try {
      const response = await fetch('/api/customer/password-reset/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotPasswordEmail.trim() }),
      })
      const payload = (await response.json()) as { message?: string }
      if (!response.ok) {
        setPasswordResetError(lang === 'fi' ? 'Palautuslinkin l\u00E4hett\u00E4minen ep\u00E4onnistui. Yrit\u00E4 hetken kuluttua uudelleen.' : 'Could not send the reset link. Please try again later.')
        return
      }
      setPasswordResetNotice(
        payload.message ?? (lang === 'fi'
          ? 'Jos s\u00E4hk\u00F6postiosoitteella l\u00F6ytyy tili, l\u00E4hetimme ohjeet salasanan vaihtamiseen.'
          : 'If an account exists for this email, we sent password reset instructions.'),
      )
    } catch {
      setPasswordResetError(lang === 'fi' ? 'Palautuslinkin l\u00E4hett\u00E4minen ep\u00E4onnistui. Yrit\u00E4 hetken kuluttua uudelleen.' : 'Could not send the reset link. Please try again later.')
    } finally {
      setPasswordResetLoading(false)
    }
  }

  const handlePasswordReset = async () => {
    if (passwordResetForm.password !== passwordResetForm.passwordConfirm) {
      setPasswordResetError(lang === 'fi' ? 'Salasanat eiv\u00E4t t\u00E4sm\u00E4\u00E4.' : 'Passwords do not match.')
      return
    }
    if (passwordResetForm.password.length < 8) {
      setPasswordResetError(lang === 'fi' ? 'Salasanassa tulee olla v\u00E4hint\u00E4\u00E4n 8 merkki\u00E4.' : 'Password must be at least 8 characters long.')
      return
    }

    setPasswordResetLoading(true)
    setPasswordResetError('')
    try {
      const response = await fetch('/api/customer/password-reset/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: routeState.resetToken,
          password: passwordResetForm.password,
          passwordConfirm: passwordResetForm.passwordConfirm,
        }),
      })
      const payload = (await response.json()) as { message?: string }
      if (!response.ok) {
        setPasswordResetError(localizeAuthMessage(payload.message, lang) ?? (lang === 'fi' ? 'Salasanan vaihtaminen ep\u00E4onnistui.' : 'Password change failed.'))
        if (response.status === 400 && payload.message?.includes('linkki')) {
          setResetTokenStatus('invalid')
        }
        return
      }

      setPasswordResetNotice(payload.message ?? (lang === 'fi' ? 'Salasana vaihdettu onnistuneesti.' : 'Password changed successfully.'))
      setPasswordResetForm({ password: '', passwordConfirm: '' })
      setResetTokenStatus('idle')
    } catch {
      setPasswordResetError(lang === 'fi' ? 'Salasanan vaihtaminen ep\u00E4onnistui.' : 'Password change failed.')
    } finally {
      setPasswordResetLoading(false)
    }
  }

  const handleLoggedInPasswordChange = async () => {
    if (!passwordChangeForm.currentPassword) {
      setPasswordChangeError(lang === 'fi' ? 'Anna nykyinen salasanasi.' : 'Enter your current password.')
      return
    }
    if (passwordChangeForm.password !== passwordChangeForm.passwordConfirm) {
      setPasswordChangeError(lang === 'fi' ? 'Salasanat eiv\u00E4t t\u00E4sm\u00E4\u00E4.' : 'Passwords do not match.')
      return
    }
    if (passwordChangeForm.password.length < 8) {
      setPasswordChangeError(lang === 'fi' ? 'Salasanassa tulee olla v\u00E4hint\u00E4\u00E4n 8 merkki\u00E4.' : 'Password must be at least 8 characters long.')
      return
    }

    setPasswordChangeLoading(true)
    setPasswordChangeError('')
    setPasswordChangeNotice('')
    try {
      const response = await fetch('/api/customer/password/change', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          currentPassword: passwordChangeForm.currentPassword,
          password: passwordChangeForm.password,
          passwordConfirm: passwordChangeForm.passwordConfirm,
        }),
      })
      const payload = (await response.json()) as { message?: string }
      if (!response.ok) {
        setPasswordChangeError(localizeAuthMessage(payload.message, lang) ?? (lang === 'fi' ? 'Salasanan vaihtaminen ep\u00E4onnistui.' : 'Password change failed.'))
        return
      }

      setPasswordChangeNotice(payload.message ?? (lang === 'fi' ? 'Salasana vaihdettu onnistuneesti.' : 'Password changed successfully.'))
      setPasswordChangeForm({ currentPassword: '', password: '', passwordConfirm: '' })
    } catch {
      setPasswordChangeError(lang === 'fi' ? 'Salasanan vaihtaminen ep\u00E4onnistui.' : 'Password change failed.')
    } finally {
      setPasswordChangeLoading(false)
    }
  }

  const handleCustomerLogout = async () => {
    try {
      await fetch('/api/customer/logout', {
        method: 'POST',
        credentials: 'include',
      })
    } catch {
      // Local sign-out still continues if the network request fails.
    }

    setCustomerProfile(null)
    clearOrderState()
    setFormError('')
    setCheckoutForm({
      company: '',
      contact: '',
      email: '',
      phone: '',
      address: '',
      zip: '',
      city: '',
      deliveryAddress: '',
      deliveryZip: '',
      deliveryCity: '',
      deliveryDate: getEarliestDeliveryDate(),
      billingCompany: '',
      billingAddress: '',
      billingZip: '',
      billingCity: '',
      eInvoiceAddress: '',
      notes: '',
      paymentMethod: 'invoice',
    })

    if (routeState.type === 'checkout') {
      goToAuth('login', '/kassa', true)
      return
    }

    navigateTo('/tili', true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const adminFetch = (input: string, init: RequestInit = {}) =>
    fetch(input, {
      ...init,
      credentials: 'include',
    })

  const handleAdminUnauthorized = () => {
    setAdminAuthed(false)
    setAdminSessionLoading(false)
    setAdminOrders([])
    setAdminInvoiceComparisons([])
    setAdminInvoiceComparisonsError('')
    setAdminInvoiceComparisonsNotice('')
    setAdminInvoiceComparisonSavingId(null)
    setAdminCustomers([])
    setAdminCustomersError('')
    setAdminCustomersNotice('')
    setAdminCustomerDraft(null)
    setAdminPriceCustomerId('')
    setAdminPriceProductId('')
    setAdminPriceValue('')
    setAdminCustomerPrices([])
    setAdminCustomerPricesError('')
    setAdminCustomerPricesNotice('')
    setAdminPriceTemplates([])
    resetAdminPriceTemplateState()
    setCustomerActionCustomerId(null)
    setCustomerActionType(null)
    setAdminError(lang === 'fi' ? 'Kirjautuminen vanheni. Kirjaudu uudelleen.' : 'Your session expired. Please sign in again.')
  }

  const handleAdminLogin = async () => {
    setAdminError('')
    try {
      const response = await adminFetch('/api/admin/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user: adminUser.trim(),
          pass: adminPass,
        }),
      })
      const payload = (await response.json()) as { message?: string }
      if (!response.ok) {
        setAdminAuthed(false)
        setAdminError(localizeAdminMessage(payload.message, lang) ?? (lang === 'fi' ? 'Väärä käyttäjä tai salasana.' : 'Invalid username or password.'))
        return
      }

      setAdminAuthed(true)
      setAdminError('')
      setIsAdminPage(true)
    } catch {
      setAdminAuthed(false)
      setAdminError(lang === 'fi' ? 'Kirjautuminen epäonnistui.' : 'Login failed.')
    }
  }

  const handleAdminLogout = async () => {
    try {
      await adminFetch('/api/admin/logout', {
        method: 'POST',
      })
    } catch {
      // Logout still continues locally even if the network request fails.
    }

    setAdminAuthed(false)
    setAdminSessionLoading(false)
    setAdminUser('')
    setAdminPass('')
    setAdminError('')
    setIsAdminPage(false)
    setAdminOrders([])
    setAdminOrdersError('')
    setAdminInvoiceComparisons([])
    setAdminInvoiceComparisonsError('')
    setAdminInvoiceComparisonsNotice('')
    setAdminInvoiceComparisonSavingId(null)
    setAdminCustomers([])
    setAdminCustomersError('')
    setAdminCustomersNotice('')
    setAdminCustomerDraft(null)
    setAdminPriceCustomerId('')
    setAdminPriceProductId('')
    setAdminPriceValue('')
    setAdminCustomerPrices([])
    setAdminCustomerPricesError('')
    setAdminCustomerPricesNotice('')
    setAdminPriceTemplates([])
    resetAdminPriceTemplateState()
    setCustomerActionCustomerId(null)
    setCustomerActionType(null)
  }

  const syncCatalogState = (payload: CatalogPayload) => {
    const normalized = normalizeCatalog(payload)
    setProductCatalog(normalized.products)
    setCategories(normalized.categories)
  }

  const loadAdminOrders = async () => {
    setAdminOrdersLoading(true)
    setAdminOrdersError('')
    try {
      const response = await adminFetch('/api/orders')
      const payload = (await response.json()) as { orders?: AdminOrder[]; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok) {
        setAdminOrdersError(payload.message ?? (lang === 'fi' ? 'Tilausten haku epäonnistui.' : 'Failed to load orders.'))
        return
      }
      setAdminOrders(Array.isArray(payload.orders) ? payload.orders : [])
    } catch {
      setAdminOrdersError(lang === 'fi' ? 'Tilausten haku epäonnistui.' : 'Failed to load orders.')
    } finally {
      setAdminOrdersLoading(false)
    }
  }

  const loadAdminInvoiceComparisons = async () => {
    setAdminInvoiceComparisonsLoading(true)
    setAdminInvoiceComparisonsError('')
    try {
      const response = await adminFetch('/api/admin/invoice-comparisons')
      const payload = (await response.json()) as { requests?: AdminInvoiceComparison[]; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok) {
        setAdminInvoiceComparisonsError(payload.message ?? 'Laskuvertailujen haku epäonnistui.')
        return
      }
      setAdminInvoiceComparisons(Array.isArray(payload.requests) ? payload.requests : [])
    } catch {
      setAdminInvoiceComparisonsError('Laskuvertailujen haku epäonnistui.')
    } finally {
      setAdminInvoiceComparisonsLoading(false)
    }
  }

  const updateAdminInvoiceComparisonDraft = (
    requestId: string,
    changes: Partial<Pick<AdminInvoiceComparison, 'status' | 'internalNote'>>,
  ) => {
    setAdminInvoiceComparisons((current) => current.map((request) => (
      request.id === requestId ? { ...request, ...changes } : request
    )))
    setAdminInvoiceComparisonsNotice('')
  }

  const saveAdminInvoiceComparison = async (request: AdminInvoiceComparison) => {
    setAdminInvoiceComparisonSavingId(request.id)
    setAdminInvoiceComparisonsError('')
    setAdminInvoiceComparisonsNotice('')
    try {
      const response = await adminFetch(`/api/admin/invoice-comparisons/${encodeURIComponent(request.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: request.status,
          internalNote: request.internalNote,
        }),
      })
      const payload = (await response.json()) as { request?: AdminInvoiceComparison; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok || !payload.request) {
        setAdminInvoiceComparisonsError(payload.message ?? 'Laskuvertailun tallennus epäonnistui.')
        return
      }
      setAdminInvoiceComparisons((current) => current.map((item) => (
        item.id === request.id ? payload.request as AdminInvoiceComparison : item
      )))
      setAdminInvoiceComparisonsNotice('Laskuvertailu tallennettu.')
    } catch {
      setAdminInvoiceComparisonsError('Laskuvertailun tallennus epäonnistui.')
    } finally {
      setAdminInvoiceComparisonSavingId(null)
    }
  }

  const loadAdminCustomers = async () => {
    setAdminCustomersLoading(true)
    setAdminCustomersError('')
    try {
      const response = await adminFetch('/api/admin/customers')
      const payload = (await response.json()) as { customers?: AdminCustomer[]; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok) {
        setAdminCustomersError(payload.message ?? (lang === 'fi' ? 'Käyttäjien haku epäonnistui.' : 'Failed to load customers.'))
        return
      }
      setAdminCustomers(Array.isArray(payload.customers) ? payload.customers : [])
    } catch {
      setAdminCustomersError(lang === 'fi' ? 'Käyttäjien haku epäonnistui.' : 'Failed to load customers.')
    } finally {
      setAdminCustomersLoading(false)
    }
  }

  const editAdminCustomer = (customer: AdminCustomer) => {
    setAdminCustomerDraft({
      id: customer.id,
      firstName: customer.firstName,
      lastName: customer.lastName,
      companyName: customer.companyName,
      businessId: customer.businessId,
      phone: customer.phone,
      email: customer.email,
      eInvoiceAddress: customer.eInvoiceAddress,
    })
    setAdminCustomersError('')
    setAdminCustomersNotice('')
  }

  const updateAdminCustomerDraft = (field: Exclude<keyof AdminCustomerDraft, 'id'>, value: string) => {
    setAdminCustomerDraft((current) => (current ? { ...current, [field]: value } : current))
  }

  const saveAdminCustomer = async () => {
    if (!adminCustomerDraft) {
      return
    }

    setCustomerActionCustomerId(adminCustomerDraft.id)
    setCustomerActionType('save')
    setAdminCustomersError('')
    setAdminCustomersNotice('')
    try {
      const response = await adminFetch(`/api/admin/customers/${encodeURIComponent(adminCustomerDraft.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...adminCustomerDraft,
          businessId: formatBusinessIdInput(adminCustomerDraft.businessId),
          phone: normalizePhoneInput(adminCustomerDraft.phone),
          email: adminCustomerDraft.email.trim(),
          eInvoiceAddress: adminCustomerDraft.eInvoiceAddress.trim(),
        }),
      })
      const payload = (await response.json()) as { customer?: AdminCustomer; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok || !payload.customer) {
        setAdminCustomersError(
          localizeAdminMessage(payload.message, lang)
            ?? (lang === 'fi' ? 'Asiakastietojen tallennus epäonnistui.' : 'Failed to save customer details.'),
        )
        return
      }

      setAdminCustomers((current) => current.map((customer) => (
        customer.id === payload.customer!.id ? payload.customer! : customer
      )))
      setAdminCustomerDraft(null)
      setAdminCustomersNotice(lang === 'fi' ? 'Asiakastiedot tallennettiin.' : 'Customer details saved.')
    } catch {
      setAdminCustomersError(lang === 'fi' ? 'Asiakastietojen tallennus epäonnistui.' : 'Failed to save customer details.')
    } finally {
      setCustomerActionCustomerId(null)
      setCustomerActionType(null)
    }
  }

  const updateAdminCustomerShippingPricing = async (customerId: string, shippingPricingMode: ShippingPricingMode) => {
    setCustomerActionCustomerId(customerId)
    setCustomerActionType('shipping')
    setAdminCustomersError('')
    setAdminCustomersNotice('')

    try {
      const response = await adminFetch(`/api/admin/customers/${encodeURIComponent(customerId)}/shipping-pricing`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shippingPricingMode }),
      })
      const payload = (await response.json()) as { customer?: AdminCustomer; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok || !payload.customer) {
        setAdminCustomersError(payload.message ?? (lang === 'fi' ? 'Toimitusmallin tallennus epäonnistui.' : 'Failed to save delivery pricing.'))
        return
      }

      setAdminCustomers((current) => current.map((customer) => (
        customer.id === payload.customer!.id ? payload.customer! : customer
      )))
      setAdminCustomersNotice(
        lang === 'fi'
          ? `Tilin ${payload.customer.companyName} toimitusmalli tallennettiin.`
          : `Delivery pricing for ${payload.customer.companyName} was saved.`,
      )
    } catch {
      setAdminCustomersError(lang === 'fi' ? 'Toimitusmallin tallennus epäonnistui.' : 'Failed to save delivery pricing.')
    } finally {
      setCustomerActionCustomerId(null)
      setCustomerActionType(null)
    }
  }

  const resetAdminPriceTemplateState = () => {
    setAdminPriceTemplatesLoading(false)
    setAdminPriceTemplatesError('')
    setAdminPriceTemplatesNotice('')
    setAdminPriceTemplateId('')
    setAdminPriceTemplateName('')
    setAdminPriceTemplateUpdatedAt('')
    setAdminPriceTemplateItems([])
    setAdminPriceTemplateQuery('')
    setAdminPriceTemplateProductId('')
    setAdminPriceTemplateValue('')
    setAdminPriceTemplateCustomerIds([])
    setAdminPriceTemplatePreview(null)
  }

  const loadAdminPriceTemplates = async () => {
    setAdminPriceTemplatesLoading(true)
    setAdminPriceTemplatesError('')
    try {
      const response = await adminFetch('/api/admin/customer-price-templates')
      const payload = (await response.json()) as { templates?: AdminPriceTemplate[]; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok) {
        setAdminPriceTemplatesError(payload.message ?? (lang === 'fi' ? 'Tarjouspohjien haku ep\u00E4onnistui.' : 'Failed to load templates.'))
        return
      }
      setAdminPriceTemplates(Array.isArray(payload.templates) ? payload.templates : [])
    } catch {
      setAdminPriceTemplatesError(lang === 'fi' ? 'Tarjouspohjien haku ep\u00E4onnistui.' : 'Failed to load templates.')
    } finally {
      setAdminPriceTemplatesLoading(false)
    }
  }

  const selectAdminPriceTemplate = (templateId: string) => {
    const template = adminPriceTemplates.find((item) => item.id === templateId)
    setAdminPriceTemplateId(template?.id ?? '')
    setAdminPriceTemplateName(template?.name ?? '')
    setAdminPriceTemplateUpdatedAt(template?.updatedAt ?? '')
    setAdminPriceTemplateItems(template?.items ?? [])
    setAdminPriceTemplateProductId('')
    setAdminPriceTemplateValue('')
    setAdminPriceTemplateCustomerIds([])
    setAdminPriceTemplatePreview(null)
    setAdminPriceTemplatesError('')
    setAdminPriceTemplatesNotice('')
  }

  const addAdminPriceTemplateItem = () => {
    const price = Number(adminPriceTemplateValue.trim().replace(',', '.'))
    if (!adminPriceTemplateProductId || !Number.isFinite(price) || price <= 0) {
      setAdminPriceTemplatesError(
        lang === 'fi' ? 'Valitse tuote ja anna kelvollinen tarjoushinta.' : 'Select a product and enter a valid price.',
      )
      return
    }

    setAdminPriceTemplateItems((current) => {
      const nextItem = { productId: adminPriceTemplateProductId, price: Math.round(price * 100) / 100 }
      return current.some((item) => item.productId === nextItem.productId)
        ? current.map((item) => (item.productId === nextItem.productId ? nextItem : item))
        : [...current, nextItem]
    })
    setAdminPriceTemplateProductId('')
    setAdminPriceTemplateValue('')
    setAdminPriceTemplatePreview(null)
    setAdminPriceTemplatesError('')
    setAdminPriceTemplatesNotice('')
  }

  const saveAdminPriceTemplate = async () => {
    if (!adminPriceTemplateName.trim() || adminPriceTemplateItems.length === 0) {
      setAdminPriceTemplatesError(
        lang === 'fi' ? 'Anna pohjalle nimi ja lis\u00E4\u00E4 v\u00E4hint\u00E4\u00E4n yksi tuote.' : 'Name the template and add at least one product.',
      )
      return
    }

    setAdminPriceTemplatesLoading(true)
    setAdminPriceTemplatesError('')
    setAdminPriceTemplatesNotice('')
    try {
      const response = await adminFetch(
        adminPriceTemplateId
          ? `/api/admin/customer-price-templates/${encodeURIComponent(adminPriceTemplateId)}`
          : '/api/admin/customer-price-templates',
        {
          method: adminPriceTemplateId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: adminPriceTemplateName.trim(),
            items: adminPriceTemplateItems,
            expectedUpdatedAt: adminPriceTemplateUpdatedAt || undefined,
          }),
        },
      )
      const payload = (await response.json()) as { template?: AdminPriceTemplate; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok || !payload.template) {
        setAdminPriceTemplatesError(payload.message ?? (lang === 'fi' ? 'Tarjouspohjan tallennus ep\u00E4onnistui.' : 'Failed to save the template.'))
        return
      }

      setAdminPriceTemplates((current) => {
        const exists = current.some((template) => template.id === payload.template!.id)
        return exists
          ? current.map((template) => (template.id === payload.template!.id ? payload.template! : template))
          : [...current, payload.template!]
      })
      setAdminPriceTemplateId(payload.template.id)
      setAdminPriceTemplateName(payload.template.name)
      setAdminPriceTemplateUpdatedAt(payload.template.updatedAt)
      setAdminPriceTemplateItems(payload.template.items)
      setAdminPriceTemplatePreview(null)
      setAdminPriceTemplatesNotice(lang === 'fi' ? 'Tarjouspohja tallennettiin.' : 'Template saved.')
    } catch {
      setAdminPriceTemplatesError(lang === 'fi' ? 'Tarjouspohjan tallennus ep\u00E4onnistui.' : 'Failed to save the template.')
    } finally {
      setAdminPriceTemplatesLoading(false)
    }
  }

  const previewAdminPriceTemplate = async () => {
    if (!adminPriceTemplateId || adminPriceTemplateCustomerIds.length === 0) {
      setAdminPriceTemplatesError(
        lang === 'fi' ? 'Tallenna pohja ja valitse v\u00E4hint\u00E4\u00E4n yksi asiakas.' : 'Save the template and select at least one customer.',
      )
      return
    }

    setAdminPriceTemplatesLoading(true)
    setAdminPriceTemplatesError('')
    setAdminPriceTemplatesNotice('')
    try {
      const response = await adminFetch(
        `/api/admin/customer-price-templates/${encodeURIComponent(adminPriceTemplateId)}/preview`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ customerIds: adminPriceTemplateCustomerIds }),
        },
      )
      const payload = (await response.json()) as {
        changes?: AdminPriceTemplatePreviewChange[]
        previewToken?: string
        customerCount?: number
        message?: string
      }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok || !payload.previewToken || !Array.isArray(payload.changes)) {
        setAdminPriceTemplatesError(payload.message ?? (lang === 'fi' ? 'Esikatselu ep\u00E4onnistui.' : 'Failed to create preview.'))
        return
      }

      setAdminPriceTemplatePreview({
        templateId: adminPriceTemplateId,
        customerIds: [...adminPriceTemplateCustomerIds],
        changes: payload.changes,
        previewToken: payload.previewToken,
        customerCount: payload.customerCount ?? adminPriceTemplateCustomerIds.length,
      })
    } catch {
      setAdminPriceTemplatesError(lang === 'fi' ? 'Esikatselu ep\u00E4onnistui.' : 'Failed to create preview.')
    } finally {
      setAdminPriceTemplatesLoading(false)
    }
  }

  const applyAdminPriceTemplate = async () => {
    const preview = adminPriceTemplatePreview
    if (!preview || preview.templateId !== adminPriceTemplateId) {
      return
    }
    const confirmed = window.confirm(
      lang === 'fi'
        ? `Vahvista ${preview.changes.length} tarjoushintamuutosta ${preview.customerCount} asiakkaalle. Muita asiakashintoja ei muuteta.`
        : `Confirm ${preview.changes.length} price changes for ${preview.customerCount} customers. Other prices are not changed.`,
    )
    if (!confirmed) {
      return
    }

    setAdminPriceTemplatesLoading(true)
    setAdminPriceTemplatesError('')
    setAdminPriceTemplatesNotice('')
    try {
      const response = await adminFetch(
        `/api/admin/customer-price-templates/${encodeURIComponent(adminPriceTemplateId)}/apply`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerIds: preview.customerIds,
            previewToken: preview.previewToken,
          }),
        },
      )
      const payload = (await response.json()) as { changes?: unknown[]; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok || !Array.isArray(payload.changes)) {
        setAdminPriceTemplatesError(payload.message ?? (lang === 'fi' ? 'Tarjoushintojen p\u00E4ivitys ep\u00E4onnistui.' : 'Failed to apply prices.'))
        setAdminPriceTemplatePreview(null)
        return
      }

      if (adminPriceCustomerId && preview.customerIds.includes(adminPriceCustomerId)) {
        await loadAdminCustomerPrices(adminPriceCustomerId)
      }
      setAdminPriceTemplatePreview(null)
      setAdminPriceTemplatesNotice(
        lang === 'fi'
          ? `${payload.changes.length} tarjoushintaa p\u00E4ivitettiin. Muut asiakashinnat s\u00E4ilyiv\u00E4t ennallaan.`
          : `${payload.changes.length} prices updated. Other customer prices were preserved.`,
      )
    } catch {
      setAdminPriceTemplatesError(lang === 'fi' ? 'Tarjoushintojen p\u00E4ivitys ep\u00E4onnistui.' : 'Failed to apply prices.')
      setAdminPriceTemplatePreview(null)
    } finally {
      setAdminPriceTemplatesLoading(false)
    }
  }

  const loadAdminCustomerPrices = async (customerId: string) => {
    if (!customerId) {
      setAdminCustomerPrices([])
      return
    }

    setAdminCustomerPricesLoading(true)
    setAdminCustomerPricesError('')
    try {
      const response = await adminFetch(`/api/admin/customer-prices/${encodeURIComponent(customerId)}`)
      const payload = (await response.json()) as { prices?: AdminCustomerPrice[]; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok) {
        setAdminCustomerPricesError(payload.message ?? (lang === 'fi' ? 'Asiakashintojen haku epäonnistui.' : 'Failed to load customer prices.'))
        return
      }
      setAdminCustomerPrices(Array.isArray(payload.prices) ? payload.prices : [])
    } catch {
      setAdminCustomerPricesError(lang === 'fi' ? 'Asiakashintojen haku epäonnistui.' : 'Failed to load customer prices.')
    } finally {
      setAdminCustomerPricesLoading(false)
    }
  }

  const selectAdminPriceCustomer = (customerId: string) => {
    setAdminPriceCustomerId(customerId)
    setAdminPriceProductId('')
    setAdminPriceValue('')
    setAdminCustomerPricesNotice('')
    setAdminCustomerPricesError('')
    void loadAdminCustomerPrices(customerId)
  }

  const saveAdminCustomerPrice = async () => {
    const price = Number(adminPriceValue.trim().replace(',', '.'))
    if (!adminPriceCustomerId || !adminPriceProductId || !Number.isFinite(price) || price <= 0) {
      setAdminCustomerPricesError(
        lang === 'fi' ? 'Valitse asiakas ja tuote sekä anna kelvollinen tarjoushinta.' : 'Select a customer and product and enter a valid price.',
      )
      return
    }

    setAdminCustomerPricesLoading(true)
    setAdminCustomerPricesError('')
    setAdminCustomerPricesNotice('')
    try {
      const response = await adminFetch(
        `/api/admin/customer-prices/${encodeURIComponent(adminPriceCustomerId)}/${encodeURIComponent(adminPriceProductId)}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ price }),
        },
      )
      const payload = (await response.json()) as { customerPrice?: AdminCustomerPrice; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok || !payload.customerPrice) {
        setAdminCustomerPricesError(payload.message ?? (lang === 'fi' ? 'Tarjoushinnan tallennus epäonnistui.' : 'Failed to save the price.'))
        return
      }

      setAdminCustomerPrices((current) => {
        const exists = current.some((entry) => entry.productId === payload.customerPrice!.productId)
        return exists
          ? current.map((entry) => (entry.productId === payload.customerPrice!.productId ? payload.customerPrice! : entry))
          : [...current, payload.customerPrice!]
      })
      setAdminPriceValue('')
      setAdminCustomerPricesNotice(lang === 'fi' ? 'Asiakaskohtainen hinta tallennettiin.' : 'Customer-specific price saved.')
    } catch {
      setAdminCustomerPricesError(lang === 'fi' ? 'Tarjoushinnan tallennus epäonnistui.' : 'Failed to save the price.')
    } finally {
      setAdminCustomerPricesLoading(false)
    }
  }

  const removeAdminCustomerPrice = async (productId: string) => {
    if (!adminPriceCustomerId) {
      return
    }

    setAdminCustomerPricesLoading(true)
    setAdminCustomerPricesError('')
    setAdminCustomerPricesNotice('')
    try {
      const response = await adminFetch(
        `/api/admin/customer-prices/${encodeURIComponent(adminPriceCustomerId)}/${encodeURIComponent(productId)}`,
        { method: 'DELETE' },
      )
      const payload = (await response.json()) as { message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok) {
        setAdminCustomerPricesError(payload.message ?? (lang === 'fi' ? 'Tarjoushinnan poisto epäonnistui.' : 'Failed to remove the price.'))
        return
      }

      setAdminCustomerPrices((current) => current.filter((entry) => entry.productId !== productId))
      setAdminCustomerPricesNotice(lang === 'fi' ? 'Asiakaskohtainen hinta poistettiin.' : 'Customer-specific price removed.')
    } catch {
      setAdminCustomerPricesError(lang === 'fi' ? 'Tarjoushinnan poisto epäonnistui.' : 'Failed to remove the price.')
    } finally {
      setAdminCustomerPricesLoading(false)
    }
  }

  const removeAllAdminCustomerPrices = async () => {
    if (!adminPriceCustomerId || adminCustomerPrices.length === 0) {
      return
    }

    const customerName = selectedAdminPriceCustomer?.companyName ?? adminPriceCustomerId
    const confirmed = window.confirm(
      lang === 'fi'
        ? `Poistetaanko kaikki ${adminCustomerPrices.length} asiakaskohtaista hintaa asiakkaalta ${customerName}? Asiakastiliä, tuotteita tai tilauksia ei poisteta.`
        : `Remove all ${adminCustomerPrices.length} customer-specific prices from ${customerName}? The customer account, products and orders will not be deleted.`,
    )
    if (!confirmed) {
      return
    }

    setAdminCustomerPricesLoading(true)
    setAdminCustomerPricesError('')
    setAdminCustomerPricesNotice('')
    try {
      const response = await adminFetch(`/api/admin/customer-prices/${encodeURIComponent(adminPriceCustomerId)}`, {
        method: 'DELETE',
      })
      const payload = (await response.json()) as { removedCount?: number; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok || typeof payload.removedCount !== 'number') {
        setAdminCustomerPricesError(
          payload.message ?? (lang === 'fi' ? 'Asiakashintojen poisto epäonnistui.' : 'Failed to remove customer prices.'),
        )
        return
      }

      setAdminCustomerPrices([])
      setAdminPriceProductId('')
      setAdminPriceValue('')
      setAdminCustomerPricesNotice(
        lang === 'fi'
          ? `${payload.removedCount} asiakaskohtaista hintaa poistettiin. Asiakastili ja muut tiedot säilyivät ennallaan.`
          : `${payload.removedCount} customer-specific prices removed. The account and all other data were preserved.`,
      )
    } catch {
      setAdminCustomerPricesError(lang === 'fi' ? 'Asiakashintojen poisto epäonnistui.' : 'Failed to remove customer prices.')
    } finally {
      setAdminCustomerPricesLoading(false)
    }
  }

  const markOrderShipped = async (orderId: string) => {
    setShipActionOrderId(orderId)
    setAdminOrdersError('')
    try {
      const response = await adminFetch(`/api/orders/${orderId}/shipped`, {
        method: 'POST',
      })
      const payload = (await response.json()) as { order?: AdminOrder; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok) {
        setAdminOrdersError(payload.message ?? (lang === 'fi' ? 'Lähetysviestin lähetys epäonnistui.' : 'Failed to send shipped email.'))
        return
      }
      if (payload.order) {
        setAdminOrders((prev) => prev.map((item) => (item.id === orderId ? payload.order! : item)))
      }
    } catch {
      setAdminOrdersError(lang === 'fi' ? 'Lähetysviestin lähetys epäonnistui.' : 'Failed to send shipped email.')
    } finally {
      setShipActionOrderId(null)
    }
  }

  const markOrderDelivered = async (orderId: string) => {
    setDeliverActionOrderId(orderId)
    setAdminOrdersError('')
    try {
      const response = await adminFetch(`/api/orders/${orderId}/delivered`, {
        method: 'POST',
      })
      const payload = (await response.json()) as { order?: AdminOrder; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok) {
        setAdminOrdersError(payload.message ?? (lang === 'fi' ? 'Tilauksen merkitseminen toimitetuksi epäonnistui.' : 'Failed to mark the order as delivered.'))
        return
      }
      if (payload.order) {
        setAdminOrders((prev) => prev.map((item) => (item.id === orderId ? payload.order! : item)))
      }
    } catch {
      setAdminOrdersError(lang === 'fi' ? 'Tilauksen merkitseminen toimitetuksi epäonnistui.' : 'Failed to mark the order as delivered.')
    } finally {
      setDeliverActionOrderId(null)
    }
  }

  const archiveAdminOrder = async (orderId: string) => {
    const confirmed = window.confirm(
      lang === 'fi'
        ? `Oletko varma, että haluat siirtää tilauksen ${orderId} poistettuihin tilauksiin? Tilaus säilyy järjestelmässä.`
        : `Are you sure you want to move order ${orderId} to deleted orders? The order will remain in the system.`,
    )
    if (!confirmed) {
      return
    }

    setArchiveActionOrderId(orderId)
    setAdminOrdersError('')
    try {
      const response = await adminFetch(`/api/orders/${encodeURIComponent(orderId)}/archive`, {
        method: 'POST',
      })
      const payload = (await response.json()) as { order?: AdminOrder; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok || !payload.order) {
        setAdminOrdersError(payload.message ?? (lang === 'fi' ? 'Tilauksen siirtäminen poistettuihin epäonnistui.' : 'Failed to archive the order.'))
        return
      }
      setAdminOrders((current) => current.map((order) => (order.id === orderId ? payload.order! : order)))
    } catch {
      setAdminOrdersError(lang === 'fi' ? 'Tilauksen siirtäminen poistettuihin epäonnistui.' : 'Failed to archive the order.')
    } finally {
      setArchiveActionOrderId(null)
    }
  }

  const restoreAdminOrder = async (orderId: string) => {
    setArchiveActionOrderId(orderId)
    setAdminOrdersError('')
    try {
      const response = await adminFetch(`/api/orders/${encodeURIComponent(orderId)}/restore`, {
        method: 'POST',
      })
      const payload = (await response.json()) as { order?: AdminOrder; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok || !payload.order) {
        setAdminOrdersError(payload.message ?? (lang === 'fi' ? 'Tilauksen palauttaminen epäonnistui.' : 'Failed to restore the order.'))
        return
      }
      setAdminOrders((current) => current.map((order) => (order.id === orderId ? payload.order! : order)))
    } catch {
      setAdminOrdersError(lang === 'fi' ? 'Tilauksen palauttaminen epäonnistui.' : 'Failed to restore the order.')
    } finally {
      setArchiveActionOrderId(null)
    }
  }

  const approveAdminCustomer = async (customerId: string) => {
    setCustomerActionCustomerId(customerId)
    setCustomerActionType('approve')
    setAdminCustomersError('')
    setAdminCustomersNotice('')
    try {
      const response = await adminFetch(`/api/admin/customers/${customerId}/approve`, {
        method: 'POST',
      })
      const payload = (await response.json()) as { customer?: AdminCustomer; message?: string; mailWarning?: boolean }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok || !payload.customer) {
        setAdminCustomersError(localizeAdminMessage(payload.message, lang) ?? (lang === 'fi' ? 'Käyttäjän hyväksyntä epäonnistui.' : 'Failed to approve customer.'))
        return
      }

      setAdminCustomers((prev) =>
        prev
          .map((item) => (item.id === customerId ? payload.customer! : item))
          .sort((left, right) => {
            if (left.approvalStatus !== right.approvalStatus) {
              return left.approvalStatus === 'pending' ? -1 : 1
            }
            return right.createdAt.localeCompare(left.createdAt)
          }),
      )
      setAdminCustomersNotice(
        payload.mailWarning
          ? (lang === 'fi'
              ? 'Käyttäjä hyväksyttiin, mutta hyväksyntäsähköpostia ei saatu lähetettyä juuri nyt.'
              : 'Customer approved, but the approval email could not be sent right now.')
          : (lang === 'fi'
              ? 'Käyttäjä hyväksyttiin ja sähköposti lähetettiin.'
              : 'Customer approved and approval email sent.'),
      )
    } catch {
      setAdminCustomersError(lang === 'fi' ? 'Käyttäjän hyväksyntä epäonnistui.' : 'Failed to approve customer.')
    } finally {
      setCustomerActionCustomerId(null)
      setCustomerActionType(null)
    }
  }

  const deleteAdminCustomer = async (customerId: string) => {
    const customer = adminCustomers.find((item) => item.id === customerId)
    if (!customer) {
      return
    }

    const confirmed = window.confirm(
      lang === 'fi'
        ? `Poistetaanko käyttäjä ${customer.companyName} (${customer.email})?`
        : `Delete customer ${customer.companyName} (${customer.email})?`,
    )

    if (!confirmed) {
      return
    }

    setCustomerActionCustomerId(customerId)
    setCustomerActionType('delete')
    setAdminCustomersError('')
    setAdminCustomersNotice('')
    try {
      const response = await adminFetch(`/api/admin/customers/${customerId}`, {
        method: 'DELETE',
      })
      const payload = (await response.json()) as { message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok) {
        setAdminCustomersError(localizeAdminMessage(payload.message, lang) ?? (lang === 'fi' ? 'Käyttäjän poisto epäonnistui.' : 'Failed to delete customer.'))
        return
      }

      setAdminCustomers((prev) => prev.filter((item) => item.id !== customerId))
      if (adminPriceCustomerId === customerId) {
        setAdminPriceCustomerId('')
        setAdminPriceProductId('')
        setAdminPriceValue('')
        setAdminCustomerPrices([])
      }
      setAdminCustomersNotice(lang === 'fi' ? 'Käyttäjä poistettiin.' : 'Customer deleted.')
    } catch {
      setAdminCustomersError(lang === 'fi' ? 'Käyttäjän poisto epäonnistui.' : 'Failed to delete customer.')
    } finally {
      setCustomerActionCustomerId(null)
      setCustomerActionType(null)
    }
  }

  const resetAdminForm = () => {
    adminOriginalProductFormRef.current = null
    setAdminProductForm({
      id: null,
      name: '',
      sku: '',
      category: '',
      price: '',
      priceUnit: lang === 'fi' ? '€ / kpl' : '€ / pc',
      unitNote: '',
      stock: '',
      images: [],
      description: '',
      seoTitle: '',
      metaDescription: '',
      searchKeywords: '',
      featured: false,
      featuredRank: '',
      optionGroups: [],
    })
    setAdminNewOptionGroupName('')
    setAdminImageUrl('')
    setAdminSeoTouched(false)
    setAdminMetaTouched(false)
    setAdminKeywordsTouched(false)
  }

  const saveAdminProduct = async () => {
    if (adminProductSaving) {
      return
    }

    const name = adminProductForm.name.trim()
    const sku = adminProductForm.sku.trim()
    const category = normalizeCategoryId(adminProductForm.category)
    const price = Number(adminProductForm.price)
    const stock = Number(adminProductForm.stock)
    const originalProductForm = adminOriginalProductFormRef.current
    const isCategoryOnlyUpdate = Boolean(
      adminProductForm.id &&
      originalProductForm?.id === adminProductForm.id &&
      isCategoryOnlyAdminChange(adminProductForm, originalProductForm),
    )

    if (!name || !sku || !category || Number.isNaN(price) || Number.isNaN(stock)) {
      setAdminError(lang === 'fi' ? 'Täytä nimi, SKU, kategoria, hinta ja varasto.' : 'Fill name, SKU, category, price and stock.')
      return
    }

    const payload = {
      name,
      sku,
      category,
      price,
      priceUnit: adminProductForm.priceUnit.trim() || (lang === 'fi' ? '€ / kpl' : '€ / pc'),
      unitNote: adminProductForm.unitNote.trim() || undefined,
      stock,
      images: adminProductForm.images.length > 0 ? adminProductForm.images : ['/products/liquid-soap.svg'],
      description: adminProductForm.description.trim() || name,
      seoTitle: adminProductForm.seoTitle.trim(),
      metaDescription: adminProductForm.metaDescription.trim(),
      searchKeywords: adminProductForm.searchKeywords
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      featured: adminProductForm.featured,
      featuredRank: adminProductForm.featured ? Number(adminProductForm.featuredRank || 0) : undefined,
      optionGroups: parseAdminOptionGroups(adminProductForm.optionGroups),
    }

    setAdminProductSaving(true)
    try {
      const endpoint = isCategoryOnlyUpdate
        ? `/api/admin/products/${adminProductForm.id}/category`
        : adminProductForm.id
          ? `/api/admin/products/${adminProductForm.id}`
          : '/api/admin/products'
      const response = await adminFetch(endpoint, {
        method: isCategoryOnlyUpdate ? 'PATCH' : adminProductForm.id ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(isCategoryOnlyUpdate ? { category } : payload),
      })
      const result = (await response.json().catch(() => ({}))) as {
        catalog?: CatalogPayload
        product?: Pick<Product, 'id' | 'category' | 'updatedAt'>
        message?: string
      }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (isCategoryOnlyUpdate) {
        if (!response.ok || !result.product) {
          setAdminError(result.message ?? (lang === 'fi' ? 'Tuotteen tallennus epäonnistui.' : 'Failed to save product.'))
          return
        }

        setProductCatalog((current) =>
          current.map((product) =>
            product.id === result.product?.id
              ? {
                  ...product,
                  category: result.product.category,
                  updatedAt: result.product.updatedAt,
                }
              : product,
          ),
        )
        setAdminError('')
        resetAdminForm()
        return
      }
      if (!response.ok || !result.catalog) {
        setAdminError(result.message ?? (lang === 'fi' ? 'Tuotteen tallennus epäonnistui.' : 'Failed to save product.'))
        return
      }
      syncCatalogState(result.catalog)
      setAdminError('')
      resetAdminForm()
    } catch {
      setAdminError(lang === 'fi' ? 'Tuotteen tallennus epäonnistui.' : 'Failed to save product.')
    } finally {
      setAdminProductSaving(false)
    }
  }

  const addAdminImageFromUrl = () => {
    const next = adminImageUrl.trim()
    if (!next) {
      return
    }
    setAdminProductForm((prev) => ({ ...prev, images: [...prev.images, next] }))
    setAdminImageUrl('')
  }

  const removeAdminImage = (index: number) => {
    setAdminProductForm((prev) => ({ ...prev, images: prev.images.filter((_, idx) => idx !== index) }))
  }

  const addAdminOptionGroup = () => {
    const nextName = adminNewOptionGroupName.trim()
    if (!nextName) {
      setAdminError(lang === 'fi' ? 'Anna ensin valikon nimi.' : 'Enter the menu name first.')
      return
    }

    setAdminProductForm((prev) => ({
      ...prev,
      optionGroups: [...prev.optionGroups, { ...createAdminOptionGroup(), name: nextName }],
    }))
    setAdminNewOptionGroupName('')
    setAdminError('')
  }

  const updateAdminOptionGroup = (groupId: string, patch: Partial<AdminOptionGroupForm>) => {
    setAdminProductForm((prev) => ({
      ...prev,
      optionGroups: prev.optionGroups.map((group) => (group.id === groupId ? { ...group, ...patch } : group)),
    }))
  }

  const removeAdminOptionGroup = (groupId: string) => {
    setAdminProductForm((prev) => ({
      ...prev,
      optionGroups: prev.optionGroups.filter((group) => group.id !== groupId),
    }))
  }

  const addAdminOptionValue = (groupId: string) => {
    const targetGroup = adminProductForm.optionGroups.find((group) => group.id === groupId)
    if (!targetGroup) {
      return
    }

    if (!targetGroup.name.trim()) {
      setAdminError(lang === 'fi' ? 'Anna valikolle nimi ennen rivin lisäämistä.' : 'Name the menu before adding a row.')
      return
    }

    const label = targetGroup.draftLabel.trim()
    if (!label) {
      setAdminError(lang === 'fi' ? 'Anna vaihtoehdolle nimi ennen lisäämistä.' : 'Enter a name for the option before adding it.')
      return
    }

    setAdminProductForm((prev) => ({
      ...prev,
      optionGroups: prev.optionGroups.map((group) =>
        group.id === groupId
          ? {
              ...group,
              values: [
                ...group.values,
                {
                  id: `value-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                  label,
                  detail: targetGroup.draftDetail.trim(),
                  price: targetGroup.draftPrice.trim(),
                },
              ],
              draftLabel: '',
              draftDetail: '',
              draftPrice: '',
            }
          : group,
      ),
    }))
    setAdminError('')
  }

  const updateAdminOptionValue = (groupId: string, valueId: string, patch: Partial<AdminOptionValueForm>) => {
    setAdminProductForm((prev) => ({
      ...prev,
      optionGroups: prev.optionGroups.map((group) =>
        group.id === groupId
          ? {
              ...group,
              values: group.values.map((value) => (value.id === valueId ? { ...value, ...patch } : value)),
            }
          : group,
      ),
    }))
  }

  const removeAdminOptionValue = (groupId: string, valueId: string) => {
    setAdminProductForm((prev) => ({
      ...prev,
      optionGroups: prev.optionGroups.map((group) =>
        group.id === groupId
          ? { ...group, values: group.values.filter((value) => value.id !== valueId) }
          : group,
      ),
    }))
  }

  const handleAdminImageUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    if (files.length === 0) {
      return
    }
    files.forEach((file) => {
      const reader = new FileReader()
      reader.onload = () => {
        const result = reader.result
        if (typeof result === 'string') {
          setAdminProductForm((prev) => ({ ...prev, images: [...prev.images, result] }))
        }
      }
      reader.readAsDataURL(file)
    })
    event.target.value = ''
  }

  const editProductFromAdmin = (product: Product) => {
    const generatedTitle = buildSeoTitle(product.name, product.category, 'fi')
    const generatedDescription = buildMetaDescription(
      product.name,
      product.description,
      categoryMap[product.category]?.nameFi ?? product.category,
      'fi',
    )
    const generatedKeywords = buildSearchKeywords(product.name, categoryMap[product.category]?.nameFi ?? product.category, product.sku).join(', ')

    const nextForm: AdminProductForm = {
      id: product.id,
      name: product.name,
      sku: product.sku,
      category: product.category,
      price: String(getRegularProductPrice(product)),
      priceUnit: product.priceUnit,
      unitNote: product.unitNote ?? '',
      stock: String(product.stock),
      images: product.images ?? [product.image],
      description: product.description,
      seoTitle: product.seoTitle ?? generatedTitle,
      metaDescription: product.metaDescription ?? generatedDescription,
      searchKeywords: (product.searchKeywords ?? []).join(', ') || generatedKeywords,
      featured: Boolean(product.featured),
      featuredRank: product.featured ? String(product.featuredRank ?? 0) : '',
      optionGroups: formatAdminOptionGroups(product.optionGroups),
    }

    adminOriginalProductFormRef.current = nextForm
    setAdminProductForm(nextForm)
    setAdminNewOptionGroupName('')
    setAdminImageUrl('')
    setAdminSeoTouched(Boolean(product.seoTitle && product.seoTitle !== generatedTitle))
    setAdminMetaTouched(Boolean(product.metaDescription && product.metaDescription !== generatedDescription))
    setAdminKeywordsTouched(Boolean(product.searchKeywords?.length && product.searchKeywords.join(', ') !== generatedKeywords))
  }

  const deleteProductFromAdmin = async (productId: string) => {
    try {
      const response = await adminFetch(`/api/admin/products/${productId}`, {
        method: 'DELETE',
      })
      const result = (await response.json()) as { catalog?: CatalogPayload; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok || !result.catalog) {
        setAdminError(result.message ?? (lang === 'fi' ? 'Tuotteen poisto epäonnistui.' : 'Failed to delete product.'))
        return
      }
      syncCatalogState(result.catalog)
      setAdminError('')
    } catch {
      setAdminError(lang === 'fi' ? 'Tuotteen poisto epäonnistui.' : 'Failed to delete product.')
      return
    }
    setCart((prev) => {
      return Object.fromEntries(Object.entries(prev).filter(([, item]) => item.productId !== productId))
    })
    if (selectedProduct?.id === productId) {
      syncProductInUrl(null)
    }
    if (adminProductForm.id === productId) {
      resetAdminForm()
    }
  }

  const addCategory = async () => {
    const nameFi = adminCategoryName.trim()
    const nameEn = adminCategoryNameEn.trim() || nameFi
    if (!nameFi) {
      setAdminError(lang === 'fi' ? 'Anna kategorian nimi.' : 'Enter a category name.')
      return
    }
    const normalizedNameFi = nameFi.toLocaleLowerCase('fi')
    const normalizedNameEn = nameEn.toLocaleLowerCase('en')
    if (categories.some((item) => item.nameFi.toLocaleLowerCase('fi') === normalizedNameFi || item.nameEn.toLocaleLowerCase('en') === normalizedNameEn)) {
      setAdminError(lang === 'fi' ? 'Kategoria on jo olemassa.' : 'Category already exists.')
      return
    }
    try {
      const response = await adminFetch('/api/admin/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ nameFi, nameEn, parentId: adminCategoryParentId }),
      })
      const result = (await response.json()) as { catalog?: CatalogPayload; category?: CategoryDef; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok || !result.catalog) {
        setAdminError(result.message ?? (lang === 'fi' ? 'Kategorian lisäys epäonnistui.' : 'Failed to add category.'))
        return
      }
      syncCatalogState(result.catalog)
      if (result.category) {
        setAdminProductForm((prev) => ({ ...prev, category: result.category?.id ?? prev.category }))
      }
      setAdminCategoryName('')
      setAdminCategoryNameEn('')
      setAdminCategoryParentId('')
      setAdminError('')
    } catch {
      setAdminError(lang === 'fi' ? 'Kategorian lisäys epäonnistui.' : 'Failed to add category.')
    }
  }

  const deleteCategory = async (categoryId: string) => {
    if (categoryId === 'muut') {
      setAdminError(lang === 'fi' ? 'Muut-kategoriaa ei voi poistaa.' : 'The fallback category cannot be deleted.')
      return
    }
    try {
      const response = await adminFetch(`/api/admin/categories/${encodeURIComponent(categoryId)}`, {
        method: 'DELETE',
      })
      const result = (await response.json()) as { catalog?: CatalogPayload; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok || !result.catalog) {
        setAdminError(result.message ?? (lang === 'fi' ? 'Kategorian poisto epäonnistui.' : 'Failed to delete category.'))
        return
      }
      syncCatalogState(result.catalog)
      if (activeCategory === categoryId) {
        setActiveCategory('all')
      }
      setAdminError('')
    } catch {
      setAdminError(lang === 'fi' ? 'Kategorian poisto epäonnistui.' : 'Failed to delete category.')
    }
  }

  const moveCategory = async (categoryId: string, direction: -1 | 1) => {
    const category = categoryMap[categoryId]
    if (!category) {
      return
    }

    const siblings = categories.filter((item) => (item.parentId ?? '') === (category.parentId ?? ''))
    const currentIndex = siblings.findIndex((item) => item.id === categoryId)
    const nextIndex = currentIndex + direction

    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= siblings.length) {
      return
    }

    const nextOrder = categories.map((item) => item.id)
    const currentOrderIndex = nextOrder.indexOf(siblings[currentIndex].id)
    const nextOrderIndex = nextOrder.indexOf(siblings[nextIndex].id)
    ;[nextOrder[currentOrderIndex], nextOrder[nextOrderIndex]] = [nextOrder[nextOrderIndex], nextOrder[currentOrderIndex]]

    try {
      const response = await adminFetch('/api/admin/categories/reorder', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ order: nextOrder }),
      })
      const result = (await response.json()) as { catalog?: CatalogPayload; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok || !result.catalog) {
        setAdminError(result.message ?? (lang === 'fi' ? 'Kategorian järjestyksen päivitys epäonnistui.' : 'Failed to update category order.'))
        return
      }
      syncCatalogState(result.catalog)
      setAdminError('')
    } catch {
      setAdminError(lang === 'fi' ? 'Kategorian järjestyksen päivitys epäonnistui.' : 'Failed to update category order.')
    }
  }

  const updateCategoryDraft = (categoryId: string, patch: Partial<AdminCategoryDraft>) => {
    setAdminCategoryDrafts((prev) => ({
      ...prev,
      [categoryId]: {
        nameFi: prev[categoryId]?.nameFi ?? categoryMap[categoryId]?.nameFi ?? '',
        nameEn: prev[categoryId]?.nameEn ?? categoryMap[categoryId]?.nameEn ?? '',
        parentId: prev[categoryId]?.parentId ?? categoryMap[categoryId]?.parentId ?? '',
        ...patch,
      },
    }))
  }

  const saveCategoryNames = async (categoryId: string) => {
    const draft = adminCategoryDrafts[categoryId]
    const nameFi = draft?.nameFi?.trim() ?? ''
    const nameEn = draft?.nameEn?.trim() ?? ''
    const parentId = draft?.parentId?.trim() ?? ''

    if (!nameFi || !nameEn) {
      setAdminError(lang === 'fi' ? 'Täytä kategorian nimi molemmilla kielillä.' : 'Fill category names in both languages.')
      return
    }

    try {
      const response = await adminFetch(`/api/admin/categories/${categoryId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nameFi, nameEn, parentId }),
      })
      const result = (await response.json()) as { catalog?: CatalogPayload; message?: string }
      if (response.status === 401) {
        handleAdminUnauthorized()
        return
      }
      if (!response.ok || !result.catalog) {
        setAdminError(result.message ?? (lang === 'fi' ? 'Kategorian päivitys epäonnistui.' : 'Failed to update category.'))
        return
      }
      syncCatalogState(result.catalog)
      setAdminError('')
    } catch {
      setAdminError(lang === 'fi' ? 'Kategorian päivitys epäonnistui.' : 'Failed to update category.')
    }
  }

  const adminFilteredProducts = useMemo(() => {
    const q = adminQuery.trim().toLowerCase()
    return productCatalog.filter((item) => {
      const categoryTerms = categoryMap[item.category]
        ? `${categoryMap[item.category].nameFi} ${categoryMap[item.category].nameEn}`
        : item.category
      return q === '' ? true : `${item.name} ${item.sku} ${item.category} ${categoryTerms}`.toLowerCase().includes(q)
    }).sort(compareFeaturedPriority)
  }, [adminQuery, categoryMap, productCatalog])

  const adminPages = Math.max(1, Math.ceil(adminFilteredProducts.length / pageSize))
  const safeAdminPage = Math.min(adminPage, adminPages)
  const adminPageItems = adminFilteredProducts.slice((safeAdminPage - 1) * pageSize, safeAdminPage * pageSize)
  const pendingAdminCustomersCount = adminCustomers.filter((customer) => customer.approvalStatus === 'pending').length
  const activeAdminOrders = adminOrders.filter((order) => !order.archivedAt)
  const acceptedAdminOrders = activeAdminOrders.filter(isAcceptedOrderPayment)
  const interruptedAdminOrders = activeAdminOrders.filter((order) => !isAcceptedOrderPayment(order))
  const archivedAdminOrders = adminOrders.filter((order) => Boolean(order.archivedAt))
  const customerDisplayName = getDisplayName(customerProfile)
  const renderOrderSuccessCard = () => (
    <div className="order-success-shell">
      <div className="order-confetti" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className="success order-success">
        <div className="order-success-check" aria-hidden="true">{'\u2713'}</div>
        <span className={`payment-status-pill ${checkoutSuccess?.paymentStatus === 'paid' ? 'success' : 'warning'}`}>
          {checkoutSuccess?.paymentStatus === 'paid'
            ? (lang === 'fi' ? 'Maksettu' : 'Paid')
            : (lang === 'fi' ? 'Lasku' : 'Invoice')}
        </span>
        <h3>{checkoutSuccess?.paymentStatus === 'paid' ? (lang === 'fi' ? 'Maksu vastaanotettu' : 'Payment received') : (lang === 'fi' ? 'Tilaus vastaanotettu' : 'Order received')}</h3>
        <p>
          {paymentReturnMessage
            || (checkoutSuccess?.paymentStatus === 'paid'
              ? (lang === 'fi' ? 'Korttimaksu onnistui ja tilausvahvistus on lähetetty sähköpostiin.' : 'Your card payment succeeded and the confirmation email has been sent.')
              : t.checkoutSuccess)}
        </p>
        {lastOrderId && <p className="order-id">{lang === 'fi' ? 'Tilausnumero' : 'Order ID'}: <strong>{lastOrderId}</strong></p>}
        <div className="order-success-actions">
          <button className="primary" type="button" onClick={goHome}>
            {lang === 'fi' ? 'Takaisin etusivulle' : 'Back to home'}
          </button>
          <button className="ghost" type="button" onClick={() => goToSection('products')}>
            {lang === 'fi' ? 'Jatka ostoksia' : 'Continue shopping'}
          </button>
        </div>
      </div>
    </div>
  )
  const currentStorePath = typeof window === 'undefined' ? '/' : `${window.location.pathname}${window.location.search}`
  const headerAuthNextPath = routeState.type === 'cart' || routeState.type === 'checkout' ? '/kassa' : currentStorePath
  const cartSuggestions = featuredHomeProducts.filter((item) => !cartItems.some((cartItem) => cartItem.product.id === item.id)).slice(0, 4)
  const utilityHighlights = (
    <section className="section utility-highlights-section" aria-label={lang === 'fi' ? 'Palvelun hyödyt' : 'Store benefits'}>
      <div className="top-highlights top-highlights-home">
        <div className="top-highlight-card">
          <span className="top-highlight-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 17h4V5H2v12h3" />
              <path d="M14 8h4l4 4v5h-3" />
              <circle cx="7.5" cy="17.5" r="2.5" />
              <circle cx="17.5" cy="17.5" r="2.5" />
            </svg>
          </span>
          <div className="top-highlight-copy">
            <strong>{lang === 'fi' ? 'Nopea toimitus' : 'Fast delivery'}</strong>
            <span>{lang === 'fi' ? 'Jopa samana päivänä' : 'Even on the same day'}</span>
          </div>
        </div>
        <div className="top-highlight-card">
          <span className="top-highlight-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 12V5a1 1 0 0 0-1-1h-7L4 12l8 8 8-8Z" />
              <circle cx="15.5" cy="8.5" r="1.5" />
            </svg>
          </span>
          <div className="top-highlight-copy">
            <strong>{lang === 'fi' ? 'Markkinan edullisimmat hinnat' : 'The lowest prices on the market'}</strong>
            <span>{lang === 'fi' ? 'Yrityksille suunniteltu valikoima' : 'A range built for businesses'}</span>
          </div>
        </div>
        <div className="top-highlight-card">
          <span className="top-highlight-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="M3 10h18" />
              <path d="M7 15h3" />
            </svg>
          </span>
          <div className="top-highlight-copy">
            <strong>{lang === 'fi' ? 'Lasku tai kortti' : 'Invoice or card'}</strong>
            <span>{lang === 'fi' ? 'Yritysasiakkaille sujuva kassa' : 'Smooth checkout for business customers'}</span>
          </div>
        </div>
      </div>
    </section>
  )
  const categoryCardCount = categoriesForFilters.length + 1
  const categoryColumnCount = categoryCardCount <= 7 ? categoryCardCount : Math.ceil(categoryCardCount / 2)
  const categoryMenuStyle = { '--category-columns': String(Math.min(7, categoryColumnCount)) } as CSSProperties
  const categoryMenu = (
    <div className="category-menu">
      <div className="category-menu-head">
        <h2>{lang === 'fi' ? 'Tuotekategoriat' : 'Product categories'}</h2>
        <span>{lang === 'fi' ? 'Valitse kategoria' : 'Choose a category'}</span>
      </div>
      <nav className="category-grid" style={categoryMenuStyle} aria-label={lang === 'fi' ? 'Tuotekategoriat' : 'Product categories'}>
        <a className={`category-card ${activeCategory === 'all' ? 'active' : ''}`} href="/" onClick={(event) => { event.preventDefault(); selectCategory('all') }}>
          <strong>{lang === 'fi' ? 'Kaikki tuotteet' : 'All products'}</strong>
        </a>
        {categoriesForFilters.map((item) => (
          <a
            key={item.id}
            className={`category-card ${(lang === 'fi' ? item.nameFi : item.nameEn).length > 14 ? 'long-label' : ''} ${activeMainCategory?.id === item.id ? 'active' : ''}`}
            href={getCategoryHref(item)}
            onClick={(event) => { event.preventDefault(); selectCategory(item.id) }}
          >
            <strong>{lang === 'fi' ? item.nameFi : item.nameEn}</strong>
          </a>
        ))}
      </nav>
    </div>
  )
  const useStickyFooterLayout =
    routeState.type === 'auth'
    || routeState.type === 'cart'
    || routeState.type === 'checkout'
    || routeState.type === 'paytrail-return'

  return (
    <div className={`page ${useStickyFooterLayout ? 'page-sticky-footer' : ''}`}>
      <header className="top">
        <a
          className="brand"
          href="/"
          aria-label="Suomen Paperitukku etusivu"
          onClick={(event) => {
            event.preventDefault()
            goHome()
          }}
        >
          <img src={brandLogo} alt="Suomen Paperitukku logo" loading="eager" fetchPriority="high" />
        </a>
        <nav className="nav" aria-label={lang === 'fi' ? 'Päänavigaatio' : 'Main navigation'}>
          <a
            className="nav-button"
            href="/#categories"
            onClick={(event) => {
              event.preventDefault()
              goToSection('categories')
            }}
          >
            {t.nav[0]}
          </a>
          <a
            className="nav-button"
            href="/#products"
            onClick={(event) => {
              event.preventDefault()
              goToSection('products')
            }}
          >
            {t.nav[1]}
          </a>
          {!isAdminPage && (
            <a
              className="nav-button header-contact-link"
              href="/#contact"
              onClick={(event) => {
                event.preventDefault()
                goToContact()
              }}
            >
              {lang === 'fi' ? 'Yhteystiedot' : 'Contact details'}
            </a>
          )}
        </nav>
        <div className="top-right">
          {!isAdminPage && (
            <div className="top-highlights" aria-label={lang === 'fi' ? 'Yhteys- ja toimitustiedot' : 'Contact and delivery details'}>
            <div className="top-highlight-card">
              <span className="top-highlight-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.86 19.86 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.86 19.86 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.9.33 1.77.61 2.61a2 2 0 0 1-.45 2.11L8 9.91a16 16 0 0 0 6.09 6.09l1.47-1.27a2 2 0 0 1 2.11-.45c.84.28 1.71.49 2.61.61A2 2 0 0 1 22 16.92Z" />
                  </svg>
                </span>
                <div className="top-highlight-copy">
                  <strong>{lang === 'fi' ? 'Puhelin' : 'Phone'}</strong>
                  <span>{t.footer.phone}</span>
                </div>
              </div>
              <div className="top-highlight-card">
                <span className="top-highlight-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10 17h4V5H2v12h3" />
                    <path d="M14 8h4l4 4v5h-3" />
                    <circle cx="7.5" cy="17.5" r="2.5" />
                    <circle cx="17.5" cy="17.5" r="2.5" />
                  </svg>
                </span>
                <div className="top-highlight-copy">
                  <strong>{lang === 'fi' ? 'Ilmainen toimitus' : 'Free delivery'}</strong>
                  <span>{lang === 'fi' ? `vähintään ${activeFreeShippingThreshold} € tilauksille` : `for orders of at least ${activeFreeShippingThreshold} €`}</span>
                </div>
              </div>
              <div className="top-highlight-card">
                <span className="top-highlight-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="M3 10h18" />
                    <path d="M7 15h3" />
                  </svg>
                </span>
                <div className="top-highlight-copy">
                  <strong>{lang === 'fi' ? 'Maksu laskulla' : 'Pay by invoice'}</strong>
                </div>
              </div>
            </div>
          )}
          <div className="actions">
            {!isAdminPage && (
              <>
                <div className="top-search">
                  <span className="search-icon">{lang === 'fi' ? 'Haku' : 'Search'}</span>
                  <input value={productQuery} onChange={(event) => handleTopSearch(event.target.value)} placeholder={t.search} />
                </div>
                <div className="auth-links" aria-label={lang === 'fi' ? 'Asiakastili' : 'Customer account'}>
                  {customerSessionLoading ? (
                    <span className="muted small">{lang === 'fi' ? 'Tarkistetaan tiliä...' : 'Checking account...'}</span>
                  ) : customerProfile ? (
                    <>
                      <button className="auth-link-button" type="button" onClick={() => navigateTo('/tili')}>
                        <span>{lang === 'fi' ? 'Yritystili' : 'Account'}</span>
                        <strong>{customerDisplayName || customerProfile.companyName}</strong>
                      </button>
                      <button className="ghost small" type="button" onClick={handleCustomerLogout}>
                        {lang === 'fi' ? 'Kirjaudu ulos' : 'Log out'}
                      </button>
                    </>
                  ) : (
                    <>
                      <a
                        href={buildAuthHref('login', headerAuthNextPath)}
                        onClick={(event) => {
                          event.preventDefault()
                          goToAuth('login', headerAuthNextPath)
                        }}
                      >
                        {lang === 'fi' ? 'Kirjaudu' : 'Sign in'}
                      </a>
                      <span>/</span>
                      <a
                        href={buildAuthHref('register', headerAuthNextPath)}
                        onClick={(event) => {
                          event.preventDefault()
                          goToAuth('register', headerAuthNextPath)
                        }}
                      >
                        {lang === 'fi' ? 'Rekisteröidy' : 'Register'}
                      </a>
                    </>
                  )}
                </div>
                <div className="quick-actions">
                  <div className="mobile-utility-actions" aria-label="Pikatoiminnot">
                    <button
                      className="ghost mobile-icon-button"
                      type="button"
                      aria-label={customerProfile ? 'Avaa yritystili' : 'Kirjaudu'}
                      onClick={() => {
                        if (customerProfile) {
                          navigateTo('/tili')
                          return
                        }
                        goToAuth('login', headerAuthNextPath)
                      }}
                    >
                      <img className="mobile-icon-image" src={accountCircleIcon} alt="" aria-hidden="true" />
                    </button>
                    <button
                      className="ghost mobile-icon-button mobile-cart-button"
                      type="button"
                      aria-label={`Avaa ostoskori, ${totalItems} tuotetta`}
                      onClick={goToCart}
                    >
                      <img className="mobile-icon-image" src={cartCircleIcon} alt="" aria-hidden="true" />
                      {totalItems > 0 && <span className="mobile-cart-badge">{totalItems}</span>}
                    </button>
                  </div>
                  <button className={`ghost cart-pill ${totalItems > 0 ? 'has-items' : ''}`} type="button" onClick={goToCart}>
                    <span>{t.cartTitle}: {totalItems}</span>
                    {totalItems > 0 && <strong>{formatPrice(subtotal, lang)} €</strong>}
                  </button>
                </div>
              </>
            )}
            {isAdminPage && (
              <button className="ghost" onClick={() => goToSection('products')}>
                {lang === 'fi' ? 'Takaisin kauppaan' : 'Back to store'}
              </button>
            )}
          </div>
        </div>
      </header>

      {!isAdminPage && cartToast && (
        <div className="cart-toast" role="status" aria-live="polite">
          <div className="cart-toast-head">
            <strong>
              {cartToast.quantity} {cartToast.quantity === 1 ? t.cartAddedSingle : t.cartAddedMulti}
            </strong>
            <button className="ghost tiny" type="button" onClick={() => setCartToast(null)}>
              x
            </button>
          </div>
          <div className="cart-toast-body">
            <img src={cartToast.image} alt={cartToast.productName} />
            <div>
              <span className="muted small">{cartToast.quantity}x</span>
              <strong>{cartToast.productName}</strong>
              {cartToast.selectedOptionsText && <span className="muted small">{cartToast.selectedOptionsText}</span>}
              <span>{formatPrice(cartToast.linePrice, lang)} €</span>
            </div>
          </div>
        </div>
      )}

      {!isAdminPage && shippingBenefitBanner && totalItems > 0 && routeState.type !== 'checkout' && routeState.type !== 'paytrail-return' && (
        <div className="free-shipping-banner" role="status" aria-live="polite">
          <span className="free-shipping-banner-icon">✓</span>
          <span>{shippingBenefitBanner.message}</span>
        </div>
      )}

      <main>
        {isAdminPage ? (
          <section className="section admin-page">
            <div className="admin-page-head">
              <h1>{t.adminTitle}</h1>
              <p className="muted">
                {lang === 'fi'
                  ? 'Kirjaudu sisään'
                  : 'Sign in to the management panel.'}
              </p>
            </div>
            {!adminAuthed ? (
              <div className="admin-login-page">
                <div className="admin-login">
                  {adminSessionLoading ? (
                    <span className="muted small">{lang === 'fi' ? 'Tarkistetaan kirjautumista...' : 'Checking your session...'}</span>
                  ) : (
                    <>
                      <input
                        placeholder={t.adminLogin.user}
                        value={adminUser}
                        onChange={(event) => setAdminUser(event.target.value)}
                      />
                      <input
                        placeholder={t.adminLogin.pass}
                        type="password"
                        value={adminPass}
                        onChange={(event) => setAdminPass(event.target.value)}
                      />
                      {adminError && <div className="error">{adminError}</div>}
                      <button className="primary" type="button" onClick={handleAdminLogin}>
                        {t.adminLogin.login}
                      </button>
                      {t.adminLogin.hint ? <span className="muted small">{t.adminLogin.hint}</span> : null}
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="admin-panel admin-page-panel">
                <form className="admin-form admin-form-wide" onSubmit={(event) => event.preventDefault()}>
                  <input
                    placeholder={t.adminForm.name}
                    value={adminProductForm.name}
                    onChange={(event) => setAdminProductForm((prev) => ({ ...prev, name: event.target.value }))}
                  />
                  <div className="admin-form-row">
                    <input
                      placeholder="SKU"
                      value={adminProductForm.sku}
                      onChange={(event) => setAdminProductForm((prev) => ({ ...prev, sku: event.target.value }))}
                    />
                    <input
                      placeholder={t.adminForm.stock}
                      type="number"
                      min={0}
                      value={adminProductForm.stock}
                      onChange={(event) => setAdminProductForm((prev) => ({ ...prev, stock: event.target.value }))}
                    />
                  </div>
                  <div className="admin-form-row">
                    <select
                      value={adminProductForm.category}
                      onChange={(event) => setAdminProductForm((prev) => ({ ...prev, category: event.target.value }))}
                    >
                      <option value="">{lang === 'fi' ? 'Valitse kategoria' : 'Select category'}</option>
                      {adminCategoriesForDisplay.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.parentId ? '-- ' : ''}{lang === 'fi' ? category.nameFi : category.nameEn}
                        </option>
                      ))}
                    </select>
                    <div className="admin-category-row">
                      <input
                        placeholder={lang === 'fi' ? 'Uusi kategoria (FI)' : 'New category (FI)'}
                        value={adminCategoryName}
                        onChange={(event) => setAdminCategoryName(event.target.value)}
                      />
                      <input
                        placeholder={lang === 'fi' ? 'Kategorian nimi (EN)' : 'Category name (EN)'}
                        value={adminCategoryNameEn}
                        onChange={(event) => setAdminCategoryNameEn(event.target.value)}
                      />
                      <select value={adminCategoryParentId} onChange={(event) => setAdminCategoryParentId(event.target.value)}>
                        <option value="">{lang === 'fi' ? 'Pääkategoria' : 'Main category'}</option>
                        {categoriesForFilters.map((category) => (
                          <option key={category.id} value={category.id}>
                            {lang === 'fi' ? category.nameFi : category.nameEn}
                          </option>
                        ))}
                      </select>
                      <button className="ghost tiny" type="button" onClick={addCategory}>
                        {lang === 'fi' ? 'Lisää' : 'Add'}
                      </button>
                    </div>
                  </div>
                  <div className="admin-form-row">
                    <input
                      placeholder={t.adminForm.price}
                      type="number"
                      min={0}
                      step="0.01"
                      value={adminProductForm.price}
                      onChange={(event) => setAdminProductForm((prev) => ({ ...prev, price: event.target.value }))}
                    />
                    <input
                      placeholder={lang === 'fi' ? 'Hintayksikkö' : 'Price unit'}
                      value={adminProductForm.priceUnit}
                      onChange={(event) => setAdminProductForm((prev) => ({ ...prev, priceUnit: event.target.value }))}
                    />
                  </div>
                  <div className="admin-form-row admin-priority-row">
                    <label className="admin-check">
                      <input
                        type="checkbox"
                        checked={adminProductForm.featured}
                        onChange={(event) =>
                          setAdminProductForm((prev) => ({
                            ...prev,
                            featured: event.target.checked,
                            featuredRank: event.target.checked ? (prev.featuredRank || '1') : '',
                          }))
                        }
                      />
                      <span>{lang === 'fi' ? 'Nosta suosituksi etusivulle' : 'Show in featured section'}</span>
                    </label>
                    <input
                      placeholder={lang === 'fi' ? 'Järjestys (1 = ensimmäinen)' : 'Order (1 = first)'}
                      type="number"
                      min={1}
                      value={adminProductForm.featuredRank}
                      disabled={!adminProductForm.featured}
                      onChange={(event) => setAdminProductForm((prev) => ({ ...prev, featuredRank: event.target.value }))}
                    />
                  </div>
                  <input
                    placeholder={lang === 'fi' ? 'Yksikköhuomio (valinnainen)' : 'Unit note (optional)'}
                    value={adminProductForm.unitNote}
                    onChange={(event) => setAdminProductForm((prev) => ({ ...prev, unitNote: event.target.value }))}
                  />
                  <div className="admin-image-row">
                    <input
                      placeholder={lang === 'fi' ? 'Kuvan URL (valinnainen)' : 'Image URL (optional)'}
                      value={adminImageUrl}
                      onChange={(event) => setAdminImageUrl(event.target.value)}
                    />
                    <button className="ghost tiny" type="button" onClick={addAdminImageFromUrl}>
                      {lang === 'fi' ? 'Lisää kuva' : 'Add image'}
                    </button>
                  </div>
                  <input type="file" accept="image/*" multiple onChange={handleAdminImageUpload} />
                  {adminProductForm.images.length > 0 && (
                    <div className="admin-image-grid">
                      {adminProductForm.images.map((image, index) => (
                        <div key={`${image}-${index}`} className="admin-image-item">
                          <img className="admin-image-preview" src={image} alt={`Product preview ${index + 1}`} />
                          <button className="ghost tiny danger" type="button" onClick={() => removeAdminImage(index)}>
                            {lang === 'fi' ? 'Poista' : 'Remove'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <textarea
                    rows={2}
                    placeholder={lang === 'fi' ? 'Kuvaus' : 'Description'}
                    value={adminProductForm.description}
                    onChange={(event) => setAdminProductForm((prev) => ({ ...prev, description: event.target.value }))}
                  />
                  <div className="admin-options-box">
                    <div className="admin-options-head">
                      <strong>{lang === 'fi' ? 'Tuotevalinnat' : 'Product options'}</strong>
                      <div className="admin-option-create">
                        <input
                          placeholder={lang === 'fi' ? 'Uuden valikon nimi, esim. Yksikkö tai Väri' : 'New menu name, e.g. Unit or Color'}
                          value={adminNewOptionGroupName}
                          onChange={(event) => setAdminNewOptionGroupName(event.target.value)}
                        />
                        <button className="ghost tiny" type="button" onClick={addAdminOptionGroup}>
                          {lang === 'fi' ? 'Luo valikko' : 'Create menu'}
                        </button>
                      </div>
                    </div>
                    {adminProductForm.optionGroups.length === 0 ? (
                      <div className="admin-option-default-preview">
                        <p className="muted small">
                          {lang === 'fi'
                            ? 'Jos et lisää omaa valikkoa, tuote näyttää automaattisesti yhden oletusrivin.'
                            : 'If you do not add a custom menu, the product will use one default row automatically.'}
                        </p>
                        <div className="admin-option-preview-table">
                          <div className="admin-option-preview-head">
                            <span>{lang === 'fi' ? 'Yksikkö' : 'Unit'}</span>
                            <span>{lang === 'fi' ? 'Määrä' : 'Qty'}</span>
                          </div>
                          <div className="admin-option-preview-row">
                            <span>{extractUnitLabel(adminProductForm.priceUnit || (lang === 'fi' ? '€ / kpl' : '€ / pc'), lang)}</span>
                            <span>1</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="admin-options-list">
                        {adminProductForm.optionGroups.map((group) => (
                          <div key={group.id} className="admin-option-group">
                            <div className="admin-option-group-head">
                              <div className="admin-option-group-title">
                                <strong>{lang === 'fi' ? 'Valikko' : 'Menu'}</strong>
                                <span className="muted small">
                                  {lang === 'fi' ? 'Esim. Yksikkö, Väri tai Koko' : 'For example Unit, Color, or Size'}
                                </span>
                              </div>
                              <input
                                placeholder={lang === 'fi' ? 'Valikon nimi, esim. Yksikkö tai Väri' : 'Menu name, e.g. Unit or Color'}
                                value={group.name}
                                onChange={(event) => updateAdminOptionGroup(group.id, { name: event.target.value })}
                              />
                              <button className="ghost tiny danger" type="button" onClick={() => removeAdminOptionGroup(group.id)}>
                                {lang === 'fi' ? 'Poista valikko' : 'Remove menu'}
                              </button>
                            </div>
                            <div className="admin-option-values">
                              <div className="admin-option-value-head">
                                <span>{lang === 'fi' ? 'Valinta' : 'Choice'}</span>
                                <span>{lang === 'fi' ? 'Määrä / lisätieto' : 'Qty / detail'}</span>
                                <span>{lang === 'fi' ? 'Hinta' : 'Price'}</span>
                                <span aria-hidden="true" />
                              </div>
                              {group.values.length === 0 && (
                                <p className="muted small admin-option-empty">
                                  {lang === 'fi' ? 'Tälle valikolle ei ole vielä rivejä. Lisää ensimmäinen vaihtoehto alta.' : 'This menu has no rows yet. Add the first option below.'}
                                </p>
                              )}
                              {group.values.map((value) => (
                                <div key={value.id} className="admin-option-value-row">
                                  <input
                                    placeholder={lang === 'fi' ? 'Valinta, esim. Lava' : 'Choice, e.g. Pallet'}
                                    value={value.label}
                                    onChange={(event) => updateAdminOptionValue(group.id, value.id, { label: event.target.value })}
                                  />
                                  <input
                                    placeholder={lang === 'fi' ? 'Määrä / lisätieto, esim. 100 kpl' : 'Qty / detail, e.g. 100 pcs'}
                                    value={value.detail}
                                    onChange={(event) => updateAdminOptionValue(group.id, value.id, { detail: event.target.value })}
                                  />
                                  <input
                                    placeholder={lang === 'fi' ? 'Hinta tälle valinnalle' : 'Price for this choice'}
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    value={value.price}
                                    onChange={(event) => updateAdminOptionValue(group.id, value.id, { price: event.target.value })}
                                  />
                                  <button className="ghost tiny danger" type="button" onClick={() => removeAdminOptionValue(group.id, value.id)}>
                                    {lang === 'fi' ? 'Poista' : 'Remove'}
                                  </button>
                                </div>
                              ))}
                              <div className="admin-option-add-row">
                                <input
                                  placeholder={lang === 'fi' ? 'Valinta, esim. Lava' : 'Choice, e.g. Pallet'}
                                  value={group.draftLabel}
                                  onChange={(event) => updateAdminOptionGroup(group.id, { draftLabel: event.target.value })}
                                />
                                <input
                                  placeholder={lang === 'fi' ? 'Määrä / lisätieto, esim. 100 kpl' : 'Qty / detail, e.g. 100 pcs'}
                                  value={group.draftDetail}
                                  onChange={(event) => updateAdminOptionGroup(group.id, { draftDetail: event.target.value })}
                                />
                                <input
                                  placeholder={lang === 'fi' ? 'Hinta tälle valinnalle' : 'Price for this choice'}
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  value={group.draftPrice}
                                  onChange={(event) => updateAdminOptionGroup(group.id, { draftPrice: event.target.value })}
                                />
                                <button className="primary tiny" type="button" onClick={() => addAdminOptionValue(group.id)}>
                                  {lang === 'fi' ? 'Hyväksy rivi' : 'Add row'}
                                </button>
                              </div>
                            </div>
                            <div className="admin-option-tools">
                              <span className="muted small">
                                {lang === 'fi'
                                  ? 'Kirjoita uusi rivi ja paina Hyväksy rivi. Jos hinnan antaa, se vaihtaa tuotesivun hinnan, korin ja tilauksen hinnan.'
                                  : 'Write the row and click Add row. If a price is set, it will control the product page, cart, and order price.'}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  
<div className="admin-seo-box">
                    <div className="admin-seo-head">
                      <strong>{lang === 'fi' ? 'SEO' : 'SEO'}</strong>
                      <div className="admin-seo-tools">
                        <span className="muted small">
                          {lang === 'fi' ? 'Täyttyy automaattisesti, mutta on muokattavissa.' : 'Filled automatically, but editable.'}
                        </span>
                        <button
                          className="ghost tiny"
                          type="button"
                          onClick={() => {
                            setAdminSeoTouched(false)
                            setAdminMetaTouched(false)
                            setAdminKeywordsTouched(false)
                            setAdminProductForm((prev) => ({
                              ...prev,
                              seoTitle: generatedAdminSeoTitle,
                              metaDescription: generatedAdminMetaDescription,
                              searchKeywords: generatedAdminKeywords,
                            }))
                          }}
                        >
                          {lang === 'fi' ? 'Palauta automaattinen' : 'Reset automatic'}
                        </button>
                      </div>
                    </div>
                    <input
                      placeholder={lang === 'fi' ? 'SEO-otsikko' : 'SEO title'}
                      value={adminProductForm.seoTitle}
                      onChange={(event) => {
                        setAdminSeoTouched(true)
                        setAdminProductForm((prev) => ({ ...prev, seoTitle: event.target.value }))
                      }}
                    />
                    <textarea
                      rows={3}
                      placeholder={lang === 'fi' ? 'Meta description' : 'Meta description'}
                      value={adminProductForm.metaDescription}
                      onChange={(event) => {
                        setAdminMetaTouched(true)
                        setAdminProductForm((prev) => ({ ...prev, metaDescription: event.target.value }))
                      }}
                    />
                    <textarea
                      rows={2}
                      placeholder={lang === 'fi' ? 'Hakutermit, erottele pilkulla' : 'Search keywords, comma separated'}
                      value={adminProductForm.searchKeywords}
                      onChange={(event) => {
                        setAdminKeywordsTouched(true)
                        setAdminProductForm((prev) => ({ ...prev, searchKeywords: event.target.value }))
                      }}
                    />
                  </div>
                  {adminError && <div className="error">{adminError}</div>}
                  <div className="admin-actions">
                    <button className="primary" type="button" onClick={saveAdminProduct} disabled={adminProductSaving}>
                      {adminProductForm.id ? (lang === 'fi' ? 'Päivitä tuote' : 'Update product') : (lang === 'fi' ? 'Lisää tuote' : 'Add product')}
                    </button>
                    {adminProductForm.id && (
                      <button className="ghost" type="button" onClick={resetAdminForm}>
                        {lang === 'fi' ? 'Peru muokkaus' : 'Cancel edit'}
                      </button>
                    )}
                    <button className="ghost" type="button" onClick={handleAdminLogout}>
                      {t.adminForm.logout}
                    </button>
                  </div>
                </form>

                <div className="admin-list">
                  <details className="admin-categories">
                    <summary className="admin-categories-toggle">
                      <span className="admin-categories-label-closed">
                        {lang === 'fi' ? 'Avaa kategoriat' : 'Show categories'} ({adminCategoriesForDisplay.length})
                      </span>
                      <span className="admin-categories-label-open">
                        {lang === 'fi' ? 'Piilota kategoriat' : 'Hide categories'} ({adminCategoriesForDisplay.length})
                      </span>
                    </summary>
                    <div className="admin-categories-list">
                    {adminCategoriesForDisplay.map((category) => (
                      <div key={category.id} className={`admin-category-chip ${category.parentId ? 'is-subcategory' : ''}`}>
                        <div className="admin-category-fields">
                          <input
                            className="filter-input"
                            value={adminCategoryDrafts[category.id]?.nameFi ?? category.nameFi}
                            onChange={(event) => updateCategoryDraft(category.id, { nameFi: event.target.value })}
                            placeholder={lang === 'fi' ? 'Kategorian nimi (FI)' : 'Category name (FI)'}
                          />
                          <input
                            className="filter-input"
                            value={adminCategoryDrafts[category.id]?.nameEn ?? category.nameEn}
                            onChange={(event) => updateCategoryDraft(category.id, { nameEn: event.target.value })}
                            placeholder={lang === 'fi' ? 'Kategorian nimi (EN)' : 'Category name (EN)'}
                          />
                          <select
                            className="filter-input"
                            value={adminCategoryDrafts[category.id]?.parentId ?? category.parentId ?? ''}
                            disabled={category.id === 'muut' || Boolean(categoryChildrenMap[category.id]?.length)}
                            onChange={(event) => updateCategoryDraft(category.id, { parentId: event.target.value })}
                            aria-label={lang === 'fi' ? 'Yläkategoria' : 'Parent category'}
                          >
                            <option value="">{lang === 'fi' ? 'Pääkategoria' : 'Main category'}</option>
                            {categoriesForFilters
                              .filter((parent) => parent.id !== category.id)
                              .map((parent) => (
                                <option key={parent.id} value={parent.id}>
                                  {lang === 'fi' ? parent.nameFi : parent.nameEn}
                                </option>
                              ))}
                          </select>
                        </div>
                        <div className="admin-category-actions">
                          <button className="ghost tiny" type="button" onClick={() => saveCategoryNames(category.id)}>
                            {lang === 'fi' ? 'Tallenna' : 'Save'}
                          </button>
                          <button className="ghost tiny" type="button" disabled={categorySiblingPositions[category.id]?.index === 0} onClick={() => moveCategory(category.id, -1)}>
                            {lang === 'fi' ? 'Ylös' : 'Up'}
                          </button>
                          <button className="ghost tiny" type="button" disabled={categorySiblingPositions[category.id]?.index === categorySiblingPositions[category.id]?.total - 1} onClick={() => moveCategory(category.id, 1)}>
                            {lang === 'fi' ? 'Alas' : 'Down'}
                          </button>
                          <button className="ghost tiny danger" type="button" disabled={category.id === 'muut' || Boolean(categoryChildrenMap[category.id]?.length)} onClick={() => deleteCategory(category.id)}>
                            {lang === 'fi' ? 'Poista' : 'Delete'}
                          </button>
                        </div>
                      </div>
                    ))}
                    </div>
                  </details>

                  <div className="admin-list-head">
                    <input
                      className="filter-input"
                      placeholder={lang === 'fi' ? 'Hae tuotteita...' : 'Search products...'}
                      value={adminQuery}
                      onChange={(event) => setAdminQuery(event.target.value)}
                    />
                    <div className="pagination">
                      <button className="ghost tiny" disabled={safeAdminPage === 1} onClick={() => setAdminPage((prev) => Math.max(1, prev - 1))}>
                        {'<'}
                      </button>
                      <button className="ghost tiny">{safeAdminPage}</button>
                      <button className="ghost tiny" disabled={safeAdminPage === adminPages} onClick={() => setAdminPage((prev) => Math.min(adminPages, prev + 1))}>
                        {'>'}
                      </button>
                    </div>
                  </div>
                  <div className="admin-table">
                    {adminPageItems.map((item) => (
                      <div key={item.id} className="admin-row">
                        <div className="admin-row-main">
                          <img className="admin-row-image" src={getProductImage(item)} alt={getProductAlt(item)} />
                          <div>
                            <strong>{item.name}</strong>
                            <p className="muted small">{item.sku} · {getCategoryLabel(item.category)}</p>
                            {item.featured && <p className="admin-featured-badge">{lang === 'fi' ? 'Suositeltu' : 'Featured'} #{item.featuredRank ?? 0}</p>}
                          </div>
                        </div>
                        <div className="admin-row-meta">
                          <span>{formatPrice(getRegularProductPrice(item), lang)} €</span>
                          <span>{lang === 'fi' ? 'Varasto' : 'Stock'}: {item.stock}</span>
                          <button className="ghost tiny" onClick={() => editProductFromAdmin(item)}>
                            {lang === 'fi' ? 'Muokkaa' : 'Edit'}
                          </button>
                          <button className="ghost tiny danger" onClick={() => deleteProductFromAdmin(item.id)}>
                            {lang === 'fi' ? 'Poista' : 'Delete'}
                          </button>
                        </div>
                      </div>
                    ))}
                    {adminPageItems.length === 0 && (
                      <p className="muted">{lang === 'fi' ? 'Ei tuotteita tällä haulla.' : 'No products for this search.'}</p>
                    )}
                  </div>

                  <div className="admin-orders">
                    <div className="admin-orders-head">
                      <h3>{lang === 'fi' ? 'Tilaukset' : 'Orders'}</h3>
                      <button className="ghost tiny" type="button" onClick={() => void loadAdminOrders()} disabled={adminOrdersLoading}>
                        {lang === 'fi' ? 'P\u00E4ivit\u00E4' : 'Refresh'}
                      </button>
                    </div>
                    {adminOrdersError && <div className="error">{adminOrdersError}</div>}
                    {adminOrdersLoading ? (
                      <p className="muted">{lang === 'fi' ? 'Haetaan tilauksia...' : 'Loading orders...'}</p>
                    ) : acceptedAdminOrders.length === 0 ? (
                      <p className="muted">{lang === 'fi' ? 'Ei tilauksia viel\u00E4.' : 'No orders yet.'}</p>
                    ) : (
                      <div className="admin-orders-list">
                        {acceptedAdminOrders.map((order) => (
                          <div key={order.id} className="admin-order-card">
                            <div className="admin-order-top">
                              <div>
                                <strong>{order.id}</strong>
                                <p className="muted small">{formatDateTime(order.createdAt, lang)}</p>
                              </div>
                              <span className={`order-badge ${order.status === 'delivered' ? 'is-delivered' : order.status === 'shipped' ? 'is-shipped' : 'is-new'}`}>
                                {order.status === 'delivered'
                                  ? (lang === 'fi' ? 'Toimitettu' : 'Delivered')
                                  : order.status === 'shipped'
                                    ? (lang === 'fi' ? 'Matkalla' : 'Shipped')
                                    : (lang === 'fi' ? 'Uusi' : 'New')}
                              </span>
                            </div>
                            <p className="small">
                              <strong>{order.customer.company}</strong> {'\u00B7'} {order.customer.contact} {'\u00B7'} {order.customer.email}
                            </p>
                            <p className="muted small">{order.customer.address}, {order.customer.zip} {order.customer.city}</p>
                            {order.customer.deliveryDate && (
                              <p className="muted small">
                                <strong>{lang === 'fi' ? 'Toimituspäivä' : 'Delivery date'}:</strong> {formatCalendarDate(order.customer.deliveryDate, lang)}
                              </p>
                            )}
                            {order.customer.eInvoiceAddress && (
                              <p className="muted small">
                                <strong>{lang === 'fi' ? 'Verkkolaskuosoite' : 'E-invoice address'}:</strong> {order.customer.eInvoiceAddress}
                              </p>
                            )}
                            <div className="admin-order-items">
                              {order.items.map((item, index) => (
                                <div key={`${order.id}-${item.productId}-${index}`} className="admin-order-item">
                                  <span>
                                    {item.name}
                                    {item.selectedOptions && item.selectedOptions.length > 0 && (
                                      <span className="admin-order-option-text">{formatSelectedOptionsText(item.selectedOptions)}</span>
                                    )}
                                  </span>
                                  <span>{item.quantity} {'\u00D7'} {formatPrice(item.unitPrice, lang)} {'\u20AC'}</span>
                                </div>
                              ))}
                            </div>
                            <div className="admin-order-footer">
                              <strong>{lang === 'fi' ? 'Yhteens\u00E4' : 'Total'}: {formatPrice(order.total, lang)} {'\u20AC'}</strong>
                              <span className="admin-order-actions">
                                {order.status === 'new' && (
                                  <button
                                    className="ghost tiny"
                                    type="button"
                                    disabled={shipActionOrderId === order.id || deliverActionOrderId === order.id || archiveActionOrderId === order.id}
                                    onClick={() => void markOrderShipped(order.id)}
                                  >
                                    {shipActionOrderId === order.id
                                      ? (lang === 'fi' ? 'L\u00E4hetet\u00E4\u00E4n...' : 'Sending...')
                                      : (lang === 'fi' ? 'Merkitse matkalla + email' : 'Mark shipped + email')}
                                  </button>
                                )}
                                {order.status !== 'delivered' && (
                                  <button
                                    className="ghost tiny admin-order-delivered-button"
                                    type="button"
                                    disabled={deliverActionOrderId === order.id || shipActionOrderId === order.id || archiveActionOrderId === order.id}
                                    onClick={() => void markOrderDelivered(order.id)}
                                  >
                                    {deliverActionOrderId === order.id
                                      ? (lang === 'fi' ? 'Tallennetaan...' : 'Saving...')
                                      : (lang === 'fi' ? 'Toimitettu' : 'Delivered')}
                                  </button>
                                )}
                                <button
                                  className="ghost tiny danger admin-order-archive-button"
                                  type="button"
                                  disabled={archiveActionOrderId === order.id || shipActionOrderId === order.id || deliverActionOrderId === order.id}
                                  onClick={() => void archiveAdminOrder(order.id)}
                                >
                                  {archiveActionOrderId === order.id
                                    ? (lang === 'fi' ? 'Siirretään...' : 'Moving...')
                                    : (lang === 'fi' ? 'Poista' : 'Delete')}
                                </button>
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <details className="admin-interrupted-orders">
                    <summary>
                      <span>
                        {lang === 'fi' ? 'Keskeytyneet tai keskeneräiset korttimaksut' : 'Interrupted or incomplete card payments'}
                      </span>
                      <span className="admin-interrupted-count">{interruptedAdminOrders.length}</span>
                    </summary>
                    {interruptedAdminOrders.length === 0 ? (
                      <p className="muted small">{lang === 'fi' ? 'Ei keskeytyneitä korttimaksuja.' : 'No interrupted card payments.'}</p>
                    ) : (
                      <div className="admin-orders-list">
                        {interruptedAdminOrders.map((order) => (
                          <div key={order.id} className="admin-order-card is-interrupted">
                            <div className="admin-order-top">
                              <div>
                                <strong>{order.id}</strong>
                                <p className="muted small">{formatDateTime(order.createdAt, lang)}</p>
                              </div>
                              <span className="order-badge is-interrupted">
                                {order.paymentStatus === 'pending'
                                  ? (lang === 'fi' ? 'Maksu kesken' : 'Payment pending')
                                  : (lang === 'fi' ? 'Maksu keskeytyi' : 'Payment interrupted')}
                              </span>
                            </div>
                            <p className="small">
                              <strong>{order.customer.company}</strong> {'\u00B7'} {order.customer.contact} {'\u00B7'} {order.customer.email}
                            </p>
                            <div className="admin-order-items">
                              {order.items.map((item, index) => (
                                <div key={`${order.id}-${item.productId}-${index}`} className="admin-order-item">
                                  <span>{item.name}</span>
                                  <span>{item.quantity} {'\u00D7'} {formatPrice(item.unitPrice, lang)} {'\u20AC'}</span>
                                </div>
                              ))}
                            </div>
                            <div className="admin-order-footer">
                              <strong>{lang === 'fi' ? 'Yhteens\u00E4' : 'Total'}: {formatPrice(order.total, lang)} {'\u20AC'}</strong>
                              <span className="muted small">
                                {lang === 'fi' ? 'Ei käsitellä tilauksena' : 'Not processed as an order'}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </details>

                  <details className="admin-archived-orders">
                    <summary>
                      <span>{lang === 'fi' ? 'Poistetut tilaukset' : 'Deleted orders'}</span>
                      <span className="admin-archived-count">{archivedAdminOrders.length}</span>
                    </summary>
                    {archivedAdminOrders.length === 0 ? (
                      <p className="muted small">{lang === 'fi' ? 'Ei poistettuja tilauksia.' : 'No deleted orders.'}</p>
                    ) : (
                      <div className="admin-orders-list">
                        {archivedAdminOrders.map((order) => (
                          <div key={order.id} className="admin-order-card is-archived">
                            <div className="admin-order-top">
                              <div>
                                <strong>{order.id}</strong>
                                <p className="muted small">{formatDateTime(order.createdAt, lang)}</p>
                              </div>
                              <span className="order-badge is-archived">
                                {lang === 'fi' ? 'Poistettu' : 'Deleted'}
                              </span>
                            </div>
                            <p className="small">
                              <strong>{order.customer.company}</strong> {'\u00B7'} {order.customer.contact} {'\u00B7'} {order.customer.email}
                            </p>
                            <div className="admin-order-items">
                              {order.items.map((item, index) => (
                                <div key={`${order.id}-${item.productId}-${index}`} className="admin-order-item">
                                  <span>
                                    {item.name}
                                    {item.selectedOptions && item.selectedOptions.length > 0 && (
                                      <span className="admin-order-option-text">{formatSelectedOptionsText(item.selectedOptions)}</span>
                                    )}
                                  </span>
                                  <span>{item.quantity} {'\u00D7'} {formatPrice(item.unitPrice, lang)} {'\u20AC'}</span>
                                </div>
                              ))}
                            </div>
                            <div className="admin-order-footer">
                              <strong>{lang === 'fi' ? 'Yhteensä' : 'Total'}: {formatPrice(order.total, lang)} {'\u20AC'}</strong>
                              <span className="admin-order-actions">
                                <span className="muted small">
                                  {lang === 'fi' ? 'Siirretty poistettuihin' : 'Moved to deleted orders'}: {formatDateTime(order.archivedAt ?? '', lang)}
                                </span>
                                <button
                                  className="ghost tiny admin-order-restore-button"
                                  type="button"
                                  disabled={archiveActionOrderId === order.id}
                                  onClick={() => void restoreAdminOrder(order.id)}
                                >
                                  {archiveActionOrderId === order.id
                                    ? (lang === 'fi' ? 'Palautetaan...' : 'Restoring...')
                                    : (lang === 'fi' ? 'Palauta' : 'Restore')}
                                </button>
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </details>

                  <div className="admin-invoice-comparisons">
                    <div className="admin-orders-head">
                      <div className="admin-section-title">
                        <h3>Laskuvertailut</h3>
                        <span className="muted small">Uusimmat pyynnöt näkyvät ylimpänä.</span>
                      </div>
                      <button
                        className="ghost tiny"
                        type="button"
                        onClick={() => void loadAdminInvoiceComparisons()}
                        disabled={adminInvoiceComparisonsLoading}
                      >
                        Päivitä
                      </button>
                    </div>
                    {adminInvoiceComparisonsNotice && <div className="success">{adminInvoiceComparisonsNotice}</div>}
                    {adminInvoiceComparisonsError && <div className="error">{adminInvoiceComparisonsError}</div>}
                    {adminInvoiceComparisonsLoading ? (
                      <p className="muted">Haetaan laskuvertailuja...</p>
                    ) : adminInvoiceComparisons.length === 0 ? (
                      <p className="muted">Ei laskuvertailupyyntöjä vielä.</p>
                    ) : (
                      <div className="admin-invoice-comparison-list">
                        {adminInvoiceComparisons.map((request) => (
                          <article className="admin-invoice-comparison-card" key={request.id}>
                            <div className="admin-order-top">
                              <div>
                                <strong>{request.company}</strong>
                                <p className="muted small">{formatDateTime(request.createdAt, lang)}</p>
                              </div>
                              <span className={`invoice-comparison-badge is-${request.status}`}>
                                {request.status === 'new'
                                  ? 'Uusi'
                                  : request.status === 'processing'
                                    ? 'Käsittelyssä'
                                    : request.status === 'offer_sent'
                                      ? 'Tarjous lähetetty'
                                      : 'Valmis'}
                              </span>
                            </div>

                            <div className="admin-invoice-comparison-details">
                              <p><strong>Yhteyshenkilö:</strong> {request.contactName}</p>
                              <p><strong>Sähköposti:</strong> <a href={`mailto:${request.email}`}>{request.email}</a></p>
                              <p><strong>Puhelin:</strong> {request.phone || '-'}</p>
                              <p><strong>Tiedosto:</strong> {request.attachment.originalName} ({(request.attachment.size / (1024 * 1024)).toFixed(2)} Mt)</p>
                            </div>
                            {request.message && (
                              <div className="admin-invoice-comparison-message">
                                <strong>Viesti</strong>
                                <p>{request.message}</p>
                              </div>
                            )}

                            <div className="admin-invoice-comparison-controls">
                              <label>
                                <span>Status</span>
                                <select
                                  value={request.status}
                                  onChange={(event) => updateAdminInvoiceComparisonDraft(request.id, {
                                    status: event.target.value as InvoiceComparisonStatus,
                                  })}
                                >
                                  <option value="new">Uusi</option>
                                  <option value="processing">Käsittelyssä</option>
                                  <option value="offer_sent">Tarjous lähetetty</option>
                                  <option value="done">Valmis</option>
                                </select>
                              </label>
                              <label className="admin-invoice-comparison-note">
                                <span>Sisäinen muistiinpano</span>
                                <textarea
                                  rows={3}
                                  maxLength={5000}
                                  value={request.internalNote}
                                  onChange={(event) => updateAdminInvoiceComparisonDraft(request.id, {
                                    internalNote: event.target.value,
                                  })}
                                  placeholder="Näkyy vain adminissa"
                                />
                              </label>
                            </div>

                            <div className="admin-invoice-comparison-actions">
                              <a
                                className="ghost tiny"
                                href={`/api/admin/invoice-comparisons/${encodeURIComponent(request.id)}/file`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                Avaa lasku
                              </a>
                              <button
                                className="primary tiny"
                                type="button"
                                disabled={adminInvoiceComparisonSavingId === request.id}
                                onClick={() => void saveAdminInvoiceComparison(request)}
                              >
                                {adminInvoiceComparisonSavingId === request.id ? 'Tallennetaan...' : 'Tallenna'}
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="admin-customer-prices" id="admin-customer-prices">
                    <div className="admin-orders-head">
                      <div className="admin-section-title">
                        <h3>{lang === 'fi' ? 'Asiakaskohtaiset hinnat' : 'Customer-specific prices'}</h3>
                        <span className="muted small">
                          {lang === 'fi'
                            ? 'Aseta pienimmän yksikön hinta. Laatikko- ja lavahinnat lasketaan automaattisesti yksikkömäärän mukaan. Asettamaton tuote käyttää normaalia verkkokauppahintaa.'
                            : 'Set the price for the smallest unit. Case and pallet prices are calculated automatically from their unit quantities. Products without an override use the regular store price.'}
                        </span>
                      </div>
                      <div className="admin-price-header-actions">
                        <a className="ghost tiny" href="/api/admin/customer-prices-export.xml">
                          {lang === 'fi' ? 'Vie tarjoushinnat (XML)' : 'Export offer prices (XML)'}
                        </a>
                        {adminPriceCustomerId && (
                          <button
                            className="ghost tiny"
                            type="button"
                            onClick={() => void loadAdminCustomerPrices(adminPriceCustomerId)}
                            disabled={adminCustomerPricesLoading}
                          >
                            {lang === 'fi' ? 'Päivitä' : 'Refresh'}
                          </button>
                        )}
                      </div>
                    </div>

                    <details className="admin-price-details">
                      <summary className="admin-categories-toggle">
                        <span className="admin-categories-label-closed">
                          {lang === 'fi' ? 'Avaa asiakashinnat' : 'Show customer prices'}
                        </span>
                        <span className="admin-categories-label-open">
                          {lang === 'fi' ? 'Piilota asiakashinnat' : 'Hide customer prices'}
                        </span>
                      </summary>
                      <div className="admin-price-details-content">
                    <section className="admin-price-templates">
                      <div className="admin-orders-head">
                        <div className="admin-section-title">
                          <h4>{lang === 'fi' ? 'Tarjouspohjat' : 'Offer price templates'}</h4>
                          <span className="muted small">
                            {lang === 'fi'
                              ? 'Pohja päivittää vain siihen lisättyjen tuotteiden hinnat. Muut asiakaskohtaiset hinnat säilyvät ennallaan.'
                              : 'A template updates only its included products. All other customer-specific prices are preserved.'}
                          </span>
                        </div>
                        <button className="ghost tiny" type="button" onClick={() => selectAdminPriceTemplate('')}>
                          {lang === 'fi' ? 'Uusi pohja' : 'New template'}
                        </button>
                      </div>

                      <div className="admin-price-template-editor">
                        <label>
                          <span>{lang === 'fi' ? 'Tallennettu pohja' : 'Saved template'}</span>
                          <select value={adminPriceTemplateId} onChange={(event) => selectAdminPriceTemplate(event.target.value)}>
                            <option value="">{lang === 'fi' ? 'Uusi tarjouspohja' : 'New price template'}</option>
                            {adminPriceTemplates.map((template) => (
                              <option key={template.id} value={template.id}>{template.name}</option>
                            ))}
                          </select>
                        </label>
                        <label>
                          <span>{lang === 'fi' ? 'Pohjan nimi' : 'Template name'}</span>
                          <input
                            value={adminPriceTemplateName}
                            onChange={(event) => {
                              setAdminPriceTemplateName(event.target.value)
                              setAdminPriceTemplatePreview(null)
                            }}
                            placeholder={lang === 'fi' ? 'Esim. Sopimushinnat 2027' : 'For example Contract prices 2027'}
                          />
                        </label>
                        <label>
                          <span>{lang === 'fi' ? 'Hae tuotetta' : 'Search products'}</span>
                          <input
                            value={adminPriceTemplateQuery}
                            onChange={(event) => setAdminPriceTemplateQuery(event.target.value)}
                            placeholder={lang === 'fi' ? 'Tuotteen nimi tai SKU' : 'Product name or SKU'}
                          />
                        </label>
                        <label>
                          <span>{lang === 'fi' ? 'Tuote' : 'Product'}</span>
                          <select
                            value={adminPriceTemplateProductId}
                            onChange={(event) => {
                              const productId = event.target.value
                              setAdminPriceTemplateProductId(productId)
                              const currentItem = adminPriceTemplateItems.find((item) => item.productId === productId)
                              setAdminPriceTemplateValue(currentItem ? String(currentItem.price) : '')
                            }}
                          >
                            <option value="">{lang === 'fi' ? 'Valitse tuote' : 'Select product'}</option>
                            {adminPriceTemplateProducts.map((product) => (
                              <option key={product.id} value={product.id}>{product.name} ({product.sku})</option>
                            ))}
                          </select>
                        </label>
                        <label>
                          <span>{lang === 'fi' ? 'Tarjoushinta / pienin yksikkö (alv 0 %)' : 'Offer price / smallest unit (VAT 0%)'}</span>
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={adminPriceTemplateValue}
                            onChange={(event) => setAdminPriceTemplateValue(event.target.value)}
                            placeholder="0,00"
                          />
                        </label>
                        <button className="ghost" type="button" onClick={addAdminPriceTemplateItem}>
                          {lang === 'fi' ? 'Lisää tai päivitä tuote' : 'Add or update product'}
                        </button>
                      </div>

                      <div className="admin-price-template-items">
                        {adminPriceTemplateItems.map((item) => {
                          const product = productCatalog.find((current) => current.id === item.productId)
                          return (
                            <div className="admin-price-row" key={item.productId}>
                              <div>
                                <strong>{product?.name ?? item.productId}</strong>
                                <p className="muted small">
                                  {product?.sku ?? item.productId}
                                  {product ? ` · ${getBaseUnitLabel(product, lang)}` : ''}
                                </p>
                              </div>
                              <div className="admin-price-row-actions">
                                <strong>{formatPrice(item.price, lang)} €</strong>
                                <button
                                  className="ghost tiny"
                                  type="button"
                                  onClick={() => {
                                    setAdminPriceTemplateProductId(item.productId)
                                    setAdminPriceTemplateValue(String(item.price))
                                  }}
                                >
                                  {lang === 'fi' ? 'Muokkaa' : 'Edit'}
                                </button>
                                <button
                                  className="ghost tiny danger"
                                  type="button"
                                  onClick={() => {
                                    setAdminPriceTemplateItems((current) => current.filter((entry) => entry.productId !== item.productId))
                                    setAdminPriceTemplatePreview(null)
                                  }}
                                >
                                  {lang === 'fi' ? 'Poista pohjasta' : 'Remove from template'}
                                </button>
                              </div>
                            </div>
                          )
                        })}
                        {adminPriceTemplateItems.length === 0 && (
                          <p className="muted small">{lang === 'fi' ? 'Pohjaan ei ole vielä lisätty tuotteita.' : 'No products have been added yet.'}</p>
                        )}
                      </div>

                      <button
                        className="primary admin-price-template-save"
                        type="button"
                        disabled={adminPriceTemplatesLoading || !adminPriceTemplateName.trim() || adminPriceTemplateItems.length === 0}
                        onClick={() => void saveAdminPriceTemplate()}
                      >
                        {lang === 'fi' ? 'Tallenna tarjouspohja' : 'Save template'}
                      </button>

                      <div className="admin-price-template-targets">
                        <div className="admin-orders-head">
                          <div>
                            <strong>{lang === 'fi' ? 'Kohdista asiakkaille' : 'Apply to customers'}</strong>
                            <p className="muted small">
                              {lang === 'fi' ? `${adminPriceTemplateCustomerIds.length} asiakasta valittu` : `${adminPriceTemplateCustomerIds.length} customers selected`}
                            </p>
                          </div>
                          <button
                            className="ghost tiny"
                            type="button"
                            onClick={() => {
                              setAdminPriceTemplateCustomerIds((current) => (
                                current.length === adminCustomers.length ? [] : adminCustomers.map((customer) => customer.id)
                              ))
                              setAdminPriceTemplatePreview(null)
                            }}
                          >
                            {adminPriceTemplateCustomerIds.length === adminCustomers.length && adminCustomers.length > 0
                              ? (lang === 'fi' ? 'Poista kaikki valinnat' : 'Clear all')
                              : (lang === 'fi' ? 'Valitse kaikki' : 'Select all')}
                          </button>
                        </div>
                        <div className="admin-price-customer-options">
                          {adminCustomers.map((customer) => (
                            <label key={customer.id}>
                              <input
                                type="checkbox"
                                checked={adminPriceTemplateCustomerIds.includes(customer.id)}
                                onChange={() => {
                                  setAdminPriceTemplateCustomerIds((current) => (
                                    current.includes(customer.id)
                                      ? current.filter((id) => id !== customer.id)
                                      : [...current, customer.id]
                                  ))
                                  setAdminPriceTemplatePreview(null)
                                }}
                              />
                              <span><strong>{customer.companyName}</strong><small>{customer.email}</small></span>
                            </label>
                          ))}
                        </div>
                      </div>

                      {adminPriceTemplateHasUnsavedChanges && adminPriceTemplateId && (
                        <p className="muted small">
                          {lang === 'fi' ? 'Tallenna pohjan muutokset ennen esikatselua.' : 'Save template changes before previewing.'}
                        </p>
                      )}
                      <button
                        className="ghost admin-price-template-preview-button"
                        type="button"
                        disabled={adminPriceTemplatesLoading || !adminPriceTemplateId || adminPriceTemplateHasUnsavedChanges || adminPriceTemplateCustomerIds.length === 0}
                        onClick={() => void previewAdminPriceTemplate()}
                      >
                        {lang === 'fi' ? 'Esikatsele muuttuvat hinnat' : 'Preview price changes'}
                      </button>

                      {adminPriceTemplatePreview && (
                        <div className="admin-price-template-preview">
                          <div>
                            <strong>{lang === 'fi' ? 'Vahvistettava yhteenveto' : 'Confirmation summary'}</strong>
                            <p className="muted small">
                              {lang === 'fi'
                                ? `${adminPriceTemplatePreview.changes.length} muuttuvaa hintaa, ${adminPriceTemplatePreview.customerCount} valittua asiakasta.`
                                : `${adminPriceTemplatePreview.changes.length} changing prices for ${adminPriceTemplatePreview.customerCount} selected customers.`}
                            </p>
                          </div>
                          <div className="admin-price-preview-list">
                            {adminPriceTemplatePreview.changes.map((change) => (
                              <div key={`${change.customerId}-${change.productId}`}>
                                <span><strong>{change.companyName}</strong> · {change.productName} ({change.productNumber})</span>
                                <span>
                                  {change.currentPrice === null ? (lang === 'fi' ? 'ei asiakashintaa' : 'no custom price') : `${formatPrice(change.currentPrice, lang)} €`}
                                  {' → '}{formatPrice(change.newPrice, lang)} €
                                </span>
                              </div>
                            ))}
                            {adminPriceTemplatePreview.changes.length === 0 && (
                              <p className="muted small">{lang === 'fi' ? 'Kaikki valitut hinnat ovat jo ajan tasalla.' : 'All selected prices are already current.'}</p>
                            )}
                          </div>
                          <p className="muted small">
                            {lang === 'fi' ? 'Muita asiakaskohtaisia tarjoushintoja ei muuteta.' : 'No other customer-specific prices will be changed.'}
                          </p>
                          <button
                            className="primary"
                            type="button"
                            disabled={adminPriceTemplatesLoading || adminPriceTemplatePreview.changes.length === 0}
                            onClick={() => void applyAdminPriceTemplate()}
                          >
                            {lang === 'fi' ? 'Vahvista ja päivitä hinnat' : 'Confirm and update prices'}
                          </button>
                        </div>
                      )}

                      {adminPriceTemplatesNotice && <div className="success">{adminPriceTemplatesNotice}</div>}
                      {adminPriceTemplatesError && <div className="error">{adminPriceTemplatesError}</div>}
                      {adminPriceTemplatesLoading && <p className="muted small">{lang === 'fi' ? 'Käsitellään...' : 'Working...'}</p>}
                    </section>

                    <div className="admin-price-form">
                      <label>
                        <span>{lang === 'fi' ? 'Asiakastili' : 'Customer account'}</span>
                        <select value={adminPriceCustomerId} onChange={(event) => selectAdminPriceCustomer(event.target.value)}>
                          <option value="">{lang === 'fi' ? 'Valitse asiakas' : 'Select customer'}</option>
                          {adminCustomers.map((customer) => (
                            <option key={customer.id} value={customer.id}>
                              {customer.companyName} - {customer.email}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        <span>{lang === 'fi' ? 'Hae tuotetta' : 'Search products'}</span>
                        <input
                          value={adminPriceQuery}
                          onChange={(event) => setAdminPriceQuery(event.target.value)}
                          placeholder={lang === 'fi' ? 'Tuotteen nimi tai SKU' : 'Product name or SKU'}
                        />
                      </label>
                      <label>
                        <span>{lang === 'fi' ? 'Tuote' : 'Product'}</span>
                        <select
                          value={adminPriceProductId}
                          disabled={!adminPriceCustomerId}
                          onChange={(event) => {
                            setAdminPriceProductId(event.target.value)
                            const existingPrice = adminCustomerPrices.find((entry) => entry.productId === event.target.value)
                            setAdminPriceValue(existingPrice ? String(existingPrice.price) : '')
                          }}
                        >
                          <option value="">{lang === 'fi' ? 'Valitse tuote' : 'Select product'}</option>
                          {adminPriceProducts.map((product) => (
                            <option key={product.id} value={product.id}>
                              {product.name} ({product.sku})
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        <span>{lang === 'fi' ? 'Tarjoushinta / pienin yksikkö (alv 0 %)' : 'Custom price / smallest unit (VAT 0%)'}</span>
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={adminPriceValue}
                          disabled={!adminPriceProductId}
                          onChange={(event) => setAdminPriceValue(event.target.value)}
                          placeholder="0,00"
                        />
                      </label>
                      <button
                        className="primary"
                        type="button"
                        disabled={adminCustomerPricesLoading || !adminPriceCustomerId || !adminPriceProductId}
                        onClick={() => void saveAdminCustomerPrice()}
                      >
                        {lang === 'fi' ? 'Tallenna hinta' : 'Save price'}
                      </button>
                    </div>

                    {selectedAdminPriceCustomer && (
                      <div className="admin-price-selected-customer">
                        <p className="muted small">
                          {lang === 'fi' ? 'Valittu asiakas' : 'Selected customer'}: <strong>{selectedAdminPriceCustomer.companyName}</strong>
                          {selectedAdminPriceProduct && (
                            <>
                              {' · '}{lang === 'fi' ? 'Normaalihinta' : 'Regular price'}: {formatPrice(getRegularProductPrice(selectedAdminPriceProduct), lang)} €
                              {' · '}{lang === 'fi' ? 'Hinnoitteluyksikkö' : 'Pricing unit'}: {getBaseUnitLabel(selectedAdminPriceProduct, lang)}
                            </>
                          )}
                        </p>
                        {adminCustomerPrices.length > 0 && (
                          <button
                            className="ghost tiny danger"
                            type="button"
                            disabled={adminCustomerPricesLoading}
                            onClick={() => void removeAllAdminCustomerPrices()}
                          >
                            {lang === 'fi' ? 'Poista kaikki hinnat' : 'Remove all prices'}
                          </button>
                        )}
                      </div>
                    )}
                    {adminCustomerPricesNotice && <div className="success">{adminCustomerPricesNotice}</div>}
                    {adminCustomerPricesError && <div className="error">{adminCustomerPricesError}</div>}
                    {adminCustomerPricesLoading && <p className="muted small">{lang === 'fi' ? 'Tallennetaan...' : 'Saving...'}</p>}

                    {adminPriceCustomerId && !adminCustomerPricesLoading && (
                      <div className="admin-price-list">
                        {adminCustomerPrices.map((entry) => {
                          const product = productCatalog.find((item) => item.id === entry.productId)
                          return (
                            <div className="admin-price-row" key={`${entry.customerId}-${entry.productId}`}>
                              <div>
                                <strong>{product?.name ?? entry.productId}</strong>
                                <p className="muted small">
                                  {product?.sku ?? entry.productId} · {lang === 'fi' ? 'Normaali' : 'Regular'}:{' '}
                                  {product ? `${formatPrice(getRegularProductPrice(product), lang)} €` : '-'}
                                </p>
                              </div>
                              <div className="admin-price-row-actions">
                                <strong>
                                  {formatPrice(entry.price, lang)} €
                                  {product ? ` / ${getBaseUnitLabel(product, lang)}` : ''}
                                </strong>
                                <button
                                  className="ghost tiny"
                                  type="button"
                                  onClick={() => {
                                    setAdminPriceProductId(entry.productId)
                                    setAdminPriceValue(String(entry.price))
                                  }}
                                >
                                  {lang === 'fi' ? 'Muokkaa' : 'Edit'}
                                </button>
                                <button
                                  className="ghost tiny danger"
                                  type="button"
                                  onClick={() => void removeAdminCustomerPrice(entry.productId)}
                                >
                                  {lang === 'fi' ? 'Poista hinta' : 'Remove price'}
                                </button>
                              </div>
                            </div>
                          )
                        })}
                        {adminCustomerPrices.length === 0 && (
                          <p className="muted small">
                            {lang === 'fi' ? 'Tälle asiakkaalle ei ole asetettu erikoishintoja.' : 'No custom prices set for this customer.'}
                          </p>
                        )}
                      </div>
                    )}
                      </div>
                    </details>
                  </div>

                  <div className="admin-customers">
                    <div className="admin-orders-head">
                      <div className="admin-section-title">
                        <h3>{lang === 'fi' ? 'K\u00E4ytt\u00E4j\u00E4t' : 'Customers'}</h3>
                        <span className="muted small">
                          {lang === 'fi'
                            ? `${pendingAdminCustomersCount} odottaa hyv\u00E4ksynt\u00E4\u00E4`
                            : `${pendingAdminCustomersCount} waiting for approval`}
                        </span>
                      </div>
                      <button className="ghost tiny" type="button" onClick={() => void loadAdminCustomers()} disabled={adminCustomersLoading}>
                        {lang === 'fi' ? 'P\u00E4ivit\u00E4' : 'Refresh'}
                      </button>
                    </div>
                    {adminCustomersNotice && <div className="success">{adminCustomersNotice}</div>}
                    {adminCustomersError && <div className="error">{adminCustomersError}</div>}
                    {adminCustomersLoading ? (
                      <p className="muted">{lang === 'fi' ? 'Haetaan k\u00E4ytt\u00E4ji\u00E4...' : 'Loading customers...'}</p>
                    ) : adminCustomers.length === 0 ? (
                      <p className="muted">{lang === 'fi' ? 'Ei k\u00E4ytt\u00E4ji\u00E4 viel\u00E4.' : 'No customers yet.'}</p>
                    ) : (
                      <div className="admin-customers-list">
                        {adminCustomers.map((customer) => (
                          <div key={customer.id} className="admin-customer-card">
                            <div className="admin-order-top">
                              <div>
                                <strong>{customer.companyName}</strong>
                                <p className="muted small">
                                  {[customer.firstName, customer.lastName].filter(Boolean).join(' ') || customer.email}
                                </p>
                              </div>
                              <span className={`status-badge ${customer.approvalStatus === 'approved' ? 'is-approved' : 'is-pending'}`}>
                                {customer.approvalStatus === 'approved'
                                  ? (lang === 'fi' ? 'Hyv\u00E4ksytty' : 'Approved')
                                  : (lang === 'fi' ? 'Odottaa hyv\u00E4ksynt\u00E4\u00E4' : 'Pending approval')}
                              </span>
                            </div>
                            <div className="admin-customer-grid">
                              <p><strong>{lang === 'fi' ? 'S\u00E4hk\u00F6posti' : 'Email'}:</strong> {customer.email}</p>
                              <p><strong>{lang === 'fi' ? 'Puhelin' : 'Phone'}:</strong> {customer.phone || '-'}</p>
                              <p><strong>{lang === 'fi' ? 'Y-tunnus' : 'Business ID'}:</strong> {customer.businessId || '-'}</p>
                              <p><strong>{lang === 'fi' ? 'Verkkolaskuosoite' : 'E-invoice address'}:</strong> {customer.eInvoiceAddress || '-'}</p>
                              <p><strong>{lang === 'fi' ? 'Luotu' : 'Created'}:</strong> {formatDateTime(customer.createdAt, lang)}</p>
                              <p>
                                <strong>{lang === 'fi' ? 'Hyv\u00E4ksytty' : 'Approved'}:</strong> {customer.approvedAt ? formatDateTime(customer.approvedAt, lang) : '-'}
                              </p>
                            </div>
                            <div className="admin-customer-shipping-setting">
                              <label htmlFor={`shipping-pricing-${customer.id}`}>
                                <span>{lang === 'fi' ? 'Toimitusmalli' : 'Delivery pricing'}</span>
                                <select
                                  id={`shipping-pricing-${customer.id}`}
                                  value={customer.shippingPricingMode ?? 'tiered'}
                                  disabled={customerActionCustomerId === customer.id}
                                  onChange={(event) => void updateAdminCustomerShippingPricing(
                                    customer.id,
                                    event.target.value as ShippingPricingMode,
                                  )}
                                >
                                  <option value="tiered">
                                    {lang === 'fi' ? 'Uusi porrastus (oletus)' : 'New tiered pricing (default)'}
                                  </option>
                                  <option value="legacy">
                                    {lang === 'fi' ? 'Vanha: 15 € alle 300 €' : 'Legacy: €15 below €300'}
                                  </option>
                                </select>
                              </label>
                              <span className="muted small">
                                {customerActionCustomerId === customer.id && customerActionType === 'shipping'
                                  ? (lang === 'fi' ? 'Tallennetaan...' : 'Saving...')
                                  : customer.shippingPricingMode === 'legacy'
                                    ? (lang === 'fi' ? 'Ilmainen toimitus vähintään 300 €.' : 'Free delivery from €300.')
                                    : (lang === 'fi' ? 'Uusi toimitusmaksuporrastus on käytössä.' : 'New delivery fee tiers are active.')}
                              </span>
                            </div>
                            {adminCustomerDraft?.id === customer.id && (
                              <div className="admin-customer-edit">
                                <div className="admin-customer-edit-head">
                                  <strong>{lang === 'fi' ? 'Muokkaa asiakastietoja' : 'Edit customer details'}</strong>
                                  <span className="muted small">
                                    {lang === 'fi' ? 'Salasanaa ei voi muuttaa tästä.' : 'The password cannot be changed here.'}
                                  </span>
                                </div>
                                <div className="admin-customer-edit-grid">
                                  <label>
                                    {lang === 'fi' ? 'Etunimi' : 'First name'}
                                    <input value={adminCustomerDraft.firstName} onChange={(event) => updateAdminCustomerDraft('firstName', event.target.value)} />
                                  </label>
                                  <label>
                                    {lang === 'fi' ? 'Sukunimi' : 'Last name'}
                                    <input value={adminCustomerDraft.lastName} onChange={(event) => updateAdminCustomerDraft('lastName', event.target.value)} />
                                  </label>
                                  <label>
                                    {lang === 'fi' ? 'Yrityksen nimi' : 'Company name'}
                                    <input value={adminCustomerDraft.companyName} onChange={(event) => updateAdminCustomerDraft('companyName', event.target.value)} />
                                  </label>
                                  <label>
                                    {lang === 'fi' ? 'Y-tunnus' : 'Business ID'}
                                    <input value={adminCustomerDraft.businessId} onChange={(event) => updateAdminCustomerDraft('businessId', formatBusinessIdInput(event.target.value))} />
                                  </label>
                                  <label>
                                    {lang === 'fi' ? 'Sähköposti' : 'Email'}
                                    <input type="email" value={adminCustomerDraft.email} onChange={(event) => updateAdminCustomerDraft('email', event.target.value)} />
                                  </label>
                                  <label>
                                    {lang === 'fi' ? 'Puhelin' : 'Phone'}
                                    <input type="tel" value={adminCustomerDraft.phone} onChange={(event) => updateAdminCustomerDraft('phone', normalizePhoneInput(event.target.value))} />
                                  </label>
                                  <label className="admin-customer-edit-wide">
                                    {lang === 'fi' ? 'Verkkolaskuosoite (valinnainen)' : 'E-invoice address (optional)'}
                                    <input maxLength={100} value={adminCustomerDraft.eInvoiceAddress} onChange={(event) => updateAdminCustomerDraft('eInvoiceAddress', event.target.value)} />
                                  </label>
                                </div>
                                <div className="admin-customer-edit-actions">
                                  <button className="primary tiny" type="button" disabled={customerActionCustomerId === customer.id} onClick={() => void saveAdminCustomer()}>
                                    {customerActionCustomerId === customer.id && customerActionType === 'save'
                                      ? (lang === 'fi' ? 'Tallennetaan...' : 'Saving...')
                                      : (lang === 'fi' ? 'Tallenna tiedot' : 'Save details')}
                                  </button>
                                  <button className="ghost tiny" type="button" disabled={customerActionCustomerId === customer.id} onClick={() => setAdminCustomerDraft(null)}>
                                    {lang === 'fi' ? 'Peruuta' : 'Cancel'}
                                  </button>
                                </div>
                              </div>
                            )}
                            <div className="admin-customer-actions">
                              <button
                                className="ghost tiny"
                                type="button"
                                disabled={customer.approvalStatus === 'approved' || customerActionCustomerId === customer.id}
                                onClick={() => void approveAdminCustomer(customer.id)}
                              >
                                {customer.approvalStatus === 'approved'
                                  ? (lang === 'fi' ? 'Jo hyv\u00E4ksytty' : 'Already approved')
                                  : customerActionCustomerId === customer.id && customerActionType === 'approve'
                                    ? (lang === 'fi' ? 'Tallennetaan...' : 'Saving...')
                                    : (lang === 'fi' ? 'Hyv\u00E4ksy + email' : 'Approve + email')}
                              </button>
                              <button
                                className="ghost tiny"
                                type="button"
                                disabled={customerActionCustomerId === customer.id}
                                onClick={() => editAdminCustomer(customer)}
                              >
                                {adminCustomerDraft?.id === customer.id
                                  ? (lang === 'fi' ? 'Muokkaus auki' : 'Editing')
                                  : (lang === 'fi' ? 'Muokkaa tietoja' : 'Edit details')}
                              </button>
                              <button
                                className="ghost tiny"
                                type="button"
                                onClick={() => {
                                  selectAdminPriceCustomer(customer.id)
                                  window.requestAnimationFrame(() => {
                                    document.getElementById('admin-customer-prices')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                                  })
                                }}
                              >
                                {lang === 'fi' ? 'Aseta hinnat' : 'Set prices'}
                              </button>
                              <button
                                className="ghost tiny danger"
                                type="button"
                                disabled={customerActionCustomerId === customer.id}
                                onClick={() => void deleteAdminCustomer(customer.id)}
                              >
                                {customerActionCustomerId === customer.id && customerActionType === 'delete'
                                  ? (lang === 'fi' ? 'Poistetaan...' : 'Deleting...')
                                  : (lang === 'fi' ? 'Poista' : 'Delete')}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>
        ) : routeState.type === 'forgot-password' ? (
          <section className="section utility-page auth-page">
            <div className="utility-page-head">
              <div>
                <h1>{lang === 'fi' ? 'Unohditko salasanasi?' : 'Forgot your password?'}</h1>
                <p className="muted">
                  {lang === 'fi'
                    ? 'Sy\u00F6t\u00E4 tilillesi liitetty s\u00E4hk\u00F6postiosoite. L\u00E4het\u00E4mme sinulle linkin, jolla voit asettaa uuden salasanan.'
                    : 'Enter the email address connected to your account. We will send you a link to set a new password.'}
                </p>
              </div>
            </div>
            <div className="auth-shell">
              <div className="card auth-card password-auth-card">
                {passwordResetNotice && <div className="success" role="status">{passwordResetNotice}</div>}
                {passwordResetError && <div className="error" role="alert">{passwordResetError}</div>}
                <form
                  className="checkout-form checkout-form-wide"
                  onSubmit={(event) => {
                    event.preventDefault()
                    void handleForgotPassword()
                  }}
                >
                  <div className="field">
                    <label htmlFor="forgot-password-email">{lang === 'fi' ? 'S\u00E4hk\u00F6posti' : 'Email'}</label>
                    <input
                      id="forgot-password-email"
                      type="email"
                      autoComplete="email"
                      value={forgotPasswordEmail}
                      onChange={(event) => setForgotPasswordEmail(event.target.value)}
                    />
                  </div>
                  <button className="primary" type="submit" disabled={passwordResetLoading}>
                    {passwordResetLoading
                      ? (lang === 'fi' ? 'L\u00E4hetet\u00E4\u00E4n...' : 'Sending...')
                      : (lang === 'fi' ? 'L\u00E4het\u00E4 palautuslinkki' : 'Send reset link')}
                  </button>
                </form>
                <button className="auth-text-link" type="button" onClick={() => goToAuth('login', null)}>
                  {lang === 'fi' ? 'Takaisin kirjautumiseen' : 'Back to sign in'}
                </button>
              </div>
            </div>
          </section>
        ) : routeState.type === 'reset-password' ? (
          <section className="section utility-page auth-page">
            <div className="utility-page-head">
              <div>
                <h1>{lang === 'fi' ? 'Vaihda salasana' : 'Change password'}</h1>
                <p className="muted">
                  {lang === 'fi' ? 'Aseta asiakastilillesi uusi salasana.' : 'Set a new password for your customer account.'}
                </p>
              </div>
            </div>
            <div className="auth-shell">
              <div className="card auth-card password-auth-card">
                {resetTokenStatus === 'checking' ? (
                  <p className="muted" role="status">{lang === 'fi' ? 'Tarkistetaan vaihtolinkki\u00E4...' : 'Checking reset link...'}</p>
                ) : passwordResetNotice ? (
                  <>
                    <div className="success" role="status">{passwordResetNotice}</div>
                    <button className="primary" type="button" onClick={() => goToAuth('login', null)}>
                      {lang === 'fi' ? 'Kirjaudu sis\u00E4\u00E4n' : 'Sign in'}
                    </button>
                  </>
                ) : resetTokenStatus === 'invalid' ? (
                  <>
                    <div className="error" role="alert">
                      {lang === 'fi' ? 'Salasanan vaihtolinkki on virheellinen tai vanhentunut.' : 'The password reset link is invalid or has expired.'}
                    </div>
                    <button className="primary" type="button" onClick={() => navigateTo('/tili/unohditko-salasanasi')}>
                      {lang === 'fi' ? 'Pyyd\u00E4 uusi palautuslinkki' : 'Request a new reset link'}
                    </button>
                  </>
                ) : (
                  <>
                    {passwordResetError && <div className="error" role="alert">{passwordResetError}</div>}
                    <form
                      className="checkout-form checkout-form-wide"
                      onSubmit={(event) => {
                        event.preventDefault()
                        void handlePasswordReset()
                      }}
                    >
                      <div className="field">
                        <label htmlFor="reset-password">{lang === 'fi' ? 'Uusi salasana' : 'New password'}</label>
                        <input
                          id="reset-password"
                          type="password"
                          autoComplete="new-password"
                          minLength={8}
                          value={passwordResetForm.password}
                          onChange={(event) => setPasswordResetForm((prev) => ({ ...prev, password: event.target.value }))}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="reset-password-confirm">{lang === 'fi' ? 'Uusi salasana uudelleen' : 'Repeat new password'}</label>
                        <input
                          id="reset-password-confirm"
                          type="password"
                          autoComplete="new-password"
                          minLength={8}
                          value={passwordResetForm.passwordConfirm}
                          onChange={(event) => setPasswordResetForm((prev) => ({ ...prev, passwordConfirm: event.target.value }))}
                        />
                      </div>
                      <button className="primary" type="submit" disabled={passwordResetLoading}>
                        {passwordResetLoading
                          ? (lang === 'fi' ? 'Tallennetaan...' : 'Saving...')
                          : (lang === 'fi' ? 'Tallenna uusi salasana' : 'Save new password')}
                      </button>
                    </form>
                  </>
                )}
              </div>
            </div>
          </section>
        ) : routeState.type === 'auth' ? (
          <section className="section utility-page auth-page">
            <div className="utility-page-head">
              <div>
                <h1>
                  {customerProfile
                    ? (lang === 'fi' ? 'Oma tili' : 'My account')
                    : routeState.authMode === 'register'
                      ? (lang === 'fi' ? 'Rekisteröidy' : 'Register')
                      : (lang === 'fi' ? 'Kirjaudu' : 'Sign in')}
                </h1>
                <p className="muted">
                  {customerProfile
                    ? (lang === 'fi'
                        ? 'Tarkastele tilauksiasi ja yrityksesi tietoja yhdessä paikassa.'
                        : 'View your orders and company details in one place.')
                    : lang === 'fi'
                      ? 'Luo yritystili tai kirjaudu sisään, jotta voit tehdä tilauksia verkossa.'
                      : 'Create a company account or sign in to place orders online.'}
                </p>
              </div>
              {customerProfile && (
                <button className="ghost account-continue-button" type="button" onClick={() => goToSection('products')}>
                  {lang === 'fi' ? 'Jatka ostoksia' : 'Continue shopping'} <span aria-hidden="true">{'\u2192'}</span>
                </button>
              )}
            </div>

            {customerSessionLoading ? (
              <div className="auth-shell">
                <div className="card auth-card">
                  <p className="muted">{lang === 'fi' ? 'Tarkistetaan asiakastiliä...' : 'Checking your customer account...'}</p>
                </div>
              </div>
            ) : customerProfile ? (
              <div className="account-dashboard" id="account-overview">
                <details className="card account-orders-section" id="account-orders">
                  <summary className="account-orders-toggle">
                    <span className="account-orders-toggle-copy">
                      <strong>{lang === 'fi' ? 'Tilaukset' : 'Orders'}</strong>
                      <span className="account-orders-toggle-closed">
                        {lang === 'fi' ? 'Avaa tilaushistoria' : 'Show order history'}
                      </span>
                      <span className="account-orders-toggle-open">
                        {lang === 'fi' ? 'Piilota tilaushistoria' : 'Hide order history'}
                      </span>
                    </span>
                    <span className="account-orders-count">
                      {customerOrders.length} {lang === 'fi' ? 'tilausta' : 'orders'}
                    </span>
                  </summary>
                  <div className="account-orders-content">
                    <div className="account-orders-head">
                      <div>
                        <h2>{lang === 'fi' ? 'Viimeisimmät tilaukset' : 'Latest orders'}</h2>
                        <p className="muted small">
                          {lang === 'fi' ? 'Seuraa toimituksia ja tarkastele aiempia ostoksia.' : 'Track deliveries and review previous purchases.'}
                        </p>
                      </div>
                    </div>
                    {customerOrdersError && <div className="error" role="alert">{customerOrdersError}</div>}
                    {customerOrdersLoading ? (
                      <p className="muted">{lang === 'fi' ? 'Haetaan tilauksia...' : 'Loading orders...'}</p>
                    ) : customerOrders.length === 0 ? (
                      <div className="account-orders-empty">
                        <strong>{lang === 'fi' ? 'Ei aiempia tilauksia' : 'No previous orders'}</strong>
                        <span className="muted small">
                          {lang === 'fi' ? 'Hyväksytyt tilaukset näkyvät täällä.' : 'Confirmed orders will appear here.'}
                        </span>
                      </div>
                    ) : (
                      <div className="account-orders-list">
                        {customerOrders.map((order) => (
                          <article className="account-order-card" key={order.id}>
                          <div className="account-order-top">
                            <div>
                              <strong>{lang === 'fi' ? 'Tilaus' : 'Order'} #{order.id}</strong>
                              <p className="muted small">{formatDateTime(order.createdAt, lang)}</p>
                            </div>
                            <span className={`order-badge ${order.status === 'delivered' ? 'is-delivered' : order.status === 'shipped' ? 'is-shipped' : 'is-new'}`}>
                              {order.status === 'delivered'
                                ? (lang === 'fi' ? 'Toimitettu' : 'Delivered')
                                : order.status === 'shipped'
                                  ? (lang === 'fi' ? 'Matkalla' : 'Shipped')
                                  : (lang === 'fi' ? 'Vastaanotettu' : 'Received')}
                            </span>
                          </div>
                          <div className="account-order-items">
                            {order.items.map((item, index) => (
                              <div className="account-order-item" key={`${order.id}-${item.productId}-${index}`}>
                                <div className="account-order-product">
                                  <span className="account-product-icon" aria-hidden="true">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                      <path d="m4 7.5 8-4 8 4-8 4z" />
                                      <path d="M4 7.5v9l8 4 8-4v-9" />
                                      <path d="M12 11.5v9" />
                                    </svg>
                                  </span>
                                  <span>
                                    <strong>{item.name}</strong>
                                    <span className="muted small">
                                      {item.quantity} {lang === 'fi' ? 'kpl' : 'pcs'}
                                    </span>
                                    {item.selectedOptions && item.selectedOptions.length > 0 && (
                                      <span className="admin-order-option-text">{formatSelectedOptionsText(item.selectedOptions)}</span>
                                    )}
                                    <span className="account-product-sku muted small">
                                      {lang === 'fi' ? 'Tuotenumero' : 'Product number'}: {item.sku ?? item.productId}
                                    </span>
                                  </span>
                                </div>
                                <strong>{item.quantity} {'\u00D7'} {formatPrice(item.unitPrice, lang)} {'\u20AC'}</strong>
                              </div>
                            ))}
                          </div>
                          {order.deliveryDate && (
                            <p className="account-order-delivery-date muted small">
                              {lang === 'fi' ? 'Toivottu toimituspäivä' : 'Requested delivery date'}: {formatCalendarDate(order.deliveryDate, lang)}
                            </p>
                          )}
                          <div className="account-order-footer">
                            <span className="account-order-footer-meta muted small">
                              <span>{lang === 'fi' ? 'Toimitus' : 'Delivery'} {formatPrice(order.shipping, lang)} {'\u20AC'} ({lang === 'fi' ? 'alv 0 %' : 'VAT 0%'})</span>
                              <span>
                                {order.paymentMethod === 'paytrail'
                                  ? (lang === 'fi' ? 'Maksutapa: kortti' : 'Payment method: card')
                                  : (lang === 'fi' ? 'Maksutapa: lasku' : 'Payment method: invoice')}
                              </span>
                            </span>
                            <span className="account-order-total">
                              <span className="muted small">{lang === 'fi' ? 'Yhteensä alv 0 %' : 'Total VAT 0%'}</span>
                              <strong>{formatPrice(order.total, lang)} {'\u20AC'}</strong>
                            </span>
                          </div>
                          </article>
                        ))}
                      </div>
                    )}
                    <p className="account-vat-note muted small">
                      {lang === 'fi' ? 'Kaikki hinnat näytetään ilman arvonlisäveroa (alv 0 %).' : 'All prices are shown excluding VAT (VAT 0%).'}
                    </p>
                  </div>
                </details>

                <aside className="account-side-column">
                  <section className="card account-company-card" id="account-company">
                    <h2>{lang === 'fi' ? 'Yrityksen tiedot' : 'Company details'}</h2>
                    <span className="account-active-status">
                      <span aria-hidden="true" /> {lang === 'fi' ? 'Yritystili aktiivinen' : 'Company account active'}
                    </span>
                    <dl className="account-company-details">
                      <div>
                        <dt>{lang === 'fi' ? 'Yrityksen nimi' : 'Company name'}</dt>
                        <dd>{customerProfile.companyName}</dd>
                      </div>
                      <div>
                        <dt>{lang === 'fi' ? 'Yhteyshenkilö' : 'Contact person'}</dt>
                        <dd>{customerDisplayName}</dd>
                      </div>
                      <div>
                        <dt>{lang === 'fi' ? 'Sähköpostiosoite' : 'Email address'}</dt>
                        <dd>{customerProfile.email}</dd>
                      </div>
                      <div className="account-company-details-row">
                        <span>
                          <dt>{lang === 'fi' ? 'Y-tunnus' : 'Business ID'}</dt>
                          <dd>{customerProfile.businessId}</dd>
                        </span>
                        <span>
                          <dt>{lang === 'fi' ? 'Puhelin' : 'Phone'}</dt>
                          <dd>{customerProfile.phone}</dd>
                        </span>
                      </div>
                    </dl>
                  </section>
                  <section className="card account-help-card">
                    <div className="account-help-title">
                      <span className="account-help-icon" aria-hidden="true">?</span>
                      <h3>{lang === 'fi' ? 'Tarvitsetko apua?' : 'Need help?'}</h3>
                    </div>
                    <p className="muted small">
                      {lang === 'fi'
                        ? 'Autamme mielellämme tilauksiin ja yritysasiakkuuteen liittyvissä kysymyksissä.'
                        : 'We are happy to help with orders and business account questions.'}
                    </p>
                    <button className="account-help-link" type="button" onClick={goToContact}>
                      {lang === 'fi' ? 'Ota yhteyttä' : 'Contact us'} {'\u2192'}
                    </button>
                  </section>
                </aside>

                <details className="card account-password-details account-password-card" id="account-password">
                  <summary>{lang === 'fi' ? 'Vaihda salasana' : 'Change password'}</summary>
                  <div className="account-password-section">
                    <p className="muted small">
                      {lang === 'fi' ? 'Vahvista nykyinen salasanasi ja aseta uusi salasana.' : 'Confirm your current password and set a new one.'}
                    </p>
                    {passwordChangeNotice && <div className="success" role="status">{passwordChangeNotice}</div>}
                    {passwordChangeError && <div className="error" role="alert">{passwordChangeError}</div>}
                    <form
                      className="checkout-form checkout-form-wide"
                      onSubmit={(event) => {
                        event.preventDefault()
                        void handleLoggedInPasswordChange()
                      }}
                    >
                      <div className="field">
                        <label htmlFor="current-password">{lang === 'fi' ? 'Nykyinen salasana' : 'Current password'}</label>
                        <input
                          id="current-password"
                          type="password"
                          autoComplete="current-password"
                          value={passwordChangeForm.currentPassword}
                          onChange={(event) => setPasswordChangeForm((prev) => ({ ...prev, currentPassword: event.target.value }))}
                        />
                      </div>
                      <div className="form-row">
                        <div className="field">
                          <label htmlFor="account-new-password">{lang === 'fi' ? 'Uusi salasana' : 'New password'}</label>
                          <input
                            id="account-new-password"
                            type="password"
                            autoComplete="new-password"
                            minLength={8}
                            value={passwordChangeForm.password}
                            onChange={(event) => setPasswordChangeForm((prev) => ({ ...prev, password: event.target.value }))}
                          />
                        </div>
                        <div className="field">
                          <label htmlFor="account-new-password-confirm">{lang === 'fi' ? 'Uusi salasana uudelleen' : 'Repeat new password'}</label>
                          <input
                            id="account-new-password-confirm"
                            type="password"
                            autoComplete="new-password"
                            minLength={8}
                            value={passwordChangeForm.passwordConfirm}
                            onChange={(event) => setPasswordChangeForm((prev) => ({ ...prev, passwordConfirm: event.target.value }))}
                          />
                        </div>
                      </div>
                      <button className="primary" type="submit" disabled={passwordChangeLoading}>
                        {passwordChangeLoading
                          ? (lang === 'fi' ? 'Tallennetaan...' : 'Saving...')
                          : (lang === 'fi' ? 'Tallenna uusi salasana' : 'Save new password')}
                      </button>
                    </form>
                  </div>
                </details>
              </div>
            ) : (
              <div className="auth-shell auth-shell-grid">
                <div className="card auth-card">
                  <div className="auth-tabs">
                    <button
                      className={`auth-tab ${routeState.authMode === 'login' ? 'active' : ''}`}
                      type="button"
                      onClick={() => goToAuth('login', routeState.nextPath, true)}
                    >
                      {lang === 'fi' ? 'Kirjaudu' : 'Sign in'}
                    </button>
                    <button
                      className={`auth-tab ${routeState.authMode === 'register' ? 'active' : ''}`}
                      type="button"
                      onClick={() => goToAuth('register', routeState.nextPath, true)}
                    >
                      {lang === 'fi' ? 'Rekister\u00F6idy' : 'Register'}
                    </button>
                  </div>

                  {authNotice && <div className="success">{authNotice}</div>}
                  {authError && <div className="error">{authError}</div>}

                  {routeState.authMode === 'login' ? (
                    <form
                      className="checkout-form checkout-form-wide"
                      onSubmit={(event) => {
                        event.preventDefault()
                        void handleCustomerLogin()
                      }}
                    >
                      <div className="field">
                        <label>{lang === 'fi' ? 'S\u00E4hk\u00F6posti' : 'Email'}</label>
                        <input
                          type="email"
                          value={loginForm.email}
                          onChange={(event) => setLoginForm((prev) => ({ ...prev, email: event.target.value }))}
                        />
                      </div>
                      <div className="field">
                        <label>{lang === 'fi' ? 'Salasana' : 'Password'}</label>
                        <input
                          type="password"
                          value={loginForm.password}
                          onChange={(event) => setLoginForm((prev) => ({ ...prev, password: event.target.value }))}
                        />
                      </div>
                      <button className="primary" type="submit" disabled={authLoading}>
                        {authLoading ? (lang === 'fi' ? 'Kirjaudutaan...' : 'Signing in...') : (lang === 'fi' ? 'Kirjaudu sis\u00E4\u00E4n' : 'Sign in')}
                      </button>
                      <a
                        className="auth-text-link"
                        href="/tili/unohditko-salasanasi"
                        onClick={(event) => {
                          event.preventDefault()
                          setPasswordResetError('')
                          setPasswordResetNotice('')
                          navigateTo('/tili/unohditko-salasanasi')
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }}
                      >
                        {lang === 'fi' ? 'Unohditko salasanasi?' : 'Forgot your password?'}
                      </a>
                    </form>
                  ) : (
                    <form
                      className="checkout-form checkout-form-wide"
                      onSubmit={(event) => {
                        event.preventDefault()
                        void handleCustomerRegister()
                      }}
                    >
                      <div className="form-row">
                        <div className="field">
                          <label>{lang === 'fi' ? 'Nimi' : 'First name'}</label>
                          <input
                            value={registerForm.firstName}
                            onChange={(event) => setRegisterForm((prev) => ({ ...prev, firstName: event.target.value }))}
                          />
                        </div>
                        <div className="field">
                          <label>{lang === 'fi' ? 'Sukunimi' : 'Last name'}</label>
                          <input
                            value={registerForm.lastName}
                            onChange={(event) => setRegisterForm((prev) => ({ ...prev, lastName: event.target.value }))}
                          />
                        </div>
                      </div>
                      <div className="field">
                        <label>{lang === 'fi' ? 'Yrityksen nimi' : 'Company name'}</label>
                        <input
                          value={registerForm.companyName}
                          onChange={(event) => setRegisterForm((prev) => ({ ...prev, companyName: event.target.value }))}
                        />
                      </div>
                      <div className="field">
                        <label>{lang === 'fi' ? 'Yrityksen y-tunnus' : 'Business ID'}</label>
                        <input
                          value={registerForm.businessId}
                          onChange={(event) => setRegisterForm((prev) => ({ ...prev, businessId: formatBusinessIdInput(event.target.value) }))}
                          placeholder="1234567-8"
                        />
                      </div>
                      <div className="field">
                        <label>{lang === 'fi' ? 'Verkkolaskuosoite (valinnainen)' : 'E-invoice address (optional)'}</label>
                        <input
                          maxLength={100}
                          value={registerForm.eInvoiceAddress}
                          onChange={(event) => setRegisterForm((prev) => ({ ...prev, eInvoiceAddress: event.target.value }))}
                        />
                        <span className="field-help">
                          {lang === 'fi'
                            ? 'Jos yrityksesi käyttää verkkolaskutusta, lisää osoite tähän. Voit täydentää tiedon myös myöhemmin.'
                            : 'Add the address if your company uses e-invoicing. It can also be added later.'}
                        </span>
                      </div>
                      <div className="field">
                        <label>{lang === 'fi' ? 'Puhelinnumero' : 'Phone number'}</label>
                        <input
                          type="tel"
                          inputMode="tel"
                          placeholder="+358 40 123 4567"
                          value={registerForm.phone}
                          onChange={(event) => setRegisterForm((prev) => ({ ...prev, phone: normalizePhoneInput(event.target.value) }))}
                        />
                      </div>
                      <div className="field">
                        <label>{lang === 'fi' ? 'S\u00E4hk\u00F6posti' : 'Email'}</label>
                        <input
                          type="email"
                          value={registerForm.email}
                          onChange={(event) => setRegisterForm((prev) => ({ ...prev, email: event.target.value }))}
                        />
                      </div>
                      <div className="field">
                        <label>{lang === 'fi' ? 'Salasana' : 'Password'}</label>
                        <input
                          type="password"
                          value={registerForm.password}
                          onChange={(event) => setRegisterForm((prev) => ({ ...prev, password: event.target.value }))}
                        />
                      </div>
                      <button className="primary" type="submit" disabled={authLoading}>
                        {authLoading ? (lang === 'fi' ? 'Luodaan tili\u00E4...' : 'Creating account...') : (lang === 'fi' ? 'Luo tili' : 'Create account')}
                      </button>
                    </form>
                  )}
                </div>

                <div className="card auth-side-card">
                  <span className="auth-kicker">{lang === 'fi' ? 'Tilaa yrityksellesi' : 'Order for your company'}</span>
                  <h2>{lang === 'fi' ? 'Näin tilaaminen toimii' : 'How ordering works'}</h2>
                  <p className="muted">
                    {lang === 'fi'
                        ? 'Voit kirjautua yritystilille tilataksesi laskulla tai verkkolaskulla. Voit myös jatkaa ilman rekisteröitymistä ja maksaa tilauksen suoraan kortilla.'
                        : 'Sign in with a company account to order by invoice or e-invoice. You can also continue without registering and pay directly by card.'}
                  </p>
                  <div className="account-grid">
                    <div>
                      <span className="muted small">{lang === 'fi' ? 'Korissa nyt' : 'Currently in cart'}</span>
                      <strong>{totalItems} {lang === 'fi' ? 'tuotetta' : 'items'}</strong>
                    </div>
                    <div>
                      <span className="muted small">{lang === 'fi' ? 'V\u00E4lisumma' : 'Subtotal'}</span>
                      <strong>{formatPrice(subtotal, lang)} €</strong>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        ) : routeState.type === 'cart' ? (
          <section className="section utility-page cart-page">
            <div className="utility-page-head">
              <div>
                <h1>{t.cartTitle}</h1>
                <p className="muted">
                  {lang === 'fi'
                    ? 'Tarkista ostoskorin sisältö, päivitä määrät ja siirry kassalle omalla yritystililläsi.'
                    : 'Review your cart, update quantities and continue to checkout with your company account.'}
                </p>
              </div>
              {cartItems.length > 0 && (
                <button className="ghost small" type="button" onClick={clearCart}>
                  {t.clearCart}
                </button>
              )}
            </div>

            <div className="checkout cart-page-layout">
              <div className="cart-page-main">
                {cartItems.length === 0 ? (
                  <div className="card empty-state-card">
                    <h2>{lang === 'fi' ? 'Ostoskori on vielä tyhjä' : 'Your cart is still empty'}</h2>
                    <p className="muted">
                      {lang === 'fi'
                        ? 'Lisää tuotteita katalogista, niin pääset jatkamaan kassalle.'
                        : 'Add products from the catalog and then continue to checkout.'}
                    </p>
                    <button className="primary" type="button" onClick={() => goToSection('products')}>
                      {lang === 'fi' ? 'Selaa tuotteita' : 'Browse products'}
                    </button>
                  </div>
                ) : (
                  <div className="cart-page-items">
                    {cartItems.map((item) => (
                      <article key={item.id} className="card cart-page-item">
                        <img className="cart-page-image" src={getProductImage(item.product)} alt={getProductAlt(item.product)} loading="lazy" />
                        <div className="cart-page-item-body">
                          <div className="cart-page-item-copy">
                            <strong>{item.product.name}</strong>
                            <span className="muted small">SKU {item.product.sku}</span>
                            {item.selectedOptions.length > 0 && <span className="muted small">{formatSelectedOptionsText(item.selectedOptions)}</span>}
                            <span className="tag">
                              {formatPrice(getResolvedUnitPrice(item.product, item.selectedOptions), lang)} € {getPriceUnitSuffix(getResolvedPriceUnit(item.product, item.selectedOptions), t.product.vatNote)}
                            </span>
                          </div>
                          <div className="cart-page-item-tools">
                            <div className="cart-actions">
                              <button className="ghost" type="button" onClick={() => updateCartLineQuantity(item.id, -1)}>
                                -
                              </button>
                              <span>{item.quantity}</span>
                              <button className="ghost" type="button" onClick={() => updateCartLineQuantity(item.id, 1)}>
                                +
                              </button>
                            </div>
                            <div className="cart-page-line-total">
                              <span className="muted small">{lang === 'fi' ? 'Rivin summa alv 0%' : 'Line total excl. VAT'}</span>
                              <strong>{formatPrice(getResolvedUnitPrice(item.product, item.selectedOptions) * item.quantity, lang)} €</strong>
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}

                {cartSuggestions.length > 0 && (
                  <section className="cart-suggestions">
                    <div className="utility-page-head compact">
                      <div>
                        <h2>{lang === 'fi' ? 'Muut asiakkaat lisäävät usein myös näitä' : 'Customers often add these too'}</h2>
                      </div>
                    </div>
                    <div className="grid featured-grid">
                      {cartSuggestions.map((item) => (
                        <div key={`cart-suggestion-${item.id}`} className="card product-card featured-card">
                          <button className="product-card-button" type="button" onClick={() => openProduct(item)}>
                            <div className="product-link">
                              <img className="product-image" src={getProductImage(item)} alt={getProductAlt(item)} loading="lazy" />
                              <strong className="product-name">{item.name}</strong>
                            </div>
                            <div className="product-body">
                              <div className="price-block">
                                <span className="muted">
                                  {formatPrice(grossPrice(item.price), lang)} € {lang === 'fi' ? '(sis. alv)' : '(incl. VAT)'}
                                </span>
                                <span className="price-top">
                                  <span className="price-main">{formatPrice(item.price, lang)} €</span>
                                  <span className="price-suffix">{getPriceUnitSuffix(item.priceUnit, t.product.vatNote)}</span>
                                </span>
                              </div>
                            </div>
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>

              <aside className="cart cart-page-summary">
                <div className="cart-header">
                  <h2>{lang === 'fi' ? 'Yhteenveto' : 'Summary'}</h2>
                </div>
                <div className="cart-summary">
                  <div>
                    <span>{lang === 'fi' ? 'Välisumma alv 0%' : 'Subtotal excl. VAT'}</span>
                    <strong>{formatPrice(subtotal, lang)} €</strong>
                  </div>
                  <div>
                    <span>{lang === 'fi' ? 'Toimitus' : 'Delivery'}</span>
                    <strong>{deliverySummaryValue}</strong>
                  </div>
                  <div>
                    <span>{lang === 'fi' ? 'ALV 25,5 %' : 'VAT 25.5%'}</span>
                    <strong>{vatSummaryValue}</strong>
                  </div>
                  <div className="cart-total">
                    <span>{lang === 'fi' ? 'Verollinen yhteens\u00E4' : 'Total incl. VAT'}</span>
                    <strong>{grossTotalSummaryValue}</strong>
                  </div>
                </div>

                {!customerProfile ? (
                  <div className="account-note cart-auth-note">
                    <p className="muted">
                      {lang === 'fi'
                        ? 'Voit kirjautua yritystilille tilataksesi laskulla tai verkkolaskulla. Voit myös jatkaa ilman rekisteröitymistä ja maksaa tilauksen suoraan kortilla.'
                        : 'Sign in with a company account to order by invoice or e-invoice. You can also continue without registering and pay directly by card.'}
                    </p>
                    <div className="auth-actions">
                      <button className="primary" type="button" onClick={() => goToAuth('login', '/kassa')}>
                        {lang === 'fi' ? 'Kirjaudu' : 'Sign in'}
                      </button>
                      <button className="ghost" type="button" onClick={() => goToAuth('register', '/kassa')}>
                        {lang === 'fi' ? 'Rekister\u00F6idy' : 'Register'}
                      </button>
                      <button className="ghost" type="button" onClick={goToGuestCheckout}>
                        {lang === 'fi' ? 'Jatka rekister\u00F6im\u00E4tt\u00E4' : 'Continue without registering'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="account-note">
                    <span className="muted small">{lang === 'fi' ? 'Kirjautunut k\u00E4ytt\u00E4j\u00E4' : 'Signed in as'}</span>
                    <strong>{customerProfile.companyName}</strong>
                    <span className="muted small">{customerDisplayName}</span>
                  </div>
                )}

                {customerProfile ? (
                  <button className="primary full" type="button" onClick={goToCheckout} disabled={cartItems.length === 0 || customerSessionLoading}>
                    {lang === 'fi' ? 'Jatka kassalle' : 'Continue to checkout'}
                  </button>
                ) : null}
              </aside>
            </div>
          </section>
        ) : routeState.type === 'checkout' ? (
          <section className="section utility-page checkout-page">
            <div className="utility-page-head">
              <div>
                <h1>{lang === 'fi' ? 'Kassa' : 'Checkout'}</h1>
                <p className="muted">
                  {lang === 'fi'
                    ? (isGuestCheckout ? 'T\u00E4yt\u00E4 yhteystiedot ja toimitusosoite. Maksu jatkuu suoraan Paytrail-maksuun.' : 'T\u00E4yt\u00E4 osoitetiedot ja valitse maksatko laskulla vai korttimaksulla.')
                    : (isGuestCheckout ? 'Fill in your contact details and delivery address. Payment continues directly to Paytrail payment.' : 'Fill in your addresses and choose invoice or card payment.')}
                </p>
              </div>
            </div>

            {orderSent ? (
              renderOrderSuccessCard()
            ) : customerSessionLoading && !isGuestCheckout ? (
              <div className="card auth-card">
                <p className="muted">{lang === 'fi' ? 'Tarkistetaan asiakastili\u00E4...' : 'Checking your customer account...'}</p>
              </div>
            ) : !customerProfile && !isGuestCheckout ? (
              <div className="card auth-required-card">
                <h2>{lang === 'fi' ? 'Kirjaudu jatkaaksesi kassalle' : 'Sign in to continue to checkout'}</h2>
                <p className="muted">
                  {lang === 'fi'
                    ? 'Voit kirjautua yritystilille tilataksesi laskulla tai verkkolaskulla. Voit myös jatkaa ilman rekisteröitymistä ja maksaa tilauksen suoraan kortilla.'
                    : 'Sign in with a company account to order by invoice or e-invoice. You can also continue without registering and pay directly by card.'}
                </p>
                <div className="auth-actions">
                  <button className="primary" type="button" onClick={() => goToAuth('login', '/kassa')}>
                    {lang === 'fi' ? 'Kirjaudu' : 'Sign in'}
                  </button>
                  <button className="ghost" type="button" onClick={() => goToAuth('register', '/kassa')}>
                    {lang === 'fi' ? 'Rekister\u00F6idy' : 'Register'}
                  </button>
                  <button className="ghost" type="button" onClick={goToGuestCheckout}>
                    {lang === 'fi' ? 'Jatka rekister\u00F6im\u00E4tt\u00E4' : 'Continue without registering'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="checkout checkout-page-layout">
                <div className="checkout-main">
                  <div className="card account-summary-card">
                    <span className="auth-kicker">{isGuestCheckout ? (lang === 'fi' ? 'Korttimaksu ilman tili\u00E4' : 'Card payment without account') : (lang === 'fi' ? 'Kirjautunut asiakas' : 'Signed-in customer')}</span>
                    <h2>{isGuestCheckout ? (checkoutForm.company || (lang === 'fi' ? 'Vieraskassa' : 'Guest checkout')) : customerProfile?.companyName}</h2>
                    <p className="muted">
                      {isGuestCheckout
                        ? [checkoutForm.contact, checkoutForm.email, checkoutForm.phone].filter(Boolean).join(' \u00B7 ') || (lang === 'fi' ? 'T\u00E4yt\u00E4 tiedot jatkaaksesi korttimaksuun.' : 'Fill in your details to continue to card payment.')
                        : `${customerDisplayName} \u00B7 ${customerProfile?.email ?? ''} \u00B7 ${customerProfile?.phone ?? ''}`}
                    </p>
                  </div>

                  {orderSent ? null : (
                    <>
                      {formError && <div ref={checkoutErrorRef} className="error" tabIndex={-1}>{formError}</div>}
                      <form
                        className="checkout-form checkout-form-wide"
                        onSubmit={(event) => {
                          event.preventDefault()
                          void handleOrder()
                        }}
                      >
                        {isGuestCheckout && (
                          <div className="checkout-form-block">
                            <h2>{lang === 'fi' ? 'Yhteystiedot' : 'Contact details'}</h2>
                            <div className="field">
                              <label>{lang === 'fi' ? 'Yrityksen nimi' : 'Company name'}</label>
                              <input
                                value={checkoutForm.company}
                                onChange={(event) => {
                                  const nextValue = event.target.value
                                  updateForm('company', nextValue)
                                  if (!isGuestCheckout && (!checkoutForm.billingCompany || checkoutForm.billingCompany === checkoutForm.company)) {
                                    updateForm('billingCompany', nextValue)
                                  }
                                }}
                              />
                            </div>
                            <div className="field">
                              <label>{lang === 'fi' ? 'Yhteyshenkilö' : 'Contact person'}</label>
                              <input value={checkoutForm.contact} onChange={(event) => updateForm('contact', event.target.value)} />
                            </div>
                            <div className="form-row">
                              <div className="field">
                                <label>{t.form.email}</label>
                                <input value={checkoutForm.email} onChange={(event) => updateForm('email', event.target.value)} />
                              </div>
                              <div className="field">
                                <label>{t.form.phone}</label>
                                <input
                                  type="tel"
                                  inputMode="tel"
                                  placeholder="+358 40 123 4567"
                                  value={checkoutForm.phone}
                                  onChange={(event) => updateForm('phone', normalizePhoneInput(event.target.value))}
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="checkout-form-block">
                          <h2>{lang === 'fi' ? 'Toimitusosoite' : 'Delivery address'}</h2>
                          <div className="field">
                            <label>{t.form.address} *</label>
                            <input value={checkoutForm.deliveryAddress} onChange={(event) => updateForm('deliveryAddress', event.target.value)} />
                          </div>
                          <div className="form-row">
                            <div className="field">
                              <label>{t.form.zip} *</label>
                              <input value={checkoutForm.deliveryZip} inputMode="numeric" onChange={(event) => updateForm('deliveryZip', formatPostalCodeInput(event.target.value))} />
                            </div>
                            <div className="field">
                              <label>{t.form.city} *</label>
                              <input value={checkoutForm.deliveryCity} onChange={(event) => updateForm('deliveryCity', event.target.value)} />
                            </div>
                          </div>
                          <div className="field">
                            <label>{t.form.deliveryDate}</label>
                            <DeliveryCalendar
                              lang={lang}
                              min={minDeliveryDate}
                              value={checkoutForm.deliveryDate}
                              onChange={(value) => updateForm('deliveryDate', value)}
                            />
                          </div>
                        </div>

                        {!isGuestCheckout && <div className="checkout-form-block">
                          <div className="checkout-form-block-head">
                            <h2>{lang === 'fi' ? 'Laskutustiedot' : 'Billing details'}</h2>
                            <span className="checkout-form-hint">
                              {lang === 'fi'
                                ? 'Verkkolaskua varten t\u00E4yt\u00E4 verkkolaskuosoite. Tavallista laskua varten j\u00E4t\u00E4 se tyhj\u00E4ksi ja t\u00E4yt\u00E4 laskutusosoite.'
                                : 'For e-invoicing, enter an e-invoice address. For a regular invoice, leave it blank and enter the billing address.'}
                            </span>
                          </div>
                          <div className="field">
                            <label>{t.form.billingCompany}{selectedPaymentMethod === 'invoice' ? ' *' : ''}</label>
                            <input value={checkoutForm.billingCompany} onChange={(event) => updateForm('billingCompany', event.target.value)} />
                          </div>
                          <div className="field e-invoice-field">
                            <label>{t.form.eInvoiceAddress} ({lang === 'fi' ? 'valinnainen' : 'optional'})</label>
                            <input
                              maxLength={100}
                              value={checkoutForm.eInvoiceAddress}
                              onChange={(event) => updateForm('eInvoiceAddress', event.target.value)}
                            />
                            <span className="field-help">
                              {lang === 'fi'
                                ? 'T\u00E4yt\u00E4 t\u00E4m\u00E4, jos haluat laskun verkkolaskuna. Muussa tapauksessa t\u00E4yt\u00E4 alla oleva tavallisen laskun osoite.'
                                : 'Enter this for an e-invoice. Otherwise, fill in the regular billing address below.'}
                            </span>
                          </div>
                          <div className="field">
                            <label>{t.form.billingAddress}</label>
                            <input value={checkoutForm.billingAddress} onChange={(event) => updateForm('billingAddress', event.target.value)} />
                          </div>
                          <div className="form-row">
                            <div className="field">
                              <label>{t.form.zip}</label>
                              <input value={checkoutForm.billingZip} inputMode="numeric" onChange={(event) => updateForm('billingZip', formatPostalCodeInput(event.target.value))} />
                            </div>
                            <div className="field">
                              <label>{t.form.city}</label>
                              <input value={checkoutForm.billingCity} onChange={(event) => updateForm('billingCity', event.target.value)} />
                            </div>
                          </div>
                        </div>}

                        <div className="field">
                          <label>{t.form.notes}</label>
                          <textarea rows={4} value={checkoutForm.notes} onChange={(event) => updateForm('notes', event.target.value)} />
                        </div>

                        <div className="checkout-form-block">
                          <h2>{lang === 'fi' ? 'Maksutapa' : 'Payment method'}</h2>
                          <div className="payment-methods">
                            {!isGuestCheckout && (
                              <label className={`payment-method-card ${selectedPaymentMethod === 'invoice' ? 'active' : ''}`}>
                                <input
                                  type="radio"
                                  name="payment-method"
                                  checked={selectedPaymentMethod === 'invoice'}
                                  onChange={() => updateForm('paymentMethod', 'invoice')}
                                />
                                <div className="payment-method-body">
                                  <div className="payment-method-media">
                                    <InvoiceIcon />
                                  </div>
                                  <div className="payment-method-copy">
                                    <strong>{lang === 'fi' ? 'Lasku' : 'Invoice'}</strong>
                                  </div>
                                </div>
                              </label>
                            )}
                            <label className={`payment-method-card ${selectedPaymentMethod === 'card' ? 'active' : ''}`}>
                              <input
                                type="radio"
                                name="payment-method"
                                checked={selectedPaymentMethod === 'card'}
                                onChange={() => updateForm('paymentMethod', 'card')}
                                disabled={isGuestCheckout}
                              />
                              <div className="payment-method-body">
                                <div className="payment-method-media">
                                  <img className="payment-method-logo" src={paytrailBadge} alt="Paytrail" />
                                </div>
                                <div className="payment-method-copy">
                                  <strong>{lang === 'fi' ? 'Korttimaksu' : 'Card payment'}</strong>
                                  <div
                                    className="payment-brand-row"
                                    aria-label={lang === 'fi' ? 'Hyväksytyt kortit: Visa, Mastercard ja American Express' : 'Accepted cards: Visa, Mastercard and American Express'}
                                  >
                                    <span className="payment-brand-pill">
                                      <img className="payment-brand-logo visa" src={visaLogo} alt="" aria-hidden="true" />
                                    </span>
                                    <span className="payment-brand-pill">
                                      <img className="payment-brand-logo mastercard" src={mastercardLogo} alt="" aria-hidden="true" />
                                    </span>
                                    <span className="payment-brand-pill">
                                      <img className="payment-brand-logo amex" src={americanExpressLogo} alt="" aria-hidden="true" />
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </label>
                          </div>
                        </div>

                        <div className="checkout-form-actions">
                          <button className="ghost" type="button" onClick={goToCart}>
                            {lang === 'fi' ? 'Takaisin ostoskoriin' : 'Back to cart'}
                          </button>
                          <button className="primary" type="submit" disabled={placingOrder || totalItems === 0}>
                            {placingOrder
                              ? (lang === 'fi' ? 'Käsitellään...' : 'Processing...')
                              : selectedPaymentMethod === 'card'
                                ? (lang === 'fi' ? 'Siirry korttimaksuun' : 'Continue to card payment')
                                : (lang === 'fi' ? 'Lähetä tilaus' : 'Place order')}
                          </button>
                        </div>
                      </form>
                    </>
                  )}
                </div>

                <aside className="cart cart-page-summary">
                  <div className="cart-header">
                    <h2>{lang === 'fi' ? 'Tilauksen yhteenveto' : 'Order summary'}</h2>
                  </div>
                  {cartItems.length === 0 ? (
                    <p className="muted">{t.cartEmpty}</p>
                  ) : (
                    <div className="cart-items">
                      {cartItems.map((item) => (
                        <div key={`checkout-${item.id}`} className="cart-item">
                          <div className="cart-item-info">
                            <strong>{item.product.name}</strong>
                            {item.selectedOptions.length > 0 && <span className="muted small">{formatSelectedOptionsText(item.selectedOptions)}</span>}
                            <span className="muted small">
                              {item.quantity} × {formatPrice(getResolvedUnitPrice(item.product, item.selectedOptions), lang)} €
                            </span>
                          </div>
                          <strong>{formatPrice(getResolvedUnitPrice(item.product, item.selectedOptions) * item.quantity, lang)} €</strong>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="cart-summary">
                    <div>
                      <span>{lang === 'fi' ? 'Välisumma alv 0%' : 'Subtotal excl. VAT'}</span>
                      <strong>{formatPrice(subtotal, lang)} €</strong>
                    </div>
                  <div>
                      <span>{lang === 'fi' ? 'Toimitus' : 'Delivery'}</span>
                      <strong>{deliverySummaryValue}</strong>
                  </div>
                  <div>
                    <span>{lang === 'fi' ? 'ALV 25,5 %' : 'VAT 25.5%'}</span>
                      <strong>{vatSummaryValue}</strong>
                  </div>
                  <div className="cart-total">
                    <span>{lang === 'fi' ? 'Verollinen yhteensä' : 'Total incl. VAT'}</span>
                      <strong>{grossTotalSummaryValue}</strong>
                  </div>
                </div>
                  {selectedPaymentMethod === 'invoice' && checkoutForm.eInvoiceAddress.trim() && (
                    <div className="account-note invoice-summary-note">
                      <span className="muted small">{lang === 'fi' ? 'Verkkolaskuosoite' : 'E-invoice address'}</span>
                      <strong>{checkoutForm.eInvoiceAddress.trim()}</strong>
                    </div>
                  )}
                  <div className="account-note payment-options-note">
                    <span className="muted small">{lang === 'fi' ? 'Maksutavat' : 'Payment options'}</span>
                    <div className="payment-option-list">
                      {!isGuestCheckout && (
                        <div className="payment-option-chip">
                          <div className="payment-option-chip-media">
                            <InvoiceIcon small />
                          </div>
                          <strong>{lang === 'fi' ? 'Lasku' : 'Invoice'}</strong>
                        </div>
                      )}
                      <div className="payment-option-chip">
                        <div className="payment-option-chip-media">
                          <img className="payment-option-chip-logo" src={paytrailBadge} alt="Paytrail" />
                        </div>
                        <strong>{lang === 'fi' ? 'Korttimaksu' : 'Card payment'}</strong>
                      </div>
                    </div>
                  </div>
                </aside>
              </div>
            )}
          </section>
        ) : routeState.type === 'terms' ? (
          <section className="section utility-page terms-page">
            <div className="utility-page-head">
              <div>
                <h1>{lang === 'fi' ? 'Tilaus- ja toimitusehdot' : 'Terms of sale and delivery'}</h1>
                <p className="muted">
                  {lang === 'fi'
                    ? 'Tältä sivulta löydät Suomen Paperitukun verkkokaupan myynti-, toimitus- ja maksuehdot.'
                    : 'This page contains the sales, delivery and payment terms of Suomen Paperitukku.'}
                </p>
              </div>
            </div>

            <div className="terms-layout">
              {renderedTermsSections.slice(0, 2).map((section) => (
                <article className="card terms-card" key={section.title}>
                  <h2>{section.title}</h2>
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </article>
              ))}

              <article className="card terms-card terms-card-verbatim">
                <h2>{renderedPaytrailTerms.title}</h2>
                {renderedPaytrailTerms.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </article>

              {renderedTermsSections.slice(2).map((section) => (
                <article className="card terms-card" key={section.title}>
                  <h2>{section.title}</h2>
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </article>
              ))}
            </div>
          </section>
        ) : routeState.type === 'paytrail-return' ? (
          <section className="section utility-page payment-return-page">
            <div className="utility-page-head">
              <div>
                <h1>{lang === 'fi' ? 'Maksun vahvistus' : 'Payment confirmation'}</h1>
                <p className="muted">
                  {lang === 'fi'
                    ? 'Vahvistamme korttimaksun lopputuloksen ennen tilauksen viimeistelyä.'
                    : 'We are confirming the card payment result before finalizing your order.'}
                </p>
              </div>
            </div>

            {paymentReturnLoading ? (
              <div className="card payment-return-card">
                <p className="muted">{lang === 'fi' ? 'Haetaan maksun tilaa...' : 'Checking payment status...'}</p>
              </div>
            ) : orderSent ? (
              renderOrderSuccessCard()
            ) : (
              <div className="card payment-return-card">
                <span className="payment-status-pill warning">
                  {routeState.paytrailResult === 'cancel'
                    ? (lang === 'fi' ? 'Maksu keskeytettiin' : 'Payment cancelled')
                    : (lang === 'fi' ? 'Maksu odottaa vahvistusta' : 'Payment pending')}
                </span>
                <h2>
                  {routeState.paytrailResult === 'cancel'
                    ? (lang === 'fi' ? 'Korttimaksu peruttiin' : 'Card payment was cancelled')
                    : (lang === 'fi' ? 'Tarkista maksun tila hetken kuluttua' : 'Please check the payment status again shortly')}
                </h2>
                <p className="muted">{paymentReturnMessage}</p>
                {lastOrderId && <p className="order-id">{lang === 'fi' ? 'Tilausnumero' : 'Order ID'}: <strong>{lastOrderId}</strong></p>}
                <div className="auth-actions">
                  <button className="primary" type="button" onClick={routeState.guestCheckout ? goToGuestCheckout : goToCheckout}>
                    {lang === 'fi' ? 'Palaa kassalle' : 'Return to checkout'}
                  </button>
                  <button className="ghost" type="button" onClick={goToCart}>
                    {lang === 'fi' ? 'Avaa ostoskori' : 'Open cart'}
                  </button>
                </div>
              </div>
            )}
          </section>
        ) : selectedProduct ? (
          <section className="section product-detail" id="product-detail">
            <nav className="breadcrumbs" aria-label="Breadcrumb">
              <a href="/" onClick={(event) => { event.preventDefault(); goHome() }}>
                {lang === 'fi' ? 'Etusivu' : 'Home'}
              </a>
              <span aria-hidden="true">/</span>
              {selectedCategory ? (
                <a
                  href={getCategoryHref(selectedCategory)}
                  onClick={(event) => {
                    event.preventDefault()
                    window.history.pushState({}, '', getCategoryHref(selectedCategory))
                    setRouteState(getRouteFromUrl())
                    setActiveCategory(selectedCategory.id)
                    setTimeout(() => {
                      document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' })
                    }, 0)
                  }}
                >
                  {lang === 'fi' ? selectedCategory.nameFi : selectedCategory.nameEn}
                </a>
              ) : (
                <span>{lang === 'fi' ? 'Tuotteet' : 'Products'}</span>
              )}
              <span aria-hidden="true">/</span>
              <span>{selectedProduct.name}</span>
            </nav>
            <button className="ghost back" onClick={closeProduct}>
              ← {t.backToProducts}
            </button>
            <div className="detail-layout">
              <div className="detail-media">
                <div className="detail-image-wrap">
                  <img
                    key={selectedProductImages[detailImageIndex] ?? getProductImage(selectedProduct)}
                    className="detail-image detail-image-fade"
                    src={selectedProductImages[detailImageIndex] ?? getProductImage(selectedProduct)}
                    alt={getProductAlt(selectedProduct)}
                    loading="eager"
                    fetchPriority="high"
                  />
                  {selectedProductImages.length > 1 && (
                    <>
                      <button className="detail-arrow detail-arrow-left" type="button" onClick={goPrevDetailImage} aria-label={lang === 'fi' ? 'Edellinen kuva' : 'Previous image'}>
                        ‹
                      </button>
                      <button className="detail-arrow detail-arrow-right" type="button" onClick={goNextDetailImage} aria-label={lang === 'fi' ? 'Seuraava kuva' : 'Next image'}>
                        ›
                      </button>
                    </>
                  )}
                </div>
                {selectedProductImages.length > 1 && (
                  <div className="detail-thumbs">
                    {selectedProductImages.map((image, index) => (
                      <button
                        key={`${image}-${index}`}
                        className={`detail-thumb ${detailImageIndex === index ? 'active' : ''}`}
                        type="button"
                        onClick={() => setDetailImageIndex(index)}
                      >
                        <img src={image} alt={`${getProductAlt(selectedProduct)} ${index + 1}`} loading="lazy" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="detail-info">
                <h1>{selectedProduct.name}</h1>
                <p className="detail-product-number">{selectedProduct.sku}</p>
                <p className="muted detail-description">{selectedProduct.description}</p>
                <div className="price-block">
                  <span className="muted">
                    {formatPrice(grossProductDisplayPrice(selectedProductUnitPrice), lang)} € {lang === 'fi' ? '(sis. alv)' : '(incl. VAT)'}
                  </span>
                  <span className="price-top">
                    <span className="price-main">{formatPrice(selectedProductUnitPrice, lang)} €</span>
                    <span className="price-suffix">{getPriceUnitSuffix(getResolvedPriceUnit(selectedProduct, selectedProductOptions), t.product.vatNote)}</span>
                  </span>
                  {selectedProduct.unitNote && <span className="muted">{selectedProduct.unitNote}</span>}
                </div>
                {selectedProductOptionGroups.length > 0 && (
                  <div className="product-options">
                    {selectedProductOptionGroups.map((group) => (
                      <div key={group.id} className="product-option-group">
                        <div className="product-option-group-head">
                          <strong>{group.name}</strong>
                          {group.values.some((value) => value.detail || value.price !== undefined) && (
                            <span className="muted small">{getOptionMetaHeader(group.name, lang)}</span>
                          )}
                        </div>
                        <div className="product-option-list">
                          {group.values.map((value) => {
                            const checked = (selectedOptionSelections[group.id] || group.values[0]?.id) === value.id
                            return (
                              <label key={value.id} className={`product-option-row ${checked ? 'active' : ''}`}>
                                <span className="product-option-main">
                                  <input
                                    type="radio"
                                    name={`product-option-${group.id}`}
                                    checked={checked}
                                    onChange={() => setSelectedOptionSelections((prev) => ({ ...prev, [group.id]: value.id }))}
                                  />
                                  <span>{value.label}</span>
                                </span>
                                <span className="muted">{formatOptionValueMeta(group.name, value.detail, selectedProduct.customerPrice === undefined ? value.price : undefined, lang, selectedProduct.priceUnit)}</span>
                              </label>
                            )
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <p className={`stock-note stock-note-${getStockTone(selectedProduct.stock)}`}>
                  {getStockLabel(selectedProduct.stock, lang)}
                </p>
                <div className="detail-actions">
                  <div className="qty-selector">
                    <button className="ghost tiny" disabled={selectedProductOutOfStock} onClick={() => setSelectedQuantity((prev) => Math.max(1, prev - 1))}>
                      -
                    </button>
                    <span>{selectedQuantity}</span>
                    <button className="ghost tiny" disabled={selectedProductOutOfStock} onClick={() => setSelectedQuantity((prev) => prev + 1)}>
                      +
                    </button>
                  </div>
                  <button className="primary" disabled={selectedProductOutOfStock} onClick={() => addToCart(selectedProduct, selectedQuantity, selectedProductOptions)}>
                    {selectedProductOutOfStock ? getStockLabel(selectedProduct.stock, lang) : t.add}
                  </button>
                </div>
              </div>
            </div>
            <div className="related">
              <h3>{t.related}</h3>
              <div className="grid related-grid">
                {relatedProducts.map((item) => (
                  <div key={item.id} className="card product-card related-card">
                    <a
                      className="product-card-button related-link"
                      href={getProductHref(item)}
                      onClick={(event) => {
                        event.preventDefault()
                        openProduct(item)
                      }}
                    >
                      <div className="product-link">
                        <img className="product-image" src={getProductImage(item)} alt={getProductAlt(item)} loading="lazy" />
                        <strong className="product-name">{item.name}</strong>
                      </div>
                      <div className="product-body">
                        <div className="availability">
                          <span className={`status status-${getStockTone(item.stock)}`}>
                            <span className="dot" /> {getStockLabel(item.stock, lang)}
                          </span>
                        </div>
                        <div className="price-block">
                          <span className="muted">
                            {formatPrice(grossPrice(item.price), lang)} € {lang === 'fi' ? '(sis. alv)' : '(incl. VAT)'}
                          </span>
                          <span className="price-top">
                            <span className="price-main">{formatPrice(item.price, lang)} €</span>
                            <span className="price-suffix">{getPriceUnitSuffix(item.priceUnit, t.product.vatNote)}</span>
                          </span>
                          {item.unitNote && <span className="muted">{item.unitNote}</span>}
                        </div>
                      </div>
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : (
          <>
        {isCategoryPage && activeCategoryDefinition ? (
          <section className="section category-landing" id="categories">
            <nav className="breadcrumbs" aria-label="Breadcrumb">
              <a href="/" onClick={(event) => { event.preventDefault(); goHome() }}>
                {lang === 'fi' ? 'Etusivu' : 'Home'}
              </a>
              <span aria-hidden="true">/</span>
              {activeParentCategory && (
                <>
                  <a
                    href={getCategoryHref(activeParentCategory)}
                    onClick={(event) => { event.preventDefault(); selectCategory(activeParentCategory.id) }}
                  >
                    {lang === 'fi' ? activeParentCategory.nameFi : activeParentCategory.nameEn}
                  </a>
                  <span aria-hidden="true">/</span>
                </>
              )}
              <span>{lang === 'fi' ? activeCategoryDefinition.nameFi : activeCategoryDefinition.nameEn}</span>
            </nav>
            <div className="category-landing-copy">
              <span className="category-landing-kicker">{lang === 'fi' ? 'Tuotekategoria' : 'Product category'}</span>
              <h1>{lang === 'fi' ? activeCategoryDefinition.nameFi : activeCategoryDefinition.nameEn}</h1>
              <p>{getCategoryDescription(activeCategoryDefinition, activeParentCategory)}</p>
            </div>
            {categoryMenu}
            {activeMainCategory && activeSubcategories.length > 0 && (
              <div className="subcategory-panel">
                <span className="subcategory-title">{lang === 'fi' ? 'Valitse Kategoria' : 'Select category'}</span>
                <div className="subcategory-list">
                  {activeSubcategories.map((subcategory) => (
                    <a
                      key={subcategory.id}
                      className={`subcategory-button ${activeCategory === subcategory.id ? 'active' : ''}`}
                      href={getCategoryHref(subcategory)}
                      onClick={(event) => { event.preventDefault(); selectCategory(subcategory.id) }}
                    >
                      {lang === 'fi' ? subcategory.nameFi : subcategory.nameEn}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </section>
        ) : (
          <>
        <section className="hero" id="home" style={heroStyle}>
          <h1>{t.heroTitle}</h1>
          <p>{t.heroText}</p>
          <div className="cta">
            <button className="primary" onClick={() => goToSection('products')}>
              {t.ctaShop}
            </button>
          </div>
        </section>

        {utilityHighlights}

        <section className="section home-service-grid" aria-label={lang === 'fi' ? 'Palvelut yrityksille' : 'Services for businesses'}>
          {featureFlags.invoiceComparison && <aside className="home-service-card invoice-comparison-home-card" aria-labelledby="invoice-comparison-home-title">
            <img
              className="home-service-card-image invoice-comparison-home-image"
              src={invoiceComparisonImage}
              alt="Lähetä yrityksesi lasku Suomen Paperitukulle"
              loading="lazy"
            />
            <div className="home-service-card-body">
              <div className="invoice-comparison-home-copy">
                <h2 id="invoice-comparison-home-title">
                  {lang === 'fi' ? 'Maksatko tuotteista liikaa?' : 'Are you paying too much for products?'}
                </h2>
                <p className="invoice-comparison-home-message">
                  {lang === 'fi' ? <>
                    Lähetä nykyinen laskusi, ja <strong>lupaamme</strong> merkittävästi edullisen tarjouksen samoista tuotteista!
                  </> : <>
                    Send us your current invoice, and <strong>we promise</strong> a significantly more affordable offer for the same products!
                  </>}
                </p>
                <p className="invoice-comparison-home-reassurance">
                  <span aria-hidden="true">✓</span>
                  {lang === 'fi' ? ' Maksutta ja ilman sitoutumista.' : ' Free of charge and with no commitment.'}
                </p>
              </div>
              <a className="home-service-card-link invoice-comparison-home-link" href="/laheta-laskusi">
                {lang === 'fi' ? 'Tarkista säästösi →' : 'Check your savings →'}
              </a>
            </div>
          </aside>}

          <article className="home-service-card business-quote-home-card" aria-labelledby="business-quote-home-title">
            <div
              className="home-service-card-image business-quote-home-image"
              role="img"
              aria-label="Paperi- ja hygieniatuotteiden toimitus yritysasiakkaalle"
            />
            <div className="home-service-card-body">
              <span className="business-quote-home-kicker">Yrityksille</span>
              <div className="business-quote-home-copy">
                <h2 id="business-quote-home-title">Tilaatko suurempia määriä?</h2>
                <p>Pyydä yrityksellesi yksilöllinen tarjous suuremmista tai säännöllisistä tilauksista.</p>
                <p className="invoice-comparison-home-reassurance"><span aria-hidden="true">✓</span> Maksuton tarjous · <span aria-hidden="true">✓</span> Ei sitoutumista.</p>
              </div>
              <a className="home-service-card-link invoice-comparison-home-link" href="/yritystarjous">Kysy yrityshintaa</a>
            </div>
          </article>

        </section>

        <section className="section mobile-store-tools" aria-label={lang === 'fi' ? 'Mobiilin kauppatyökalut' : 'Mobile store tools'}>
          <div className="mobile-store-tools-shell">
            <div className="mobile-store-tools-copy">
              <strong>{lang === 'fi' ? 'Etsi tuotteita nopeasti' : 'Search products quickly'}</strong>
            </div>
            <label className="mobile-store-search">
              <span className="search-icon">{lang === 'fi' ? 'Haku' : 'Search'}</span>
              <input value={productQuery} onChange={(event) => handleTopSearch(event.target.value)} placeholder={t.search} />
            </label>
          </div>
        </section>

        <section className="section category-section" id="categories">
          {categoryMenu}
          {activeMainCategory && activeSubcategories.length > 0 && (
            <div className="subcategory-panel">
              <span className="subcategory-title">
                {lang === 'fi' ? 'Valitse Kategoria' : 'Select category'}
              </span>
              <div className="subcategory-list">
                <a
                  className={`subcategory-button ${activeCategory === activeMainCategory.id ? 'active' : ''}`}
                  href={getCategoryHref(activeMainCategory)}
                  onClick={(event) => { event.preventDefault(); selectCategory(activeMainCategory.id) }}
                >
                  {lang === 'fi' ? `Kaikki: ${activeMainCategory.nameFi}` : `All: ${activeMainCategory.nameEn}`}
                </a>
                {activeSubcategories.map((subcategory) => (
                  <a
                    key={subcategory.id}
                    className={`subcategory-button ${activeCategory === subcategory.id ? 'active' : ''}`}
                    href={getCategoryHref(subcategory)}
                    onClick={(event) => { event.preventDefault(); selectCategory(subcategory.id) }}
                  >
                    {lang === 'fi' ? subcategory.nameFi : subcategory.nameEn}
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>
          </>
        )}

        {!isCategoryPage && showFeaturedHomeSection && featuredHomeProducts.length > 0 && (
          <section className="section featured-section">
            <div className="products-header">
              <div>
                <h2>{t.featuredTitle}</h2>
                <p className="muted">{t.featuredText}</p>
              </div>
            </div>
            <div className="grid featured-grid home-featured-grid">
              {featuredHomeProducts.map((item) => (
                <div key={`featured-${item.id}`} className="card product-card featured-card">
                  <a
                    className="product-card-button"
                    href={getProductHref(item)}
                    onClick={(event) => {
                      event.preventDefault()
                      openProduct(item)
                    }}
                  >
                    <div className="product-link">
                      <img className="product-image" src={getProductImage(item)} alt={getProductAlt(item)} loading="lazy" />
                      <strong className="product-name">{item.name}</strong>
                    </div>
                    <div className="product-body">
                      <div className="availability">
                        <span className={`status status-${getStockTone(item.stock)}`}>
                          <span className="dot" /> {getStockLabel(item.stock, lang)}
                        </span>
                      </div>
                      <div className="price-block">
                        <span className="muted">
                          {formatPrice(grossPrice(item.price), lang)} € {lang === 'fi' ? '(sis. alv)' : '(incl. VAT)'}
                        </span>
                        <span className="price-top">
                          <span className="price-main">{formatPrice(item.price, lang)} €</span>
                          <span className="price-suffix">{getPriceUnitSuffix(item.priceUnit, t.product.vatNote)}</span>
                        </span>
                        {item.unitNote && <span className="muted">{item.unitNote}</span>}
                      </div>
                    </div>
                  </a>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className={`section products-section ${isCategoryPage ? 'category-products' : ''}`} id="products">
          <div className="products-header">
            <div>
              <h2>{isCategoryPage ? (lang === 'fi' ? 'Tuotteet' : 'Products') : t.productsTitle}</h2>
              {isCategoryPage && activeCategoryDefinition && (
                <p className="muted">
                  {totalCount} {lang === 'fi' ? `tuotetta kategoriassa ${activeCategoryDefinition.nameFi}` : `products in ${activeCategoryDefinition.nameEn}`}
                </p>
              )}
            </div>
          </div>
          <div className="sort sort-floating">
            <span className="muted">{lang === 'fi' ? 'Lajittelu' : 'Sort'}</span>
            <select value={sortBy} onChange={(event) => setSortBy(event.target.value as 'relevance' | 'price' | 'name')}>
              <option value="relevance">{lang === 'fi' ? 'Relevanssi' : 'Relevance'}</option>
              <option value="price">{lang === 'fi' ? 'Hinta' : 'Price'}</option>
              <option value="name">{lang === 'fi' ? 'Nimi' : 'Name'}</option>
            </select>
          </div>
          <div className="products-meta">
            <span className="muted">
              {t.productsShown} {totalCount === 0 ? 0 : `${listStart + 1}-${Math.min(listStart + pageSize, totalCount)}`} / {totalCount}
            </span>
            <div className="meta-right">
              <div className="pagination">
                <button className="ghost tiny" disabled={safeCurrentPage === 1} onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}>
                  {'<'}
                </button>
                <button className="ghost tiny">{safeCurrentPage}</button>
                <button className="ghost tiny" disabled={safeCurrentPage === totalPages} onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}>
                  {'>'}
                </button>
              </div>
            </div>
          </div>
          <div className="filters-bar">
            <details className="filter-group">
              <summary>{t.filtersTitle}</summary>
              <div className="filter-panel">
                <div className="filter-block">
                  <span className="filter-title">{t.categoriesTitle}</span>
                  <div className="filter-inline">
                    <button className={`ghost tiny ${activeCategory === 'all' ? 'active-filter' : ''}`} onClick={() => selectCategory('all')}>
                      {lang === 'fi' ? 'Kaikki' : 'All'}
                    </button>
                    {categoriesForFilters.map((item) => (
                      <button
                        key={item.id}
                        className={`ghost tiny ${activeMainCategory?.id === item.id ? 'active-filter' : ''}`}
                        onClick={() => selectCategory(item.id)}
                      >
                        {lang === 'fi' ? item.nameFi : item.nameEn}
                      </button>
                    ))}
                  </div>
                </div>
                {activeMainCategory && activeSubcategories.length > 0 && (
                  <div className="filter-block">
                    <span className="filter-title">{lang === 'fi' ? 'Alakategoriat' : 'Subcategories'}</span>
                    <div className="filter-inline">
                      <button
                        className={`ghost tiny ${activeCategory === activeMainCategory.id ? 'active-filter' : ''}`}
                        onClick={() => selectCategory(activeMainCategory.id)}
                      >
                        {lang === 'fi' ? 'Kaikki' : 'All'}
                      </button>
                      {activeSubcategories.map((subcategory) => (
                        <button
                          key={subcategory.id}
                          className={`ghost tiny ${activeCategory === subcategory.id ? 'active-filter' : ''}`}
                          onClick={() => selectCategory(subcategory.id)}
                        >
                          {lang === 'fi' ? subcategory.nameFi : subcategory.nameEn}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="filter-block">
                  <span className="filter-title">{t.search}</span>
                  <input className="filter-input" value={productQuery} onChange={(event) => setProductQuery(event.target.value)} placeholder={t.search} />
                </div>
                <button className="ghost tiny" onClick={() => selectCategory('all')}>{t.clearFilters}</button>
              </div>
            </details>
          </div>
          <div className="grid products-grid">
            {pagedProducts.map((item) => (
              <div key={item.id} className="card product-card">
                <a
                  className="product-card-button"
                  href={getProductHref(item)}
                  onClick={(event) => {
                    event.preventDefault()
                    openProduct(item)
                  }}
                >
                  <div className="product-link">
                    <img className="product-image" src={getProductImage(item)} alt={getProductAlt(item)} loading="lazy" />
                    <strong className="product-name">{item.name}</strong>
                  </div>
                  <div className="product-body">
                    <div className="availability">
                      <span className={`status status-${getStockTone(item.stock)}`}>
                        <span className="dot" /> {getStockLabel(item.stock, lang)}
                      </span>
                    </div>
                    <div className="price-block">
                      <span className="muted">
                        {formatPrice(grossPrice(item.price), lang)} € {lang === 'fi' ? '(sis. alv)' : '(incl. VAT)'}
                      </span>
                      <span className="price-top">
                        <span className="price-main">{formatPrice(item.price, lang)} €</span>
                        <span className="price-suffix">{getPriceUnitSuffix(item.priceUnit, t.product.vatNote)}</span>
                      </span>
                      {item.unitNote && <span className="muted">{item.unitNote}</span>}
                    </div>
                  </div>
                </a>
              </div>
            ))}
          </div>
          {totalPages > 1 && (
            <div className="products-pagination-bottom">
              <div className="pagination">
                <button className="ghost tiny" disabled={safeCurrentPage === 1} onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}>
                  {'<'}
                </button>
                <button className="ghost tiny">{safeCurrentPage}</button>
                <button className="ghost tiny" disabled={safeCurrentPage === totalPages} onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}>
                  {'>'}
                </button>
              </div>
            </div>
          )}
        </section>

        {!isCategoryPage && (
          <section className="section delivery-area" aria-labelledby="delivery-area-title">
            <div className="delivery-area-copy">
              <span className="delivery-area-kicker">{lang === 'fi' ? 'Toimitusalue' : 'Delivery area'}</span>
              <h2 id="delivery-area-title">
                {lang === 'fi' ? 'Toimitamme yrityksille ympäri Suomen' : 'Delivery for businesses across Finland'}
              </h2>
              <p>
                {lang === 'fi'
                  ? 'Palvelemme yritysasiakkaita koko Suomessa. Tilaa työpaikan paperi-, hygienia- ja siivoustuotteet suoraan Suomen Paperitukusta.'
                  : 'We serve business customers throughout Finland. Order paper, hygiene and cleaning products directly from Suomen Paperitukku.'}
              </p>
            </div>
          </section>
        )}

        {!isCategoryPage && <section className="section contact" id="contact">
          <button className="contact-toggle" onClick={() => setShowContactPanel((prev) => !prev)}>
            {t.contactTitle}
          </button>
          {showContactPanel ? (
            <div className="contact-layout">
              <div className="contact-info">
                <div className="contact-info-card">
                  <strong>{lang === 'fi' ? 'Sähköposti' : 'Email'}</strong>
                  <a href="mailto:info@suomenpaperitukku.fi">info@suomenpaperitukku.fi</a>
                </div>
                <div className="contact-info-card">
                  <strong>{lang === 'fi' ? 'Puhelinnumero' : 'Phone number'}</strong>
                  <a href={`tel:${t.footer.phone.replace(/\s+/g, '')}`}>{t.footer.phone}</a>
                  <span className="muted">{lang === 'fi' ? 'Ma-Pe 8:00-17:00' : 'Mon-Fri 8:00-17:00'}</span>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <h2>{t.contactTitle}</h2>
              <p className="muted">{t.contactText}</p>
            </div>
          )}
        </section>}
          </>
        )}
      </main>

      {!isAdminPage && <footer className="footer">
        <div>
          <strong>{t.footer.brand}</strong>
          <p>{t.footer.service}</p>
          <p>{t.footer.phone}</p>
          <p>{t.footer.email}</p>
          <button
            className="footer-admin-link"
            type="button"
            onClick={() => {
              setIsAdminPage(true)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          >
            {t.nav[2]}
          </button>
        </div>
        <div className="footer-center">
          <p>{t.footer.copyright}</p>
        </div>
        <div className="footer-meta">
          {t.footer.hours ? <p>{t.footer.hours}</p> : null}
          <p>{t.footer.legal}</p>
          <a
            className="footer-text-link"
            href="/ehdot"
            onClick={(event) => {
              event.preventDefault()
              navigateTo('/ehdot')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          >
            {t.footer.terms}
          </a>
        </div>
      </footer>}

      {/* Legacy checkout overlay disabled.

      
        <div className="order-success-check" aria-hidden="true">{'\u2713'}</div>
                      <h3>{lang === 'fi' ? 'Tilaus valmis' : 'Order complete'}</h3>
                      <p>{t.checkoutSuccess}</p>
                      {lastOrderId && <p className="order-id">{lang === 'fi' ? 'Tilausnumero' : 'Order ID'}: <strong>{lastOrderId}</strong></p>}
                      <div className="order-success-actions">
                        <button className="primary" type="button" onClick={closeCheckout}>
                          {lang === 'fi' ? 'Jatka ostoksia' : 'Continue shopping'}
                        </button>
                        <button
                          className="ghost"
                          type="button"
                          onClick={() => {
                            closeCheckout()
                            goHome()
                          }}
                        >
                          {lang === 'fi' ? 'Takaisin kotisivuun' : 'Back to home'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                {formError && <div className="error">{formError}</div>}
                {!orderSent && (
                  <form className="checkout-form">
                    {checkoutStep === 1 ? (
                      <>
                        <div className="field">
                          <label>{t.form.company}</label>
                          <input value={checkoutForm.company} onChange={(e) => updateForm('company', e.target.value)} />
                        </div>
                        <div className="field">
                          <label>{t.form.contact}</label>
                          <input value={checkoutForm.contact} onChange={(e) => updateForm('contact', e.target.value)} />
                        </div>
                        <div className="field">
                          <label>{t.form.email}</label>
                          <input type="email" value={checkoutForm.email} onChange={(e) => updateForm('email', e.target.value)} />
                        </div>
                        <div className="field">
                          <label>{t.form.phone}</label>
                          <input value={checkoutForm.phone} onChange={(e) => updateForm('phone', normalizePhoneInput(e.target.value))} />
                        </div>
                        <div className="field">
                          <label>{t.form.address}</label>
                          <input value={checkoutForm.address} onChange={(e) => updateForm('address', e.target.value)} />
                        </div>
                        <div className="form-row">
                          <div className="field">
                            <label>{t.form.zip}</label>
                            <input value={checkoutForm.zip} onChange={(e) => updateForm('zip', e.target.value)} />
                          </div>
                          <div className="field">
                            <label>{t.form.city}</label>
                            <input value={checkoutForm.city} onChange={(e) => updateForm('city', e.target.value)} />
                          </div>
                        </div>
                        <button className="primary" type="button" onClick={handleNextStep}>
                          {t.checkoutContinue}
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="field">
                          <label>{t.form.billingCompany}</label>
                          <input
                            value={checkoutForm.billingCompany}
                            onChange={(e) => updateForm('billingCompany', e.target.value)}
                          />
                        </div>
                        <div className="field">
                          <label>{t.form.billingAddress}</label>
                          <input
                            value={checkoutForm.billingAddress}
                            onChange={(e) => updateForm('billingAddress', e.target.value)}
                          />
                        </div>
                        <div className="field">
                          <label>{t.form.notes}</label>
                          <textarea rows={3} value={checkoutForm.notes} onChange={(e) => updateForm('notes', e.target.value)} />
                        </div>
                        <div className="checkout-form-actions">
                          <button className="ghost" type="button" onClick={() => setCheckoutStep(1)}>
                            {t.checkoutBack}
                          </button>
                          <button className="primary" type="button" onClick={handleOrder} disabled={placingOrder}>
                            {placingOrder ? (lang === 'fi' ? 'Lähetetään...' : 'Sending...') : (lang === 'fi' ? 'Lähetä tilaus' : 'Send order')}
                          </button>
                        </div>
                      </>
                    )}
                  </form>
                )}
              </div>
              {!orderSent && (
                <aside className="cart">
                <div className="cart-header">
                  <h3>{t.cartTitle}</h3>
                  {totalItems > 0 && (
                    <button className="ghost small" onClick={clearCart}>
                      {t.clearCart}
                    </button>
                  )}
                </div>
                {cartItems.length === 0 ? (
                  <p className="muted">{t.cartEmpty}</p>
                ) : (
                  <div className="cart-items">
                    {cartItems.map((item) => (
                      <div key={item.id} className="cart-item">
                        <div className="cart-item-info">
                          <strong>{item.product.name}</strong>
                          {item.selectedOptions.length > 0 && (
                            <span className="muted small">{formatSelectedOptionsText(item.selectedOptions)}</span>
                          )}
                          <span className="tag">
                            {formatPrice(getResolvedUnitPrice(item.product, item.selectedOptions), lang)} {item.product.priceUnit}
                          </span>
                        </div>
                        <div className="cart-actions">
                          <button className="ghost" onClick={() => updateCartLineQuantity(item.id, -1)}>
                            -
                          </button>
                          <span>{item.quantity}</span>
                          <button className="ghost" onClick={() => updateCartLineQuantity(item.id, 1)}>
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="cart-summary">
                  <div>
                    <span>{t.subtotal}</span>
                    <strong>{formatPrice(subtotal, lang)} €</strong>
                  </div>
                  <div>
                    <span>{t.delivery}</span>
                    <strong>{totalItems === 0 ? '-' : formatDelivery(shipping, lang)}</strong>
                  </div>
                  <div className="cart-total">
                    <span>{t.total}</span>
                    <strong>{formatPrice(total, lang)} €</strong>
                  </div>
                </div>
                </aside>
              )}
            </div>
        </section>
        </div>
      )}

      */}

    </div>
  )
}

export default App
