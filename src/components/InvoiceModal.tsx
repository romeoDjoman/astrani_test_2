import { Printer, X } from 'lucide-react';
import { Locale, OrderRecord } from '../types/astrani';
import { formatPrice, ORDER_STATUS_LABELS, WAREHOUSE_LABELS } from '../utils/format';
import { BRAND_LOGO_DARK } from '../data/defaults';

interface InvoiceModalProps {
  order: OrderRecord | null;
  locale: Locale;
  onClose: () => void;
}

export function InvoiceModal({ order, locale, onClose }: InvoiceModalProps) {
  if (!order) return null;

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
          <div className="space-y-2">
            <img src={BRAND_LOGO_DARK} alt="ASTRANI" className="h-7 w-auto object-contain" />
            <p className="text-[12px] text-[#63554A]">Abidjan, Côte d’Ivoire · Distribution Europe</p>
            <p className="text-[12px] text-[#63554A]">concierge@astrani-maison.com · +33 6 27 04 89 85</p>
          </div>
          <div className="text-right space-y-1">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#965A2B]">
              {locale === 'fr' ? 'Facture' : 'Invoice'}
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
            <p className="font-semibold text-[#241913]">{order.billingAddress?.fullName || order.customerName}</p>
            <p className="text-[#63554A]">{order.billingAddress?.address || order.address}</p>
            <p className="text-[#63554A]">
              {order.billingAddress?.postalCode || ''} {order.billingAddress?.city || order.city} ({order.billingAddress?.countryCode || order.countryCode})
            </p>
            <p className="text-[#63554A]">{order.customerEmail}</p>
          </div>
          <div className="p-4 rounded-2xl bg-[#FAF6EE] space-y-1">
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#965A2B] font-medium">
              {locale === 'fr' ? 'Expédié à' : 'Shipped to'}
            </p>
            <p className="font-semibold text-[#241913]">{order.shippingAddress?.fullName || order.customerName}</p>
            <p className="text-[#63554A]">{order.shippingAddress?.address || order.address}</p>
            <p className="text-[#63554A]">
              {order.shippingAddress?.postalCode || ''} {order.shippingAddress?.city || order.city} ({order.shippingAddress?.countryCode || order.countryCode})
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
              <th className="py-2.5 font-medium text-right">{locale === 'fr' ? 'Prix unit.' : 'Unit'}</th>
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
            <span className="tabular-nums text-[#241913]">{formatPrice(order.subtotalEur, order.currency, locale)}</span>
          </div>
          {order.discountEur && order.discountEur > 0 && (
            <div className="flex justify-between text-[#965A2B]">
              <span>{locale === 'fr' ? `Remise (${order.promoCode || 'Promo'})` : `Discount (${order.promoCode || 'Promo'})`}</span>
              <span className="tabular-nums">−{formatPrice(order.discountEur, order.currency, locale)}</span>
            </div>
          )}
          <div className="flex justify-between text-[#63554A]">
            <span>{locale === 'fr' ? 'Livraison' : 'Shipping'}</span>
            <span className="tabular-nums text-[#241913]">
              {order.shippingEur === 0 ? (locale === 'fr' ? 'Offerte' : 'Free') : formatPrice(order.shippingEur, order.currency, locale)}
            </span>
          </div>
          <div className="flex justify-between text-[16px] font-semibold text-[#38251A] pt-2 border-t border-[#38251A]/10">
            <span>Total ({order.incoterm})</span>
            <span className="tabular-nums">{formatPrice(order.totalEur, order.currency, locale)}</span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#38251A]/8 no-print">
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
            onClick={() => window.print()}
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
