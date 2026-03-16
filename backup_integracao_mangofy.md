# DOCUMENTAÇÃO DE INTEGRAÇÃO MANGOFY PIX (SISTEMA CONCURSOS)

Este documento contém o código e as instruções necessárias para integrar a nova API da MangoFy em qualquer domínio, garantindo o funcionamento do PIX e do postback.

---

## 1. O Serviço (JS Principal)
Salve este código em um arquivo chamado `pix_service.js`. Ele lida com a criação da transação, formatação de campos obrigatórios e IDs únicos por domínio.

```javascript
class PixService {
    constructor(authorization, storeCode) {
        this.authorization = authorization;
        this.storeCode = storeCode;
        this.baseUrl = 'https://checkout.mangofy.com.br/api/v1/payment';
    }

    /**
     * Cria uma nova transação PIX na MangoFy
     */
    async createTransaction(customerData, productData, postbackUrl = null) {
        const amount = typeof productData.price === 'string'
            ? parseInt(productData.price.replace(/\D/g, ''))
            : parseInt(productData.price);

        const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://concursoinss.sbs';
        const hostname = typeof window !== 'undefined' ? window.location.hostname.replace(/\./g, '_') : 'default';
        
        const payload = {
            store_code: this.storeCode,
            external_code: `${hostname}_${Date.now()}`,
            payment_method: "pix",
            payment_format: "regular",
            installments: 1, 
            payment_amount: amount,
            shipping_amount: 0,
            postback_url: postbackUrl || `${currentOrigin}/api/postback`, 
            items: [
                {
                    code: "inscricao",
                    name: productData.title,
                    amount: amount,
                    total: amount
                }
            ],
            customer: {
                email: customerData.email,
                name: customerData.name,
                document: customerData.cpf.replace(/\D/g, ''),
                phone: customerData.phone.replace(/\D/g, ''),
                ip: "127.0.0.1"
            },
            pix: {
                expires_in_days: 1
            },
            shipping: {
                street: customerData.address.street,
                street_number: customerData.address.number,
                complement: customerData.address.complement || '',
                neighborhood: customerData.address.neighborhood,
                city: customerData.address.city,
                state: customerData.address.state,
                zip_code: customerData.address.cep.replace(/\D/g, ''),
                country: "BR"
            }
        };

        try {
            const response = await fetch(this.baseUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'Authorization': this.authorization,
                    'Store-Code': this.storeCode
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();
            if (!response.ok) throw new Error(data.message || 'Erro na API');
            return data;
        } catch (error) {
            console.error('PixService Error:', error);
            throw error;
        }
    }
}
window.PixService = PixService;
```

---

## 2. Como Chamar e Extrair os Dados (Front-end)
Ao receber a resposta da API, a estrutura do QR Code e do ID da transação mudou. Use este padrão:

```javascript
// Instanciar
const pixService = new PixService('28b10950fb6d5a8a703c5a31a9a99ef17nueh1px6mbl6s4odkcqaujume0bmxe', '9532021a1ab773251591ba27d837e448');

// Chamar
const responseData = await pixService.createTransaction(customerData, productData);
const transactionData = responseData.data || responseData;

// EXTRAÇÃO CORRETA DOS CAMPOS (CRÍTICO)
const pixCode = (transactionData.pix && transactionData.pix.pix_qrcode_text) || transactionData.payload;
const transactionId = transactionData.payment_code || transactionData.id;
const status = transactionData.payment_status || "pending";
```

---

## 3. Checklist de Funcionamento
1. **Postback**: O campo `postback_url` é obrigatório. O script gera automaticamente apontando para `/api/postback` no domínio atual.
2. **External Code**: O script gera um ID único incluindo o domínio para evitar conflitos no dashboard central.
3. **Campos Obrigatórios**: A API MangoFy exige `installments: 1` e endereços completos (CEP, Rua, Bairro, etc).
4. **Cents**: O valor (`payment_amount`) deve ser sempre em centavos (ex: 17700 para R$ 177,00).

---
*Backup gerado em 03/03/2026 para migração de estrutura.*
