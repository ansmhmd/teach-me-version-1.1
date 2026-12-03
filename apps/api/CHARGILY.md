# Chargily Payment Gateway — Integration Guide

## Prérequis
- Commerçant enregistré en Algérie avec NIF + RC
- Compte Chargily (https://chargily.com)
- `CHARGILY_API_KEY` + `CHARGILY_SECRET_KEY`

## Étapes

### 1. Installer le SDK (optionnel)
```bash
npm install axios
```

### 2. Ajouter une méthode dans `payments.service.ts`
```typescript
async createChargilyPayment(amount: number, bookingId: string) {
  const { data } = await axios.post('https://api.chargily.com/v2/checkouts', {
    amount: Math.round(amount * 100), // en centimes
    currency: 'DZD',
    metadata: { booking_id: bookingId },
    success_url: `${process.env.APP_URL}/payment/success`,
    failure_url: `${process.env.APP_URL}/payment/failed`,
  }, {
    headers: { Authorization: `Bearer ${process.env.CHARGILY_API_KEY}` },
  });
  return { checkoutUrl: data.checkout_url, id: data.id };
}
```

### 3. Webhook handler
```typescript
@Post('chargily-webhook')
async handleWebhook(@Body() payload: any) {
  if (payload.event === 'checkout.completed') {
    const bookingId = payload.metadata.booking_id;
    await this.paymentsService.verify(bookingId, 'approved', 'admin');
  }
}
```

### 4. Frontend — redirect user
```typescript
const { checkoutUrl } = await api.post('/payments/chargily', { amount, booking_id });
window.location.href = checkoutUrl;
```

## ⚠️ Notes
- Chargily nécessite un domaine HTTPS en production
- Les paiements sont en DZD uniquement
- Le webhook doit être public et sécurisé avec vérification HMAC
- Mode sandbox disponible pour les tests
