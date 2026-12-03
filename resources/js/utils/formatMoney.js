export function formatMoney(amount, currency = 'FCFA') {
    const num = Number(amount || 0);
    return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(num)} ${currency}`;
}
