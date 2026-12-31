// environment.ts
export const environment = {
    production: true,
    // Adresse du back : à remplacer par celle du serveur avant la mise en ligne.
    apiBase: 'http://localhost:3000/api',
    urlDocBackend: 'http://localhost:3000',
    feexpayShopId: '',
    feexpayCheckoutToken: '',
    paymentCallbackUrl: 'https://votre-site.com/payment/callback',

    googlePayMerchantId: '',

    emailjs: {
        userId: '',
        serviceId: '',
        customerTemplateId: '',
        adminTemplateId: ''
    }
};
