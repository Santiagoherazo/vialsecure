export type DriverType = 'particular' | 'plataforma' | 'taxista';
export type InsuranceCoverage = 'solo_soat' | 'soat_voluntaria' | 'obligatorio_pasajeros';
export type CaseType = 'fotomulta' | 'choque' | 'inmovilizacion' | 'seguro_en_escena';
export type CaseStatus =
  | 'reportado' | 'en_triage' | 'en_revision_abogado' | 'buscando_abogado'
  | 'asignado' | 'resuelto' | 'escalado_urgente';

export interface Profile {
  id: string;
  full_name: string | null;
  city: string;
  driver_type: DriverType | null;
  insurance_coverage: InsuranceCoverage | null;
  has_paid_plan: boolean;
}

export interface CaseRow {
  id: string;
  case_type: CaseType;
  status: CaseStatus;
  severity: 'nivel_1_basico' | 'nivel_2_reactivo' | 'nivel_3_crisis' | null;
  description: string | null;
  created_at: string;
}

export interface NearbyCamera {
  id: string;
  latitude: number;
  longitude: number;
  address: string | null;
  camera_type: string | null;
  status: 'activa' | 'inactiva' | 'sin_confirmar';
  signage_reported: boolean | null;
  certification_verified: boolean | null;
  operator_licensed: boolean | null;
  plan_required: boolean;
}

export const STATUS_LABEL: Record<CaseStatus, string> = {
  reportado: 'Reportado',
  en_triage: 'En clasificación',
  en_revision_abogado: 'En revisión de un abogado',
  buscando_abogado: 'Buscando abogado disponible',
  asignado: 'Abogado asignado',
  resuelto: 'Resuelto',
  escalado_urgente: 'Escalado como urgente',
};

export const CASE_LABEL: Record<CaseType, string> = {
  fotomulta: 'Fotomulta',
  choque: 'Choque',
  inmovilizacion: 'Inmovilización',
  seguro_en_escena: 'Seguro en la escena',
};
