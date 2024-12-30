// payment-email.service.ts
import { Injectable } from '@angular/core';
import emailjs from '@emailjs/browser';
import { environment } from '../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class PaymentEmailService {
  constructor() {
    // Initialiser EmailJS avec votre User ID
    emailjs.init(environment.emailjs.userId);
  }

  async sendPaymentConfirmationEmails(paymentData: any, selectedPack: any) {
    try {
      const customerEmailParams = this.prepareCustomerEmailParams(paymentData, selectedPack);
      const adminEmailParams = this.prepareAdminEmailParams(paymentData, selectedPack);

      // Envoi du reçu au client
      await emailjs.send(
        environment.emailjs.serviceId,
        environment.emailjs.customerTemplateId,
        customerEmailParams
      );

      // Envoi de la copie à l'administrateur
      await emailjs.send(
        environment.emailjs.serviceId,
        environment.emailjs.adminTemplateId,
        adminEmailParams
      );

      console.log('Emails de confirmation envoyés avec succès');
      return true;
    } catch (error) {
      console.error('Erreur lors de l\'envoi des emails:', error);
      throw error;
    }
  }

  private prepareCustomerEmailParams(paymentData: any, selectedPack: any) {
    const purchaseUnit = paymentData.purchase_units[0];
    const capture = purchaseUnit.payments.captures[0];

    return {
      to_email: paymentData.payer.email_address,
      to_name: `${paymentData.payer.name.given_name} ${paymentData.payer.name.surname}`,
      payment_id: paymentData.id,
      transaction_date: new Date(paymentData.create_time).toLocaleDateString('fr-FR'),
      pack_name: selectedPack.name,
      amount: `${purchaseUnit.amount.value} ${purchaseUnit.amount.currency_code}`,
      coins: selectedPack.coins,
      transaction_id: capture.id,
      billing_address: this.formatAddress(paymentData.payer.address),
      shipping_address: this.formatAddress(purchaseUnit.shipping.address),
      payment_status: paymentData.status,
      merchant_name: "RENCONTRE MAGIQUE"
    };
  }

  private prepareAdminEmailParams(paymentData: any, selectedPack: any) {
    const purchaseUnit = paymentData.purchase_units[0];
    const capture = purchaseUnit.payments.captures[0];

    return {
      customer_email: paymentData.payer.email_address,
      customer_name: `${paymentData.payer.name.given_name} ${paymentData.payer.name.surname}`,
      payment_id: paymentData.id,
      transaction_date: new Date(paymentData.create_time).toLocaleDateString('fr-FR'),
      pack_name: selectedPack.name,
      amount: `${purchaseUnit.amount.value} ${purchaseUnit.amount.currency_code}`,
      coins: selectedPack.coins,
      transaction_id: capture.id,
      billing_address: this.formatAddress(paymentData.payer.address),
      shipping_address: this.formatAddress(purchaseUnit.shipping.address),
      payment_status: paymentData.status,
      payer_id: paymentData.payer.payer_id
    };
  }

  private formatAddress(address: any): string {
    if (!address) return 'Non fournie';

    const parts = [];
    if (address.address_line_1) parts.push(address.address_line_1);
    if (address.admin_area_2) parts.push(address.admin_area_2);
    if (address.postal_code) parts.push(address.postal_code);
    if (address.country_code) parts.push(address.country_code);

    return parts.join(', ');
  }
}

