/**
 * Deterministic demo data for Aqar. Pure TypeScript (no Angular), shared with the API
 * (api/src/shared/seed.ts is a copy made by `npm run sync-shared` in /api).
 * Dates are generated relative to `now` so the demo always looks current.
 */
import type {
  Brokerage,
  District,
  Lead,
  LeadNote,
  LeadSource,
  LeadStage,
  Listing,
  PropertyType,
  User,
  Viewing,
} from './models';

export interface SeedData {
  brokerage: Brokerage;
  users: User[];
  /** Plain demo passwords by email — hashed by the API, compared directly by the mock. */
  passwords: Record<string, string>;
  listings: Listing[];
  leads: Lead[];
  viewings: Viewing[];
}

/** Small deterministic PRNG (mulberry32). */
export function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY = 86_400_000;

export const DEMO_PASSWORD = 'demo1234';

export function buildSeed(now: number = Date.now()): SeedData {
  const rand = prng(20261206);
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
  const between = (min: number, max: number) => min + rand() * (max - min);
  const iso = (t: number) => new Date(t).toISOString();
  const roundTo = (n: number, step: number) => Math.round(n / step) * step;

  const users: User[] = [
    u(
      'u1',
      'Nour El-Sherif',
      'نور الشريف',
      'demo@demo.com',
      '201001112233',
      'admin',
      152,
      'Founder & broker',
      900,
    ),
    u(
      'u2',
      'Karim Mostafa',
      'كريم مصطفى',
      'karim@darelnil.eg',
      '201005556677',
      'manager',
      28,
      'Sales manager',
      700,
    ),
    u(
      'u3',
      'Yasmin Fawzy',
      'ياسمين فوزي',
      'agent@demo.com',
      '201117778899',
      'agent',
      340,
      'Senior agent',
      520,
    ),
    u(
      'u4',
      'Omar Hegazy',
      'عمر حجازي',
      'omar@darelnil.eg',
      '201222334455',
      'agent',
      200,
      'Agent · West Cairo',
      410,
    ),
    u(
      'u5',
      'Salma Ragab',
      'سلمى رجب',
      'salma@darelnil.eg',
      '201068899001',
      'agent',
      12,
      'Agent · New Capital',
      300,
    ),
    u(
      'u6',
      'Ahmed Tarek',
      'أحمد طارق',
      'ahmed@darelnil.eg',
      '201149988776',
      'agent',
      95,
      'Agent · North Coast',
      160,
    ),
  ];
  function u(
    id: string,
    name: string,
    nameAr: string,
    email: string,
    phone: string,
    role: User['role'],
    avatarHue: number,
    title: string,
    daysAgo: number,
  ): User {
    return {
      id,
      name,
      nameAr,
      email,
      phone,
      role,
      avatarHue,
      title,
      active: true,
      joinedAt: iso(now - daysAgo * DAY),
    };
  }
  const agentIds = ['u3', 'u4', 'u5', 'u6', 'u2'];

  const passwords: Record<string, string> = Object.fromEntries(
    users.map((x) => [x.email, DEMO_PASSWORD]),
  );

  // [compound, compoundAr, district]
  const compounds: [string, string, District][] = [
    ['Mivida', 'ميفيدا', 'new-cairo'],
    ['Hyde Park', 'هايد بارك', 'new-cairo'],
    ['Mountain View iCity', 'ماونتن فيو آي سيتي', 'new-cairo'],
    ['Sodic East', 'سوديك إيست', 'new-cairo'],
    ['Allegria', 'أليجريا', 'sheikh-zayed'],
    ['Zed West', 'زد ويست', 'sheikh-zayed'],
    ['Palm Hills October', 'بالم هيلز أكتوبر', 'october'],
    ['Il Bosco City', 'البوسكو سيتي', 'new-capital'],
    ['Midtown Sky', 'ميدتاون سكاي', 'new-capital'],
    ['Marassi', 'مراسي', 'north-coast'],
    ['Hacienda Bay', 'هاسيندا باي', 'north-coast'],
    ['Degla, Maadi', 'دجلة، المعادي', 'maadi'],
    ['Abu El Feda St., Zamalek', 'شارع أبو الفدا، الزمالك', 'zamalek'],
    ['Bloomfields', 'بلوم فيلدز', 'mostakbal'],
  ];

  const typeFor = (d: District): PropertyType => {
    if (d === 'north-coast') return pick(['chalet', 'chalet', 'villa', 'townhouse'] as const);
    if (d === 'zamalek' || d === 'maadi')
      return pick(['apartment', 'apartment', 'penthouse', 'duplex'] as const);
    if (d === 'new-capital') return pick(['apartment', 'apartment', 'duplex', 'office'] as const);
    return pick(['apartment', 'apartment', 'villa', 'townhouse', 'duplex', 'penthouse'] as const);
  };
  const typeAr: Record<PropertyType, string> = {
    apartment: 'شقة',
    villa: 'فيلا',
    townhouse: 'تاون هاوس',
    duplex: 'دوبلكس',
    penthouse: 'بنتهاوس',
    chalet: 'شاليه',
    office: 'مكتب إداري',
  };
  const typeEn: Record<PropertyType, string> = {
    apartment: 'apartment',
    villa: 'villa',
    townhouse: 'townhouse',
    duplex: 'duplex',
    penthouse: 'penthouse',
    chalet: 'chalet',
    office: 'office',
  };
  const adjectives: [string, string][] = [
    ['Garden-view', 'بإطلالة على الحديقة'],
    ['Corner', 'ناصية'],
    ['Lagoon-front', 'على اللاجون'],
    ['Bright', 'مشمسة'],
    ['Ready-to-move', 'استلام فوري'],
    ['Fully finished', 'تشطيب كامل'],
    ['Nile-view', 'بإطلالة على النيل'],
    ['Roof', 'بروف'],
    ['Prime', 'موقع مميز'],
  ];

  const listings: Listing[] = [];
  for (let i = 0; i < 28; i++) {
    const [compound, compoundAr, district] = compounds[i % compounds.length];
    const type = typeFor(district);
    const purpose =
      district === 'north-coast'
        ? rand() < 0.3
          ? 'rent'
          : 'sale'
        : rand() < 0.22
          ? 'rent'
          : 'sale';
    const area = Math.round(
      type === 'villa'
        ? between(280, 520)
        : type === 'townhouse'
          ? between(210, 300)
          : type === 'chalet'
            ? between(95, 170)
            : type === 'office'
              ? between(60, 180)
              : type === 'penthouse' || type === 'duplex'
                ? between(190, 320)
                : between(110, 210),
    );
    const perM2: Record<District, number> = {
      'new-cairo': 72_000,
      'sheikh-zayed': 68_000,
      october: 48_000,
      'new-capital': 52_000,
      'north-coast': 95_000,
      maadi: 62_000,
      zamalek: 110_000,
      mostakbal: 45_000,
    };
    const salePrice = roundTo(area * perM2[district] * between(0.85, 1.2), 50_000);
    const price =
      purpose === 'sale' ? salePrice : roundTo(salePrice * 0.0042 * between(0.9, 1.1), 1_000);
    const beds =
      type === 'office'
        ? 0
        : type === 'villa'
          ? pick([4, 5, 5])
          : type === 'chalet'
            ? pick([2, 3])
            : pick([2, 3, 3, 4]);
    const [adj, adjAr] = pick(adjectives);
    const statusRoll = rand();
    const status =
      i < 4
        ? 'available'
        : statusRoll < 0.68
          ? 'available'
          : statusRoll < 0.84
            ? 'reserved'
            : 'sold';
    listings.push({
      id: `l${i + 1}`,
      ref: `AQ-${1040 + i * 3}`,
      title: `${adj} ${typeEn[type]} in ${compound.split(',')[0]}`,
      titleAr: `${typeAr[type]} ${adjAr} في ${compoundAr.split('،')[0]}`,
      type,
      purpose,
      price,
      area,
      beds,
      baths: type === 'office' ? 1 : Math.max(1, beds - (rand() < 0.5 ? 1 : 0)),
      floor: type === 'villa' || type === 'townhouse' ? null : Math.floor(between(0, 9)),
      compound,
      compoundAr,
      district,
      finishing: purpose === 'rent' ? 'furnished' : pick(['core', 'semi', 'full', 'full'] as const),
      deliveryYear: rand() < 0.45 ? pick([2027, 2028, 2029]) : null,
      status,
      agentId: pick(agentIds),
      art: Math.floor(rand() * 10_000),
      featured: i < 6,
      createdAt: iso(now - between(3, 160) * DAY),
    });
  }

  const firstNames = [
    'Mohamed',
    'Ahmed',
    'Mahmoud',
    'Mostafa',
    'Hany',
    'Tamer',
    'Sherif',
    'Khaled',
    'Amr',
    'Youssef',
    'Hossam',
    'Ramy',
    'Walid',
    'Ali',
    'Ibrahim',
    'Dina',
    'Rania',
    'Heba',
    'Mona',
    'Nada',
    'Farida',
    'Reem',
    'Aya',
    'Shereen',
    'Ghada',
    'Hala',
    'Marwa',
    'Nermeen',
    'Sara',
    'Engy',
  ];
  const lastNames = [
    'Abdelrahman',
    'El-Masry',
    'Fathy',
    'Gamal',
    'Hamdy',
    'Ismail',
    'Kamel',
    'Lotfy',
    'Mansour',
    'Nabil',
    'Osman',
    'Saad',
    'Shawky',
    'Soliman',
    'Zaki',
    'El-Gendy',
    'Badawy',
    'Darwish',
    'Hafez',
    'Ezzat',
  ];
  const sourceWeights: [LeadSource, number][] = [
    ['facebook', 30],
    ['property-finder', 22],
    ['website', 14],
    ['whatsapp', 12],
    ['referral', 10],
    ['dubizzle', 8],
    ['walk-in', 4],
  ];
  const weighted = <T>(w: [T, number][]): T => {
    const total = w.reduce((s, [, n]) => s + n, 0);
    let r = rand() * total;
    for (const [v, n] of w) {
      if ((r -= n) <= 0) return v;
    }
    return w[0][0];
  };
  const lostReasons = [
    'Budget too low',
    'Bought elsewhere',
    'Wants delivery before 2027',
    'Stopped responding',
    'Financing refused',
  ];
  const noteLines = [
    'Prefers ground floor with garden, has two kids.',
    'Asked for installment plan over 8 years, 10% down.',
    'Relocating from Dubai in March, wants ready-to-move.',
    'Comparing with a unit in the same compound from the developer.',
    'Husband decides — schedule viewing on Friday.',
    'Cash buyer, wants 5% discount.',
    'Interested in rental yield, investor profile.',
    'Needs maid’s room and 3 parking spots.',
  ];

  const leads: Lead[] = [];
  const viewings: Viewing[] = [];
  let noteSeq = 1;
  let viewingSeq = 1;

  // A fixed stage mix (shuffled) so every demo looks like a healthy brokerage.
  const plan: LeadStage[] = [
    ...Array<LeadStage>(10).fill('new'),
    ...Array<LeadStage>(14).fill('contacted'),
    ...Array<LeadStage>(12).fill('viewing'),
    ...Array<LeadStage>(9).fill('negotiation'),
    ...Array<LeadStage>(17).fill('won'),
    ...Array<LeadStage>(12).fill('lost'),
  ];
  for (let k = plan.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    [plan[k], plan[j]] = [plan[j], plan[k]];
  }
  const saleListings = listings.filter((l) => l.purpose === 'sale');
  let wonSeq = 0;

  for (let i = 0; i < plan.length; i++) {
    const name = `${pick(firstNames)} ${pick(lastNames)}`;
    const stage = plan[i];
    const closed = stage === 'won' || stage === 'lost';
    // Closed deals: close dates spread across the last ~6 months; created 2–7 weeks before closing.
    const closeAt = closed
      ? now - (stage === 'won' ? 2 + ((wonSeq * 10.5) % 172) : between(3, 170)) * DAY
      : now;
    const createdAt =
      stage === 'new'
        ? now - between(0.05, 5) * DAY
        : closed
          ? closeAt - between(14, 48) * DAY
          : now - between(4, 55) * DAY;
    const listing = stage === 'won' ? pick(saleListings) : rand() < 0.8 ? pick(listings) : null;
    const agentId =
      stage === 'won'
        ? agentIds[wonSeq++ % 4]
        : listing && rand() < 0.7
          ? listing.agentId
          : pick(agentIds);
    const base = listing ? listing.price : roundTo(between(4, 30) * 1_000_000, 250_000);
    const budgetMax = roundTo(base * between(1, 1.15), 250_000);
    const budgetMin = roundTo(base * between(0.75, 0.95), 250_000);
    const value = listing ? listing.price : roundTo((budgetMin + budgetMax) / 2, 50_000);
    const notes: LeadNote[] = [];
    const addNote = (kind: LeadNote['kind'], body: string, at: number, author = agentId) =>
      notes.push({ id: `n${noteSeq++}`, authorId: author, body, at: iso(at), kind });
    const source = weighted(sourceWeights);
    addNote('system', `Lead captured from ${source}`, createdAt, 'u1');
    const stagesOrder: LeadStage[] = ['contacted', 'viewing', 'negotiation'];
    const reached =
      stage === 'won'
        ? 3
        : stage === 'lost'
          ? Math.floor(between(1, 4))
          : stagesOrder.indexOf(stage) + 1;
    let t = createdAt;
    const end = closed ? closeAt : now;
    for (let s = 0; s < reached && s < 3; s++) {
      t += between(0.2, Math.max(0.3, (end - t) / DAY / 3)) * DAY;
      if (s === 0) addNote(rand() < 0.6 ? 'whatsapp' : 'call', pick(noteLines), t);
      addNote('stage', stagesOrder[s], t);
      if (s === 1 && listing) {
        viewings.push({
          id: `v${viewingSeq++}`,
          leadId: `ld${i + 1}`,
          listingId: listing.id,
          agentId,
          at: iso(t + DAY),
          durationMin: 45,
          status: rand() < 0.85 ? 'done' : 'no-show',
          feedback:
            rand() < 0.6
              ? pick([
                  'Loved the layout',
                  'Finds the reception small',
                  'Wants to bring family again',
                  'Concerned about the delivery date',
                ])
              : null,
        });
      }
    }
    if (closed) addNote('stage', stage, closeAt);
    const lastContact = notes.filter((n) => n.kind !== 'system').at(-1);
    const open = !['won', 'lost'].includes(stage);
    leads.push({
      id: `ld${i + 1}`,
      name,
      phone: `20${pick(['10', '11', '12', '15'])}${String(Math.floor(between(10_000_000, 99_999_999)))}`,
      email:
        rand() < 0.6
          ? `${name.split(' ')[0].toLowerCase()}.${name
              .split(' ')[1]
              .toLowerCase()
              .replace(/[^a-z]/g, '')}@gmail.com`
          : null,
      source,
      stage,
      budgetMin,
      budgetMax,
      district: listing
        ? listing.district
        : pick(['new-cairo', 'sheikh-zayed', 'new-capital', 'north-coast'] as const),
      listingId: listing?.id ?? null,
      agentId,
      value,
      lostReason: stage === 'lost' ? pick(lostReasons) : null,
      notes,
      createdAt: iso(createdAt),
      lastContactAt: lastContact ? lastContact.at : null,
      nextFollowUpAt: open ? iso(now + between(-2, 5) * DAY) : null,
    });
  }

  // Upcoming viewings this week and next for leads in the viewing / negotiation stage.
  const upcomingFor = leads.filter(
    (l) => (l.stage === 'viewing' || l.stage === 'negotiation') && l.listingId,
  );
  upcomingFor.forEach((l, idx) => {
    const day = Math.floor(idx / 2) % 9;
    const hour = [10, 12, 14, 16, 18][idx % 5];
    const d = new Date(now + day * DAY);
    d.setHours(hour, idx % 2 ? 30 : 0, 0, 0);
    viewings.push({
      id: `v${viewingSeq++}`,
      leadId: l.id,
      listingId: l.listingId!,
      agentId: l.agentId,
      at: d.toISOString(),
      durationMin: idx % 3 ? 45 : 60,
      status: 'scheduled',
      feedback: null,
    });
  });

  const brokerage: Brokerage = {
    name: 'Dar El Nil Properties',
    nameAr: 'دار النيل للعقارات',
    city: 'Cairo',
    commissionPct: 2.5,
    whatsappTemplate:
      'Hi {name}, this is {agent} from Dar El Nil Properties. Following up on {listing} — would you like to book a viewing this week?',
    whatsappTemplateAr:
      'أهلاً {name}، معك {agent} من دار النيل للعقارات. بخصوص {listing} — تحب نحدد معاد معاينة الأسبوع ده؟',
    plan: 'growth',
    districts: ['new-cairo', 'sheikh-zayed', 'new-capital', 'north-coast'],
    onboarded: true,
  };

  return { brokerage, users, passwords, listings, leads, viewings };
}
