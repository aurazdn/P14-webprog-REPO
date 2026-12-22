import { db } from './db/client';
import { products, users } from './db/schema';
import { eq } from 'drizzle-orm';

const demoUsers = [
 { name:'Admin Praktikum', email:'admin@lab.test', role:'admin' as const, password:'Admin123!' },
 { name:'Staff Praktikum', email:'staff@lab.test', role:'staff' as const, password:'Staff123!' },
];
for (const u of demoUsers) {
 const found = await db.select({id:users.id}).from(users).where(eq(users.email,u.email)).limit(1);
 if (found.length === 0) await db.insert(users).values({name:u.name,email:u.email,role:u.role,passwordHash:await Bun.password.hash(u.password)});
}
const existing = await db.select({id:products.id}).from(products).limit(1);
if (existing.length === 0) await db.insert(products).values([
 {name:'Keyboard',price:150000,stock:8},
 {name:'Mouse',price:85000,stock:12},
 {name:'Monitor',price:1800000,stock:4},
]);
console.log('Data uji berhasil disiapkan. Akun hanya untuk praktikum lokal.');
process.exit(0);
