import { useState } from 'react';
import { Download, Printer, X } from 'lucide-react';
import { Locale, OrderRecord } from '../types/astrani';
import { formatPrice, ORDER_STATUS_LABELS, WAREHOUSE_LABELS } from '../utils/format';
import { BRAND_LOGO_OFFICIAL } from '../data/defaults';

interface InvoiceModalProps {
  order: OrderRecord | null;
  locale: Locale;
  onClose: () => void;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildPrintableInvoiceHtml(order: OrderRecord, locale: Locale): string {
  const isPending = order.status === 'pending';
  const docLabel = isPending
    ? locale === 'fr'
      ? 'Facture pro forma'
      : 'Pro forma invoice'
    : locale === 'fr'
    ? 'Facture'
    : 'Invoice';
  const dateStr = new Date(order.createdAt).toLocaleDateString(
    locale === 'fr' ? 'fr-FR' : 'en-GB'
  );
  const statusStr = ORDER_STATUS_LABELS[order.status]?.[locale] || order.status;
  const rowsHtml = order.items
    .map(
      (it) => `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #ece6dc;">
          <div style="font-weight:600;color:#241913;">${escapeHtml(it.name)}</div>
          <div style="font-size:11px;color:#63554A;font-family:monospace;">
            ${escapeHtml(it.sku)} · ${escapeHtml(it.colorway)} · T.${escapeHtml(it.size)}
          </div>
        </td>
        <td style="padding:12px 8px;border-bottom:1px solid #ece6dc;text-align:center;">${escapeHtml(it.quantity)}</td>
        <td style="padding:12px 8px;border-bottom:1px solid #ece6dc;text-align:right;">${escapeHtml(
          formatPrice(it.unitEur, order.currency, locale)
        )}</td>
        <td style="padding:12px 0;border-bottom:1px solid #ece6dc;text-align:right;font-weight:600;">${escapeHtml(
          formatPrice(it.unitEur * it.quantity, order.currency, locale)
        )}</td>
      </tr>`
    )
    .join('');

  const discountRow =
    (order.discountEur ?? 0) > 0
      ? `<div style="display:flex;justify-content:space-between;color:#965A2B;margin-bottom:6px;">
          <span>${escapeHtml(
            locale === 'fr'
              ? `Remise (${order.promoCode || 'Promo'})`
              : `Discount (${order.promoCode || 'Promo'})`
          )}</span>
          <span>−${escapeHtml(formatPrice(order.discountEur || 0, order.currency, locale))}</span>
        </div>`
      : '';

  const billName = order.billingAddress?.fullName || order.customerName;
  const billAddr = order.billingAddress?.address || order.address;
  const billCity = `${order.billingAddress?.postalCode || ''} ${order.billingAddress?.city || order.city}`.trim();
  const billCountry = order.billingAddress?.countryCode || order.countryCode;

  const shipName = order.shippingAddress?.fullName || order.customerName;
  const shipAddr = order.shippingAddress?.address || order.address;
  const shipCity = `${order.shippingAddress?.postalCode || ''} ${order.shippingAddress?.city || order.city}`.trim();
  const shipCountry = order.shippingAddress?.countryCode || order.countryCode;
  const hubBadge = WAREHOUSE_LABELS[order.dispatchHub]?.badge[locale] || '';

  return `<!doctype html>
<html lang="${escapeHtml(locale)}">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(docLabel)} ${escapeHtml(order.reference)} — ASTRANI</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #241913; margin: 0; padding: 32px; background: #fff; }
    .wrap { max-width: 720px; margin: 0 auto; }
    @media print { body { padding: 0; } .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="wrap">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid #e5ddd0;padding-bottom:20px;margin-bottom:24px;">
      <div>
        <img src="${escapeHtml(
          `${typeof window !== 'undefined' ? window.location.origin : ''}${BRAND_LOGO_OFFICIAL}`
        )}" alt="ASTRANI" style="height:68px;width:auto;object-fit:contain;display:block;" />
        <div style="font-size:12px;color:#63554A;margin-top:8px;">Abidjan, Côte d’Ivoire · Distribution Europe</div>
        <div style="font-size:12px;color:#63554A;">contact@group-astrani.com · +225 07 78 09 87 10</div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#965A2B;">${escapeHtml(docLabel)}</div>
        <div style="font-family:monospace;font-size:15px;font-weight:700;color:#38251A;margin-top:4px;">${escapeHtml(order.reference)}</div>
        <div style="font-size:12px;color:#63554A;margin-top:2px;">${escapeHtml(dateStr)}</div>
        <div style="font-size:12px;font-weight:600;color:#38251A;margin-top:2px;">${escapeHtml(statusStr)}</div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;font-size:13px;margin-bottom:24px;">
      <div style="padding:16px;border-radius:12px;background:#FAF6EE;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.12em;color:#965A2B;margin-bottom:6px;">${
          locale === 'fr' ? 'Facturé à' : 'Billed to'
        }</div>
        <div style="font-weight:600;">${escapeHtml(billName)}</div>
        <div style="color:#63554A;">${escapeHtml(billAddr)}</div>
        <div style="color:#63554A;">${escapeHtml(billCity)} (${escapeHtml(billCountry)})</div>
        <div style="color:#63554A;">${escapeHtml(order.customerEmail)}</div>
      </div>
      <div style="padding:16px;border-radius:12px;background:#FAF6EE;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.12em;color:#965A2B;margin-bottom:6px;">${
          locale === 'fr' ? 'Expédié à' : 'Shipped to'
        }</div>
        <div style="font-weight:600;">${escapeHtml(shipName)}</div>
        <div style="color:#63554A;">${escapeHtml(shipAddr)}</div>
        <div style="color:#63554A;">${escapeHtml(shipCity)} (${escapeHtml(shipCountry)})</div>
        <div style="font-size:12px;font-family:monospace;color:#38251A;margin-top:4px;">${escapeHtml(order.trackingCode)} · ${escapeHtml(hubBadge)}</div>
      </div>
    </div>

    <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:24px;">
      <thead>
        <tr style="border-bottom:1px solid #d9cfc0;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#63554A;">
          <th style="padding:8px 0;text-align:left;">${locale === 'fr' ? 'Article' : 'Item'}</th>
          <th style="padding:8px;text-align:center;">${locale === 'fr' ? 'Qté' : 'Qty'}</th>
          <th style="padding:8px;text-align:right;">${locale === 'fr' ? 'Prix unit.' : 'Unit'}</th>
          <th style="padding:8px 0;text-align:right;">Total</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div style="margin-left:auto;max-width:260px;font-size:13px;border-top:1px solid #e5ddd0;padding-top:12px;">
      <div style="display:flex;justify-content:space-between;color:#63554A;margin-bottom:6px;">
        <span>${locale === 'fr' ? 'Sous-total' : 'Subtotal'}</span>
        <span style="color:#241913;">${escapeHtml(formatPrice(order.subtotalEur, order.currency, locale))}</span>
      </div>
      ${discountRow}
      <div style="display:flex;justify-content:space-between;color:#63554A;margin-bottom:8px;">
        <span>${locale === 'fr' ? 'Livraison' : 'Shipping'}</span>
        <span style="color:#241913;">${escapeHtml(
          order.shippingEur === 0
            ? locale === 'fr'
              ? 'Offerte'
              : 'Free'
            : formatPrice(order.shippingEur, order.currency, locale)
        )}</span>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:16px;font-weight:700;color:#38251A;border-top:1px solid #e5ddd0;padding-top:10px;">
        <span>Total (${escapeHtml(order.incoterm)})</span>
        <span>${escapeHtml(formatPrice(order.totalEur, order.currency, locale))}</span>
      </div>
    </div>

    <div class="no-print" style="margin-top:32px;text-align:center;">
      <button onclick="window.print()" style="background:#38251A;color:#FAF6EE;border:none;border-radius:999px;padding:10px 22px;font-size:13px;cursor:pointer;">
        ${locale === 'fr' ? 'Imprimer / Enregistrer en PDF' : 'Print / Save as PDF'}
      </button>
    </div>
  </div>
</body>
</html>`;
}

export function InvoiceModal({ order, locale, onClose }: InvoiceModalProps) {
  const [printHint, setPrintHint] = useState(false);

  if (!order) return null;

  const isPending = order.status === 'pending';

  const handleDownload = () => {
    const html = buildPrintableInvoiceHtml(order, locale);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `facture-${order.reference.replace(/[^A-Za-z0-9_-]/g, '')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handlePrint = () => {
    let inIframe = false;
    try {
      inIframe = window.self !== window.top;
    } catch {
      inIframe = true;
    }
    if (inIframe) {
      setPrintHint(true);
      handleDownload();
      return;
    }
    window.print();
  };

  return (
    <div
      className="animate-backdrop fixed inset-0 z-[60] flex items-center justify-center bg-[#241913]/50 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'fr' ? 'Facture' : 'Invoice'}
    >
      <div
        className="animate-modal-in w-full max-w-[740px] bg-white rounded-3xl border border-[#38251A]/10 p-6 sm:p-10 space-y-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#38251A]/10 pb-6">
          <div className="space-y-1.5">
            <img
              src={BRAND_LOGO_OFFICIAL}
              alt="ASTRANI"
              className="h-16 sm:h-20 w-auto object-contain"
            />
            <p className="text-[12px] text-[#63554A] pt-1">
              Abidjan, Côte d’Ivoire · Distribution Europe
            </p>
            <p className="text-[12px] text-[#63554A]">
              contact@group-astrani.com · +225 07 78 09 87 10
            </p>
          </div>
          <div className="text-right space-y-1">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#965A2B]">
              {isPending
                ? locale === 'fr'
                  ? 'Facture pro forma'
                  : 'Pro forma invoice'
                : locale === 'fr'
                ? 'Facture'
                : 'Invoice'}
            </p>
            <p className="font-mono text-[15px] font-semibold text-[#38251A]">{order.reference}</p>
            <p className="text-[12px] text-[#63554A]">
              {new Date(order.createdAt).toLocaleDateString(locale === 'fr' ? 'fr-FR' : 'en-GB')}
            </p>
            <p className="text-[12px] font-medium text-[#38251A]">
              {ORDER_STATUS_LABELS[order.status][locale]}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-[13px]">
          <div className="p-4 rounded-2xl bg-[#FAF6EE] space-y-1">
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#965A2B] font-medium">
              {locale === 'fr' ? 'Facturé à' : 'Billed to'}
            </p>
            <p className="font-semibold text-[#241913]">
              {order.billingAddress?.fullName || order.customerName}
            </p>
            <p className="text-[#63554A]">{order.billingAddress?.address || order.address}</p>
            <p className="text-[#63554A]">
              {order.billingAddress?.postalCode || ''} {order.billingAddress?.city || order.city} (
              {order.billingAddress?.countryCode || order.countryCode})
            </p>
            <p className="text-[#63554A]">{order.customerEmail}</p>
          </div>
          <div className="p-4 rounded-2xl bg-[#FAF6EE] space-y-1">
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#965A2B] font-medium">
              {locale === 'fr' ? 'Expédié à' : 'Shipped to'}
            </p>
            <p className="font-semibold text-[#241913]">
              {order.shippingAddress?.fullName || order.customerName}
            </p>
            <p className="text-[#63554A]">{order.shippingAddress?.address || order.address}</p>
            <p className="text-[#63554A]">
              {order.shippingAddress?.postalCode || ''} {order.shippingAddress?.city || order.city} (
              {order.shippingAddress?.countryCode || order.countryCode})
            </p>
            <p className="text-[12px] font-mono text-[#38251A] pt-1">
              {order.trackingCode} · {WAREHOUSE_LABELS[order.dispatchHub].badge[locale]}
            </p>
          </div>
        </div>

        <table className="w-full text-left border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-[#38251A]/12 text-[11.5px] uppercase tracking-[0.08em] text-[#63554A]">
              <th className="py-2.5 font-medium">{locale === 'fr' ? 'Article' : 'Item'}</th>
              <th className="py-2.5 font-medium text-center">{locale === 'fr' ? 'Qté' : 'Qty'}</th>
              <th className="py-2.5 font-medium text-right">
                {locale === 'fr' ? 'Prix unit.' : 'Unit'}
              </th>
              <th className="py-2.5 font-medium text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#38251A]/8">
            {order.items.map((it, idx) => (
              <tr key={idx}>
                <td className="py-3">
                  <div className="font-medium text-[#241913]">{it.name}</div>
                  <div className="text-[11.5px] text-[#63554A] font-mono">
                    {it.sku} · {it.colorway} · T.{it.size}
                  </div>
                </td>
                <td className="py-3 text-center tabular-nums">{it.quantity}</td>
                <td className="py-3 text-right tabular-nums">
                  {formatPrice(it.unitEur, order.currency, locale)}
                </td>
                <td className="py-3 text-right font-medium tabular-nums">
                  {formatPrice(it.unitEur * it.quantity, order.currency, locale)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="ml-auto max-w-xs space-y-1.5 text-[13px] pt-2 border-t border-[#38251A]/10">
          <div className="flex justify-between text-[#63554A]">
            <span>{locale === 'fr' ? 'Sous-total' : 'Subtotal'}</span>
            <span className="tabular-nums text-[#241913]">
              {formatPrice(order.subtotalEur, order.currency, locale)}
            </span>
          </div>
          {(order.discountEur ?? 0) > 0 && (
            <div className="flex justify-between text-[#965A2B]">
              <span>
                {locale === 'fr'
                  ? `Remise (${order.promoCode || 'Promo'})`
                  : `Discount (${order.promoCode || 'Promo'})`}
              </span>
              <span className="tabular-nums">
                −{formatPrice(order.discountEur || 0, order.currency, locale)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-[#63554A]">
            <span>{locale === 'fr' ? 'Livraison' : 'Shipping'}</span>
            <span className="tabular-nums text-[#241913]">
              {order.shippingEur === 0
                ? locale === 'fr'
                  ? 'Offerte'
                  : 'Free'
                : formatPrice(order.shippingEur, order.currency, locale)}
            </span>
          </div>
          <div className="flex justify-between text-[16px] font-semibold text-[#38251A] pt-2 border-t border-[#38251A]/10">
            <span>Total ({order.incoterm})</span>
            <span className="tabular-nums">
              {formatPrice(order.totalEur, order.currency, locale)}
            </span>
          </div>
        </div>

        {printHint && (
          <p className="text-[12px] text-[#63554A] bg-[#FAF6EE] rounded-2xl px-4 py-2.5 text-right no-print">
            {locale === 'fr'
              ? 'Dans l’aperçu intégré, l’impression directe est bloquée par le navigateur : la facture téléchargée s’imprime ou s’enregistre en PDF depuis votre navigateur.'
              : 'Direct printing is blocked inside the embedded preview: open the downloaded invoice to print or save as PDF.'}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[#38251A]/8 no-print">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#38251A]/15 text-[13px] font-medium text-[#38251A] hover:bg-[#EFE8DC] cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>{locale === 'fr' ? 'Fermer' : 'Close'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#38251A]/20 text-[13px] font-medium text-[#38251A] hover:bg-[#EFE8DC] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{locale === 'fr' ? 'Télécharger' : 'Download'}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13px] font-medium hover:bg-[#965A2B] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{locale === 'fr' ? 'Imprimer / PDF' : 'Print / PDF'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
