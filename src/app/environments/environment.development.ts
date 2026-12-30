export const environment = {
    production: false,
    // apiBase: 'https://api.cloudexpertremote.com/api',
    apiBase: 'http://localhost:3000/api',

    urlDocBackend: 'http://localhost:3000',

    feexpayShopId: '',
    feexpayCheckoutToken: '',
    paymentCallbackUrl: 'http://localhost:3000/api/payments/callback',

    paypalClientId: '',
    googlePayMerchantId: '',

    // Vides : les essais ne doivent pas fausser les statistiques.
    googleTagManagerId: '',
    googleAnalyticsId: '',

    emailjs: {
        userId: '',
        serviceId: '',
        customerTemplateId: '',
        adminTemplateId: ''
    }
}; 
