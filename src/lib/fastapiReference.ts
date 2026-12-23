export const FASTAPI_APP_PY = `from fastapi import FastAPI, Form
from fastapi.responses import HTMLResponse

app = FastAPI(title="BankShield CS04")

REAL_BANKS = {
    "sbi.co.in": "SBI",
    "hdfcbank.com": "HDFC Bank",
    "icicibank.com": "ICICI Bank",
    "axisbank.com": "Axis Bank",
    "pnb.co.in": "PNB",
    "kotak.com": "Kotak Mahindra",
    "bankofbaroda.in": "Bank of Baroda",
    "idfcfirstbank.com": "IDFC First Bank",
}

def levenshtein(a, b):
    dp = [[0]*(len(b)+1) for _ in range(len(a)+1)]
    for i in range(len(a)+1): dp[i][0] = i
    for j in range(len(b)+1): dp[0][j] = j
    for i in range(1, len(a)+1):
        for j in range(1, len(b)+1):
            cost = 0 if a[i-1] == b[j-1] else 1
            dp[i][j] = min(dp[i-1][j]+1, dp[i][j-1]+1, dp[i-1][j-1]+cost)
    return dp[len(a)][len(b)]

def check_link(url):
    url = url.strip().lower().replace("https://","").replace("http://","").replace("www.","")
    domain = url.split("/")[0].split("?")[0]

    if domain in REAL_BANKS:
        return 10, "SAFE", f"This is REAL {REAL_BANKS[domain]} link. You can open safely.", REAL_BANKS[domain], domain

    reasons = []
    score = 30
    domain_name = domain.split(".")[0]

    fake_words = ["login","secure","verify","kyc","update","confirm","bannk","bank-secure"]
    for w in fake_words:
        if w in domain:
            score += 25
            reasons.append(f"Extra word '{w}' found - real bank never uses this")

    if domain.endswith((".xyz", ".top", ".online", ".click")):
        score += 25
        reasons.append("Wrong ending .xyz/.top - real banks use .com / .co.in only")

    closest = ""
    min_dist = 99
    for real_domain, bank_name in REAL_BANKS.items():
        real_name = real_domain.split(".")[0]
        d = levenshtein(domain_name, real_name)
        if d < min_dist:
            min_dist = d
            closest = real_domain

    if min_dist <= 3:
        score += 30
        reasons.append(f"Looks like {closest} but spelling is different")

    if "0" in domain_name or "1" in domain_name:
        score += 20
        reasons.append("Fake letters 0/1 used to fool eyes")

    if not reasons:
        reasons.append("Domain not matching any real bank list")
        score = 65

    if score > 100: score = 95
    verdict = "FAKE" if score >= 70 else "SUSPICIOUS"
    return score, verdict, " | ".join(reasons), closest, domain

@app.get("/", response_class=HTMLResponse)
def home():
    return """
    <html><head><title>BankShield CS04</title>
    <style>body{font-family:Arial;background:#0b1e3a;color:white;text-align:center;padding:20px}
    input{width:90%;padding:15px;border-radius:10px;border:none;font-size:16px}
    button{background:red;color:white;padding:15px 30px;border:none;border-radius:10px;font-size:18px;margin-top:10px;cursor:pointer}
    .card{background:white;color:black;padding:20px;border-radius:15px;margin-top:20px;text-align:left}</style></head>
    <body>
    <h1>BankShield - CS04</h1>
    <p>Early Warning System for Lookalike Bank Domains</p>
    <form method="post" action="/check">
    <input name="link" placeholder="Paste link here - e.g. sbi-bannk.com" required>
    <br><button>CHECK LINK</button>
    </form>
    <div class="card"><b>Demo Links:</b><br><br>REAL: sbi.co.in<br>FAKE: sbi-bannk.com<br>FAKE: hdfcbank-login-secure.xyz</div>
    </body></html>
    """

@app.post("/check", response_class=HTMLResponse)
def check(link: str = Form(...)):
    score, verdict, reason, real, domain = check_link(link)
    color = "green" if verdict=="SAFE" else "red" if verdict=="FAKE" else "orange"
    label = "SAFE LINK" if verdict=="SAFE" else "FAKE - DO NOT CLICK" if verdict=="FAKE" else "SUSPICIOUS LINK"
    return f"""
    <html><head><title>Result</title><style>body{{font-family:Arial;background:#0b1e3a;color:white;text-align:center;padding:20px}}
    .box{{background:white;color:black;padding:25px;border-radius:15px;margin-top:20px}}
    a{{background:white;color:#0b1e3a;padding:12px 25px;text-decoration:none;border-radius:8px;font-weight:bold}}</style></head>
    <body><h1>Result for {domain}</h1>
    <div class="box">
    <h1 style="color:{color}">{label}</h1>
    <h2>Risk Score: {score}/100</h2>
    <p><b>Reason:</b> {reason}</p>
    <p><b>Real Bank Domain:</b> {real}</p>
    <p><b>Your Link:</b> {domain}</p>
    </div><br><br><a href="/">Check Another Link</a></body></html>
    """
`;
