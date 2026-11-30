import type { VpJobContractType, VpJobSalaryPeriod, VpJobState } from '~~/types/vp-job';

/**
 * Libellés et correspondances des offres de recrutement (`vp_jobs`).
 *
 * Les clés sont celles STOCKÉES en base (pas les libellés de l'admin Directus).
 * `category` n'est volontairement pas mappée ici : c'est une liste OUVERTE côté
 * CMS (Journalisme, Communication, Administration, Technique, Partenariats…),
 * elle s'affiche telle quelle.
 */

/** Badge d'état : `closed` (date limite passée) et `filled` (poste pourvu) sont distincts. */
export const jobStateLabel: Record<VpJobState, string> = {
  open: 'Ouvert',
  closed: 'Expiré',
  filled: 'Pourvu',
};

export const contractTypeLabel: Record<VpJobContractType, string> = {
  cdi: 'CDI',
  cdd: 'CDD',
  internship: 'Stage',
  volunteer: 'Bénévolat',
  service_contract: 'Prestation de service',
};

/**
 * `contract_type` → `JobPosting.employmentType` (énumération Google).
 * Toute clé absente ⇒ propriété omise du JSON-LD (jamais émise à `null`,
 * ce qui invaliderait le balisage).
 */
export const employmentTypeMap: Record<VpJobContractType, string> = {
  cdi: 'FULL_TIME',
  cdd: 'TEMPORARY',
  internship: 'INTERN',
  volunteer: 'VOLUNTEER',
  service_contract: 'CONTRACTOR',
};

/** `salary_period` → `QuantitativeValue.unitText` (énumération Google). */
export const salaryUnitTextMap: Record<VpJobSalaryPeriod, string> = {
  hour: 'HOUR',
  day: 'DAY',
  week: 'WEEK',
  month: 'MONTH',
  year: 'YEAR',
};
