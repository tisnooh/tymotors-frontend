import React, { useState } from 'react';
import { toast } from 'sonner';
import { adminApi, errorMessage } from './api';
import { Field, Panel } from './ui';

const reasons = {
  test_order_excluded: 'Commande de test : aucune expédition réelle.',
  payment_not_confirmed: 'Le paiement de la commande n’est pas confirmé.',
  order_not_dispatchable: 'La commande est annulée, déjà expédiée ou livrée.',
  compatibility_review_required: 'La compatibilité du véhicule reste à vérifier.',
  invalid_order_lines: 'Les articles de la commande doivent être vérifiés.',
  invalid_order_line: 'La référence ou la quantité de cet article est invalide.',
  supplier_dossier_missing: 'Le dossier fournisseur de la commande est absent.',
  supplier_approval_required: 'Le dossier fournisseur doit être validé manuellement.',
  supplier_order_already_recorded: 'Une commande fournisseur ou agent est déjà enregistrée : vérifiez-la avant de poursuivre.',
  destination_not_verified: 'Le circuit pilote concerne uniquement une livraison en France.',
  shipping_address_incomplete: 'Le nom du destinataire ou l’adresse de livraison est incomplet ou invalide.',
  shipping_phone_required: 'Un téléphone de livraison valide est nécessaire.',
  unsupported_sku: 'Cette référence n’est pas couverte par le circuit Soyintech direct.',
  pilot_fitment_not_confirmed: 'Compatibilité pilote à confirmer : BMW F30 berline, années 2013 à 2018. La F32 est exclue.',
  supplier_snapshot_mismatch: 'Les informations fournisseur ne correspondent pas aux articles de la commande.',
  supplier_not_soyintech: 'Le fournisseur enregistré pour cet article n’est pas Soyintech.',
  supplier_reference_not_confirmed: 'La référence fournisseur MR3BF2021 n’est pas confirmée pour cet article.',
  current_written_quote_required: 'Un devis écrit actuel doit confirmer le prix total, la disponibilité et la livraison.',
  manual_transmission_only: 'L’envoi au fournisseur et toute commande restent manuels.',
};
const reason = entry => `${reasons[entry.code] || `Vérification requise : ${entry.code}`}${entry.order_item_id ? ` · Article ${entry.order_item_id}` : ''}`;

export default function SoyintechDirect({ orderId }) {
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const path = `orders/${encodeURIComponent(orderId)}/soyintech-direct`;
  const canExport = preview?.can_export && !preview.blockers?.length;

  async function prepare() {
    setBusy(true); setError(''); setPreview(null);
    try { setPreview(await adminApi.get(path)); }
    catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }

  async function copy() {
    setBusy(true); setError('');
    try {
      const current = await adminApi.post(`${path}/export`, {
        expected_updated_at: preview.order_updated_at,
        fingerprint: preview.fingerprint,
        confirm_manual_export: true,
      });
      setPreview(current);
      if (!current.exported || !current.can_export || current.blockers?.length) throw new Error('Le brouillon doit être revérifié avant copie.');
      try { await navigator.clipboard.writeText(`${current.draft.subject}\n\n${current.draft.text}`); }
      catch { throw new Error('Copie indisponible. Sélectionnez le brouillon pour le copier manuellement.'); }
      toast.success('Brouillon copié. Aucun message envoyé ni achat effectué.');
    } catch (failure) {
      const message = failure?.response?.status === 409
        ? 'La commande ou les informations fournisseur ont changé. Préparez à nouveau le brouillon.'
        : errorMessage(failure);
      setError(message);
      setPreview(value => value && { ...value, can_export: false });
    } finally { setBusy(false); }
  }

  return <Panel title="Soyintech · expédition directe manuelle">
    <p className="ad-note">Préparez la demande à partir de cette commande. Aucun message n’est envoyé, aucun achat ni paiement n’est déclenché. La copie revalide les informations avant export manuel.</p>
    <button type="button" className="ad-btn" onClick={prepare} disabled={busy}>{busy ? 'Vérification…' : 'Préparer le brouillon Soyintech'}</button>
    {error && <p className="ad-alert" role="alert">{error}</p>}
    {preview && <>
      <p className="ad-note">{canExport ? 'Brouillon disponible pour copie manuelle.' : 'Points à résoudre avant export.'} Aucune connexion automatique au fournisseur.</p>
      {!!preview.blockers?.length && <div className="ad-alert" role="alert"><strong>Blocages</strong><ul>{preview.blockers.map((entry, index) => <li key={`${entry.code}-${index}`}>{reason(entry)}</li>)}</ul></div>}
      {!!preview.warnings?.length && <div className="ad-note"><strong>À confirmer</strong><ul>{preview.warnings.map((entry, index) => <li key={`${entry.code}-${index}`}>{reason(entry)}</li>)}</ul></div>}
      <p>Destinataire prévu : {preview.recipient.name} · {preview.recipient.email}</p>
      <Field label="Objet du brouillon Soyintech"><input readOnly value={preview.draft.subject}/></Field>
      <Field label="Brouillon Soyintech à vérifier"><textarea readOnly rows={14} value={preview.draft.text}/></Field>
      <button type="button" className="ad-btn" onClick={copy} disabled={busy || !canExport}>Vérifier et copier le brouillon</button>
      <p className="ad-note">Le devis et la disponibilité doivent être confirmés par Soyintech. L’envoi et toute commande restent manuels. Les données client figurant dans le brouillon ne sont pas transmises par cette action.</p>
    </>}
  </Panel>;
}
