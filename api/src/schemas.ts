import { z } from 'zod';
import { DISTRICTS, PROPERTY_TYPES, SOURCES, STAGES } from './shared/models';
import type { District, LeadSource, LeadStage, PropertyType } from './shared/models';

const tuple = <T extends string>(arr: T[]) => arr as [T, ...T[]];

export const zDistrict = z.enum(tuple<District>(DISTRICTS));
export const zStage = z.enum(tuple<LeadStage>(STAGES));
export const zSource = z.enum(tuple<LeadSource>(SOURCES));
export const zPropertyType = z.enum(tuple<PropertyType>(PROPERTY_TYPES));
export const zRole = z.enum(['admin', 'manager', 'agent']);
export const zPurpose = z.enum(['sale', 'rent']);
export const zListingStatus = z.enum(['available', 'reserved', 'sold']);
export const zViewingStatus = z.enum(['scheduled', 'done', 'no-show', 'cancelled']);

const name = z.string().trim().min(1).max(120);
const email = z.string().trim().toLowerCase().pipe(z.email());
const money = z.number().finite().nonnegative();
const isoDate = z.iso.datetime({ offset: true });

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(200),
});

export const registerSchema = z.object({
  name,
  email,
  password: z.string().min(8).max(200),
  brokerageName: z.string().trim().min(1).max(160),
});

export const brokeragePatchSchema = z
  .object({
    name: z.string().trim().min(1).max(160),
    nameAr: z.string().trim().max(160),
    city: z.string().trim().max(80),
    commissionPct: z.number().min(0).max(100),
    whatsappTemplate: z.string().max(1000),
    whatsappTemplateAr: z.string().max(1000),
    plan: z.enum(['starter', 'growth', 'brokerage']),
    districts: z.array(zDistrict),
    onboarded: z.boolean(),
  })
  .partial();

export const inviteSchema = z.object({
  name,
  nameAr: z.string().trim().max(120).optional(),
  email,
  phone: z.string().trim().min(1).max(40),
  role: zRole,
  title: z.string().trim().max(120).default(''),
});

export const userPatchSchema = z
  .object({ role: zRole, active: z.boolean(), title: z.string().trim().max(120) })
  .partial();

export const listingInputSchema = z.object({
  title: z.string().trim().min(1).max(200),
  titleAr: z.string().trim().max(200).default(''),
  type: zPropertyType,
  purpose: zPurpose,
  price: money,
  area: z.number().positive(),
  beds: z.number().int().min(0).max(50),
  baths: z.number().int().min(0).max(50),
  floor: z.number().int().min(-5).max(200).nullable().default(null),
  compound: z.string().trim().max(200).default(''),
  compoundAr: z.string().trim().max(200).default(''),
  district: zDistrict,
  finishing: z.enum(['core', 'semi', 'full', 'furnished']),
  deliveryYear: z.number().int().min(1900).max(2100).nullable().default(null),
  status: zListingStatus.default('available'),
  agentId: z.string().min(1),
  featured: z.boolean().default(false),
  art: z.number().int().min(0).optional(),
});

export const listingPatchSchema = listingInputSchema
  .extend({ titleAr: z.string().trim().max(200), status: zListingStatus, featured: z.boolean() })
  .partial();

export const publicLeadSchema = z.object({
  name,
  phone: z.string().trim().min(1).max(40),
  email: email.nullish(),
  listingId: z.string().min(1).nullish(),
  message: z.string().trim().max(2000).nullish(),
  district: zDistrict.nullish(),
});

export const leadInputSchema = z
  .object({
    name,
    phone: z.string().trim().min(1).max(40),
    email: email.nullish(),
    source: zSource,
    budgetMin: money,
    budgetMax: money,
    district: zDistrict.nullish(),
    listingId: z.string().min(1).nullish(),
    agentId: z.string().min(1).nullish(),
    note: z.string().trim().max(4000).optional(),
  })
  .refine((v) => v.budgetMin <= v.budgetMax, { message: 'budgetMin must be <= budgetMax', path: ['budgetMin'] });

export const leadPatchSchema = z
  .object({
    stage: zStage,
    agentId: z.string().min(1),
    budgetMin: money,
    budgetMax: money,
    value: money,
    nextFollowUpAt: isoDate.nullable(),
    lostReason: z.string().trim().max(500).nullable(),
    listingId: z.string().min(1).nullable(),
    name,
    email: email.nullable(),
  })
  .partial();

export const noteSchema = z.object({
  body: z.string().trim().min(1).max(4000),
  kind: z.enum(['note', 'call', 'whatsapp']).default('note'),
});

export const viewingInputSchema = z.object({
  leadId: z.string().min(1),
  listingId: z.string().min(1),
  at: isoDate,
  durationMin: z.number().int().min(5).max(600).default(45),
});

export const viewingPatchSchema = z
  .object({
    status: zViewingStatus,
    feedback: z.string().trim().max(2000).nullable(),
    at: isoDate,
  })
  .partial();
