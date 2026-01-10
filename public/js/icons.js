// Sistema de Ícones Inteligentes

const BRAND_API = "https://logo.clearbit.com/";

export const BANKS = {
    nubank: { name: 'Nubank', domain: 'nubank.com.br', local: 'img/nubank-logo.svg' },
    itau: { name: 'Itaú', domain: 'itau.com.br' },
    bradesco: { name: 'Bradesco', domain: 'bradesco.com.br' },
    bb: { name: 'Banco do Brasil', domain: 'bb.com.br' },
    caixa: { name: 'Caixa', domain: 'caixa.gov.br' },
    santander: { name: 'Santander', domain: 'santander.com.br' },
    inter: { name: 'Inter', domain: 'bancointer.com.br' },
    c6: { name: 'C6 Bank', domain: 'c6bank.com.br' },
    sicredi: { name: 'Sicredi', domain: 'sicredi.com.br' },
    sicoob: { name: 'Sicoob', domain: 'sicoob.com.br' },
    picpay: { name: 'PicPay', domain: 'picpay.com', local: 'img/picpay-1.svg' },
    mercadopago: { name: 'Mercado Pago', domain: 'mercadopago.com.br' },
    other: { name: 'Outro Banco', domain: null } // Fallback
};

export const SERVICES = {
    netflix: { name: 'Netflix', domain: 'netflix.com' },
    prime: { name: 'Prime Video', domain: 'primevideo.com' },
    disney: { name: 'Disney+', domain: 'disneyplus.com' },
    spotify: { name: 'Spotify', domain: 'spotify.com' },
    youtube: { name: 'YouTube Premium', domain: 'youtube.com' },
    apple: { name: 'Apple Music', domain: 'apple.com' },
    google: { name: 'Google One', domain: 'one.google.com' },
    meli: { name: 'Meli+', domain: 'mercadolivre.com.br' },
    xbox: { name: 'Xbox Game Pass', domain: 'xbox.com' },
    psn: { name: 'PlayStation Plus', domain: 'playstation.com' },
    other: { name: 'Outro Serviço', domain: null }
};

// Ícones Genéricos (SVG Strings)
const GENERIC_BANK_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><line x1="16" y1="21" x2="16" y2="17"></line><line x1="12" y1="21" x2="12" y2="17"></line><line x1="8" y1="21" x2="8" y2="17"></line><line x1="3" y1="7" x2="21" y2="7"></line></svg>`;

const GENERIC_SUB_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"></path><path d="M2 17l10 5 10-5"></path><path d="M2 12l10 5 10-5"></path></svg>`;

/**
 * Retorna o HTML do ícone (IMG ou SVG)
 * @param {string} type 'bank' ou 'service'
 * @param {string} id Identificador do banco/serviço
 */
export const getIconHTML = (type, id) => {
    let source = null;
    let fallback = null;
    
    // ... Copy logic from before ...
    // To ensure reuse without rewrite entire file logic, I will replicate concise logic
    const map = type === 'bank' ? BANKS : SERVICES;
    const item = map[id];
    
    if (type === 'bank') fallback = GENERIC_BANK_ICON;
    else fallback = GENERIC_SUB_ICON;

    if (item) {
        if (item.local) source = item.local;
        else if (item.domain) source = `${BRAND_API}${item.domain}`;
    }

    if (source) {
        return `<img src="${source}" class="brand-icon" alt="${id}" loading="lazy" onerror="this.outerHTML='<div class=\\'brand-icon generic\\'>${fallback.replace(/"/g, "'")}</div>'">`;
    }

    return `<div class="brand-icon generic">${fallback}</div>`;
};

/**
 * Renderiza um grid de seleção visual
 * @param {string} containerId ID da div container
 * @param {string} inputId ID do input hidden
 * @param {object} map Mapa de opções
 * @param {string} type 'bank' | 'service'
 */
export const renderIconGrid = (containerId, inputId, map, type) => {
    const container = document.getElementById(containerId);
    const input = document.getElementById(inputId);
    if (!container || !input) return;

    container.innerHTML = '';
    
    Object.keys(map).forEach(key => {
        const item = map[key];
        const el = document.createElement('div');
        el.className = 'icon-option';
        el.dataset.value = key;
        
        const iconHtml = getIconHTML(type, key);
        el.innerHTML = `${iconHtml}<span>${item.name}</span>`;

        el.onclick = () => {
            // Remove active from all
            container.querySelectorAll('.icon-option').forEach(opt => opt.classList.remove('selected'));
            // Add to this
            el.classList.add('selected');
            // Update input
            input.value = key;
        };

        container.appendChild(el);
    });
};

// Deprecated: populateSelect (Removed)

