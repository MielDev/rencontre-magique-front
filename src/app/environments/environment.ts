// environment.ts
export const environment = {
    production: true,
    // Adresse du back : à remplacer par celle du serveur avant la mise en ligne.
    apiBase: 'http://localhost:3000/api',
    urlDocBackend: 'http://localhost:3000',
    feexpayShopId: '',
    feexpayCheckoutToken: '',
    paymentCallbackUrl: 'https://votre-site.com/payment/callback',

    // Identifiant public PayPal (Client ID), le même que PAYPAL_CLIENT_ID sur le serveur.
    paypalClientId: '',
    googlePayMerchantId: '',

    // Chargés seulement après l'accord du visiteur (CookieConsentService).
    googleTagManagerId: 'GTM-PSDD64WF',
    googleAnalyticsId: 'G-52TRGR1736',

    emailjs: {
        userId: '',
        serviceId: '',
        customerTemplateId: '',
        adminTemplateId: ''
    }
};
