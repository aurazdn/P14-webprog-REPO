// ============================================================
// CARA GANTI VERSI (hanya boleh SATU yang aktif)
// Tiap blok dibuka dengan "//*" (AKTIF) atau "/*" (MATI).
//   Uji SEBELUM : blok SEBELUM "//*", blok SESUDAH "/*"
//   Uji SESUDAH : blok SEBELUM "/*",  blok SESUDAH "//*"
// Cukup tambah/hapus satu garis miring di baris pembuka blok,
// simpan, lalu restart server (Ctrl+C, bun run dev).
// ============================================================
import { Hono, type Context, type MiddlewareHandler } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { eq } from 'drizzle-orm';
import { db } from './db/client';
import { products, users } from './db/schema';

//* ===================== SEBELUM (kode asli) =====================
// CODE RESCUE: project berfungsi, tetapi struktur sengaja dibuat satu file.
// MISI: pecah tanggung jawab tanpa mengubah kontrak endpoint.
type Role = 'admin' | 'staff';
type Session = { userId: number; role: Role };
const sessions = new Map<string, Session>();
const app = new Hono();

function numId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}
async function session(c: any): Promise<Session | undefined> {
  const sid = getCookie(c, 'sid');
  return sid ? sessions.get(sid) : undefined;
}
async function productInput(c: any) {
  let x: unknown;
  try { x = await c.req.json(); } catch { return null; }
  if (typeof x !== 'object' || x === null) return null;
  const v = x as Record<string, unknown>;
  if (typeof v.name !== 'string' || v.name.trim().length < 3 ||
      typeof v.price !== 'number' || !Number.isInteger(v.price) || v.price <= 0 ||
      typeof v.stock !== 'number' || !Number.isInteger(v.stock) || v.stock < 0) return null;
  return { name: v.name.trim(), price: v.price, stock: v.stock };
}
app.get('/', c => c.json({ project: 'code-rescue', endpoints: ['/health','/products','/login','/logout','/me'] }));
app.get('/health', c => c.json({ status: 'ok', project: 'code-rescue' }));
app.post('/login', async c => {
  let body: unknown;
  try { body = await c.req.json(); } catch { return c.json({ message: 'JSON tidak valid' }, 400); }
  if (typeof body !== 'object' || !body) return c.json({ message: 'Input tidak valid' }, 400);
  const raw = body as Record<string,unknown>;
  if (typeof raw.email !== 'string' || typeof raw.password !== 'string') return c.json({ message: 'Input tidak valid' }, 400);
  const [u] = await db.select().from(users).where(eq(users.email,raw.email)).limit(1);
  if (!u || !(await Bun.password.verify(raw.password,u.passwordHash))) return c.json({ message: 'Email atau password salah' }, 401);
  const sid = crypto.randomUUID();
  sessions.set(sid,{userId:u.id,role:u.role});
  setCookie(c,'sid',sid,{httpOnly:true,sameSite:'Lax',secure:process.env.NODE_ENV==='production',path:'/'});
  return c.json({message:'Login berhasil',name:u.name,role:u.role});
});
app.post('/logout', c => {
  const sid = getCookie(c,'sid');
  if (sid) sessions.delete(sid);
  deleteCookie(c,'sid',{path:'/'});
  return c.json({message:'Logout berhasil'});
});
app.get('/me', async c => {
  const s = await session(c);
  if (!s) return c.json({message:'Belum login'},401);
  return c.json(s);
});
app.get('/products', async c => c.json(await db.select().from(products)));
app.get('/products/:id', async c => {
  const id = numId(c.req.param('id'));
  if (!id) return c.json({message:'ID tidak valid'},400);
  const [found] = await db.select().from(products).where(eq(products.id,id)).limit(1);
  if (!found) return c.json({message:'Produk tidak ditemukan'},404);
  return c.json(found);
});
app.post('/products', async c => {
  const s = await session(c);
  if (!s) return c.json({message:'Belum login'},401);
  const data = await productInput(c);
  if (!data) return c.json({message:'Data produk tidak valid'},400);
  await db.insert(products).values(data);
  return c.json({message:'Produk dibuat'},201);
});
app.put('/products/:id', async c => {
  const s = await session(c);
  if (!s) return c.json({message:'Belum login'},401);
  const id = numId(c.req.param('id'));
  if (!id) return c.json({message:'ID tidak valid'},400);
  const data = await productInput(c);
  if (!data) return c.json({message:'Data produk tidak valid'},400);
  const [found] = await db.select().from(products).where(eq(products.id,id)).limit(1);
  if (!found) return c.json({message:'Produk tidak ditemukan'},404);
  await db.update(products).set(data).where(eq(products.id,id));
  return c.json({message:'Produk diubah'});
});
app.delete('/products/:id', async c => {
  const s = await session(c);
  if (!s) return c.json({message:'Belum login'},401);
  if (s.role !== 'admin') return c.json({message:'Akses ditolak'},403);
  const id = numId(c.req.param('id'));
  if (!id) return c.json({message:'ID tidak valid'},400);
  const [found] = await db.select().from(products).where(eq(products.id,id)).limit(1);
  if (!found) return c.json({message:'Produk tidak ditemukan'},404);
  await db.delete(products).where(eq(products.id,id));
  return c.json({message:'Produk dihapus'});
});
app.onError((error,c) => {
  console.error(error);
  return c.json({message:'Terjadi kesalahan server'},500);
});
//*/

/* ===================== SESUDAH (refactoring) =====================
// ---------- TIPE ----------
type Role = 'admin' | 'staff';
type Session = { userId: number; role: Role };
type AuthEnv = { Variables: { session: Session } };
type ProductInput = { name: string; price: number; stock: number };

const sessionStore = new Map<string, Session>();

// ---------- UTIL & VALIDASI ----------
function parseProductId(rawId: string): number | null {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function readJson(c: Context): Promise<{ ok: true; body: unknown } | { ok: false }> {
  try {
    return { ok: true, body: await c.req.json() };
  } catch {
    return { ok: false };
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isIntegerAtLeast(value: unknown, minimum: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= minimum;
}

function parseProductInput(body: unknown): ProductInput | null {
  if (!isObject(body)) return null;
  const { name, price, stock } = body;
  if (typeof name !== 'string' || name.trim().length < 3) return null;
  if (!isIntegerAtLeast(price, 1) || !isIntegerAtLeast(stock, 0)) return null;
  return { name: name.trim(), price, stock };
}

async function readProductInput(c: Context): Promise<ProductInput | null> {
  const json = await readJson(c);
  return json.ok ? parseProductInput(json.body) : null;
}

// ---------- REPOSITORY (hanya akses database) ----------
async function findUserByEmail(email: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return user;
}
const findAllProducts = () => db.select().from(products);
async function findProductById(id: number) {
  const [product] = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return product;
}
const insertProduct = (data: ProductInput) => db.insert(products).values(data);
const updateProductById = (id: number, data: ProductInput) =>
  db.update(products).set(data).where(eq(products.id, id));
const deleteProductById = (id: number) => db.delete(products).where(eq(products.id, id));

// ---------- SERVICE (aturan bisnis) ----------
async function authenticate(email: string, password: string) {
  const user = await findUserByEmail(email);
  if (!user || !(await Bun.password.verify(password, user.passwordHash))) return null;
  return user;
}

function createSession(session: Session): string {
  const sessionId = crypto.randomUUID();
  sessionStore.set(sessionId, session);
  return sessionId;
}

async function updateProduct(id: number, data: ProductInput): Promise<boolean> {
  if (!(await findProductById(id))) return false;
  await updateProductById(id, data);
  return true;
}

async function removeProduct(id: number): Promise<boolean> {
  if (!(await findProductById(id))) return false;
  await deleteProductById(id);
  return true;
}

// ---------- MIDDLEWARE (login & hak akses) ----------
function getSession(c: Context): Session | undefined {
  const sessionId = getCookie(c, 'sid');
  return sessionId ? sessionStore.get(sessionId) : undefined;
}

const requireLogin: MiddlewareHandler<AuthEnv> = async (c, next) => {
  const session = getSession(c);
  if (!session) return c.json({ message: 'Belum login' }, 401);
  c.set('session', session);
  await next();
};

const requireAdmin: MiddlewareHandler<AuthEnv> = async (c, next) => {
  if (c.get('session').role !== 'admin') return c.json({ message: 'Akses ditolak' }, 403);
  await next();
};

// ---------- CONTROLLER (request & response) ----------
const invalidId = (c: Context) => c.json({ message: 'ID tidak valid' }, 400);
const invalidProduct = (c: Context) => c.json({ message: 'Data produk tidak valid' }, 400);
const productNotFound = (c: Context) => c.json({ message: 'Produk tidak ditemukan' }, 404);

async function login(c: Context) {
  const json = await readJson(c);
  if (!json.ok) return c.json({ message: 'JSON tidak valid' }, 400);
  const { body } = json;
  if (!isObject(body) || typeof body.email !== 'string' || typeof body.password !== 'string') {
    return c.json({ message: 'Input tidak valid' }, 400);
  }
  const user = await authenticate(body.email, body.password);
  if (!user) return c.json({ message: 'Email atau password salah' }, 401);

  const sessionId = createSession({ userId: user.id, role: user.role });
  setCookie(c, 'sid', sessionId, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
  return c.json({ message: 'Login berhasil', name: user.name, role: user.role });
}

function logout(c: Context) {
  const sessionId = getCookie(c, 'sid');
  if (sessionId) sessionStore.delete(sessionId);
  deleteCookie(c, 'sid', { path: '/' });
  return c.json({ message: 'Logout berhasil' });
}

async function listProducts(c: Context) {
  return c.json(await findAllProducts());
}

async function showProduct(c: Context) {
  const id = parseProductId(c.req.param('id') ?? '');
  if (!id) return invalidId(c);
  const product = await findProductById(id);
  return product ? c.json(product) : productNotFound(c);
}

async function createProduct(c: Context) {
  const data = await readProductInput(c);
  if (!data) return invalidProduct(c);
  await insertProduct(data);
  return c.json({ message: 'Produk dibuat' }, 201);
}

async function editProduct(c: Context) {
  const id = parseProductId(c.req.param('id') ?? '');
  if (!id) return invalidId(c);
  const data = await readProductInput(c);
  if (!data) return invalidProduct(c);
  const isUpdated = await updateProduct(id, data);
  return isUpdated ? c.json({ message: 'Produk diubah' }) : productNotFound(c);
}

async function destroyProduct(c: Context) {
  const id = parseProductId(c.req.param('id') ?? '');
  if (!id) return invalidId(c);
  const isRemoved = await removeProduct(id);
  return isRemoved ? c.json({ message: 'Produk dihapus' }) : productNotFound(c);
}

// ---------- ROUTES ----------
const productRoutes = new Hono<AuthEnv>();
productRoutes.get('/', listProducts);
productRoutes.get('/:id', showProduct);
productRoutes.post('/', requireLogin, createProduct);
productRoutes.put('/:id', requireLogin, editProduct);
productRoutes.delete('/:id', requireLogin, requireAdmin, destroyProduct);

const app = new Hono();
app.get('/', c => c.json({ project: 'code-rescue', endpoints: ['/health', '/products', '/login', '/logout', '/me'] }));
app.get('/health', c => c.json({ status: 'ok', project: 'code-rescue' }));
app.post('/login', login);
app.post('/logout', logout);
app.get('/me', requireLogin, c => c.json(c.get('session')));
app.route('/products', productRoutes);
app.onError((error, c) => {
  console.error(error);
  return c.json({ message: 'Terjadi kesalahan server' }, 500);
});
//*/

const port = Number(process.env.PORT || 3000);
console.log(`Code Rescue: http://localhost:${port}`);
export default { port, fetch: app.fetch };
