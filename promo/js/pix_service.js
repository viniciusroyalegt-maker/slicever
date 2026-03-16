class TikTokService {
    static init(pixelId) {
        if (typeof window === 'undefined') return;
        
        !function (w, d, t) {
            w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(
            var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};n=document.createElement("script")
            ;n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;e=document.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};
            
            ttq.load(pixelId);
            ttq.page();
        }(window, document, 'ttq');
        
        this.pixelId = pixelId;
    }

    static trackPayment(value, contentName) {
        if (typeof window === 'undefined' || !window.ttq) return;
        
        window.ttq.track('CompletePayment', {
            content_name: contentName || 'Pagamento Pix',
            value: parseFloat(value),
            currency: 'BRL',
        });
        console.log(`TikTok trackPayment: ${value} - ${contentName}`);
    }
}
window.TikTokService = TikTokService;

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
        // Fallback final para telefone (obrigatório pela MangoFy)
        const safePhone = (customerData.phone || '11999999999').replace(/\D/g, '');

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
                email: customerData.email || 'cliente@exemplo.com',
                name: customerData.name || 'Cliente',
                document: (customerData.cpf || '00000000000').replace(/\D/g, ''),
                phone: safePhone,
                ip: "127.0.0.1"
            },
            pix: {
                expires_in_days: 1
            },
            shipping: {
                street: (customerData.address && customerData.address.street) || 'Rua não informada',
                street_number: (customerData.address && customerData.address.number) || 'SN',
                complement: (customerData.address && customerData.address.complement) || '',
                neighborhood: (customerData.address && customerData.address.neighborhood) || 'Centro',
                city: (customerData.address && customerData.address.city) || 'São Paulo',
                state: (customerData.address && customerData.address.state) || 'SP',
                zip_code: ((customerData.address && customerData.address.cep) || '01001000').replace(/\D/g, ''),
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

    /**
     * Verifica o status de uma transação pelo código de pagamento
     */
    async checkStatus(paymentCode) {
        try {
            const response = await fetch(`${this.baseUrl}/${paymentCode}`, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                    'Authorization': this.authorization,
                    'Store-Code': this.storeCode
                }
            });

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('PixService CheckStatus Error:', error);
            throw error;
        }
    }
}
window.PixService = PixService;
