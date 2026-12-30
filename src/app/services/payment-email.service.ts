import { Injectable } from '@angular/core';

import { environment } from '../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class PaymentEmailService {
  async sendPaymentConfirmationEmails(paymentData: any, selectedPack: any): Promise<boolean> {
    try {
      const customerEmailParams = this.prepareCustomerEmailParams(paymentData, selectedPack);
      const adminEmailParams = this.prepareAdminEmailParams(paymentData, selectedPack);

      await this.sendEmail(environment.emailjs.customerTemplateId, customerEmailParams);
      await this.sendEmail(environment.emailjs.adminTemplateId, adminEmailParams);

      return true;
    } catch (error) {
      console.error('Erreur lors de l envoi des emails:', error);
      throw error;
    }
  }

  private async sendEmail(templateId: string, templateParams: any): Promise<void> {
    const { userId, serviceId } = environment.emailjs;

    if (!userId || !serviceId || !templateId) {
      console.warn('Configuration EmailJS incomplete, email non envoye.');
      return;
    }

    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        user_id: userId,
        service_id: serviceId,
        template_id: templateId,
        template_params: templateParams
      })
    });

    if (!response.ok) {
      throw new Error(`EmailJS a retourne le statut ${response.status}`);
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
      merchant_name: 'RENCONTRE MAGIQUE'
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
    if (!address) {
      return 'Non fournie';
    }

    const parts = [];
    if (address.address_line_1) parts.push(address.address_line_1);
    if (address.admin_area_2) parts.push(address.admin_area_2);
    if (address.postal_code) parts.push(address.postal_code);
    if (address.country_code) parts.push(address.country_code);

    return parts.join(', ');
  }
}
