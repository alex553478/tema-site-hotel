// ===========================================================
// ✅ SERVER UNIFICAT - Hotel Del Mar (Express + Email + Ticket + Disponibilitate + Auto Status)
// ===========================================================
const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const bodyParser = require('body-parser');
const nodemailer = require('nodemailer');

const app = express();
const PORT = 3000;

// ================================
// Middleware
// ================================
app.use(cors());
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(__dirname)); // Servește frontendul din directorul curent

// ================================
// Fișiere principale
// ================================
const userFile = path.join(__dirname, 'users.txt');
const mesajPath = path.join(__dirname, 'mesaje.txt');
const rezervarePath = path.join(__dirname, 'rezervari.json');

// Asigură existența fișierelor
if (!fs.existsSync(userFile)) fs.writeFileSync(userFile, '', 'utf8');
if (!fs.existsSync(mesajPath)) fs.writeFileSync(mesajPath, '--- Mesaje primite ---\n\n', 'utf8');
if (!fs.existsSync(rezervarePath)) fs.writeFileSync(rezervarePath, '[]', 'utf8');

// ================================
// Configurare Nodemailer
// ================================
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'adresa.ta@gmail.com',       // ← înlocuiește cu adresa ta Gmail
    pass: 'parola_sau_app_password'    // ← vezi Google App Passwords
  }
});

function trimiteEmail(destinatar, subiect, mesaj) {
  const mailOptions = {
    from: '"Hotel Del Mar" <adresa.ta@gmail.com>',
    to: destinatar,
    subject: subiect,
    text: mesaj
  };

  transporter.sendMail(mailOptions, (error, info) => {
    if (error) console.error('❌ Eroare trimitere email:', error);
    else console.log(`📧 Email trimis către ${destinatar}: ${info.response}`);
  });
}

// ================================
// Ruta principală
// ================================
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'contulmeu.html'));
});

// ================================
// REGISTER
// ================================
app.post('/register', (req, res) => {
  const { nume, prenume, email, password } = req.body;
  if (!nume || !prenume || !email || !password)
    return res.status(400).send('Toate câmpurile sunt obligatorii!');

  const fileData = fs.existsSync(userFile) ? fs.readFileSync(userFile, 'utf8') : '';
  if (fileData.includes(`Email: ${email}`))
    return res.status(400).send('Acest email este deja folosit!');

  const userData = `Nume: ${nume}, Prenume: ${prenume}, Email: ${email}, Parola: ${password}\n`;
  fs.appendFile(userFile, userData, err => {
    if (err) return res.status(500).send('Eroare la salvarea datelor!');
    console.log(`✅ Utilizator salvat: ${email}`);
    res.send('Cont creat cu succes!');
  });
});

// ================================
// LOGIN
// ================================
app.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: 'Completează toate câmpurile!' });

  if (!fs.existsSync(userFile))
    return res.status(404).json({ message: 'Nu există utilizatori înregistrați!' });

  const data = fs.readFileSync(userFile, 'utf8');
  const users = data.split('\n').filter(line => line.trim() !== '');
  const foundUser = users.find(line => line.includes(`Email: ${email}`) && line.includes(`Parola: ${password}`));

  if (foundUser) {
    console.log(`🔐 Utilizator autentificat: ${email}`);
    res.json({ success: true, message: 'Autentificare reușită!', nume: email });
  } else {
    res.status(401).json({ message: 'Email sau parolă incorecte!' });
  }
});

// ================================
// CONTACT
// ================================
app.post('/contact', (req, res) => {
  const { name, email, telefon, sugestii } = req.body;
  if (!name || !email) return res.status(400).send('Nume și email sunt obligatorii.');

  const mesaj = `
Nume: ${name}
Email: ${email}
Telefon: ${telefon || '-'}
Sugestii: ${sugestii || '-'}
Timp: ${new Date().toLocaleString('ro-RO')}
-------------------------\n`;

  fs.appendFile(mesajPath, mesaj, err => {
    if (err) return res.status(500).send('Eroare la salvarea mesajului!');
    console.log(`✅ Mesaj salvat de la: ${name}`);
    res.send('Mesaj salvat cu succes!');
  });
});

// ================================
// VERIFICARE DISPONIBILITATE (simulare 5 camere)
// ================================
app.post('/disponibilitate', (req, res) => {
  const { checkIn, checkOut } = req.body;
  if (!checkIn || !checkOut)
    return res.status(400).json({ disponibil: false, mesaj: 'Date invalide.' });

  const rezervari = JSON.parse(fs.readFileSync(rezervarePath, 'utf8'));
  const dataIn = new Date(checkIn);
  const dataOut = new Date(checkOut);
  const MAX_CAMERE = 5;

  const ocupate = rezervari.filter(r => {
    if (!r.checkIn || !r.checkOut || r.status !== 'booked') return false;
    const rezIn = new Date(r.checkIn);
    const rezOut = new Date(r.checkOut);
    return (dataIn <= rezOut && dataOut >= rezIn);
  }).length;

  if (ocupate < MAX_CAMERE)
    res.json({ disponibil: true, mesaj: 'Există camere disponibile în perioada aleasă!' });
  else
    res.json({ disponibil: false, mesaj: 'Toate camerele sunt ocupate în perioada selectată.' });
});

// ================================
// REZERVARE
// ================================
app.post('/rezervare', (req, res) => {
  const rezervare = req.body;
  const { name, email, telefon, adresa, cnp, numberCard, dataExpirarii, cvv, checkIn, checkOut } = rezervare;

  if (!name || !email || !telefon || !adresa || !cnp || !numberCard || !dataExpirarii || !cvv)
    return res.status(400).send('Toate câmpurile sunt obligatorii!');

  const ticketId = `DEL-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
  rezervare.ticketId = ticketId;
  rezervare.status = 'booked';
  rezervare.dataRezervare = new Date().toLocaleString('ro-RO');

  const rezervari = JSON.parse(fs.readFileSync(rezervarePath, 'utf8'));
  rezervari.push(rezervare);
  fs.writeFileSync(rezervarePath, JSON.stringify(rezervari, null, 2));

  console.log(`✅ Rezervare confirmată: ${ticketId}`);

  // Trimite email de confirmare
  trimiteEmail(
    email,
    `Confirmare rezervare ${ticketId}`,
    `Bună, ${name}!\n\nRezervarea dvs. la Hotel Del Mar a fost confirmată.\nNumăr ticket: ${ticketId}\nPerioada: ${checkIn || '-'} - ${checkOut || '-'}\n\nVă așteptăm cu drag!`
  );

  res.json({ succes: true, mesaj: 'Rezervare confirmată și email trimis.', ticketId });
});

// ================================
// REZERVARE - verificare după ticket
// ================================
app.get('/rezervare/:ticketId', (req, res) => {
  const { ticketId } = req.params;
  const rezervari = JSON.parse(fs.readFileSync(rezervarePath, 'utf8'));
  const rezervare = rezervari.find(r => r.ticketId === ticketId);
  if (!rezervare) return res.status(404).send('Rezervare inexistentă!');
  res.json(rezervare);
});

// ================================
// ANULARE rezervare
// ================================
app.put('/rezervare/anuleaza/:ticketId', (req, res) => {
  const { ticketId } = req.params;
  const rezervari = JSON.parse(fs.readFileSync(rezervarePath, 'utf8'));
  const rezervare = rezervari.find(r => r.ticketId === ticketId);
  if (!rezervare) return res.status(404).send('Rezervare inexistentă!');

  rezervare.status = 'canceled';
  rezervare.mesaj = 'Plata a fost efectuată, urmează returnarea banilor.';

  fs.writeFileSync(rezervarePath, JSON.stringify(rezervari, null, 2));
  console.log(`🚫 Rezervarea ${ticketId} a fost anulată.`);

  // Trimitem email de anulare
  trimiteEmail(
    rezervare.email,
    `Anulare rezervare ${ticketId}`,
    `Bună, ${rezervare.name}!\n\nRezervarea dvs. (${ticketId}) a fost anulată cu succes.\nPlata va fi returnată în următoarele 48 de ore.\n\nVă mulțumim,\nEchipa Hotel Del Mar`
  );

  res.json({ succes: true, mesaj: `Rezervarea ${ticketId} a fost anulată și clientul notificat.` });
});

// ================================
// AUTO: Actualizare rezervări vechi -> completed
// ================================
function actualizeazaRezervariVehi() {
  const rezervari = JSON.parse(fs.readFileSync(rezervarePath, 'utf8'));
  let modificate = 0;
  const acum = new Date();

  rezervari.forEach(r => {
    const dataRez = new Date(r.dataRezervare);
    const diferentaOre = (acum - dataRez) / (1000 * 60 * 60);

    if (r.status === 'booked' && diferentaOre > 2) {
      r.status = 'completed';
      modificate++;
      console.log(`✅ Rezervarea ${r.ticketId} marcată completă.`);

      trimiteEmail(
        r.email,
        `Feedback pentru șederea dvs.`,
        `Bună, ${r.name}!\n\nRezervarea dvs. (${r.ticketId}) s-a încheiat cu succes.\nVă rugăm să ne trimiteți feedback despre experiența dvs.\n\nMulțumim,\nEchipa Hotel Del Mar`
      );
    }
  });

  if (modificate > 0) {
    fs.writeFileSync(rezervarePath, JSON.stringify(rezervari, null, 2));
    console.log(`🔁 ${modificate} rezervări actualizate automat.`);
  }
}

// Rulează funcția la fiecare 2 ore
setInterval(actualizeazaRezervariVehi, 1000 * 60 * 60 * 2);

// ================================
// Start server
// ================================
app.listen(PORT, () => {
  console.log(`🚀 Serverul rulează la: http://localhost:${PORT}`);
  actualizeazaRezervariVehi();
});
