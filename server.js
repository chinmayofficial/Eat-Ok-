/*
EAT OK - backend (example)
Run:
  npm install
  node server.js
.env (use .env.example)
*/
const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Razorpay = require('razorpay');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const db = new Database('./eatok.db');
db.exec(`
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, username TEXT UNIQUE, password TEXT);
CREATE TABLE IF NOT EXISTS menu (id INTEGER PRIMARY KEY, name TEXT, price INTEGER, category TEXT, description TEXT);
CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY, razorpay_payment_id TEXT, razorpay_order_id TEXT, total INTEGER, customer_name TEXT, address TEXT, created_at TEXT);
`);

// bootstrap admin
const adminUser = db.prepare('SELECT * FROM users WHERE username = ?').get('admin');
if(!adminUser){
  const hash = bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'eatok123', 10);
  db.prepare('INSERT INTO users (username, password) VALUES (?,?)').run('admin', hash);
  console.log('Created admin user with default password (change ADMIN_PASSWORD in .env)');
}

const razorpay = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });

// public: menu
app.get('/api/menu', (req,res)=>{ const rows = db.prepare('SELECT * FROM menu ORDER BY id DESC').all(); res.json(rows); });

// auth middleware
function authMiddleware(req,res,next){
  const auth = req.headers.authorization;
  if(!auth) return res.status(401).send({error:'No token'});
  const token = auth.split(' ')[1];
  try{ const payload = jwt.verify(token, process.env.JWT_SECRET); req.user = payload; next(); }catch(e){ return res.status(401).send({error:'Invalid token'}); }
}

// admin menu CRUD
app.post('/api/menu', authMiddleware, (req,res)=>{ const {name, price, category, description} = req.body; db.prepare('INSERT INTO menu (name,price,category,description) VALUES (?,?,?,?)').run(name, price, category, description); res.send({ok:true}); });
app.put('/api/menu/:id', authMiddleware, (req,res)=>{ const {id} = req.params; const {name, price, category, description} = req.body; db.prepare('UPDATE menu SET name=?,price=?,category=?,description=? WHERE id=?').run(name, price, category, description, id); res.send({ok:true}); });
app.delete('/api/menu/:id', authMiddleware, (req,res)=>{ const {id} = req.params; db.prepare('DELETE FROM menu WHERE id=?').run(id); res.send({ok:true}); });

// admin login
app.post('/api/admin/login', (req,res)=>{ const {username,password} = req.body; const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username); if(!user) return res.status(401).send({error:'No user'}); if(!bcrypt.compareSync(password, user.password)) return res.status(401).send({error:'Bad password'}); const token = jwt.sign({id:user.id,username:user.username}, process.env.JWT_SECRET, {expiresIn:'7d'}); res.json({token}); });

// payment create (Razorpay)
app.post('/api/create-payment', async (req,res)=>{
  const { cart, customer } = req.body;
  const total = cart.reduce((s,it)=>s+it.price*it.qty,0);
  try{
    const order = await razorpay.orders.create({ amount: total*100, currency: 'INR', receipt: `rcpt_${Date.now()}` });
    res.json({ orderId: order.id, key: process.env.RAZORPAY_KEY_ID });
  }catch(e){
    console.error('razorpay error', e);
    res.status(500).json({ error: 'payment failed' });
  }
});

// verify payment
app.post('/api/verify-payment', (req,res)=>{
  const { response, cart, customer } = req.body;
  const generated_signature = require('crypto').createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(response.razorpay_order_id + '|' + response.razorpay_payment_id).digest('hex');
  if(generated_signature === response.razorpay_signature){
    db.prepare('INSERT INTO orders (razorpay_payment_id, razorpay_order_id, total, customer_name, address, created_at) VALUES (?,?,?,?,?,?)')
      .run(response.razorpay_payment_id, response.razorpay_order_id, cart.reduce((s,it)=>s+it.price*it.qty,0), customer.name, customer.address, new Date().toISOString());
    return res.json({ ok:true });
  }else return res.json({ ok:false });
});

app.get('/api/orders', authMiddleware, (req,res)=>{ const rows = db.prepare('SELECT * FROM orders ORDER BY id DESC').all(); res.json(rows); });

const port = process.env.PORT || 4000; app.listen(port, ()=>console.log('Server listening', port));