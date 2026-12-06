import mongoose, { Schema, type Connection, type Model } from 'mongoose';
import { DISTRICTS, PROPERTY_TYPES, SOURCES, STAGES } from '../shared/models';
import type { Brokerage, Lead, Listing, User, Viewing } from '../shared/models';
import { DEFAULT_BROKERAGE, type OwnerFilter, type SeedInput, type Store } from './store';

/** Projection that keeps Mongo internals out of API responses; `id` is the public id. */
const HIDDEN = { _id: 0, __v: 0 } as const;
const USER_HIDDEN = { ...HIDDEN, passwordHash: 0 } as const;
const opts = { versionKey: false, minimize: false } as const;

type UserDoc = User & { passwordHash: string | null };
type BrokerageDoc = Brokerage & { key: string };

const userSchema = new Schema<UserDoc>(
  {
    id: { type: String, required: true, unique: true },
    name: String,
    nameAr: { type: String, default: '' },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: '' },
    role: { type: String, enum: ['admin', 'manager', 'agent'], required: true },
    avatarHue: { type: Number, default: 0 },
    title: { type: String, default: '' },
    active: { type: Boolean, default: true },
    joinedAt: String,
    passwordHash: { type: String, default: null },
  },
  opts,
);

const brokerageSchema = new Schema<BrokerageDoc>(
  {
    key: { type: String, required: true, unique: true },
    name: String,
    nameAr: { type: String, default: '' },
    city: { type: String, default: '' },
    commissionPct: Number,
    whatsappTemplate: { type: String, default: '' },
    whatsappTemplateAr: { type: String, default: '' },
    plan: { type: String, enum: ['starter', 'growth', 'brokerage'] },
    districts: [{ type: String, enum: DISTRICTS }],
    onboarded: Boolean,
  },
  opts,
);

const listingSchema = new Schema<Listing>(
  {
    id: { type: String, required: true, unique: true },
    ref: { type: String, required: true, unique: true },
    title: String,
    titleAr: { type: String, default: '' },
    type: { type: String, enum: PROPERTY_TYPES },
    purpose: { type: String, enum: ['sale', 'rent'] },
    price: Number,
    area: Number,
    beds: Number,
    baths: Number,
    floor: { type: Number, default: null },
    compound: { type: String, default: '' },
    compoundAr: { type: String, default: '' },
    district: { type: String, enum: DISTRICTS },
    finishing: { type: String, enum: ['core', 'semi', 'full', 'furnished'] },
    deliveryYear: { type: Number, default: null },
    status: { type: String, enum: ['available', 'reserved', 'sold'], index: true },
    agentId: { type: String, index: true },
    art: Number,
    featured: { type: Boolean, default: false },
    createdAt: String,
  },
  opts,
);

const noteSchema = new Schema(
  {
    id: String,
    authorId: String,
    body: String,
    at: String,
    kind: { type: String, enum: ['note', 'call', 'whatsapp', 'stage', 'viewing', 'system'] },
  },
  { _id: false },
);

const leadSchema = new Schema<Lead>(
  {
    id: { type: String, required: true, unique: true },
    name: String,
    phone: String,
    email: { type: String, default: null },
    source: { type: String, enum: SOURCES },
    stage: { type: String, enum: STAGES, index: true },
    budgetMin: Number,
    budgetMax: Number,
    district: { type: String, enum: [...DISTRICTS, null], default: null },
    listingId: { type: String, default: null },
    agentId: { type: String, index: true },
    value: Number,
    lostReason: { type: String, default: null },
    notes: { type: [noteSchema], default: [] },
    createdAt: String,
    lastContactAt: { type: String, default: null },
    nextFollowUpAt: { type: String, default: null },
  },
  opts,
);

const viewingSchema = new Schema<Viewing>(
  {
    id: { type: String, required: true, unique: true },
    leadId: { type: String, index: true },
    listingId: String,
    agentId: { type: String, index: true },
    at: String,
    durationMin: Number,
    status: { type: String, enum: ['scheduled', 'done', 'no-show', 'cancelled'] },
    feedback: { type: String, default: null },
  },
  opts,
);

const ownerQuery = (f: OwnerFilter = {}) => (f.agentId ? { agentId: f.agentId } : {});

/** MongoDB-backed store. Owns its own mongoose connection. */
export class MongoStore implements Store {
  readonly kind = 'mongo' as const;
  private readonly users: Model<UserDoc>;
  private readonly brokerages: Model<BrokerageDoc>;
  private readonly listings: Model<Listing>;
  private readonly leads: Model<Lead>;
  private readonly viewings: Model<Viewing>;

  private constructor(private readonly conn: Connection) {
    this.users = conn.model<UserDoc>('User', userSchema);
    this.brokerages = conn.model<BrokerageDoc>('Brokerage', brokerageSchema);
    this.listings = conn.model<Listing>('Listing', listingSchema);
    this.leads = conn.model<Lead>('Lead', leadSchema);
    this.viewings = conn.model<Viewing>('Viewing', viewingSchema);
  }

  static async connect(uri: string): Promise<MongoStore> {
    const conn = await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 10_000 }).asPromise();
    const store = new MongoStore(conn);
    await Promise.all([
      store.users.init(),
      store.brokerages.init(),
      store.listings.init(),
      store.leads.init(),
      store.viewings.init(),
    ]);
    return store;
  }

  async isEmpty(): Promise<boolean> {
    return (await this.users.estimatedDocumentCount()) === 0;
  }

  async seed(data: SeedInput): Promise<void> {
    await this.brokerages.updateOne({ key: 'default' }, { ...data.brokerage, key: 'default' }, { upsert: true });
    await this.users.insertMany(data.users.map((u) => ({ ...u, passwordHash: data.passwordHashes[u.id] ?? null })));
    if (data.listings.length) await this.listings.insertMany(data.listings);
    if (data.leads.length) await this.leads.insertMany(data.leads);
    if (data.viewings.length) await this.viewings.insertMany(data.viewings);
  }

  async close(): Promise<void> {
    await this.conn.close();
  }

  async listUsers(): Promise<User[]> {
    return this.users.find({}, USER_HIDDEN).sort({ joinedAt: 1 }).lean<User[]>();
  }
  async getUser(id: string): Promise<User | null> {
    return this.users.findOne({ id }, USER_HIDDEN).lean<User>();
  }
  async findUserByEmail(email: string): Promise<User | null> {
    return this.users.findOne({ email: email.trim().toLowerCase() }, USER_HIDDEN).lean<User>();
  }
  async createUser(user: User, passwordHash: string | null): Promise<User> {
    await this.users.create({ ...user, passwordHash });
    return (await this.getUser(user.id)) as User;
  }
  async updateUser(id: string, patch: Partial<Omit<User, 'id'>>): Promise<User | null> {
    return this.users
      .findOneAndUpdate({ id }, { $set: patch }, { returnDocument: 'after', projection: USER_HIDDEN })
      .lean<User>();
  }
  async getPasswordHash(userId: string): Promise<string | null> {
    const doc = await this.users.findOne({ id: userId }, { passwordHash: 1 }).lean<{ passwordHash?: string | null }>();
    return doc?.passwordHash ?? null;
  }
  async setPasswordHash(userId: string, hash: string): Promise<void> {
    await this.users.updateOne({ id: userId }, { $set: { passwordHash: hash } });
  }

  async getBrokerage(): Promise<Brokerage> {
    const doc = await this.brokerages.findOne({ key: 'default' }, { ...HIDDEN, key: 0 }).lean<Brokerage>();
    return doc ?? { ...DEFAULT_BROKERAGE };
  }
  async updateBrokerage(patch: Partial<Brokerage>): Promise<Brokerage> {
    const current = await this.getBrokerage();
    await this.brokerages.updateOne(
      { key: 'default' },
      { $set: { ...current, ...patch, key: 'default' } },
      { upsert: true },
    );
    return this.getBrokerage();
  }

  async listListings(): Promise<Listing[]> {
    return this.listings.find({}, HIDDEN).sort({ createdAt: -1 }).lean<Listing[]>();
  }
  async getListing(id: string): Promise<Listing | null> {
    return this.listings.findOne({ id }, HIDDEN).lean<Listing>();
  }
  async createListing(listing: Listing): Promise<Listing> {
    await this.listings.create(listing);
    return (await this.getListing(listing.id)) as Listing;
  }
  async updateListing(id: string, patch: Partial<Omit<Listing, 'id'>>): Promise<Listing | null> {
    return this.listings
      .findOneAndUpdate({ id }, { $set: patch }, { returnDocument: 'after', projection: HIDDEN })
      .lean<Listing>();
  }
  async deleteListing(id: string): Promise<boolean> {
    return (await this.listings.deleteOne({ id })).deletedCount > 0;
  }

  async listLeads(filter?: OwnerFilter): Promise<Lead[]> {
    return this.leads.find(ownerQuery(filter), HIDDEN).sort({ createdAt: -1 }).lean<Lead[]>();
  }
  async getLead(id: string): Promise<Lead | null> {
    return this.leads.findOne({ id }, HIDDEN).lean<Lead>();
  }
  async createLead(lead: Lead): Promise<Lead> {
    await this.leads.create(lead);
    return (await this.getLead(lead.id)) as Lead;
  }
  async saveLead(lead: Lead): Promise<Lead> {
    await this.leads.replaceOne({ id: lead.id }, lead, { upsert: true });
    return (await this.getLead(lead.id)) as Lead;
  }
  async deleteLead(id: string): Promise<boolean> {
    return (await this.leads.deleteOne({ id })).deletedCount > 0;
  }

  async listViewings(filter?: OwnerFilter): Promise<Viewing[]> {
    return this.viewings.find(ownerQuery(filter), HIDDEN).sort({ at: 1 }).lean<Viewing[]>();
  }
  async getViewing(id: string): Promise<Viewing | null> {
    return this.viewings.findOne({ id }, HIDDEN).lean<Viewing>();
  }
  async createViewing(viewing: Viewing): Promise<Viewing> {
    await this.viewings.create(viewing);
    return (await this.getViewing(viewing.id)) as Viewing;
  }
  async updateViewing(id: string, patch: Partial<Omit<Viewing, 'id'>>): Promise<Viewing | null> {
    return this.viewings
      .findOneAndUpdate({ id }, { $set: patch }, { returnDocument: 'after', projection: HIDDEN })
      .lean<Viewing>();
  }
  async deleteViewingsForLead(leadId: string): Promise<void> {
    await this.viewings.deleteMany({ leadId });
  }
}
