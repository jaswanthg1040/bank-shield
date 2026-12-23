
# 🛡️ BankShield - CS04
### Early Warning System for Lookalike Bank Domains

> **Stop Before You Click - BankShield Warns Before You Lose**

![Python](https://img.shields.io/badge/Python-3.11-blue)
![FastAPI](https://img.shieldsello/badge/FastAPI-Backend-green)
![Flutter](https://img.shields.io/badge/Flutter-App-blue)
![Firebase](https://img.shields.io/badge/Firebase-Auth-orange)

---

## 📌 Problem Statement

Every day, bank users get fake bank links on WhatsApp and SMS. The fake link looks exactly like the real bank.

Real: `sbi.co.in`
Fake: `sbi-bannk.com`

Normal users, especially elders and students, cannot find the small spelling difference. They click in hurry, enter OTP and password, and money is stolen in 2 minutes.

Existing tools like Google Safe Browsing warn very late, after 3-4 days. By that time, thousands of people already lost money.

**We need a warning BEFORE clicking.**

## 💡 Our Solution

BankShield checks any bank link BEFORE user opens it.

User pastes link / scans QR / uploads WhatsApp screenshot -> App checks in 2 seconds -> Shows GREEN SAFE or RED FAKE with risk score and reason.

## ⚙️ How It Works - 4 Checks

1. **Real Bank Match:** Checks against 8 real banks - SBI, HDFC, ICICI, Axis, PNB, Kotak, Bank of Baroda, IDFC First
2. **Spelling Check:** Levenshtein distance - catches `sbi-bannk`, `hdfcbannk`
3. **Extra Words + Wrong Ending:** `login`, `secure`, `verify`, `kyc` and `.xyz`, `.top`, `.online` = Fake
4. **Domain Age:** WHOIS API - if domain is only 3-5 days old = High Risk

**Risk Score:**
- 0 - 30 : ✅ SAFE (Green)
- 31 - 70 : ⚠️ SUSPICIOUS (Yellow)
- 71 - 100 : 🚨 FAKE (Red - Block)

## ✨ Features

- Paste link and check instantly
- Scan QR code with camera
- Upload WhatsApp screenshot - OCR extracts link automatically
- Real vs Fake side-by-side proof for elders
- Risk score with simple reason in simple English
- Login / Signup saved on server with Firebase - same account works on any phone
- History of checked links
- Share warning to family WhatsApp group in one tap

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Mobile App | Flutter |
| Backend | Python FastAPI |
| Database / Login | Firebase Auth + Firestore |
| Domain Age | WHOIS API |
| Spelling Check | Levenshtein Algorithm |
| QR Scan | Mobile Vision Kit |
| Screenshot Text | Tesseract OCR |

## 🏗️ Architecture

```
User [Paste Link / Scan QR / Upload Screenshot]
        ↓
Flutter App
        ↓
FastAPI Backend
        ↓
Preprocessing (remove https://, www.)
        ↓
4 Checks [Spelling, Keywords, TLD, Age]
        ↓
Risk Score 0-100
        ↓
Firebase Save
        ↓
Result Screen [GREEN SAFE / RED FAKE]
```

## 🚀 How To Run

```bash
git clone https://github.com/jaswanthg1040/bank-shield.git
cd bank-shield
pip install fastapi uvicorn
uvicorn app:app --reload
```

Open in browser: `http://127.0.0.1:8000`

## 🎯 Demo - Try This

| Link | Expected Result |
|---|---|
| `sbi.co.in` | ✅ SAFE - 10/100 |
| `hdfcbank.com` | ✅ SAFE - 10/100 |
| `sbi-bannk.com` | 🚨 FAKE - 92/100 |
| `hdfcbank-login-secure.xyz` | 🚨 FAKE - 95/100 |

**Demo Flow for Judges - 30 Seconds**

1. Open app, login with real account
2. Paste REAL link `sbi.co.in` -> GREEN SAFE
3. Paste FAKE link `sbi-bannk.com` -> RED FAKE + Reason
4. Scan QR code -> Same RED warning
5. Upload WhatsApp screenshot -> App extracts link and warns

## 🔮 Future Scope

- Auto-block fake link in WhatsApp/SMS
- Add all banks, UPI apps, government sites
- Direct API with Bank & Cyber Cell to auto-block domains
- Voice warning in Telugu / Hindi for elders - "Idi fake link, dabbu pothundi"

## 👥 Team

Team for CS04 - Early Warning System for Lookalike Bank Domains

## 📄 License

Made for hackathon demo purpose. For education only.

---
**Made with ❤️ to save people from bank fraud before clicking.**
